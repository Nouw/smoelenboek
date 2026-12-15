import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
require('ts-node').register({
  project: fileURLToPath(new URL('../tsconfig.json', import.meta.url)),
  transpileOnly: true,
});
const { createVcpRouter } = require('../src/vcp/vcp.router.ts');

const id = '521ccf21-351e-41bd-a06b-8da3af4599d4';
const details = {
  name: 'Example VCP',
  phone: '+31 (6) 1234-5678',
  email: 'vcp@example.org',
};
const record = {
  id,
  ...details,
  description: 'Welkom!\nBel gerust.',
  imageUrl: null,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};
let scenarios = 0;
for (const role of [null, 'user', 'coach', 'admin']) {
  let commands = 0;
  const caller = createVcpRouter({
    queryBus: { execute: async () => [record] },
    commandBus: {
      execute: async () => {
        commands++;
        return record;
      },
    },
  }).createCaller({
    userId: role === null ? null : id,
    role,
    sessionId: null,
    orgId: null,
    authType: null,
    claims: null,
  });
  if (role === null)
    await assert.rejects(() => caller.list(), { code: 'UNAUTHORIZED' });
  else assert.deepEqual(await caller.list(), [record]);
  scenarios++;
  for (const change of [
    () => caller.create(details),
    () => caller.update({ id, ...details, description: null }),
    () => caller.delete({ id }),
  ]) {
    if (role === 'admin') await change();
    else
      await assert.rejects(change, {
        code: role === null ? 'UNAUTHORIZED' : 'FORBIDDEN',
      });
    scenarios++;
  }
  assert.equal(commands, role === 'admin' ? 3 : 0);
}
const { vcpDetailsSchema } = require('../src/vcp/vcp.schema.ts');
for (const [description, expected] of [
  [undefined, undefined],
  [null, null],
  ['  \n ', null],
  ['  Eén\nTwee  ', 'Eén\nTwee'],
  ['a'.repeat(2000), 'a'.repeat(2000)],
]) {
  assert.equal(
    vcpDetailsSchema.parse({ ...details, description }).description,
    expected,
  );
  scenarios++;
}
for (const phone of ['0612345678', '+31 6 1234 5678', '(020) 123-4567']) {
  assert.equal(vcpDetailsSchema.safeParse({ ...details, phone }).success, true);
  scenarios++;
}
for (const invalid of [
  { description: 'a'.repeat(2001) },
  { description: 123 },
  { name: '' },
  { name: 'x'.repeat(101) },
  { phone: '----' },
  { phone: '<script>' },
  { email: 'invalid' },
]) {
  assert.equal(
    vcpDetailsSchema.safeParse({ ...details, ...invalid }).success,
    false,
  );
  scenarios++;
}
assert.equal(
  vcpDetailsSchema.parse({ ...details, email: '  vcp@example.org  ' }).email,
  details.email,
);
console.log(
  `VCP RPC eval: ${scenarios} scenarios passed; score 100/100 (required 100).`,
);
