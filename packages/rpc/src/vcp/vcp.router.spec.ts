import { describe, expect, it, jest } from '@jest/globals';
import { createVcpRouter } from './vcp.router';
import type { AuthContext } from '../auth/auth-context';

const id = '521ccf21-351e-41bd-a06b-8da3af4599d4';
const details = {
  name: 'Contact Person',
  phone: '+31 (6) 12345678',
  email: 'vcp@example.org',
};
const contact = {
  id,
  ...details,
  description: null,
  imageUrl: null,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};
const member: AuthContext = {
  userId: id,
  sessionId: 'session',
  orgId: null,
  authType: 'session',
  role: 'user',
  passwordMigrationRequired: false,
  claims: null,
};
const anonymous: AuthContext = {
  userId: null,
  sessionId: null,
  orgId: null,
  authType: null,
  role: null,
  passwordMigrationRequired: false,
  claims: null,
};

function setup(context = member) {
  const command = jest.fn<(input: unknown) => Promise<unknown>>(
    async () => contact,
  );
  const query = jest.fn<(input: unknown) => Promise<unknown>>(async () => [
    contact,
  ]);
  const caller = createVcpRouter({
    commandBus: { execute: command } as never,
    queryBus: { execute: query } as never,
  }).createCaller(context);
  return { caller, command, query };
}

describe('VCP permission and input contract', () => {
  it('lets authenticated members list contacts but blocks anonymous reads', async () => {
    const { caller, query } = setup();
    await expect(caller.list()).resolves.toEqual([contact]);
    expect(query).toHaveBeenCalledTimes(1);
    const publicCaller = createVcpRouter({
      commandBus: {} as never,
      queryBus: {} as never,
    }).createCaller(anonymous);
    await expect(publicCaller.list()).rejects.toMatchObject({
      code: 'UNAUTHORIZED',
    });
  });

  it.each(['user', 'coach', '', null])(
    'rejects all management for role %s before dispatch',
    async (role) => {
      const { caller, command } = setup({ ...member, role } as typeof member);
      for (const run of [
        () => caller.create(details),
        () => caller.update({ id, ...details }),
        () => caller.delete({ id }),
      ]) {
        await expect(run()).rejects.toMatchObject({ code: 'FORBIDDEN' });
      }
      expect(command).not.toHaveBeenCalled();
    },
  );

  it('dispatches validated admin changes with the actor from the session', async () => {
    const { caller, command } = setup({ ...member, role: 'admin' });
    await caller.create({ ...details, name: '  Contact Person  ' });
    await caller.update({ id, ...details });
    await caller.delete({ id });
    expect(command).toHaveBeenCalledTimes(3);
    expect(command.mock.calls[0]?.[0]).toMatchObject({
      details,
      actorUserId: id,
    });
    expect(command.mock.calls[1]?.[0]).toMatchObject({
      id,
      details,
      actorUserId: id,
    });
    expect(command.mock.calls[2]?.[0]).toMatchObject({ id, actorUserId: id });
  });

  it.each([
    { description: 'x'.repeat(2001) },
    { name: ' ' },
    { name: 'x'.repeat(101) },
    { phone: '123' },
    { phone: '-----' },
    { phone: 'call me!' },
    { phone: '1'.repeat(41) },
    { email: 'no-at-sign' },
    { email: `${'a'.repeat(245)}@example.org` },
  ])('rejects invalid details %j without dispatch', async (invalid) => {
    const { caller, command } = setup({ ...member, role: 'admin' });
    await expect(
      caller.create({ ...details, ...invalid }),
    ).rejects.toMatchObject({ code: 'BAD_REQUEST' });
    await expect(
      caller.update({ id, ...details, ...invalid }),
    ).rejects.toMatchObject({ code: 'BAD_REQUEST' });
    expect(command).not.toHaveBeenCalled();
  });

  it('rejects invalid record ids', async () => {
    const { caller, command } = setup({ ...member, role: 'admin' });
    await expect(
      caller.update({ id: '../other', ...details }),
    ).rejects.toMatchObject({ code: 'BAD_REQUEST' });
    await expect(caller.delete({ id: 'invalid' })).rejects.toMatchObject({
      code: 'BAD_REQUEST',
    });
    expect(command).not.toHaveBeenCalled();
  });
});
