import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import ts from 'typescript';

// Render the real component with deterministic hook adapters, as in the
// member-search interaction checks. This exercises handlers, not a browser.
export async function evaluateVcpInteraction() {
  const source = await readFile(
    new URL('../app/vcp/vcp-content.tsx', import.meta.url),
    'utf8',
  );
  const compiled = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      jsx: ts.JsxEmit.ReactJSX,
    },
  }).outputText;
  const contact = {
    id: 'contact-1',
    name: 'Ada',
    phone: '+31 6 12345678',
    email: 'ada@example.test',
    description: 'Hi, I’m Ada.\nYou can call me after practice.',
    imageUrl: null,
  };
  let isAdmin = false;
  let cursor = 0;
  let activeState;
  const states = new Map();
  const calls = [];
  let uploadOk = false;
  let deleteOptions;
  let closed = false;
  const jsx = (type, props) => ({ type, props });
  const ui = new Proxy({}, { get: (_, name) => String(name) });
  const dependencies = {
    'react/jsx-runtime': { jsx, jsxs: jsx },
    react: {
      useState(initial) {
        const index = cursor++;
        if (!(index in activeState))
          activeState[index] =
            typeof initial === 'function' ? initial() : initial;
        const state = activeState;
        return [
          state[index],
          (value) => {
            state[index] =
              typeof value === 'function' ? value(state[index]) : value;
          },
        ];
      },
    },
    '@/hooks/use-current-user': { useCurrentUser: () => ({ isAdmin }) },
    '@/lib/i18n': { useI18n: () => ({ t: (key) => key }) },
    '@/app/trpc': {
      trpc: {
        useUtils: () => ({
          vcp: { list: { invalidate: async () => calls.push(['invalidate']) } },
        }),
        vcp: {
          list: { useQuery: () => ({ data: [contact] }) },
          create: {
            useMutation: () => ({
              mutateAsync: async (input) => {
                calls.push(['create', input]);
                return { ...contact, ...input };
              },
            }),
          },
          update: {
            useMutation: () => ({
              mutateAsync: async (input) => {
                calls.push(['update', input]);
                return { ...contact, ...input };
              },
            }),
          },
          delete: {
            useMutation: (options) => {
              deleteOptions = options;
              return { mutate: (input) => calls.push(['delete', input]) };
            },
          },
        },
      },
    },
    'lucide-react': ui,
  };
  class FormDataAdapter {
    constructor(form) {
      this.values = form?.values ?? {};
    }
    get(key) {
      return this.values[key];
    }
    append(key, value) {
      this.values[key] = value;
    }
  }
  const exports = {};
  vm.runInNewContext(compiled, {
    exports,
    require(name) {
      if (name.startsWith('@repo/ui/')) return ui;
      assert.ok(name in dependencies, `Unexpected dependency: ${name}`);
      return dependencies[name];
    },
    FormData: FormDataAdapter,
    process: { env: {} },
    fetch: async (url, options) => {
      calls.push(['fetch', url, options]);
      return {
        ok: uploadOk,
        json: async () => ({ message: 'image rejected' }),
      };
    },
  });
  function render(Component, props = {}) {
    cursor = 0;
    if (!states.has(Component)) states.set(Component, []);
    activeState = states.get(Component);
    return Component(props);
  }
  function all(node, predicate) {
    if (!node || typeof node !== 'object') return [];
    if (node.type === 'Dialog' && node.props.open === false) return [];
    const children = [node.props?.children].flat(Infinity);
    return [
      ...(predicate(node) ? [node] : []),
      ...children.flatMap((child) => all(child, predicate)),
    ];
  }
  const find = (tree, predicate) => all(tree, predicate)[0];
  const button = (tree, label) =>
    find(
      tree,
      (node) =>
        node.type === 'Button' && [node.props.children].flat().includes(label),
    );

  let tree = render(exports.VcpContent);
  assert.equal(
    button(tree, 'vcp.add'),
    undefined,
    'Members do not see create controls',
  );
  assert.equal(
    button(tree, 'vcp.edit'),
    undefined,
    'Members do not see edit controls',
  );
  assert.equal(
    button(tree, 'vcp.delete'),
    undefined,
    'Members do not see delete controls',
  );
  assert.ok(
    find(tree, (node) => node.props.href === 'mailto:ada@example.test'),
  );
  assert.ok(find(tree, (node) => node.props.href === 'tel:+31612345678'));
  const card = (tree) => find(tree, (node) => node.type === 'article');
  const description = contact.description;
  const bio = find(card(tree), (node) => node.props.children === description);
  assert.match(bio.props.className, /whitespace-pre-wrap/);
  contact.description = null;
  assert.equal(
    find(card(render(exports.VcpContent)), (node) => node.type === 'p'),
    undefined,
    'Contacts without a description leave no empty paragraph',
  );
  contact.description = description;
  isAdmin = true;
  tree = render(exports.VcpContent);
  button(tree, 'vcp.add').props.onClick();
  tree = render(exports.VcpContent);
  const editorNode = find(
    tree,
    (node) => typeof node.type === 'function' && node.type.name === 'VcpEditor',
  );
  assert.ok(editorNode, 'Admin can open the contact editor');
  const editorProps = {
    ...editorNode.props,
    onClose: () => {
      closed = true;
    },
  };
  const renderEditor = () => render(editorNode.type, editorProps);
  let editor = renderEditor();
  const textarea = (editor) =>
    find(
      editor,
      (node) => node.type === 'textarea' && node.props.name === 'description',
    );
  assert.equal(textarea(editor).props.defaultValue, '');
  assert.equal(textarea(editor).props.maxLength, 2000);
  assert.ok(!textarea(editor).props.required);
  find(editor, (node) => node.props.type === 'file').props.onChange({
    target: {
      files: [{ name: 'picture.png', size: 100 }],
      value: 'picture.png',
    },
  });
  editor = renderEditor();
  const event = {
    preventDefault() {},
    currentTarget: {
      values: {
        name: 'Ada',
        description: `  ${description}  `,
        phone: '+31 6 12345678',
        email: 'ada@example.test',
      },
    },
  };
  await find(editor, (node) => node.type === 'form').props.onSubmit(event);
  assert.equal(calls.filter(([kind]) => kind === 'create').length, 1);
  assert.equal(
    calls.find(([kind]) => kind === 'create')[1].description,
    description,
  );
  assert.equal(closed, false, 'Upload failure leaves the editor open');
  editor = renderEditor();
  const error = find(editor, (node) => node.props.role === 'alert');
  assert.ok(
    error.props.children.includes('vcp.contactSaved'),
    'Failure explains that the contact was saved',
  );
  uploadOk = true;
  await find(editor, (node) => node.type === 'form').props.onSubmit(event);
  assert.equal(
    calls.filter(([kind]) => kind === 'create').length,
    1,
    'Retry must not create another contact',
  );
  assert.equal(calls.filter(([kind]) => kind === 'update').length, 1);
  assert.equal(calls.find(([kind]) => kind === 'update')[1].id, contact.id);
  assert.equal(closed, true, 'Successful retry closes the editor');
  assert.equal(calls.filter(([kind]) => kind === 'fetch').length, 2);

  tree = render(exports.VcpContent);
  button(tree, 'vcp.edit').props.onClick();
  const editing = find(
    render(exports.VcpContent),
    (node) => node.type === editorNode.type,
  );
  states.delete(editorNode.type);
  editor = render(editing.type, editing.props);
  assert.equal(textarea(editor).props.defaultValue, description);
  event.currentTarget.values.description = '  \n  ';
  await find(editor, (node) => node.type === 'form').props.onSubmit(event);
  const updates = calls.filter(([kind]) => kind === 'update');
  assert.equal(updates.length, 2);
  assert.equal(updates[0][1].description, description);
  assert.equal(updates[1][1].description, null);
  tree = render(exports.VcpContent);
  button(tree, 'vcp.delete').props.onClick();
  tree = render(exports.VcpContent);
  const confirmation = find(
    tree,
    (node) => node.type === 'Dialog' && node.props.open,
  );
  assert.ok(confirmation, 'Delete asks for confirmation');
  button(confirmation, 'vcp.delete').props.onClick();
  assert.equal(calls.filter(([kind]) => kind === 'delete').length, 1);
  deleteOptions.onError({ message: 'Delete failed' });
  tree = render(exports.VcpContent);
  assert.ok(
    find(tree, (node) => node.type === 'Dialog' && node.props.open),
    'Failed delete keeps confirmation open',
  );
  assert.ok(
    find(
      tree,
      (node) =>
        node.props.role === 'alert' && node.props.children === 'Delete failed',
    ),
  );

  return [
    ['Member view exposes contacts without admin actions', true],
    ['Members see multiline descriptions only when provided', true],
    ['Admins can create, reopen and clear a description', true],
    ['Upload retry updates the saved contact without duplication', true],
    ['Failed delete retains confirmation and reports the error', true],
  ];
}
