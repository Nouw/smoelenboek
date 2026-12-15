import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { localDate, ranking, upcoming } from '../app/data/dates.ts';

const member = { id: 'a', name: 'Ada' };
assert.equal(localDate(new Date('2026-07-31T22:00:00Z')), '2026-08-01');
assert.equal(localDate(new Date('2026-12-31T23:00:00Z')), '2027-01-01');
assert.deepEqual(
  upcoming(
    ['01-01', '12-30', '12-31'].map((monthDay) => ({ ...member, monthDay })),
    '2026-12-31',
  ).map((row) => row.days),
  [0, 1, 364],
);
const leap = [{ ...member, monthDay: '02-29' }];
assert.equal(upcoming(leap, '2027-02-28')[0].days, 0);
assert.equal(upcoming(leap, '2027-03-01')[0].date, '2028-02-29');
const joined = ['2025-03-31', '2024-02-29', '2026-04-01', '2026-03-30'].map(
  (date) => ({ ...member, joined: date + 'T12:00:00Z' }),
);
assert.deepEqual(
  ranking(joined, '2026-03-30').map((row) => [row.years, row.days]),
  [
    [2, 760],
    [0, 364],
    [0, 0],
  ],
);
assert.equal(ranking(joined, '2025-02-28')[0].years, 1);
const navigation = readFileSync(
  new URL('../app/home-navigation.ts', import.meta.url),
  'utf8',
);
const [main, data] = navigation.split('export const dataNavigationItems =');
assert.doesNotMatch(main, /\/data\//);
for (const route of ['/data/birthdays', '/data/tenure']) {
  assert.ok(data.includes(route));
}
console.log('Member dates and navigation passed');
