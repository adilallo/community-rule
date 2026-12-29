# Backend deploy — admin handoff + cutover plan

Use §3 for configuration and §10 for the first staging install and smoke
checks. For updates, backup requirements, rollback and recovery, use the
[operator runbook](ops-runbook.md).

> **Historical context and cutover plan.** Sections 1, 5–8 record the
> original assumptions and decisions. Reconfirm app identities, access,
> dates, retention and approvals with MEDLab. These notes do not authorize
> a backup, restore, deployment, export, cutover or configuration change.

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
- **Greenfield Postgres.** No data migration from the LAMP container's
  internal MySQL. Old auth (4-digit OTP in `email_otp`) is replaced
  by hashed magic-link tokens. Old API and `rules` /
  `version_history` tables do not map to anything in the new app.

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
  from address" on, so `SMTP_FROM` of our choice will deliver. The app
  assembles a Nodemailer transport URL from these four vars in
  [`lib/server/env.ts`](../../lib/server/env.ts).
- `CLOUDRON_APP_ORIGIN` — the app's public address, set on every app.
  Emailed links and redirects use it, even when the request came in on
  another domain. API writes from browsers that send no `Sec-Fetch-Site`
  must come from it.

### Manual settings via `cloudron env set --app <id/location>`

- `SESSION_SECRET` — long random (`openssl rand -hex 32`). Required,
  ≥ 16 chars. Rotating it logs everyone out.
- `SMTP_FROM` — use the approved sender for the target app. See
  [mail setup](ops-runbook.md#81-mail-dns-when-ses-is-the-relay).
- `ENABLE_PRIVACY_POLICY=true` — turns on `/privacy` at runtime. Staging
  keeps this on so counsel can read the page. Leave unset in production
  until that review is done (the route 404s and public chrome does not
  link to it). Only this runtime name counts. A build-time
  `NEXT_PUBLIC_ENABLE_PRIVACY_POLICY` value does not turn the page on.
- `ENABLE_TERMS=true`, `ENABLE_KIT=true` — the same for `/terms` and
  `/kit`. **Unset is off. Set both on staging before the first deploy that
  has these switches, or both pages and every link to them disappear
  there.**
- `ENABLE_PRESS=true` — turns on `/press` at runtime. Unset is off. Set it
  on staging for testing the page, at a staging deploy that was approved
  separately. Leave it unset in production until
  `hello@communityrule.info` receives mail, the words of the page are
  approved, and the operator has a clear yes for this setting. See
  [Pages with a switch](ops-runbook.md#71-pages-with-a-switch).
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
- `WEEKLY_COUNTS_START` — optional. When the weekly counts begin (runbook
  §9.1). Set it when the switch to `communityrule.info` is not at midnight
  in Denver on 19 January 2027.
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
  805306368`). The legacy LAMP app ran at 512 MiB; raise further only if
  Next.js standalone OOMs under load.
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

The legacy app is at the apex `communityrule.info` and is still
serving real traffic. Best practice is **side-by-side cutover** — new
app gets validated at a fresh subdomain before any swap touches the
apex.

### Phases

1. **Staging install** — follow §10 for first install and smoke checks.
   For an existing app follow the [update procedure](ops-runbook.md#3-deploy-a-new-version).

2. **Soft launch / acceptance** — share the staging URL with a small
   group, exercise sign-in + publish + draft sync end-to-end. Hold
   here until confident.
3. **Apex cutover at a scheduled low-traffic window** — this is the
   only step with brief downtime (~5–15 min). Sequence:
   1. Take one final manual backup of the legacy LAMP app (Cloudron
      *Backups* tab → *Backup now*).
   2. Export legacy `rules` + `version_history` to the Gitea archive
      per [§6.1](#61-legacy-rules-archive-cr-102).
   3. `cloudron uninstall` the legacy app at `communityrule.info`.
   4. `cloudron configure --location communityrule.info` to move the
      validated staging install to the apex. Do not `cloudron install`
      a fresh production app: beta Rules, owners, invited readers, and
      share settings live in the staging Postgres addon and only arrive
      intact if that app is relocated.
   5. Re-run `prisma migrate deploy`, re-set production env vars if
      not preserved by the move, smoke again.
4. **Decommission** — see [CR-101](https://linear.app/community-rule/issue/CR-101/backend-decommission-legacy-expressmysql-backend).
   Confirm the proposed legacy backup hold with MEDLab and the privacy reviewer.

Cutover checks already on the calendar: 30 Nov (beta gate on staging),
14 Dec (staging check before the holiday freeze), 12 Jan 2027 (cutover
check). The window itself is 19 Jan 2027.

### Why not in-place?

Uninstalling the legacy app and installing the new one at apex
without a staging step means the live site is down for the entire
duration of the first install — and the first install is exactly when
all the env-var / addon / port surprises happen. Side-by-side keeps
those surprises out of view.

## 6. Decisions — status

Product decisions (closed):

1. **Final URL — `communityrule.info` apex.** New app fully replaces
   the legacy site, including the marketing surface. Brief cutover
   downtime (~5–15 min) is accepted.
2. **Legacy `rules` data — not migrated; exported to Gitea.** No data
   moves into the new app's Postgres. Before CR-99 uninstalls the
   legacy MySQL, operators export the `rules` + `version_history`
   tables to a new read-only Gitea repo on `git.medlab.host` (see
   [§6.1](#61-legacy-rules-archive-cr-102)). Tracked in
   [CR-102](https://linear.app/community-rule/issue/CR-102/backend-decide-fate-of-legacy-rules-table-read-only-export).
3. **Beta Rules carry with the staging app.** The 19 Jan 2027 cutover
   relocates the staging Cloudron app and its Postgres addon to the
   apex, so Rules entered during the winter beta keep their owners,
   invited readers, and share settings. Beta communities enter on
   staging from the week of 4 Jan 2027. A fresh production install
   would drop that data.

Infra decision closed:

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

The legacy Express backend stores published rules in bundled MySQL
tables `rules` and `version_history` (soft-delete via a `deleted`
column). These do not map to the new app's Postgres schema and are
**not imported**. Instead, a one-time export preserves the library for
posterity and operator lookup.

**Archive repo:** create
[`CommunityRule/legacy-rules-archive`](https://git.medlab.host/CommunityRule/legacy-rules-archive)
on `git.medlab.host` (same org as the other CommunityRule repos).
Mark the repo **archived** after the cutover push.

**When:** during the [CR-99](https://linear.app/community-rule/issue/CR-99/backend-cloudron-production-install-apex-cutover)
maintenance window — after the final Cloudron backup (§5 phase 3 step
1) and **before** `cloudron uninstall` (step 3).

**Export steps (operator):**

1. From the legacy LAMP container or a restored backup, pull row counts
   for `rules` and `version_history` (include non-deleted vs soft-deleted
   if useful for the README summary).
2. `mysqldump` both tables to SQL files (`rules.sql`,
   `version_history.sql`).
3. Derive human-readable exports (JSON and/or CSV) from the dump for
   anyone browsing the archive without MySQL tooling.
4. Commit artifacts + a `README.md` to the archive repo. The README
   should record:
   - cutover date;
   - row counts and a brief activity summary;
   - a short field glossary (`deleted`, version rows, etc.);
   - a pointer to the new app at `communityrule.info`.
5. Tag the commit (e.g. `legacy-rules-YYYY-MM-DD`) and archive the
   Gitea repo.

**Proposed safety net:** retain the final Cloudron LAMP backup for ≥ 90 days
([CR-101](https://linear.app/community-rule/issue/CR-101/backend-decommission-legacy-communityrule-lamp-app))
for operator recovery if manual lookup from the export is ever needed.

**No app-side surface.** The archive lives in the repo only. It exists
for posterity and operator lookup, not end-user self-service — there is
no footer link, help-page entry, or `/legacy-archive` page in the new
app, and none is required to close
[CR-102](https://linear.app/community-rule/issue/CR-102). Operators
answering a "where did my rule go?" question point at the Gitea repo
directly.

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
- Old code hardcoded `from: 'hello@communityrule.info'` in
  [`controllers/emailController.js`](https://git.medlab.host/CommunityRule/CommunityRuleBackend/raw/branch/master/controllers/emailController.js)
  because Cloudron does not inject a `MAIL_FROM`. New app reads
  `SMTP_FROM` — see §3.
- Old API surface (`/api/send_otp`, `/api/publish_rule`, etc.) and
  schema (`rules` + `version_history` tables, soft-delete via
  `deleted` column) **do not overlap** with the new app. No data
  migration.
- The Flask chatbot at
  [`CommunityRule/CommunityRuleChatBot`](https://git.medlab.host/CommunityRule/CommunityRuleChatBot)
  is currently crash-looping inside the LAMP container and is **not
  being migrated** — confirmed with admin. It dies when the LAMP
  container is uninstalled in [CR-101](https://linear.app/community-rule/issue/CR-101/backend-decommission-legacy-expressmysql-backend).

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
   Side-by-side cutover at scheduled low-traffic window per §5.
   Blocked by CR-98 green. Includes legacy rules export (§6.1) before
   uninstall.
5. [**CR-100**](https://linear.app/community-rule/issue/CR-100/backend-steady-state-operator-runbook)
   — `[Backend] Steady-state operator runbook` (**Done** —
   [`ops-runbook.md`](ops-runbook.md)).
6. [**CR-101**](https://linear.app/community-rule/issue/CR-101/backend-decommission-legacy-communityrule-lamp-app)
   — `[Backend] Decommission legacy CommunityRule LAMP app`.
   Uninstall the entire LAMP slot (marketing + Express backend +
   chatbot in one go); preserve final backup ≥ 90 days. Blocked by
   CR-99 + sign-off window. Priority: Low.
7. [**CR-102**](https://linear.app/community-rule/issue/CR-102/backend-decide-fate-of-legacy-rules-table-read-only-export)
   — `[Backend] Legacy rules archive export`. Decision: export to Gitea
   (§6.1). Execute during the CR-99 maintenance window before
   uninstall. Priority: Low.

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
authorized target. For staging, run `./scripts/staging-smoke.sh staging.communityrule.info`.
Leave `EMAIL` unset to skip the mail request. Supplying `OPS_PRUNE_TOKEN`
adds the authenticated counts check. Review skipped checks. Get permission for test writes
and mail, use synthetic data and a controlled inbox, and keep credentials
out of logs. Never run these checks against a restored copy.

- [ ] **Health** returns the connected result in §4. HTTP 200 alone is insufficient.
- [ ] **Magic link** arrives at the test inbox with the intended host.
      Opening it asks for confirmation. Confirm and check that
      `GET /api/auth/session` returns the user.
- [ ] **Publish** a private test Rule. The owner can open it. A separate
      signed-out browser without a claim cannot read it by ID.
- [ ] **Draft sync (optional):** signed-in Save & Exit persists to Postgres;
      resume works after re-login.
- [ ] **Upload (optional):** with `UPLOAD_ROOT` set, attach a community photo
      in create flow and confirm it renders after publish.
- [ ] **Rule counts** return 401 logged out, or 404 when both access methods
      are disabled. When configured, a named admin or the ops bearer token
      gets 200. Check `/rule-counts` with a named admin login.
- [ ] **Weekly counts** open at `/weekly-counts` with the workshop password
      and show the intended start. Test Rules made after the start stay in
      the totals, so test first or move `WEEKLY_COUNTS_START` past the test.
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
