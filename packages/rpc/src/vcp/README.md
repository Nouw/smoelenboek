# VCP directory

`vcp.list` requires an authenticated user. `vcp.create`, `vcp.update`, and
`vcp.delete` require the server-side `adminProcedure`. The server validates and
trims names, phone numbers, and email addresses. Contacts are independent of
member accounts; a VCP does not need a login.

The optional `description` accepts up to 2,000 characters of plain text.
Blank input and explicit `null` clear the description. Omitting it on update
preserves the current value for older clients and replayed events. The list
returns a string or `null` for every contact.

The tRPC router dispatches CQRS commands and queries. Commands append durable
events with the session actor ID. `VcpProjector` updates `vcp_contacts`, and the
event registry supports delayed dispatch and replay. Details and picture events
patch separate fields so editing contact details does not overwrite a picture.

Administrators upload multipart `file` data with `POST /media/vcp/:id/image` and
clear pictures with `DELETE /media/vcp/:id/image`. Both endpoints independently
check the session role. Uploads require an existing contact, a supported image
signature matching its MIME type, and at most 5 MB. Images use existing private
object storage under `vcp-images/<contact-id>/`; authenticated members retrieve
them through the existing object controller. Picture URLs cannot be supplied
through the contact mutation inputs.

Replacing a picture, clearing it, or deleting a contact removes the previous
object after successful projection. Storage cleanup is best effort, matching
the existing profile-image behavior; a cleanup failure emits
`vcp_image_cleanup_failed`. If event publication fails after upload, the new
object is retained because the event may already be committed and need the
object when the sweeper retries. Operators should inspect storage if that
failure occurs; a failure before event commit can leave an unused object.

## Verification

- `pnpm --filter @repo/rpc test -- --runInBand --coverage=false vcp media.service typeorm.config domain-event-registry`
- `pnpm --filter @repo/rpc eval:vcp` runs a deterministic access and input scenario matrix, requiring 100/100.
- `pnpm --filter @repo/rpc build` checks production TypeScript.
- Set `TEST_VCP_DATABASE_URL` to a dedicated database named `vcp_*test` or
  `vcp_*validation`, then run
  `pnpm --filter @repo/rpc test:e2e -- --runInBand vcp-directory.e2e-spec.ts`.
  This applies the migration, checks actual persistence and constraints, reverts
  it, and applies it again. It leaves an empty migrated table for reuse.

Apply migrations through `1770100000000-AddVcpDescription.ts` before starting the updated
RPC service. The web app also needs its updated build or development server.
