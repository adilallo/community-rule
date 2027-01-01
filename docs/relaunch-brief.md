# CommunityRule relaunch

> Use the [cutover checklist](guides/ops-backend-deploy.md#5-cutover-plan-side-by-side-never-in-place)
> and [operator runbook](guides/ops-runbook.md) together. Changes to live
> services require separate authorization.

## What gets replaced

The existing `CommunityRule` Cloudron app currently hosts three things in one container:

- The static marketing site.
- The Express + MySQL backend (rule drafting, publishing, OTP sign-in).
- A Flask chatbot.

Keep the legacy app on a restricted spare address for rollback. Its eventual
decommissioning is a separate decision. The chatbot stays with that app.

## What the new app is

- A Next.js application with a Postgres database, packaged as a Cloudron app (Docker image + `CloudronManifest.json`).
- Uses Cloudron's **postgresql + sendmail + localstorage** addons.
- Cloudron's built-in container supervisor keeps it running.
- Sign-in changes from 4-digit email **codes** to email **links** ("magic link" authentication). Users click a link in their inbox instead of typing a code.
- Check the [platform requirements](guides/ops-backend-deploy.md#4-platform-settings)
  and verify capacity before the move.

## What happens to old Rules and drafts

- Old links such as `/create/?r=<id>` redirect to a read-only page at
  `/archive/<id>` on the new site. Only the approved text of public Rules
  goes into the new app's separate archive table. Deleted Rules are left out.
- Legacy accounts and editing stay with the old app. Keep the operator
  export in the restricted Gitea repository.
- Browser-only drafts stay at the staging address. Ask guests to sign in,
  save and confirm the draft in their account before the move.

## How the cutover will work

Follow the [cutover window](guides/ops-backend-deploy.md#cutover-window)
in order. Verify recovery of the final legacy backup. Complete the
[restricted export and public import](guides/ops-backend-deploy.md#61-legacy-rules-archive-cr-102)
from the same frozen source. Check the imported text for email addresses
before opening access. Test old links, confirm author notices and verify
settings before moving the legacy app to its spare address.
Relocate the validated staging app with its Postgres data and uploads
to `communityrule.info`. Preserve ownership,
invitations and sharing. Verify the staging redirect and smoke checks.
Use the [rollback plan](guides/ops-backend-deploy.md#roll-back-the-address-move)
if a check fails.

## Rough timeline

See the [readiness checks and decision dates](guides/ops-backend-deploy.md#phases).
The rehearsal export and rollback walkthrough precede the decision. Final
recovery and export happen in the authorized window.
