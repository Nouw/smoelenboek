# Getting Started

## Member profile

An authenticated member profile is available at /profile/:userId. It combines
the selected user projection, association information, and membership history
from the tRPC user router. Team and committee catalogs are fetched in parallel
so membership IDs can be rendered as readable names. One profile dialog lets
owners edit their email, profile picture, contact details, bank account, and
back number together. Administrators use the same dialog for another member's
contact, bank, and back-number fields, without receiving access to that
member's email or profile-picture controls. The server only returns bank-account
data to its owner or an administrator, and the page renders that field only
when it is present in the response.

Administrators use `/teams/admin` to create, edit, archive, and restore teams.
Each team has a season-specific roster workspace with a debounced member picker,
volleyball roles, explicit assignment start dates, and immediate member removal.
Archived teams are hidden from the men/women directories but remain readable by
direct link.

Administrators use `/committees/admin` to create, edit, archive, and restore
committees, update their banner image URL, and manage committee members for any
season. Assignments require an explicit committee role and start date. Removing
a member takes effect immediately. Archived committees are hidden from the
public directory but remain readable by direct link.

Administrators use `/users/admin` to create and import members, resend
invitations, and grant or revoke administrator rights. Every row shows its
current role. Role changes require confirmation and take effect on the target
user's next request. Administrators cannot revoke their own rights, stale admin
requests are rejected, and serialized server-side validation prevents the last
administrator from being removed. Each accepted role change records a
`user.role_changed` event with the acting administrator's user ID, providing an
auditable count and history of privilege changes.

The page uses the shared Shadcn components and includes responsive layouts,
loading/error/empty states, direct email and phone actions, Google Maps address
links, and Dutch/English translations.

Use `useCurrentUser` from `hooks/use-current-user.ts` when a client component
needs the signed-in user's role, the `isAdmin` flag, or an `isOwner(userId)`
check. These values control presentation only; API policies remain the source
of truth for authorization.

Run pnpm --filter web test for its gate contract and pnpm --filter web eval for
the scored UX contract.

First, run the development server:

```bash
pnpm dev
# Also works with NPM, YARN, BUN, ...
```

Browse [localhost:3001](http://localhost:3001) to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load Inter, a custom Google Font.

Admin user management now has Active and Inactive tabs. Deregistration blocks
sign-in and API keys, removes current team and committee assignments, and keeps
the account and past activity for reactivation. Reactivated users return as
regular members with existing credentials; old assignments and API keys stay
inactive. The server rejects self-deregistration and removal of the final
active administrator. Membership status changes are actor-attributed events.

## Learn More

Learn more about `Next.js` with the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## Member search interaction regression

Search result links preserve native touch/pointer events. Focus protection uses
`mousedown`, including compatibility mouse events after a tap, so input blur
cannot remove a result before its click opens the profile. Do not cancel
`pointerdown`: doing so interferes with touch activation and compatibility events.

Run `pnpm --filter web test` and `pnpm --filter web eval`. The member-search
interaction harness executes the real component handlers with deterministic
React/query adapters for touch, pen, mouse, keyboard, and outside blur. It models
event ordering; it is not a browser-engine or physical-device test.

For iPhone release verification: focus search, type at least two characters, tap
a result with the keyboard visible, and confirm its profile opens. Also scroll
the result list without navigating, and check desktop click and ArrowDown/Enter.

## Protos theme

Use the sun or moon menu in the header or on the login screen. System follows
the device, including changes while the page is open. Light and Dark override
it. Preferences use the browser's `protos-theme` key, shared across tabs on
the same origin. If storage is unavailable, the choice lasts until reload.

Edit the light and dark shadcn tokens in `app/globals.css`. Jersey red marks
primary actions, active navigation and Teams. Committees keeps its teal accent.
The header uses a text-only home link. Other destinations inherit the card palette.
Run `pnpm test` for text contrast (minimum 4.5:1) and `pnpm eval` for theme
startup, live changes and all nine home links. Check the Dutch VCP label,
keyboard focus and theme menu at phone and desktop widths.
