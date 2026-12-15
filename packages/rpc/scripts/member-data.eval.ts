// Run from packages/rpc with pnpm exec ts-node scripts/member-data.eval.ts (Node 22.13+).
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { UsersBirthdaysHandler } from '../src/data/queries/users-birthdays.handler';
import { UsersJoinedHandler } from '../src/data/queries/users-joined.handler';

async function evaluate(db: DatabaseSync) {
  // Emulate PostgreSQL's date formatting and timestamptz decoding locally.
  db.function('to_char', (date, format) => {
    assert.equal(format, 'MM-DD');
    assert(typeof date === 'string');
    return date.slice(5);
  });
  const source = {
    query(sql: string) {
      return Promise.resolve(
        db
          .prepare(sql)
          .all()
          .map((row) =>
            typeof row.createdAt === 'string'
              ? { ...row, createdAt: new Date(row.createdAt) }
              : { ...row },
          ),
      );
    },
  };
  db.exec(`
    CREATE TABLE users (id INTEGER PRIMARY KEY, name TEXT, createdAt TEXT, banned INTEGER);
    CREATE TABLE user_information (userId INTEGER PRIMARY KEY, birthDate TEXT, leaveDate TEXT);
    INSERT INTO users VALUES
      (1, 'Sam', '2020-08-01T22:15:00Z', 0),
      (2, 'Ann', '2020-08-01T22:15:00Z', 0),
      (3, 'Alex', '2018-03-01T09:00:00Z', 0),
      (4, 'Former', '2015-03-01T09:00:00Z', 0),
      (5, 'Banned', '2016-03-01T09:00:00Z', 1),
      (6, 'Pip', '2024-01-01T09:00:00Z', 0);
    INSERT INTO user_information VALUES
      (1, '2000-02-29', NULL),
      (2, '2004-02-29', NULL),
      (3, NULL, NULL),
      (4, '1995-02-03', '2021-08-01'),
      (5, '1996-04-04', NULL),
      (6, '2005-01-01', NULL);
  `);
  const birthdays = await new UsersBirthdaysHandler(source as never).execute();
  assert.deepEqual(birthdays, [
    { id: 6, name: 'Pip', monthDay: '01-01' },
    { id: 2, name: 'Ann', monthDay: '02-29' },
    { id: 1, name: 'Sam', monthDay: '02-29' },
  ]);
  const joined = await new UsersJoinedHandler(source as never).execute();
  assert.deepEqual(
    joined.map((row) => row.id),
    [3, 2, 1, 6],
  );
  assert.equal(joined[1]?.joined, '2020-08-01T22:15:00.000Z');
  console.log('Member data eval passed for all 6 fixtures.');
}

const db = new DatabaseSync(':memory:');
void evaluate(db).finally(() => db.close());
