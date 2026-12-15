import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

const source = readFileSync(
  new URL('../lib/theme.ts', import.meta.url),
  'utf8',
);
const { outputText } = ts.transpileModule(source, {
  compilerOptions: {
    module: ts.ModuleKind.CommonJS,
    target: ts.ScriptTarget.ES2022,
  },
});

function browser(saved, systemDark, blocked = false) {
  const window = new EventTarget();
  const media = Object.assign(new EventTarget(), { matches: systemDark });
  const classes = new Set();
  const context = vm.createContext({
    exports: {},
    window,
    matchMedia: (query) => {
      assert.equal(query, '(prefers-color-scheme: dark)');
      return media;
    },
    document: {
      documentElement: {
        classList: {
          add: (value) => classes.add(value),
          toggle: (value, enabled) =>
            enabled ? classes.add(value) : classes.delete(value),
        },
      },
    },
    localStorage: {
      getItem(key) {
        assert.equal(key, 'protos-theme');
        if (blocked) throw Error('Storage disabled');
        return saved;
      },
      setItem(key, value) {
        assert.equal(key, 'protos-theme');
        if (blocked) throw Error('Storage disabled');
        saved = value;
      },
    },
  });
  window.matchMedia = context.matchMedia;
  vm.runInContext(outputText, context);
  vm.runInContext(context.exports.themeScript, context);
  return {
    api: context.exports,
    dark: () => classes.has('dark'),
    changeOS() {
      media.matches = !media.matches;
      media.dispatchEvent(new Event('change'));
    },
    otherTab(value) {
      saved = value;
      window.dispatchEvent(
        Object.assign(new Event('storage'), { key: 'protos-theme' }),
      );
    },
  };
}

for (const systemDark of [false, true]) {
  for (const saved of [null, 'invalid', 'light', 'dark', 'system']) {
    const page = browser(saved, systemDark);
    const expected =
      saved === 'light' ? false : saved === 'dark' ? true : systemDark;
    assert.equal(page.dark(), expected);
    const stop = page.api.watchTheme(() => {});
    assert.equal(page.dark(), expected);
    page.changeOS();
    assert.equal(
      page.dark(),
      ['light', 'dark'].includes(saved) ? expected : !expected,
    );
    stop();
  }
}
for (const blocked of [true, false]) {
  const page = browser(null, false, blocked);
  let selected;
  const stop = page.api.watchTheme((value) => {
    selected = value;
  });
  page.api.saveTheme('dark');
  assert.equal(page.dark(), true);
  page.changeOS();
  page.changeOS();
  assert.equal(selected, 'dark');
  assert.equal(page.dark(), true);
  page.api.saveTheme('light');
  assert.equal(page.dark(), false);
  page.api.saveTheme('system');
  page.changeOS();
  assert.equal(page.dark(), true);
  if (!blocked) {
    page.otherTab('light');
    assert.equal(selected, 'light');
    assert.equal(page.dark(), false);
    page.otherTab(null);
    assert.equal(page.dark(), true);
  }
  stop();
  page.changeOS();
  assert.equal(page.dark(), true);
}
console.log(
  'Theme passed 10 first-paint scenarios, preference changes, storage fallback and cleanup.',
);

// Keep links, focus rings and selected navigation consistent in both modes.
const css = readFileSync(
  new URL('../app/globals.css', import.meta.url),
  'utf8',
);
for (const selector of [':root', '.dark']) {
  const block = css.split(selector + ' {')[1].split('}')[0];
  const tokens = Object.fromEntries(
    Array.from(
      block.matchAll(/--([\w-]+): #([\da-f]{6});/gi),
      ([, key, hex]) => [key, hex],
    ),
  );
  for (const key of ['primary', 'accent-foreground']) {
    const [red, green, blue] = tokens[key]
      .match(/../g)
      .map((part) => parseInt(part, 16));
    assert.ok(red > green && red > blue, selector + ' ' + key);
    assert.equal(tokens['sidebar-' + key], tokens[key]);
  }
  assert.equal(tokens.ring, tokens.primary);
  assert.equal(tokens['sidebar-ring'], tokens.primary);
}
console.log('Jersey red verified across both themes.');
