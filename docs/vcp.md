# VCP directory

The `/vcp` page lists the association's vertrouwenscontactpersonen. Each contact has a name, phone number, email address, an optional picture, and an optional description. Admins can add or edit up to 2,000 characters per contact. Members see the plain text below the email address with line breaks preserved. Clear the field and save to remove the description.

| Action                             | Signed out | Member  | Admin   |
| ---------------------------------- | ---------- | ------- | ------- |
| View contacts and pictures         | Denied     | Allowed | Allowed |
| Create, edit, or delete contacts   | Denied     | Denied  | Allowed |
| Upload or remove a contact picture | Denied     | Denied  | Allowed |

The page appears in the sidebar and home navigation. The existing application shell prompts signed-out visitors to log in. Server authorization remains the authority: hiding admin controls in the browser does not grant or enforce permission.

## Execution flow

1. `apps/web/app/vcp/page.tsx` renders `vcp-content.tsx`. The client loads the directory through `trpc.vcp.list` and renders contact cards with phone and email links.
2. `packages/rpc/src/vcp/vcp.router.ts` applies the existing `protectedProcedure` to reads and `adminProcedure` to create, update, and delete. The input schema validates contact fields before dispatching application work.
3. VCP application handlers publish changes through the existing event store. `vcp.projector.ts` applies them to the TypeORM contact table, and `vcp.repository.ts` reads the resulting directory. Run migrations through `1770100000000-AddVcpDescription.ts` before starting the updated service. Existing contacts start with no description.
4. Picture upload uses `POST /media/vcp/:id/image`, multipart field `file`, with session credentials. The server independently checks admin access, validates the image using the existing media service, stores it in private object storage, and updates the contact. `DELETE` on the same route removes the picture.
5. Saving a contact and uploading its picture are separate requests. If upload fails after saving, retry the picture on the saved contact rather than creating a second contact. The UI refreshes the directory after successful changes.

Pictures use private object names under `vcp-images/<contact-id>/`. Replacing a picture, removing it, or deleting a contact attempts to delete the previous stored object. A storage cleanup failure can leave an unused object behind; it does not restore a deleted contact or picture reference.

For a related field change, update the VCP input schema and persistence model first, then the contact form and card in `vcp-content.tsx`, and finally the relevant tests and translations in `apps/web/lib/i18n.tsx`.

## Verification

Run the VCP server tests to verify permissions, validation, persistence behavior, and image handling. The page contract and page eval follow this repository's source-check conventions; they check navigation, form wiring, error states, translations, and contact actions. Both also run `vcp-interaction.mjs`, which executes the real component with deterministic query and state adapters to verify member controls, upload retry without duplicate creation, and failed deletion feedback. These checks complement server tests and do not replace browser interaction testing.

```sh
rtk pnpm --filter @repo/rpc test -- --runInBand vcp
rtk pnpm --filter web exec node scripts/check-vcp-contract.mjs
rtk pnpm --filter web exec node scripts/check-vcp-eval.mjs
rtk pnpm --filter web check-types
```

Manually verify with a member account that the page shows contact details and pictures without management controls. With an admin account, create a contact, edit its details, upload and replace a picture, remove the picture, and delete the contact after confirmation. A rejected or failed upload should show an error without duplicating a saved contact.

## Apply the change

Run migrations against the intended database using the project's configured environment, then restart the RPC service and web application:

```sh
rtk pnpm --filter @repo/rpc migration:run
rtk pnpm --filter @repo/rpc dev
rtk pnpm --filter web dev
```

Stop existing development processes before restarting them. Production deployments should use the existing build and service deployment process instead of development servers. No production migration is run as part of implementation.
