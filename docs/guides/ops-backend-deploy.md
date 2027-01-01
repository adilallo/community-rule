# Backend deploy — admin handoff + cutover plan

Use §3 for configuration and §10 for the first staging install and smoke
checks. For updates, backup requirements, rollback and recovery, use the
[operator runbook](ops-runbook.md).

> [Section 5](#5-cutover-plan-side-by-side-never-in-place) is the cutover
> checklist. Reconfirm app identities, access, retention and approvals with
> MEDLab. Each live step requires separate authorization, including backups,
> restores, exports, messages, configuration changes and deployment.

## 1. Context

- This app **fully replaces** the existing `communityrule.info`
  service — both the marketing site and the backend API.
- The existing service is a single Cloudron **LAMP** app
  (`lamp.cloudronapp.php74@5.1.2`, installed at the
  `communityrule.info` apex, 512 MiB) that hosts three things stuffed
  into one container under `/app/data/public/`:
  1. The static **marketing site** (HTML / CSS / images).
  2. The **Express/MySQL backend** at
     [`CommunityRule/CommunityRuleBackend`](https://git.medlab.host/CommunityRule/CommunityRuleBackend),
     kept alive by a 30-min `lsof`-based `run.sh` watchdog on port
     3000. MySQL is the LAMP package's bundled MySQL, persisted
     inside `/app/data` (not a Cloudron addon).
  3. A **Flask chatbot** at
     [`CommunityRule/CommunityRuleChatBot`](https://git.medlab.host/CommunityRule/CommunityRuleChatBot)
     on port 5000, also watchdog-supervised; currently crash-looping
     with `ModuleNotFoundError: No module named 'flask'` and last
     touched in May 2024. **Not migrated.** Dies with the LAMP
     container at decommission.
- The new app is a **properly packaged Cloudron app** (Docker image +
  `CloudronManifest.json`, postgresql + sendmail + localstorage
  addons). Cloudron's container supervisor replaces the watchdog.
- **Separate databases.** Accounts and editing stay with the legacy app.
  The new app uses magic links for sign-in. Only the approved public Rule
  text goes into a dedicated read-only archive table (§6.1).

## 2. Access

Confirm authorization and [operator prerequisites](ops-runbook.md#2-prerequisites-one-time-per-operator)
with MEDLab. Verify that the operator has dashboard, DNS, log and CLI
access to the intended target before proceeding.

## 3. Environment variables

### Cloudron auto-injects (provisioned by addons declared in `CloudronManifest.json`)

Cloudron addons are not "enabled" platform-wide; they are requested
per-app in the manifest and provisioned at install time.

- `CLOUDRON_POSTGRESQL_URL` — from the **postgresql** addon. The app
  reads this name directly (Prisma + [`lib/server/env.ts`](../../lib/server/env.ts)).
- `CLOUDRON_MAIL_SMTP_SERVER` / `_PORT` / `_USERNAME` / `_PASSWORD` —
  from the **sendmail** addon. The platform Mail server is configured
  for `communityrule.info` with **Amazon SES relay** + "allow custom
  from address" on. Verify delivery for the approved sender. The app
  assembles a Nodemailer transport URL from these four vars in
  [`lib/server/env.ts`](../../lib/server/env.ts).
- `CLOUDRON_APP_ORIGIN` — the app's public address, set on every app.
  Emailed links and redirects use it, even when the request came in on
  another domain. API writes from browsers that send no `Sec-Fetch-Site`
  must come from it.

### Manual settings via `cloudron env set --app <id/location>`

- `SESSION_SECRET` — long random (`openssl rand -hex 32`). Required,
  ≥ 16 chars. Rotating it logs everyone out.
- `SMTP_FROM` — confirm the approved sender for each address. Set the
  production sender **together with the page switches before either move**.
  Verify [mail authentication](ops-runbook.md#81-mail-dns-when-ses-is-the-relay).
- `ORGANIZER_INQUIRY_TO` — monitored destination for Ask an organizer.
  Without it the form cannot deliver questions.
- `WORKSHOP_INQUIRY_TO` — monitored destination for workshop inquiries.
  Confirm both recipients with the operator before the move.
- `ENABLE_PRIVACY_POLICY`, `ENABLE_TERMS`, `ENABLE_KIT`, `ENABLE_PRESS` —
  inspect all four on staging. Settings travel with the app. Leave all four
  unset for this cutover. Each page needs [separate approval](ops-runbook.md#71-pages-with-a-switch).
- `PRIVACY_POLICY_LIVE_DATE`, `TERMS_LIVE_DATE`, `KIT_LIVE_DATE` — the day
  the page went live, as `YYYY-MM-DD`. Set it together with the switch. See
  [ops-runbook.md](ops-runbook.md) §7.1.
- `NEXT_PUBLIC_ENABLE_BACKEND_SYNC=true` — turns on Postgres draft
  persistence for signed-in users. Required in production.
- `UPLOAD_ROOT` — absolute path to a writable directory on the Cloudron
  **localstorage** mount for `POST /api/uploads` (community photo +
  custom-method attachments). Use **`/app/data/uploads`** on Cloudron
  (`start.sh` chowns `/app/data` for the `node` user). When unset, upload
  routes return `server_misconfigured`. See the [API reference](../api.md).
- `WORKSHOP_INQUIRY_ADMIN_TOKEN` — unlocks the workshop inquiry view and
  export, and `/weekly-counts`, via a signed cookie. The purge route uses a separate
  `WORKSHOP_INQUIRY_PURGE_TOKEN` bearer credential.
- `WEEKLY_COUNTS_START` — set the actual switch date and time with its
  time zone. If the window changes, update it before accepting traffic.
- `RULE_ADMIN_EMAILS` — comma-separated named admins. Required on staging
  so `/rule-counts` exists and an admin read of a private Rule is logged.
- `OPS_PRUNE_TOKEN` — bearer token for `POST /api/ops/prune` and
  `GET /api/ops/rule-counts`. Unset hides prune; together with an empty
  admin list, `/api/ops/rule-counts` answers 404.

## 4. Platform settings

- Container `httpPort`: **3000** (matches [`Dockerfile`](../../Dockerfile)
  `ENV PORT=3000`).
- Require `GET /api/health` to return **`200 {"ok":true,"database":"connected"}`**.
  Both `200 {"ok":true,"database":"not_configured"}` and
  `503 {"ok":false,"database":"error"}` block deployment. Stop on any
  unexpected result. See [health checks](ops-runbook.md#health-check).
- Memory limit: **768 MiB** in
  [`CloudronManifest.json`](../../CloudronManifest.json) (`memoryLimit:
  805306368`). Verify actual capacity and headroom with the operator.
  Stop if they are insufficient or unknown.
- Verify [backup and recovery prerequisites](ops-runbook.md#3-deploy-a-new-version)
  for every affected app and confirm [retention](ops-runbook.md#94-backups)
  separately with MEDLab.
- TLS for Cloudron app hostnames: handled by Cloudron (Let's Encrypt).
- **Mail DNS (SPF/DKIM):** *not* automatic for this domain. Cloudron's
  DNS provider for `communityrule.info` is Namecheap, but outbound mail
  is **Amazon SES relay**. Cloudron's own mail-status check **skips**
  SPF and DKIM and says to configure them on the relay. Add the SES
  identity's **DKIM CNAME** records (and optionally
  `include:amazonses.com` on SPF) in Cloudron → *Domains* →
  `communityrule.info` → DNS so they publish to Namecheap. See
  [`ops-runbook.md`](ops-runbook.md) §8.1. DMARC on the domain is
  currently `p=reject`.

## 5. Cutover plan (side-by-side, never in-place)

The holiday freeze after 14 December remains in effect until explicitly
lifted. A date on this checklist does not end the freeze.

Target **Thursday 7 January 2027**. If any check fails or evidence is
missing, keep the current site in service and reassess for **12 January**.
A new date needs a fresh decision. Keep approvals, timings, app IDs, backup
IDs, the tested image digest and check results in the private operator log.
Keep credentials, personal data and live links out of that log.

### Phases

- **2–4 January.** By 2 January, verify evidence that a Rule opened
  from an isolated staging restore before group testing.
  Confirm the freeze exception and follow the
  [pre-start checks](ops-runbook.md#3-deploy-a-new-version). Verify a fresh
  staging backup immediately before each update. Follow the
  [cleanup pause and review](#before-the-first-daily-cleanup) below.
  Test the deployed build for data loss, privacy, missing files, guest access
  and draft recovery before inviting groups to try it.
- **By 5 January.** Finish staging QA, confirm the monitored private reporting
  channel, sender, both inquiry inboxes, spare address and who will maintain
  the staging redirect. Rehearse the [export and old links](#61-legacy-rules-archive-cr-102)
  without sending mail. Obtain approval for the exact author notice.
  With approval, ask staging guests to **sign in on the same browser and
  device, save and exit, then reopen the draft from Profile**. Check that
  finished guest Rules belong to the account too. A redirect cannot carry
  browser-only drafts or guest cookies to another host.
- **6 January, before 18:00 Mountain.** The operator and product lead
  rehearse the full move and rollback together on an isolated copy. Apply
  [restore isolation](ops-runbook.md#before-any-restore-or-startup) before
  startup. Confirm scratch capacity, mail containment and cleanup.
  Record timings, failures and the rollback owner. Confirm final
  QA on the intended build and recheck anything that changed. Verify the
  authorized notice went once to each legacy author with an address, using
  the approved wording verbatim. Reconfirm wording if the date changes.
  Record the joint go/no-go decision by **18:00 Mountain**. Unresolved
  disclosure, data loss or recovery risks block the move.

### Cutover window

1. **Check readiness.** Match the approved staging app and build to the QA
   record. Verify access to both apps, the spare address, DNS, TLS and the
   redirect controls. Confirm the staging smoke checks passed for the
   agreed trial period. Check the private rollback plan and §6.1 results.
   Verify the [first cleanup review](#before-the-first-daily-cleanup)
   was completed for the deployed build.
2. **Confirm the low-traffic window.** Allow the rehearsed time for restore,
   export, reconciliation and reversal. Agree when to stop and roll back.
   Stop writes to both apps and contain jobs and outbound mail before
   taking final counts. Verify current staging data and upload backups.
3. **Prove legacy recovery, then export.** Verify the legacy LAMP app ID
   in Cloudron and take its final backup under **Backups → Backup now**.
   Have the operator verify a protected copy with an expiry at least
   **90 days** after the backup, independent of routine retention. Record
   its ID, protected location and exact retention deadline privately.
   Restore that copy to isolated scratch storage with no public route,
   live connections, mail delivery or scheduled effects. Prove containment
   before restore. Open the restored app and check MySQL counts and files
   against the source. Record the isolated restore result and cleanup
   privately. Keep the protected copy. A staging drill cannot prove legacy
   recovery. If any check is missing or fails, stop before moving either
   address. Complete the **final** export, import and email address
   review in §6.1. Reconcile changed links and confirm late authors
   received the notice exactly once before proceeding.
4. **Before either address moves**, apply and verify the
   [settings](#settings-before-and-after-the-move) on the staging app.
   Then use Cloudron's location setting on the **legacy app ID** to
   move it from `communityrule.info` to the approved restricted spare
   subdomain. Verify the apex is free. Preserve the legacy
   database and files for rollback. Keep writes, jobs and mail blocked there.
5. **Relocate the verified staging app** by changing the location of the
   **staging app ID** to `communityrule.info`. Keep its Postgres addon
   and uploaded files intact. Do not install a fresh app.
   Keep `staging.communityrule.info` redirecting to the apex. Verify HTTPS,
   path and query preservation on synthetic sign-in and invitation links.
   Check for loops and avoid recording tokens. Verify the redirect even
   if Cloudron appears to supply it.
6. **Recheck the settings** on the same app ID after relocation. Confirm
   `CLOUDRON_APP_ORIGIN` is the HTTPS apex and the weekly start matches the
   actual switch instant, including any delay, before opening writes.
7. **Verify startup** in the [migration logs](ops-runbook.md#33-migrations).
   Require successful `prisma migrate deploy` before the team Rule writer
   and Next.js. Stop on migration failure or unexpected seed changes.
8. **Check the apex** with the [smoke checklist](#smoke-checklist) under
   controlled access. Require connected health, magic-link sign-in, a
   finished Rule, uploads, account access, invited readers and sharing.
   Sample old links and check marketing pages, hidden pages and totals-only
   analytics. Check canonical, Open Graph image and JSON-LD URLs for the
   apex. Verify `robots.txt` allows crawling and names
   `https://communityrule.info/sitemap.xml`.
9. **Confirm daily backups** cover the relocated app, Postgres and uploads.
   Repeat the [cleanup review](#before-the-first-daily-cleanup) against
   the final data before the first production run. Obtain sign-off before
   opening writes or resuming approved jobs. Keep print follow-ups paused.
10. **Tag and archive** the verified restricted export as described in §6.1.
    Keep the old app on its spare address through the rollback period.
    Keep the protected backup through the recorded deadline.
    Decommissioning requires a separate decision and privacy review.

### Before the first daily cleanup

1. **Plan the pause.** Confirm the server's time zone and the next run
   with the operator. The daily cleanup runs at **07:20 in the server's time zone**.
   Update soon after a completed run. Agree who will remove the pause.
   Setting and removing it each need separate approval. Plan for a restart
   each time and have the operator confirm the actual behavior.
2. **Set the pause before updating.** Follow the [job controls](ops-runbook.md#91-unused-links-and-sessions).
   Older images ignore `EXPIRED_CLEANUP_PAUSED=true`. Verify it on the
   updated image. Never call `POST /api/ops/prune` during the hold.
3. **Review after the update, before the next run.** Use the new image's
   read-only preview. Check the list and counts privately against the
   expected removals. Verify a current backup and confirm that featured,
   pilot and team Rules are excluded even if they have no owner. Repeat
   the review against the final data before the first production run.
4. **Restore cleanup.** Resolve any discrepancy and repeat the preview
   before proceeding. With separate approval, remove the pause and verify
   the next run completes. The privacy commitments depend on timely cleanup.
   If the review cannot finish in time, keep the job paused and escalate
   the delay immediately. Follow the runbook fallback if the
   pause itself cannot be verified.

### Settings before and after the move

Apply these together before step 4 moves the legacy app. Recheck at step 6.
If a setting can trigger a restart, complete the [pre-start checks](ops-runbook.md#3-deploy-a-new-version)
first. Stop if any value or approval is missing.

- Unset `ENABLE_PRIVACY_POLICY`, `ENABLE_TERMS`, `ENABLE_KIT` and
  `ENABLE_PRESS` and set `SMTP_FROM` to the approved production sender
  in the same step. Verify all four pages give 404 and have no public links.
  Verify `ORGANIZER_INQUIRY_TO` and `WORKSHOP_INQUIRY_TO` independently.
- Preserve `SESSION_SECRET`, verify `NEXT_PUBLIC_ENABLE_BACKEND_SYNC=true`
  and check the upload mount. Set `WEEKLY_COUNTS_START` to the switch
  timestamp with its UTC offset. Check that the first reporting period
  excludes staging tests. The default date is unsuitable for this move.
- Keep `RULE_FOLLOW_UP_ENABLED` unset. [Check the scheduler separately](ops-runbook.md#91-unused-links-and-sessions).
  The pause covers only print follow-ups. Contain other mail including
  deleted-Rule copies. Allow only specifically authorized delivery checks
  to controlled inboxes.

### Roll back the address move

Stop for failed checks, lost access, unexpected data changes, exposure or
insufficient time to finish safely. If an address changed, have the rollback owner
contain writes, scheduled work and outbound mail on both apps. Older
images may ignore the mail pause. Prove isolation before any restart
and apply the [pre-start checks](ops-runbook.md#3-deploy-a-new-version).
Preserve and reconcile intervening changes before reopening. Remove the
staging redirect before returning the new app to staging, restore its
approved staging settings under containment, then return the preserved
legacy app to the apex. Reverse only completed moves. Verify both addresses,
TLS, old links, data, access, page switches, senders and mail isolation
before the operator authorizes reopening.
Keep both backups. If the preserved app is unusable, escalate to the legacy
operator for separately authorized recovery. [Image rollback](ops-runbook.md#4-roll-back-to-an-earlier-image)
cannot reverse an address move or a database migration.

## 6. Decisions — status

1. The new app takes over the apex after the checks in §5.
2. Only the text of public Rules is copied, into a table of its own (§6.1).
   Legacy accounts and editing do not move.
3. Staging Rules, ownership, invitations, sharing and uploads travel with
   the validated Cloudron app.
4. **Container registry — Gitea Container Registry on `git.medlab.host`.**
   Same host as Cloudron (`193.46.198.90`). The
   [`CommunityRule/community-rule`](https://git.medlab.host/CommunityRule/community-rule)
   repo must be **public** so the container package inherits public visibility
   (Gitea does not expose per-package visibility toggles — visibility follows
   the owning repo). Public pull sidesteps the [same-host docker-login
   "socket hangup"
   bug](https://forum.cloudron.io/topic/14572/private-docker-registry-in-cloudron),
   so Cloudron pulls without credentials. Push auth from operator laptops uses
   a Gitea personal access token (`read:package` + `write:package`). Canonical
   image ref: `git.medlab.host/communityrule/community-rule:<tag>`. Images are
   built **`linux/amd64` only** (Cloudron host is x86_64). Operator build/push
   workflow lives in [§9](#9-build-and-push-image-workflow). First verified
   image: `…:0.1.0` (digest
   `sha256:e652f9f4bfa4154412cc9d8b63d55c94a128e8935579d101b5ab8977e2080e52`).
   Tracked in [CR-97](https://linear.app/community-rule/issue/CR-97/backend-container-image-registry-choose-build-push)
   (**Done**). Fallback if same-host pull ever breaks: install the **Cloudron
   Container Registry** app and re-tag against its hostname; no other changes
   required.

### 6.1 Legacy rules archive (CR-102)

**Restricted operator export.** Keep
[the archive repository](https://git.medlab.host/CommunityRule/legacy-rules-archive)
private. Verify access before transferring anything. Keep the operator
export out of the app, web responses and this source repository. Prepare
a separate input for the read-only pages. Allow only approved public Rule
text. Exclude author fields and private Rules. Deleted Rules are left out.

**5 January rehearsal.** Use a separately authorized restricted export from
an isolated copy. Follow “Old Rules on the new site” below. Inventory
public paths from legacy routes and logs. Check every one on staging,
including old Rule links, permanent redirects for moved pages and clear
404s for retired pages. Verify that archive pages work with the legacy
app unavailable. Check notice coverage without sending. Record counts
and discrepancies privately. Hold the move until these checks pass.

**Final export in §5 step 3.** After verifying the final legacy backup
and before moving either app, use the frozen source for these steps.

1. Follow the approved private export procedure. Verify the result against
   the source and record the counts privately.
2. Store the verified export in the restricted repository. Record the
   date, verification results and new site address there.
3. Repeat “Old Rules on the new site” below with the final data.
   Reconcile changes since rehearsal. Recheck affected links, visibility
   and author coverage against the final inventory. Hold for missing
   notices or discrepancies. Arrange authorized late notices separately
   from the isolated copies. Keep recipient records private.

**Old Rules on the new site.** An old link, `/create/?r=<id>`, redirects
to `/archive/<id>`. People can read the Rule there but cannot change it.
A missing Rule gives the normal missing page. The spare app and the
operator repository must never be public destinations.

Run these steps twice. Use the rehearsal copy on staging first.
In the maintenance window repeat them after the final backup, isolated
restore check and operator export, before either address moves.

Obtain separate approval for each export, transfer, check, import and
removal. Keep the app and archive routes under restricted access through
the review. Importing makes the text immediately readable on those routes.

1. **Verify the target.** Set `APP` to the verified app ID. Confirm a
   current backup and check that startup applied the archive migration
   `20270101120000_archived_rules` before running the importer.

2. **Prepare the public copy.** Follow the private source instructions in
   a fresh working directory outside the repository. Verify public status
   and compare `wc -l old-rules.jsonl` with the approved source count.
   Stop on uncertainty or a mismatch. Never upload the operator export
   to the app.

3. **Copy the file and check the counts.** Confirm the temporary path
   is unused. The upload creates a temporary file. The `--check` command
   runs the import in a transaction and rolls it back.

   ```bash
   cloudron push --app "${APP:?Verify the new app ID}" \
     old-rules.jsonl /tmp/old-rules.jsonl &&
   cloudron exec --app "${APP:?Verify the new app ID}" -- \
     node import-old-rules.bundle.cjs --from /tmp/old-rules.jsonl --check
   ```

   Reconcile the total with step 2. Previously removed Rules have their
   own count. If the check reports Rules without text, compare two or
   three with their source. Stop if the source has text or counts differ.

4. **Import.** After a successful check and approval, repeat the
   `cloudron exec` command without `--check`. The import runs in one
   database transaction. Repeating the same file leaves the result
   unchanged. Investigate any failure before retrying.

5. **Check for email addresses before opening access.** After every
   import, search the stored titles, summaries and all module text,
   including nested settings. Look for addresses written in words such
   as “robin at example dot org”, which the importer misses. Review
   matches privately. Keep access restricted until the review passes.
   For any remaining address, obtain approval to take down the Rule
   with `--remove <id>` as described below. Verify the page is unavailable
   and repeat the search. Later imports cannot bring that Rule back.

6. **Check the links.** Open `/create/?r=<id>` on the new app for a recent
   Rule, one of the oldest and an ID absent from the file. The first two
   must show the right read-only text. The third must give the missing
   page. Verify that `/create` without `r` starts a new Rule.

7. **Remove the temporary files**, including on failure. Confirm both
   paths belong to this run before removing the copies from the container
   and the private working directory.

   ```bash
   cloudron exec --app "${APP:?Verify the new app ID}" -- rm /tmp/old-rules.jsonl
   rm ./old-rules.jsonl
   ```

- **The source changes.** Repeat the export, check and import. The new
  file adds new Rules and removes those no longer present.
- **The file is much shorter.** The import refuses a file with fewer
  than 80% of the currently readable Rules. Earlier removals are excluded
  on both sides. Use `--allow-smaller` only after independently confirming
  the full count and obtaining approval for the reduction.
- **Take down a Rule.** For an address found in review or an author
  request, confirm the Rule number and removal approval. Use `--remove <id>`
  alone in place of `--from /tmp/old-rules.jsonl`. This clears the text and
  returns the missing page. Later imports skip the ID and `--check`
  includes it in the count of earlier removals.

After the checks in §5 step 9, tag the verified commit `legacy-rules-YYYY-MM-DD`
with the actual date and mark the repository archived. Recheck old links
after any later, separately approved decommissioning.

## 7. Old vs new deltas

So nothing surprises anyone at cutover:

- Legacy is a **LAMP package** with bundled MySQL inside the
  container. New app uses the Cloudron **postgresql + sendmail +
  localstorage** addons — entirely different storage, no shared
  state.
- Legacy stuffs three apps (marketing + Node backend + Python
  chatbot) into one container with a `run.sh` watchdog. New app is
  one Next.js process, supervised by Cloudron natively.
- Old auth = plaintext 4-digit OTP. New auth = hashed magic **link**
  in email. If users report "I'm not getting a code," remind them to
  look for a link instead.
- Old code hardcoded the sender in
  [`controllers/emailController.js`](https://git.medlab.host/CommunityRule/CommunityRuleBackend/raw/branch/master/controllers/emailController.js)
  because Cloudron does not inject a `MAIL_FROM`. New app reads
  `SMTP_FROM` — see §3.
- The old API and MySQL schema do not overlap with the new app. Accounts
  and editing do not move. Public Rules stay readable (§6.1).
- The Flask chatbot at
  [`CommunityRule/CommunityRuleChatBot`](https://git.medlab.host/CommunityRule/CommunityRuleChatBot)
  is currently crash-looping inside the LAMP container and is **not
  being migrated**. It stays with the legacy app.

## 8. Follow-up tickets

Historical sequence only. Confirm current status and authorization separately.

1. [**CR-96**](https://linear.app/community-rule/issue/CR-96/backend-bridge-cloudron-env-vars-to-canonical-names)
   — `[Backend] Cloudron-native env vars` (**Done** — app reads
   `CLOUDRON_POSTGRESQL_URL` and `CLOUDRON_MAIL_SMTP_*` only).
2. [**CR-97**](https://linear.app/community-rule/issue/CR-97/backend-container-image-registry-choose-build-push)
   — `[Backend] Container image registry: choose, build, push` (**Done**).
   Registry decided (§6.3); packaging + build/push workflow shipped (§9).
   First image pushed and verified via anonymous `docker pull` (§9).
3. [**CR-98**](https://linear.app/community-rule/issue/CR-98/backend-cloudron-staging-install-smoke)
   — `[Backend] Cloudron staging install + smoke` at
   `staging.communityrule.info`. **Next** — checklist in §10. Requires
   Cloudron CLI token (§2) only; CR-96 and CR-97 are done.
4. [**CR-99**](https://linear.app/community-rule/issue/CR-99/backend-cloudron-production-install-apex-cutover)
   — `[Backend] Cloudron production install + apex cutover`.
   Follow §5, including the final recovery check and export in §6.1.
5. [**CR-100**](https://linear.app/community-rule/issue/CR-100/backend-steady-state-operator-runbook)
   — `[Backend] Steady-state operator runbook` (**Done** —
   [`ops-runbook.md`](ops-runbook.md)).
6. [**CR-101**](https://linear.app/community-rule/issue/CR-101/backend-decommission-legacy-communityrule-lamp-app)
   — `[Backend] Decommission legacy CommunityRule LAMP app`.
   Separate approval after the rollback period. Confirm retention with
   MEDLab and the privacy reviewer before removing anything.
7. [**CR-102**](https://linear.app/community-rule/issue/CR-102/backend-decide-fate-of-legacy-rules-table-read-only-export)
   — Restricted export and public link checks per §6.1.

## 9. Build and push image workflow

The repo is packaged as a Cloudron app via
[`CloudronManifest.json`](../../CloudronManifest.json),
[`Dockerfile`](../../Dockerfile),
[`scripts/start.sh`](../../scripts/start.sh), and
[`scripts/docker-release.sh`](../../scripts/docker-release.sh). The
manifest declares `httpPort 3000`, `healthCheckPath /api/health`,
`memoryLimit 768 MiB`, `minBoxVersion 9.0.0`, and the
`postgresql`, `sendmail`, `localstorage` and `scheduler` addons. The Dockerfile reuses
the base image's `node` user (uid 1000), installs `gosu` for the
privilege drop, and symlinks `.next/cache → /tmp/next-cache` so
Next.js ISR works on Cloudron's read-only rootfs. `start.sh` runs as
root to chown `/app/data` (localstorage mount), then drops to
`node:node`, applies `prisma migrate deploy`, writes the adopted team
Rule, and execs the Next.js standalone server.

For each release follow the [manual build and push procedure](ops-runbook.md#31-build-and-push).
Increase and commit the manifest version **before** building. Verify the
image from the same commit. Use `--image` to select it on Cloudron.

## 10. Staging install + smoke (CR-98)

### First install

1. Confirm the target is new, the deployment is authorized and the
   [backup prerequisites](ops-runbook.md#3-deploy-a-new-version) are met for
   affected existing apps. For an existing staging app, use
   [Update Cloudron](ops-runbook.md#32-update-cloudron) instead. Preserve its
   database, secrets and uploaded files.
2. From the clean checkout and verified image tag in §9, install only at
   the approved staging location.

   ```bash
   cloudron install --location staging.communityrule.info \
     --image "git.medlab.host/communityrule/community-rule:${TAG:?Set the verified release tag}"
   ```

3. Verify the addons, configure the approved settings in §3 and check the
   logs for clean [startup and migrations](ops-runbook.md#33-migrations).
   Do not rotate existing secrets as part of a routine update.
4. Verify the connected health result in §4. Follow the
   [seed procedure](ops-runbook.md#34-seed-data-not-every-deploy) for the
   initial catalog.

### Smoke checklist

Use [staging-smoke.sh](../../scripts/staging-smoke.sh) only on the
authorized target. The script covers part of this checklist. On staging
before relocation, run `./scripts/staging-smoke.sh staging.communityrule.info`.
Leave `EMAIL` unset to skip the mail request. Supplying `OPS_PRUNE_TOKEN`
adds the authenticated counts check. Review skipped checks. Get permission for test writes
and mail, use synthetic data and a controlled inbox, and keep credentials
out of logs. Never run these checks against a restored copy. At cutover,
use the apex directly. Require draft sync and upload checks there even
when optional during initial setup. A missing approval leaves the
corresponding check open.

- [ ] **Health** returns the connected result in §4. HTTP 200 alone is insufficient.
- [ ] **Magic link** arrives at the test inbox with the intended host.
      Opening it asks for confirmation. Confirm and check that
      `GET /api/auth/session` returns the user.
      Check the received message's Authentication-Results for DKIM and
      DMARC passes on the production sender.
- [ ] **Ask an organizer.** With separate mail approval, submit one
      synthetic question and verify receipt in the approved controlled
      inbox. A success screen alone cannot confirm delivery.
- [ ] **Publish** a private test Rule. The owner can open it. A separate
      signed-out browser without a claim cannot read it by ID.
- [ ] **Draft sync (required at cutover).** signed-in Save & Exit persists to Postgres;
      resume works after re-login.
- [ ] **Upload (required at cutover).** with `UPLOAD_ROOT` set, attach a community photo
      in create flow and confirm it renders after publish.
- [ ] **Rule counts** return 401 logged out, or 404 when both access methods
      are disabled. When configured, a named admin or the ops bearer token
      gets 200. Check `/rule-counts` with a named admin login.
- [ ] **Weekly counts** open at `/weekly-counts` with the workshop password
      and show the intended start. Test Rules made after the start stay in
      the totals, so test before the switch and record any approved later tests.
- [ ] **Visit totals** on the same page go up by one for each public page you
      open, and not for a page that shows a Rule.

**If something fails:**

| Symptom | Likely cause | Check |
| ------- | ------------ | ----- |
| Image pull error on install | Missing pull access or wrong tag | Repeat the anonymous pull check in [the runbook](ops-runbook.md#31-build-and-push). |
| Health returns `not_configured` or `error` | Missing configuration or failed database query | Stop and check [health results](ops-runbook.md#health-check). |
| Magic link not sent | Mail addon, `SMTP_FROM`, or SES DNS | Cloudron mail logs; `CLOUDRON_MAIL_SMTP_*`; [ops-runbook §8.1](ops-runbook.md#81-mail-dns-when-ses-is-the-relay) |
| Upload `server_misconfigured` | `UPLOAD_ROOT` unset | Set to `/app/data/uploads` (§3) |
| Container crash on start | Migration failure | App logs around `prisma migrate deploy` |
| No "Recommended" on method cards | `MethodFacet` not seeded | §10 step 4; API should return `matches.score > 0` for some methods when `facet.*` set |
| `seed.bundle.cjs` ENOENT on `/app/data/...` | Old image without `/app/seed-data` | Deploy ≥ 0.1.8; JSON is at `SEED_DATA_DIR=/app/seed-data` |

Record the result and any skipped checks privately. Acceptance of staging
does not authorize a production cutover.

## 11. Rate limiting (single-instance deploys)

See [single-instance limitations](ops-runbook.md#6-single-instance-limitations) before adding instances.

## 12. Related docs

- [Operator runbook](ops-runbook.md) for releases and recovery
- [Prisma migrations](../README.md#prisma-migrations) for schema changes
- [Contributor guide](../../CONTRIBUTING.md) for local setup
