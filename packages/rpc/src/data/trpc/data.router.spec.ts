import { describe, expect, it, jest } from '@jest/globals';
import { createDataRouter } from './data.router';
import { UsersBirthdaysQuery } from '../queries/users-birthdays.query';
import { UsersJoinedQuery } from '../queries/users-joined.query';

const member = { id: '00c45909-22cb-4756-8a4b-f33dc35c2df1', name: 'Sam' };

function setup(userId: string | null) {
  const execute = jest.fn<(query: unknown) => Promise<unknown>>();
  const caller = createDataRouter({
    queryBus: { execute } as never,
  }).createCaller({
    userId,
    sessionId: userId ? 'session' : null,
    orgId: null,
    authType: userId ? 'session' : null,
    role: userId ? 'user' : null,
    claims: null,
    passwordMigrationRequired: false,
  });
  return { caller, execute };
}

describe('member data', () => {
  it.each(['birthdays', 'joined'] as const)(
    'rejects anonymous %s before dispatch',
    async (key) => {
      const { caller, execute } = setup(null);
      await expect(caller[key]()).rejects.toMatchObject({
        code: 'UNAUTHORIZED',
      });
      expect(execute).not.toHaveBeenCalled();
    },
  );

  it('only exposes month and day to members, including leap day', async () => {
    const { caller, execute } = setup(member.id);
    const birthday = { ...member, monthDay: '02-29' };
    execute.mockResolvedValue([{ ...birthday, birthDate: '2000-02-29' }]);
    await expect(caller.birthdays()).resolves.toEqual([birthday]);
    expect(execute).toHaveBeenCalledWith(expect.any(UsersBirthdaysQuery));
  });

  it('rejects impossible birthdays', async () => {
    const { caller, execute } = setup(member.id);
    execute.mockResolvedValue([{ ...member, monthDay: '02-30' }]);
    await expect(caller.birthdays()).rejects.toMatchObject({
      code: 'INTERNAL_SERVER_ERROR',
    });
  });

  it('allows ordinary members to fetch registration dates', async () => {
    const { caller, execute } = setup(member.id);
    const registration = { ...member, joined: '2019-08-01T00:00:00.000Z' };
    execute.mockResolvedValue([registration]);
    await expect(caller.joined()).resolves.toEqual([registration]);
    expect(execute).toHaveBeenCalledWith(expect.any(UsersJoinedQuery));
  });
});
