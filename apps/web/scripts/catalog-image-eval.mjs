import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import ts from 'typescript';

// Run the field and request builder with deterministic React and fetch adapters.
const source = await readFile(
  new URL('../components/catalog-image-field.tsx', import.meta.url),
  'utf8',
);
const { outputText } = ts.transpileModule(source, {
  compilerOptions: {
    module: ts.ModuleKind.CommonJS,
    jsx: ts.JsxEmit.ReactJSX,
    target: ts.ScriptTarget.ES2022,
  },
});
const jsx = (type, props) => ({ type, ...props });
const state = [];
let cursor = 0;
const calls = [];
const adapters = {
  'react/jsx-runtime': { jsx, jsxs: jsx },
  react: {
    useRef: () => ({ current: null }),
    useState(value) {
      const index = cursor++;
      state[index] ??= value;
      return [
        state[index],
        (next) => {
          state[index] = next;
        },
      ];
    },
    useEffect: () => {},
  },
  '@repo/ui/components/button': { Button: 'button' },
  '@repo/ui/components/input': { Input: 'input' },
  '@repo/ui/components/label': { Label: 'label' },
  '@/lib/i18n': { useI18n: () => ({ locale: 'en', t: (key) => key }) },
  '@tanstack/react-query': { useMutation: (options) => options },
};
const api = {};
vm.runInNewContext(outputText, {
  exports: api,
  require: (name) => adapters[name],
  process: { env: {} },
  URL: { createObjectURL: () => 'blob:preview' },
  fetch: async (url, options) => {
    calls.push({ url, ...options });
    return Response.json({ id: 'saved' });
  },
});
function flatten(node) {
  if (Array.isArray(node)) return node.flatMap(flatten);
  if (!node || typeof node !== 'object') return [];
  return [node, ...flatten(node.children)];
}
for (const kind of ['committee', 'team']) {
  state.length = 0;
  const initialUrl = 'https://example.test/old.jpg';
  function render() {
    cursor = 0;
    return flatten(api.CatalogImageField({ kind, initialUrl }));
  }
  const choose = (file) => {
    let message;
    render()
      .find((node) => node.name === 'file')
      .onChange({
        currentTarget: {
          files: [file],
          setCustomValidity: (value) => {
            message = value;
          },
        },
      });
    return message;
  };
  assert.ok(choose({ type: 'image/png', size: 5242881 }));
  assert.ok(choose({ type: 'image/svg+xml', size: 30 }));
  const photo = new File(['photo'], 'a.jpg', { type: 'image/jpeg' });
  assert.equal(choose(photo), '');
  assert.ok(render().some((node) => node.src === 'blob:preview'));
  assert.ok(!render().some((node) => node.name === 'imageUrl'));
  assert.equal(calls.length, 0);
  render()
    .find((node) => node.children === 'Clear selection')
    .onClick();
  assert.equal(
    render().find((node) => node.name === 'imageUrl').value,
    initialUrl,
  );
  render()
    .find((node) => node.children === 'Remove photo')
    .onClick();
  assert.equal(render().find((node) => node.name === 'imageUrl').value, '');
  for (const editing of [false, true]) {
    const data = new FormData();
    data.set('file', photo);
    data.set('imageUrl', initialUrl);
    if (editing) data.set('id', 'existing');
    const result = await api.useCatalogImageSave(kind, {}).mutationFn(data);
    assert.equal(result.id, 'saved');
    const call = calls.pop();
    assert.equal(call.credentials, 'include');
    assert.equal(call.method, 'POST');
    assert.match(call.url, /\/media\/catalog-image$/);
    assert.equal(call.body.get('kind'), kind);
    assert.equal(call.body.get('id'), editing ? 'existing' : null);
    assert.equal(call.body.get('file').name, 'a.jpg');
    assert.ok(!call.body.has('imageUrl'));
  }
  console.log(
    'PASS',
    kind,
    'validation, preview, clear, remove, create and edit requests',
  );
}
