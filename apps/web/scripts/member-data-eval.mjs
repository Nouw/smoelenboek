import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { renderToStaticMarkup } from 'react-dom/server';
import { createElement } from 'react';
import ts from 'typescript';
import * as dates from '../app/data/dates.ts';

const require = createRequire(import.meta.url);
const member = { id: 'a', name: 'Ada' };
const second = { id: 'b', name: 'Bob' };
let state = {};
let locale = 'nl';
const endpoint = (data) => ({ useQuery: () => ({ data, ...state }) });
const mocks = {
  '../dates': dates,
  './dates': dates,
  '@/app/trpc': {
    trpc: {
      data: {
        birthdays: endpoint([
          { ...second, monthDay: '01-01' },
          { ...member, monthDay: '12-31' },
        ]),
        joined: endpoint([
          { ...second, joined: '2026-12-30T12:00:00Z' },
          { ...member, joined: '2020-12-31T12:00:00Z' },
        ]),
      },
    },
  },
  '@/lib/i18n': { useI18n: () => ({ locale, t: (key) => key }) },
  '@repo/ui/components/button': { Button: 'button' },
  '@repo/ui/components/input': { Input: 'input' },
  'next/link': { default: 'a' },
};
function load(file) {
  const source = readFileSync(
    new URL('../app/data/' + file, import.meta.url),
    'utf8',
  );
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      jsx: ts.JsxEmit.ReactJSX,
      target: ts.ScriptTarget.ES2022,
    },
  });
  const exports = {};
  new Function('exports', 'require', outputText)(
    exports,
    (key) => mocks[key] ?? require(key),
  );
  return exports;
}
mocks['../member-list'] = {
  ...load('member-list.tsx'),
  useToday: () => '2026-12-31',
};
for (const kind of ['birthdays', 'tenure']) {
  const Page = load(kind + '/page.tsx').default;
  const render = () => renderToStaticMarkup(createElement(Page));
  for (locale of ['nl', 'en']) {
    state = {};
    const page = render();
    assert.match(page, /\/profile\/a.*Ada.*\/profile\/b.*Bob/);
    if (kind === 'birthdays') {
      assert.match(page, /memberData.today.*memberData.tomorrow/);
      assert.ok(page.includes(locale === 'nl' ? '31 december' : 'December 31'));
    } else {
      assert.match(page, /#1.*Ada.*#2.*Bob/);
      assert.ok(page.includes(locale === 'nl' ? '6 jaar' : '6 years'));
    }
    for (const [fixture, message] of [
      [{ isPending: true }, 'common.loading'],
      [{ isError: true }, 'memberData.retry'],
      [
        { data: [] },
        kind === 'birthdays'
          ? 'memberData.noBirthdays'
          : 'memberData.noMembers',
      ],
    ]) {
      state = fixture;
      assert.ok(render().includes(message));
    }
  }
}
console.log('16/16 member page render scenarios passed');

const navigation = load('../home-navigation.ts');
let pathname = '/';
let sidebarItems;
Object.assign(mocks, {
  '@/app/home-navigation': navigation,
  './home-navigation': navigation,
  '@repo/ui/components/card': {
    Card: 'article',
    CardHeader: 'header',
    CardTitle: 'h3',
    CardDescription: 'p',
  },
  'next/navigation': { usePathname: () => pathname },
  '@/hooks/use-current-user': { useCurrentUser: () => ({ isAdmin: false }) },
  '@/components/nav-main': {
    NavMain: ({ items }) => {
      sidebarItems = items;
      return null;
    },
  },
  '@repo/ui/components/sidebar': {
    Sidebar: 'aside',
    SidebarContent: 'nav',
    SidebarHeader: 'header',
    SidebarFooter: 'footer',
  },
});
const { AppSidebar } = load('../../components/app-sidebar.tsx');
mocks['./home-section-placeholder'] = load('../home-section-placeholder.tsx');
const { HomeContent } = load('../home-content.tsx');
const routes = ['/data/birthdays', '/data/tenure'];
for (pathname of ['/', ...routes]) {
  renderToStaticMarkup(createElement(AppSidebar));
  const groups = sidebarItems.filter((item) => item.title === 'nav.data');
  assert.equal(groups.length, 1);
  assert.equal(groups[0].isActive, pathname !== '/');
  assert.deepEqual(
    groups[0].items.map((item) => item.url),
    routes,
  );
  assert.equal(
    sidebarItems.filter((item) => routes.includes(item.url)).length,
    1,
  );
}
const home = renderToStaticMarkup(createElement(HomeContent));
assert.match(home, /nav.data<\/h2>.*nav.birthdays.*nav.tenure.*<\/section>/);
assert.equal(home.match(/href="\/data\//g)?.length, 2);
console.log('Data group passed on home and both member routes');

const cards = [
  ...home.matchAll(
    /<a href="([^"]+)" class="([^"]+)" data-destination="\w+">(.+?)<\/a>/g,
  ),
];
assert.equal(cards.length, 9);
assert.equal(new Set(cards.map(([, url]) => url)).size, cards.length);
for (const [, url, classes, body] of cards) {
  assert.match(url, /^\//);
  assert.match(classes, /focus-visible:ring-2/);
  assert.match(body, /<h3[^>]*>nav\.\w+<\/h3>/);
  assert.match(body, /<p[^>]*>home\.\w+Description<\/p>/);
  assert.doesNotMatch(body, /undefined/);
}
console.log(
  '9/9 home links rendered with labels, descriptions and focus rings.',
);
assert.equal(home.match(/directory-feature/g)?.length, 2);
assert.match(home, /nav.teams.*nav.committees.*home.club<\/h2>/);
assert.match(home, /home.contact<\/h2>.*nav.vcp/);
