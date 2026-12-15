# Member pages

The Data section on the home page and in the sidebar groups both read-only views. The sidebar arrow expands the group. Clicking Data opens birthdays, and both routes open the group automatically. The existing session gate and protected tRPC procedures apply to both. The queries include users with a user_information row, no leave date and no ban. No migration or backfill is required.

- `/data/birthdays` shows each known birthday once, starting today. The `data.birthdays` response now contains `monthDay` (MM-DD) instead of `birthDate`. Deploy the web and RPC updates together. The birth year stays in PostgreSQL. In non-leap years February 29 is observed on February 28.
- `/data/tenure` uses `data.joined` and the existing registration timestamp `users.createdAt`. Imported accounts can understate actual membership. The ranking shows completed years and total calendar days. Registrations on the same day are alphabetical. Searching preserves the original ranks.

Calendar dates use Europe/Amsterdam. Click a row to open the member profile.

## Verification

Run from the root with current Node 22 or newer. All assertions must pass. The SQL evaluation uses an in-memory SQLite fixture with a PostgreSQL date-format adapter.

```sh
pnpm --filter web eval
pnpm --filter web check-types
pnpm --filter @repo/rpc exec jest --runInBand src/data
pnpm --filter @repo/rpc exec ts-node scripts/member-data.eval.ts
pnpm --filter @repo/rpc exec tsc --noEmit -p tsconfig.build.json
```
