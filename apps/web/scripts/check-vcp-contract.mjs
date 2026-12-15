import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { evaluateVcpInteraction } from './vcp-interaction.mjs';

const root = new URL('../', import.meta.url);
const read = (path) => readFile(new URL(path, root), 'utf8');
const [page, content, sidebar, home, translations, shell, router] =
  await Promise.all([
    read('app/vcp/page.tsx'),
    read('app/vcp/vcp-content.tsx'),
    read('components/app-sidebar.tsx'),
    read('app/home-navigation.ts'),
    read('lib/i18n.tsx'),
    read('app/app-shell.tsx'),
    read('../../packages/rpc/src/vcp/vcp.router.ts'),
  ]);

assert.match(page, /VcpContent/);
assert.match(content, /vcp\.list\.useQuery/);
for (const mutation of ['create', 'update', 'delete']) {
  assert.ok(content.includes(`vcp.${mutation}.useMutation`));
}
assert.match(content, /isAdmin/);
assert.match(content, /mailto:/);
assert.match(content, /tel:/);
assert.match(content, /type="email"/);
assert.match(content, /type="tel"/);
assert.match(content, /type="file"/);
assert.match(content, /credentials: 'include'/);
assert.match(content, /\/media\/vcp\//);
assert.match(content, /method: image \? 'POST' : 'DELETE'/);
assert.match(content, /list\.invalidate/);
assert.match(content, /role="alert"/);
assert.match(sidebar, /url: '\/vcp'/);
assert.match(home, /url: '\/vcp'/);
assert.match(translations, /vcp:/);
assert.match(shell, /<LoginLayout/);
assert.doesNotMatch(shell, /pathname === '\/vcp'/);
assert.match(router, /list: protectedProcedure/);
for (const mutation of ['create', 'update', 'delete']) {
  assert.match(router, new RegExp(`${mutation}: adminProcedure`));
}

await evaluateVcpInteraction();
console.log('VCP page, interactions, and authorization contract passed.');
