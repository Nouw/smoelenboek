# Team photos and committee banners

Administrators can select one image in either create or edit form. Selection previews the local file. Clear selection restores the URL field. Save applies the selected file or the URL. Remove photo clears the URL and takes effect on Save.

JPEG, PNG, GIF and WebP files are limited to 5 MiB and 50 million input pixels. The RPC server checks the decoded format and orientation, fits the image inside 2400 × 1600 without enlarging it, and stores a static WebP. Animated files use the first frame.

## Storage and access

The authenticated multipart POST to `/media/catalog-image` accepts `kind` (team or committee), `name`, `file`, a team category (men or women) for teams, and an existing UUID in `id` for edits. Creates allocate a UUID server-side. The existing commands store the resulting URL in the usual creation or update event. Normal URL saves still use tRPC. No migration is required.

The existing OCI bucket and authenticated media route serve `team/<id>/<uuid>.webp` and `committee/<id>/<uuid>.webp`. A duplicate name or missing target triggers cleanup of the new upload. A dispatch failure may follow a committed event. Check `catalog_image_save_unconfirmed` against the event stream before deleting any object. Cleanup failures log `catalog_image_cleanup_failed`. Removing or replacing a photo detaches the old URL and preserves the object since other records can reuse it.

## Verification

Run from the repository root. All image scenarios must pass.

```sh
pnpm --filter @repo/rpc exec jest --runInBand --coverage=false 'src/(media/(catalog-image.controller|media.service).spec|teams/|committees/)'
node apps/web/scripts/catalog-image-eval.mjs
node apps/web/scripts/check-team-management-eval.mjs
node apps/web/scripts/check-committee-management-eval.mjs
```
