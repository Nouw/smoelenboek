import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const [
  layout,
  shell,
  sidebar,
  header,
  memberSearch,
  navigation,
  globals,
  config,
] = await Promise.all([
  readFile(new URL('app/layout.tsx', root), 'utf8'),
  readFile(new URL('app/app-shell.tsx', root), 'utf8'),
  readFile(new URL('components/app-sidebar.tsx', root), 'utf8'),
  readFile(new URL('components/site-header.tsx', root), 'utf8'),
  readFile(new URL('components/member-search.tsx', root), 'utf8'),
  readFile(new URL('components/nav-user.tsx', root), 'utf8'),
  readFile(new URL('app/globals.css', root), 'utf8'),
  readFile(new URL('components.json', root), 'utf8'),
]);
const layoutSurface = [
  layout,
  shell,
  sidebar,
  header,
  memberSearch,
  navigation,
].join('\n');

for (const term of [
  'authClient.useSession',
  'authClient.signIn.email',
  'authClient.signOut',
  'SidebarProvider',
  'SidebarInset',
  'type="search"',
  'variant="header"',
  "'/profile/' + profileUserId",
]) {
  assert.ok(layoutSurface.includes(term), 'Layout contract missing: ' + term);
}
assert.doesNotMatch(layoutSurface, /Clerk|@clerk\/nextjs/);
assert.doesNotMatch(layoutSurface, /SignUp|sign up|register|registration/i);
assert.match(layout, /suppressHydrationWarning/);
for (const term of [
  '@theme inline',
  '--color-card',
  '--color-sidebar',
  '@layer base',
  '@source "./**/*.{ts,tsx}"',
]) {
  assert.ok(globals.includes(term), 'Web globals missing: ' + term);
}
assert.match(config, /"css": "app\/globals\.css"/);

console.log('Web layout contract passed.');

// Guard readability in both themes when changing the shadcn palette.
function luminance(hex) {
  const [r, g, b] = hex.match(/../g).map((part) => {
    const value = parseInt(part, 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
for (const selector of [':root', '.dark']) {
  const block = globals.split(selector + ' {')[1].split('}')[0];
  const colors = Object.fromEntries(
    Array.from(
      block.matchAll(/--([\w-]+): #([\da-f]{6});/gi),
      ([, key, hex]) => [key, luminance(hex)],
    ),
  );
  for (const surface of [
    'background',
    'card',
    'primary',
    'accent',
    'sidebar',
    'sidebar-accent',
    'muted',
  ]) {
    const foreground =
      surface === 'background' ? 'foreground' : surface + '-foreground';
    const [low, high] = [colors[surface], colors[foreground]].sort(
      (a, b) => a - b,
    );
    assert.ok((high + 0.05) / (low + 0.05) >= 4.5, selector + ' ' + surface);
  }
}
console.log('14/14 theme contrast checks passed.');

const switcher = await readFile(
  new URL('components/theme-switcher.tsx', root),
  'utf8',
);
assert.ok(layout.includes('dangerouslySetInnerHTML={{ __html: themeScript }}'));
assert.match(header, /<ThemeSwitcher/);
assert.match(shell, /<ThemeSwitcher/);
assert.match(switcher, /DropdownMenuRadioGroup/);
assert.match(switcher, /aria-label=\{t\('theme.label'\)\}/);
assert.match(globals, /\.dark \{[^}]*color-scheme: dark/);
assert.doesNotMatch(header, /Volleyball/);
assert.match(
  header,
  /<Link href="\/"[^>]*>\s*\{t\('common.smoelenboek'\)\}\s*<\/Link>/,
);
