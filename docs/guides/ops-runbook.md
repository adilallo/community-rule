# Steady-state operator runbook

Day-to-day deploy, rollback, and recovery for CommunityRule on MEDLab
Cloudron. Assumes staging or production is already installed and smoke-tested.

> For the **7 January 2027** move, follow the [cutover checklist](ops-backend-deploy.md#5-cutover-plan-side-by-side-never-in-place)
> in order. Rehearse the export and old links by 5 January. Rehearse
> rollback together before the 6 January 18:00 Mountain decision. If
> readiness fails, hold and reassess for 12 January. Each live step needs
> separate authorization.

## 1. Quick reference

| Item | Value |
| ---- | ----- |
| Cloudron dashboard | `https://my.medlab.host` |
| Cloudron CLI login | `cloudron login my.medlab.host` |
| Staging app | `staging.communityrule.info` |
| Production app | `communityrule.info` (after apex cutover) |
| Container image | `git.medlab.host/communityrule/community-rule:<tag>` |
| Health check | `GET /api/health` → `200 {"ok":true,"database":"connected"}` |
| Manifest version | [`CloudronManifest.json`](../../CloudronManifest.json) `version` field (must increase for each release) |

Confirm the app identity and installed version with MEDLab before replacing
`<app>` in any command. The legacy production app has a separate database and
backup history. Its recovery procedure requires the legacy operator.

### Health check

Read both the HTTP status and the JSON from [GET /api/health](../../app/api/health/route.ts).

| HTTP | Body | Decision |
| --- | --- | --- |
| 200 | `{"ok":true,"database":"connected"}` | Database query succeeded. Continue smoke checks. |
| 200 | `{"ok":true,"database":"not_configured"}` | Stop. The process answers without a configured database. Check the Postgres addon and URL configuration. |
| 503 | `{"ok":false,"database":"error"}` | Stop. The configured database query failed. Check connectivity and database health. |

Only the first result passes. Stop on a missing or unexpected response too.
Connectivity alone cannot verify migrations, restored records or files.

## 2. Prerequisites (one-time per operator)

1. **Cloudron access** — admin login on `my.medlab.host` and a CLI API token
   (*Profile → API Tokens* on the dashboard). Save the token in 1Password.
2. **Cloudron CLI** — logged in:
   ```bash
   cloudron login my.medlab.host
   ```
3. **Docker + buildx** — Docker Desktop or equivalent with `docker buildx`.
4. **Gitea registry auth** — personal access token on `git.medlab.host` with
   `read:package` + `write:package`; then:
   ```bash
   docker login git.medlab.host
   ```
5. **Repo checkout** — clone
   [`CommunityRule/community-rule`](https://git.medlab.host/CommunityRule/community-rule)
   and work from a clean commit that matches the release you intend to ship.

Images are **`linux/amd64` only** (Cloudron host is x86_64). On Apple
Silicon, the release script still builds amd64 via buildx; a bare
`docker pull` without `--platform linux/amd64` failing on arm64 is expected.

## 3. Deploy a new version

**Before each deployment**, obtain separate operator authorization for
any backup, restore, configuration change and deployment. Ask
MEDLab to confirm backup health, the last successful scheduled run, who
follows up on failures, and a fresh successful backup of the affected app at its
current version. Check staging and legacy production separately. A successful
server job alone cannot establish recovery of either app. Review the
[recovery evidence](#5-restore-drill-quarterly) for the target with MEDLab.
**Hold deployment** if any confirmation is missing or recovery is unverified.

For the [address move](ops-backend-deploy.md#cutover-window), keep the
verified staging app, Postgres data and uploads together. A fresh staging
backup immediately before deployment is still required after a successful
drill. The legacy operator must separately verify the final LAMP backup
by isolated restore, then finish the [restricted export and public link checks](ops-backend-deploy.md#61-legacy-rules-archive-cr-102).
Apply the [settings checklist](ops-backend-deploy.md#settings-before-and-after-the-move)
before moving legacy to its spare address, then move staging to the apex.
Recheck settings, migrations, the staging redirect, smoke results and daily
backups before sign-off. Preserve the old app for rollback.

**Before any startup, restart or update**, obtain explicit operator
authorization and verify a current backup of the target app. [Startup](../../scripts/start.sh)
runs the [team Rule writer](../../prisma/seed/teamRule.ts) even when the
full seed is skipped. It looks for the draft and the adopted title and writes
only a Rule that has no account owner, is not being deleted, and is either
`seeded` or without a claim. It overwrites one such Rule, removes its claim and
makes it public, then makes other featured matches of this kind private. It
leaves a match with an owner as it is. If it finds no Rule it may write, it
adds one, so an owned public team Rule is then listed next to a second one.
Older images may write a match with an owner too. Have the operator review
every match, confirm ownership and the intended content and visibility, and
resolve any conflicts before proceeding. Keep deployment on hold if any
of these checks is incomplete.

### 3.1 Build and push

1. Manually increase `version` in [CloudronManifest.json](../../CloudronManifest.json)
   above the installed version for updates. Commit the bump with the release before building.
2. From that clean, reviewed commit, build and push the image with the
   committed version as its tag. The [release script](../../scripts/docker-release.sh)
   defaults to the short Git SHA when `TAG` is omitted. It does not edit the manifest.

   ```bash
   TAG=$(node -p "require('./CloudronManifest.json').version")
   TAG="${TAG:?Missing manifest version}" ./scripts/docker-release.sh
   ```

3. Verify an anonymous pull from a Docker client without registry credentials.
   Record the commit, version, tag and image digest in private release notes.

   ```bash
   docker pull --platform linux/amd64 "git.medlab.host/communityrule/community-rule:$TAG"
   ```

Keep the same checkout and tag for install or update. If the version or image
differs, stop and reconcile the release before proceeding. For the first
install see the [install handoff](ops-backend-deploy.md#9-build-and-push-image-workflow).

### 3.2 Update Cloudron

Confirm the server's time zone and schedule the update soon after the daily
cleanup finishes. Set the [cleanup pause](#91-unused-links-and-sessions)
before updating. Verify the backup immediately before the update.

```bash
cloudron update --app staging.communityrule.info \
  --image "git.medlab.host/communityrule/community-rule:${TAG:?Set the verified release tag}"
```

This example targets staging. Use the production location only after an
authorized cutover. Cloudron starts the new container. Check the logs for
successful startup and the server listening on port 3000.

### 3.3 Migrations

[Startup](../../scripts/start.sh) prepares the writable directories, runs
`prisma migrate deploy`, writes the adopted team Rule and starts Next.js.
If migration fails, stop the rollout. Review the failed migration with the
database operator. Follow the [migration policy](../README.md#prisma-migrations)
for any correction. Rolling back code does not reverse a migration.

#### Once: end every session after `session_invite_rule_ids`

An opened invitation now reaches only its own Rule. Browsers that opened one
before `Session.kind` existed are stored as a normal login and would keep the
whole account for up to 30 days. After the first deploy with the migration
`20261225180000_session_invite_rule_ids`, end every session in that app:

```bash
cloudron exec --app staging.communityrule.info -- node -e '
  const { PrismaClient } = require("@prisma/client");
  new PrismaClient().session.deleteMany().then(({ count }) => console.log("Sessions ended:", count));
'
```

It worked if it prints `Sessions ended:` and a number, `0` included. If it
prints an error instead, run it again. Nothing else depends on this step and
running it twice does no harm, but until it works those older sessions keep the
whole account.

Everyone logs in again, named admins too. Rules, saved drafts, login links and
unopened invitations are untouched. Someone who had already opened an
invitation now logs in with that address to read the Rule.

### 3.4 Seed data (not every deploy)

The [full seed](../../prisma/seed.ts) writes templates and facets and also
runs the team and [pilot Rule writers](../../prisma/seed/pilotRules.ts).
The pilot writer matches title aliases on Rules without an account owner.
It skips a guest Rule that a browser can still claim, but those matches can
include an older guest Rule stored without a claim. It can replace content, feature a
Rule or make other featured matches private. It never writes a Rule that is
being deleted.

**Hold the first seed and every rerun** until the operator explicitly
authorizes that run, verifies a current backup and completes the
[ownership review](#3-deploy-a-new-version) for both team titles and all
pilot aliases. Resolve any ownership, content or visibility conflicts
before proceeding. Missing recommendations alone do not justify a rerun.

After the backup and before the seed, have the operator look for Rules the
pilot writer could mistake for a pilot's. These have no owner (`userId` is
empty), no claim (`claimTokenHash` is empty), are not marked as seeded
(`seeded` is false), are not being deleted (`deletingSince` is empty) and
carry one of the pilots' present or former names:

- Mutual Aid Colorado
- Boulder Food Not Bombs, Food Not Bombs Boulder
- Boulder County Street Medics, Boulder Street Medics

If there is any besides the pilot's own Rule, stop. The seed could write
over it or take it off the public list.

Also record every Rule under these five names, whoever owns it. This query
only reads. It shows yes or no for the owner and the claim, never an email
address or a token hash. Keep the result in private operator records.

The query needs the migration `20261225120000_deleted_rule_copies`, which comes
with this version. Run it after the deploy and before the seed. On an older
version it fails because `deletingSince` does not exist yet.

```bash
cloudron exec --app staging.communityrule.info -- node -e '
  const { PrismaClient } = require("@prisma/client");
  const db = new PrismaClient();
  db.publishedRule
    .findMany({
      where: {
        title: {
          in: [
            "Mutual Aid Colorado",
            "Boulder Food Not Bombs",
            "Food Not Bombs Boulder",
            "Boulder County Street Medics",
            "Boulder Street Medics",
          ],
        },
      },
      orderBy: [{ title: "asc" }, { createdAt: "asc" }],
      select: {
        id: true,
        title: true,
        userId: true,
        claimTokenHash: true,
        deletingSince: true,
        seeded: true,
        visibility: true,
        createdAt: true,
        updatedAt: true,
      },
    })
    .then((rows) =>
      rows.forEach(({ userId, claimTokenHash, deletingSince, ...rule }) =>
        console.log({
          ...rule,
          has_owner: userId !== null,
          has_claim: claimTokenHash !== null,
          is_deleting: deletingSince !== null,
        }),
      ),
    )
    .finally(() => db.$disconnect());'
```

A Rule with `is_deleting` true was deleted by its owner and stays only until
the people they invited have their PDF ([§9.1](#91-unused-links-and-sessions)).
It has no owner and no claim either, and can be `seeded`, but it is not one of
the Rules to look for above and the seed may not write it.

After approval, the staging seed command reads bundled data from `/app/seed-data/`.

```bash
cloudron exec --app staging.communityrule.info -- \
  node prisma/seed.bundle.cjs
```

Afterwards `/api/rules?limit=100` must list each pilot group once. It returns
at most the 100 most recently updated featured Rules, so it cannot prove that
a group has only one.

The check that counts is the database. Run the query above again and compare
it with the first result. The seed prints titles and no ids, so go by these fields:

- Leaving out every Rule with `is_deleting` true, each pilot group has exactly
  one Rule that is `seeded` and `public_and_featured`. It carries the group's
  present name and has no owner and no claim. If the first result had Rules for
  this group that the seed may write (no owner, not being deleted, and either
  seeded or without a claim), its id is one of theirs. Otherwise it is new.
- No other Rule under the group's names is `public_and_featured`.
- Every Rule that had an owner, or had a claim and was not seeded, is
  unchanged, `updatedAt` included.
- Every Rule that had `is_deleting` true still has it, is still `private` and
  has the same `updatedAt`.

People can delete Rules between the two queries. The seed never deletes a Rule
or starts a deletion, so these two differences do not count as a failed check:

- A Rule that was being deleted is gone. Nobody was waiting for its PDF any
  more, so the app or the hourly job removed it.
- A Rule that had an owner is gone, or now has `is_deleting` true. Its owner
  deleted it or their account. It is gone if nobody was waiting for a PDF.
  Otherwise it is `private` without an owner or a claim, and deleting it did
  not change `updatedAt`.

If a group is listed twice or any of these checks fails, stop and ask. Someone
may have claimed the old Rule before the seed ran, so the seed left it alone and
made a new one. Or another featured Rule has the same name and the seed must
not touch it, because it has an owner or a browser can still claim it. Do not
rerun the seed or change a Rule's visibility to make the list look right.

### 3.5 Smoke after deploy

Require the [connected health result](#health-check) before proceeding.
Use the [smoke checklist](ops-backend-deploy.md#smoke-checklist)
for the approved target. Obtain explicit permission for test mail and
writes. Never use the live smoke procedure on a restored copy.

### 3.6 Load the list of places

The place question searches the `Place` table. The data comes from
[GeoNames](https://www.geonames.org/) and is not in the repository, so load it
once per database, and again when you want a newer list. Until then the search
answers 503 and people can keep the place as they typed it.

```bash
cloudron exec --app staging.communityrule.info -- \
  node --max-old-space-size=160 load-places.bundle.cjs
```

It downloads four files from `download.geonames.org` and prints how many places
are new or changed.

- **Memory: check first.** The load needs about 335 MB beside the running site,
  and the app's limit is 768 MB for both. Choose a quiet hour and have the
  operator look at the app's memory graph in Cloudron. With less than 400 MB
  free, do not start: the app could be stopped for lack of memory.
- **Disk.** The list takes about 53 MB in the database after the first load. A
  reload once a year writes the changed rows anew, and Postgres uses the space
  of the old ones again. With every row changed it grew to 137 MB and stayed
  there through further reloads. There is nothing to clean up. A backup grows by
  the list, not by the old rows.

The new list replaces the old one in one step. After any error, a lost
connection or a stop half way, the old list stays in use and you can run it
again. A second run with the same data changes nothing. It never touches Rules
or drafts. A place that a newer list no longer has is not offered any more, but
its row stays for drafts that hold its number.

- **The site cannot be reached.** Download `cities500.zip`,
  `admin1CodesASCII.txt`, `admin2Codes.txt` and `countryInfo.txt` from
  <https://download.geonames.org/export/dump/> elsewhere, copy them to a folder
  under `/tmp` in the container and add `--from /tmp/<folder>`.
- **The new list is much shorter.** The script refuses a list with less than
  80% of the places in use, because a file may be incomplete. Compare the two
  numbers it prints. Add `--allow-smaller` only if the shorter list is right.

### 3.7 Match the places people typed before the list

Rules finished before the list existed hold only typed words, so they count as
"Not on the list". This step gives a Rule its place when exactly one place in
the list fits the words. Load the list first ([3.6](#36-load-the-list-of-places)).

1. **Look first, always.** This changes nothing and prints how many Rules have
   a place, are already matched, fit one place, fit several and fit none. It
   never prints what people typed.

   ```bash
   cloudron exec --app staging.communityrule.info -- \
     node --max-old-space-size=160 match-places.bundle.cjs
   ```

2. **Back up.** Have the operator make a fresh backup of the app and confirm
   that it succeeded.
3. **Write.** Run the same command with `--write` at the end.

Only the matched place is added. The typed words, the finished Rule and its
last-changed date stay as they are. "Boulder" fits several places and is left
alone; "Boulder, CO" fits one. A name without a state or country is matched
only when nothing else in the list begins with it. After an error or a stop half way, run it again: Rules already matched are
skipped. Drafts are not touched.

## 4. Roll back to an earlier image

For a failed cutover, follow the [address rollback](ops-backend-deploy.md#roll-back-the-address-move).
Keep mail, jobs and writes contained on both apps. Use the image steps below
only for a separately approved version change.

**Before rollback**, follow the [pre-start safeguards in §3](#3-deploy-a-new-version).
Obtain operator approval and verify a current backup. For each Rule with
the draft or adopted team title, confirm ownership, guest claims, deletion
status, content and visibility. Check the target image's startup migrations
against the current database. Verify which Rules that image can overwrite
or hide and whether it can create another public team Rule. Stop if schema
compatibility or any of these checks is unresolved.

Older images may ignore `RULE_FOLLOW_UP_ENABLED`. If follow-ups must stay
paused, have the operator verify that outbound mail is blocked or captured
before restarting an image that may ignore the switch.

```bash
cloudron update --app staging.communityrule.info \
  --image git.medlab.host/communityrule/community-rule:<previous-tag>
```

Pick a tag you know was healthy (previous manifest version or git tag recorded
at last good deploy).

**Database implications:**

- Rolling back the **image** does **not** undo migrations already applied.
- If the bad release added a migration, rolling back to an older image may
  leave the DB schema **ahead** of what that code expects — usually safe if
  the migration was additive (new nullable columns, new tables).
- If the bad release broke because of a **destructive or incompatible**
  migration, do **not** reset production. Restore from a Cloudron backup
  (§5) or fix forward with a corrective migration.
- Do not roll back past `20261225120000_deleted_rule_copies` while deleted
  Rules are waiting (§9.1). An older image does not know they are waiting, and
  its daily cleanup deletes them as old guest Rules, before everyone has their
  PDF. Count them first, and roll back only at 0.

**Never** `prisma migrate reset` on staging or production.

## 5. Restore drill (quarterly)

Rehearse quarterly and after backup policy changes. A drill tests a copy.
Restoring over a live app requires a separate incident plan and approval.

### Before any restore or startup

1. Obtain explicit authorization from the operator for this drill. Agree
   on the source app, backup timestamp and version, expected database
   and upload checks, cleanup owner and evidence needed for acceptance.
   Match the image and schema to the backup. Startup can migrate the database
   and write the team Rule.
2. Prepare an isolated destination with its own database and file storage.
   Restrict access to authorized operators. Exclude public routes, shared
   mounts, live credentials and connections to live services.
3. Block outbound traffic to real services. Block mail or route it
   exclusively to an isolated capture sink with forwarding disabled. Disable
   the [scheduled jobs](../../CloudronManifest.json), external triggers and
   retries that could send mail, prune records or cause other side effects.
   Prove the controls with synthetic data before introducing restored data.
4. **Stop if isolation cannot be guaranteed from the first instant of the
   restore.** If the platform can start a container or a job automatically
   before these controls apply, do not restore there. Record the blocker.

### Verify and clean up

- Restore only to the approved destination. Keep the controls in place
  throughout. If they fail, stop the copy and notify the operator.
- Verify the expected app version, schema and [health result](#health-check).
  Compare agreed table counts and relationships with the backup evidence.
  Check that sampled upload records resolve to readable files in the restored
  volume and compare sizes or checksums. Record any missing comparison
  evidence as a blocker. Avoid real sign-ins, email tests and manual jobs.
- On success or failure, stop and remove the scratch app, database, volumes,
  temporary exports and captured messages. Revoke temporary access. Have the
  operator confirm cleanup and that the source app and backup are intact.
- In **private operator records**, log the date, app and version, backup
  date, isolation checks, database and uploaded-file results, cleanup
  confirmation and operator sign-off. Mark the result verified only when
  all checks pass. Otherwise record the blocker, owner and next check.
  Keep private data, settings and logs out of the repository.

## 6. Single-instance limitations

The current Cloudron deploy runs **one container per environment**. Do not
scale to multiple app instances without addressing these per-process limits:

### 6.1 In-memory rate limiter

[`lib/server/rateLimit.ts`](../../lib/server/rateLimit.ts) stores windows in
process memory. Limits apply **per container**, not globally across instances.

| Route / action | Key | Min interval |
| -------------- | --- | ------------ |
| Magic-link request | per email | 60 s |
| Magic-link request, one early resend from Save your progress | per email, own key | 30 s after the last email, once in 15 min |
| Magic-link request | per IP | 40 links a minute and 300 an hour |
| Email change request | per email / IP / user | 60 s |
| Organizer inquiry | per email / IP | 60 s / 20 s |
| Publish with stakeholder invites | per IP | 60 s |
| Stakeholder add / resend | per IP / invite | 60 s |
| File upload | per user, or per IP for a guest | 12 in a minute |
| Place search | per IP | 2,000 an hour, counted in the route itself without times |

Before horizontal scale-out, replace with a shared store (e.g. Redis) or edge
rate limits.

### 6.2 Web vitals storage

Production defaults to **`external`** mode: vitals are structured log lines, not
written to Postgres or local files. Setting `WEB_VITALS_STORAGE=local` uses a
**per-process** file store under `.next/web-vitals` — suitable for dev/admin
only, not multi-instance.

Only the people in `RULE_ADMIN_EMAILS` (§7) can open `/monitor` or read
`GET /api/web-vitals`, after logging in with a login link. Sending numbers
(`POST /api/web-vitals`) needs no login.

## 7. Environment variables (steady-state)

Cloudron **auto-injects** addon vars (`CLOUDRON_POSTGRESQL_URL`,
`CLOUDRON_MAIL_SMTP_*`). Operators set these manually once per app; they
persist across image updates unless changed:

| Variable | Purpose |
| -------- | ------- |
| `SESSION_SECRET` | Session cookie signing (≥ 16 chars). Rotating logs everyone out. |
| `SMTP_FROM` | Approved sender for this app. Set the production value with the page switches before either address moves. Verify sender and authentication after the move (§8.1). |
| `ORGANIZER_INQUIRY_TO` | Monitored inbox for Ask an organizer. Without this the form cannot deliver. Verify receipt of one authorized synthetic question in a controlled inbox during [smoke testing](ops-backend-deploy.md#smoke-checklist). |
| `WORKSHOP_INQUIRY_TO` | Monitored destination for workshop inquiries. Confirm the recipient separately from the organizer inbox. |
| `RULE_FOLLOW_UP_ENABLED` | Only exact lowercase `true` enables 48-hour print mail. New and upgraded installations default to paused. [Check before upgrading or enabling](#91-unused-links-and-sessions). |
| `RULE_FOLLOW_UP_FROM` | Sets From and Reply-To for print follow-ups and replies to workshop forms. It never controls the pause. Unset uses the usual sender without an explicit Reply-To. Set it only once the mailbox exists. |
| `ENABLE_PRIVACY_POLICY` | Controls `/privacy`. Keep unset for cutover. Requires counsel review and approval. |
| `ENABLE_TERMS`, `ENABLE_KIT` | Control `/terms` and `/kit` separately. Keep both unset for cutover. |
| `ENABLE_PRESS` | Controls `/press`. Keep unset for cutover. All three conditions in §7.1 must be met before enabling. |
| `PRIVACY_POLICY_LIVE_DATE`, `TERMS_LIVE_DATE`, `KIT_LIVE_DATE` | The day the page went live, as `YYYY-MM-DD`, for its "Last updated" line. Unset or not a day: no date is shown (§7.1). |
| `NEXT_PUBLIC_ENABLE_BACKEND_SYNC` | `true` in staging/production — Postgres draft persistence. |
| `UPLOAD_ROOT` | `/app/data/uploads` on Cloudron — required for file uploads. |
| `EXPIRED_CLEANUP_PAUSED` | Only exact lowercase `true` pauses the scheduled cleanup. The HTTP route ignores it. [Preview and resume cleanup](#91-unused-links-and-sessions). |
| `OPS_PRUNE_TOKEN` | Bearer token for `POST /api/ops/prune` and `GET /api/ops/rule-counts`. Unset hides prune. Optional for the daily scheduler, which runs prune inside the container without it. |
| `WORKSHOP_INQUIRY_PURGE_TOKEN` | Bearer token for `POST /api/workshop-inquiries/purge`. Unset hides that route. |
| `WORKSHOP_INQUIRY_ADMIN_TOKEN` | Shared password for `/workshop-inquiries`, its CSV export and `/weekly-counts`. Whoever has it can read both. Unset hides them. |
| `WEEKLY_COUNTS_START` | Set the actual switch timestamp with zone, including any delay. Unset or missing a zone falls back to midnight in Denver on 19 January 2027, which is unsuitable for this cutover (§9.1). |
| `RULE_ADMIN_EMAILS` | Named admins. Comma-separated. Can open private Rules, `/rule-counts` and `/monitor` after logging in with a login link; opening an invitation email is not enough. Unset: nobody can open `/monitor`. Every admin read or change of a private Rule is logged. If the log row cannot be written, the admin gets an error and the Rule stays closed and unchanged. |

The image itself sets `MALLOC_ARENA_MAX`, `MALLOC_MMAP_THRESHOLD_` and
`UV_THREADPOOL_SIZE`, which reach the app and the scheduled jobs and keep memory
low: whoever changes them repeats the memory check with the app and a job side
by side, and the page times.

Full detail: [`ops-backend-deploy.md` §3](ops-backend-deploy.md#3-environment-variables).

### 7.1 Pages with a switch

`/privacy`, `/terms`, `/kit` and `/press` are off until their switch is
`true`. Off means a 404 and no link in the footer, the site map, the login
dialogs, the emails or any other page.

Staging settings travel with the app. Inspect all four switches, even if
the pages look hidden. **Before either address moves**, unset all four
and set the approved production `SMTP_FROM` in the same step. Check
the routes and public links before and after the move. A staging review
does not authorize public release. Obtain separate approval for each page.

For `/press`:

- Test locally. Keep the switch unset for cutover.
- **Production:** leave `ENABLE_PRESS` unset until all three are true:
  1. The contact address on the page is confirmed to receive mail.
  2. The words of the page are approved.
  3. The operator has a clear yes for this setting.

To put a page up, set its switch and, except for `/press`, the day together:

```bash
cloudron env set --app <app> ENABLE_TERMS=true TERMS_LIVE_DATE=2027-02-18
```

- The app cannot know the day by itself. A missing or mistyped date shows no
  date instead of a wrong one. When the words change later, set the date to
  that day. `/press` shows no date.
- `/press` stays out of search and `sitemap.xml` while it is on.
- **Square brackets are blanks.** A page that is switched on but still has
  text such as `[day]` stays off, and the log has one line that starts with
  `/terms is switched on (ENABLE_TERMS=true) but still has text in square
  brackets`. The server starts as usual. The Cloudron image is built without
  these settings, so its build does not catch it. A build with the switch set
  fails.

## 8. Troubleshooting

| Symptom | Likely cause | Action |
| ------- | ------------ | ------ |
| Image pull error on update | Private repo, wrong tag, or amd64 manifest missing | Confirm repo is public; verify pull with `--platform linux/amd64` (§3.1) |
| Health returns `not_configured` or `error` | Missing configuration or failed query | Stop and use the [health check](#health-check). |
| Container crash on start | Migration failure | App logs around `prisma migrate deploy`; fix forward with new migration |
| Log line “People wait for the PDF of a deleted Rule” | Mail is down or refused, or a PDF cannot be made | Look up its `kinds` in §9.1. Most end by themselves. |
| Magic link not sent | Mail addon, `SMTP_FROM`, or SES DNS | Cloudron mail logs (`CLOUDRON_MAIL_SMTP_*`); inbox/spam; SPF/DKIM for SES (§8.1) |
| Upload `server_misconfigured` | `UPLOAD_ROOT` unset | `cloudron env set --app <app> UPLOAD_ROOT=/app/data/uploads` |
| `/api/ops/rule-counts` is 404 | Neither `RULE_ADMIN_EMAILS` nor `OPS_PRUNE_TOKEN` is set | Set at least one. Strangers then get 401; a named admin or the bearer token gets 200. |
| Visit totals stay at zero | The browser asks not to be tracked, or the count fails | Try a browser without that setting, then look in the log for the scopes `visits` and `visits.post` (§9.3) |
| `/privacy`, `/terms`, `/kit` or `/press` is 404 | Its switch is not `true`, or its text still has square brackets | Check the setting, then the log (§7.1) |
| No “Recommended” on method cards | Facet data may be missing | Check the catalog and follow the [seed safeguards](#34-seed-data-not-every-deploy). |
| Rate limit too aggressive after deploy | Expected per §6.1 | Single instance only; limits reset on container restart |

App logs: Cloudron dashboard → *Logs* tab, or `cloudron logs --app <app> -f`.

### 8.1 Mail DNS when SES is the relay

`communityrule.info` outbound mail is **Amazon SES SMTP** (`email-smtp.us-east-2.amazonaws.com:587`), not Cloudron's own MTA. Cloudron Mail → domain status therefore **skips SPF and DKIM** ("configure the relay provider") and only checks MX, DMARC (`v=DMARC1; p=reject; pct=100`), and that the SES connection works.

Check the visible sender against the relay's authentication results.

**Only for separately authorized mail setup or troubleshooting:**

1. In **AWS SES** (us-east-2), open the verified identity for `communityrule.info` (create one if missing). Copy the **DKIM CNAME** records SES shows (three `*._domainkey.communityrule.info` names).
2. In **Cloudron** → *Domains* → `communityrule.info` → DNS, add those CNAMEs. Cloudron's Namecheap provider publishes them to the registrar. Confirm with `dig +short CNAME <selector>._domainkey.communityrule.info`.
3. Optional but recommended for SPF alignment: add `include:amazonses.com` to the existing TXT SPF, e.g. `v=spf1 include:amazonses.com a:my.medlab.host ~all`. Do not remove `a:my.medlab.host` until you know nothing still sends directly from the box.
4. Leave DMARC at `p=reject` once DKIM verifies in SES; if a provider still quarantines after DKIM is live, inspect that provider's headers before relaxing DMARC.
5. For an authorized delivery comparison, use controlled Gmail and
   non-Gmail inboxes. Check spam as well as the inbox.

Confirm the exact sender and relay permission with the operator. The app
falls back to `CLOUDRON_MAIL_FROM` if `SMTP_FROM` is unset. Verify the
configured value and the received From address instead of relying on that
fallback. With separate mail authorization, check DKIM and DMARC in the
Authentication-Results header of a magic link received at a controlled inbox.

## 9. Retention (logs, backups, unused links)

Periods the privacy policy states. Source of truth:
[`docs/privacy-policy-facts.md`](../privacy-policy-facts.md) and
[`lib/privacyRetention.ts`](../../lib/privacyRetention.ts).

### 9.1 Unused links and sessions

[`CloudronManifest.json`](../../CloudronManifest.json) registers a
**scheduler** task `prune-expired` daily at **07:20 in the server's time zone**.
Confirm that zone and the next run time with the operator. The job runs
`node /app/prune-expired.bundle.cjs` (the production bundle of
[`scripts/prune-sessions.ts`](../../scripts/prune-sessions.ts)) and
deletes expired sessions, unused login / save-progress / email-change
tokens and the drafts they carry, workshop inquiries older than 12
months, and PDFs of deleted Rules once the link in their last email has
ended. It leaves invitation token hashes in place: an expired link cannot be used
to join, and that hash is how the person requests a new link. When a Rule
is deleted, the hash and the date stay for 30 days, so that an old invitation
can say the Rule was deleted. After that the job deletes the hash, also of
people who still wait for their PDF. They stay on the list and still get it.

It also deletes unclaimed guest Rules after 30 days, excluding seeded and
featured Rules. It removes uploads that nothing uses after one day and
replaced logos after 30 days. The file goes first, then its record.
When a file cannot be deleted, the job logs `failed to unlink file` with
its id, keeps the record and tries again in the next run. The exit code
stays 0.
The same goes for a file that fails when somebody deletes their Rule or
account: its record stays without owner and Rule until the job succeeds.

It needs `UPLOAD_ROOT` for that, and the folder it names. If one of them is
missing, the job still deletes everything in the first paragraph, then stops
with exit code 1 and keeps the guest Rules and uploads. The route below also
retries the workshop mail, then answers `500`. Both log a line that names
`UPLOAD_ROOT`. Fix it and run the job again. On a new server the first
upload creates the folder, so the job reports this until then.

**Hold and preview the first cleanup.** Follow the
[cleanup review](ops-backend-deploy.md#before-the-first-daily-cleanup).
All five steps use live commands. Confirm authorization and set `APP` to
the verified app ID. Setting and removing the pause each need separate
approval, a current backup and [pre-start checks](#3-deploy-a-new-version).
Expect a restart with each change and have the operator confirm what happens.

The pause is off by default. Older images ignore it. **Do not call
`POST /api/ops/prune` during the hold.** That route bypasses the pause.

1. **Before updating**, set the pause soon after a completed daily run.
   Only the exact lowercase value `true` pauses the job.

   ```sh
   cloudron env set --app "${APP:?Set the verified app ID}" EXPIRED_CLEANUP_PAUSED=true
   ```

2. **After updating**, confirm the running image supports the pause and
   `--list`. Check the setting on that app. Require `true` and confirm
   the scheduler inherits it. Otherwise use the fallback below.

   ```sh
   cloudron exec --app "${APP:?Set the verified app ID}" -- \
     node -p 'process.env.EXPIRED_CLEANUP_PAUSED === "true"'
   ```

3. **Preview before the next run** at 07:20 in the server's time zone.
   This lists what would be deleted now and deletes nothing.

   ```sh
   cloudron exec --app "${APP:?Set the verified app ID}" -- \
     gosu node:node node /app/prune-expired.bundle.cjs --list
   ```

   Check the upload mount and review the counts and list privately with
   the operator. Verify that featured and seeded Rules, including the
   team and pilot Rules, are excluded. If the upload folder is missing,
   the preview reports an error and lists no Rules or files. Cleanup
   would keep them too. On any error or unexpected result,
   keep the pause, escalate the delay and repeat the preview after fixing
   the problem.

4. **Verify the pause. Without it this command deletes data.** Repeat
   step 2 immediately before proceeding. Run the following only if it
   printed `true` on the same updated app.

   ```sh
   cloudron exec --app "${APP:?Set the verified app ID}" -- \
     gosu node:node node /app/prune-expired.bundle.cjs
   ```

   Expect `EXPIRED_CLEANUP_PAUSED is true, so nothing was deleted.`
   If the message is missing, stop and check the effects with the operator.

5. **After the operator accepts the preview**, obtain separate approval
   to **remove the pause**. Timely cleanup is a privacy commitment.

   ```sh
   cloudron env unset --app "${APP:?Set the verified app ID}" EXPIRED_CLEANUP_PAUSED
   ```

   Verify the setting is absent and the next scheduled cleanup succeeds.

**Fallback if the pause cannot be verified.** Agree on downtime and
obtain authorization in advance. Otherwise postpone the update. Before
the next run, use **Stop app** on the verified app in Cloudron and confirm
it is stopped. [Cloudron stops scheduled jobs with the app](https://docs.cloudron.io/apps/#cron).
This takes the site offline and interrupts the hourly job too. Keep the
app stopped through the scheduled time. Require separate restart approval
and pre-start checks, then verify the pause and repeat the preview before
resuming cleanup. If a job already started, check its effects with the
operator before proceeding.

**Manual runs can delete data.** They require separate authorization.
Never use the HTTP route to check the pause.

```bash
# inside the container (no token)
cloudron exec --app staging.communityrule.info -- \
  node /app/prune-expired.bundle.cjs

# from outside, if OPS_PRUNE_TOKEN is set
curl -sS -X POST \
  -H "Authorization: Bearer $OPS_PRUNE_TOKEN" \
  https://staging.communityrule.info/api/ops/prune
```

Local:

```bash
node --env-file=.env --import tsx scripts/prune-sessions.ts
```

`.env` needs `UPLOAD_ROOT` here too, and the folder must exist.

To list the files in the upload folder that have no record in the database:

```bash
cloudron exec --app staging.communityrule.info -- \
  node /app/list-files-without-record.bundle.cjs
```

It prints id, size and date of each file, then how many there are. It leaves
out files less than an hour old, because an upload writes its file before its
record. It deletes nothing. Before anyone deletes a file from this list,
somebody reads it and takes a backup.

If the scheduled job is missing after an update, stop and have the
operator check the installed manifest and scheduler before proceeding.
Avoid scheduling a second copy of the job.

**48-hour print mail** defaults to paused on every installation, including
after an upgrade. Only the exact lowercase string `true` enables it.
`follow-up-mail` remains scheduled for 15 minutes past every hour. With any
other value or no setting, the print job returns before reading or claiming Rules.
The switch leaves workshop replies and all other mail alone. Keep the
scheduler running for independent work during normal operation. During
a restore or cutover, follow the separate isolation requirements.

**Before upgrading**, verify the target image and inspect the scheduler's
runtime setting without running the job. Check what the new image will
inherit too. An existing `true` can resume the entire backlog on the first
run without further review. If it is present, hold the upgrade until the
checks below are complete or the operator has separately authorized and
verified a pause. Older images can ignore the switch (§4).

Check the app without printing its environment, then confirm the scheduler
inherits the same value. The app result alone cannot verify a separate job.

```sh
cloudron exec --app "${APP:?Set the verified app ID}" -- \
  node -p 'process.env.RULE_FOLLOW_UP_ENABLED === "true"'
```

**Before enabling**, review the pending volume in an authorized read-only
PostgreSQL session. Count each eligible Rule once, even if several have the
same owner. The address and age subsets can overlap. The last column counts
additional Rules that would become due within an hour if nothing changes.

```sql
WITH candidates AS (
  SELECT (CURRENT_TIMESTAMP(3) AT TIME ZONE 'UTC') - r."createdAt" AS age,
         u.email LIKE '%@%' AS has_address
  FROM "PublishedRule" r
  LEFT JOIN "User" u ON u.id = r."userId"
  WHERE r."followUpEmailSentAt" IS NULL
    AND r."userId" IS NOT NULL
    AND NOT r."uneditedCopy"
    AND r."createdAt" <= (CURRENT_TIMESTAMP(3) AT TIME ZONE 'UTC') - interval '47 hours'
)
SELECT count(*) FILTER (WHERE age >= interval '48 hours') AS eligible_rules,
       count(*) FILTER (WHERE age >= interval '48 hours' AND has_address) AS with_owner_address,
       count(*) FILTER (WHERE age > interval '72 hours') AS over_72_hours,
       count(*) FILTER (WHERE age < interval '48 hours') AS due_next_hour
FROM candidates;
```

The job rechecks each Rule and requires an owner address containing `@`.
These counts cannot guarantee delivery. Guest Rules wait for an owner and
unedited copies wait for an edit. Unsent Rules remain eligible even after
weeks of downtime. The original migration marked Rules more than seven days
old at that time. There is no rolling cutoff. Mail after 72 hours omits the
two-day wording.

**Check capacity on the actual host** before enabling. Each run loads the
IDs and last-change times of all eligible Rules at once, then sends serially
without a batch cap. Claims protect individual Rules. The app has no lock
around an entire print run. Plan for possible overlap between hourly runs,
repeated scans and competing claims. The daily prune is scheduled for
07:20 in the server's time zone, five minutes after the 07:15 run.

Have the operator check queue growth, SMTP rate and volume limits, database
connections and load, CPU and peak memory for the web app and workers. The
manifest declares 768 MiB. Actual headroom is unknown. Verify that existing
resources can handle concurrent web traffic and jobs. Estimate the duration
of the whole hourly task under web load, including any other work in it.
Require a safe margin under the scheduler's time limit. A long print run
could delay the task’s other work.
Never enable mail as a probe.

Keep follow-ups paused until the operator confirms the whole backlog fits,
checks recovery after an outage and signs off. If backlog or capacity is
uncertain, require a separately reviewed plan with limits on volume,
runtime and resource use before proceeding. This guidance authorizes no
settings change, backlog delivery or deletion, deployment or cutover.

Each eligible Rule is due a print follow-up at 48 hours. The current owner
gets PDF and RULE.md links. The job marks the Rule before sending and tries
to clear the mark on failure. A mark alone does not prove delivery. A Rule
saved during the run waits for the next one. The mail leads with inviting
members when nobody was invited, and with the PDF otherwise.

Before that mail, the same run finishes deleted Rules, whatever
`RULE_FOLLOW_UP_ENABLED` says. When someone deletes a
finished Rule, or their account, everyone they invited first gets an email with
a PDF of it. Each person can read the Rule until the mail server has accepted
their email, and the Rule itself is deleted after the last one. Its owner
already sees it as deleted. This normally takes seconds and does not wait for
the job. After an account is deleted the app makes up to 3 of its PDFs, and the
job makes the rest. The hourly job makes PDFs in a process of their own, as the
app does.

The list is read again right before each email, so someone who changed their
account's address gets it at the new one, at the next run at the latest, and
someone who deleted their account gets none. If the address changes while that
very email is being sent, the old mailbox gets the PDF and the new one does too.

The link in each email ends 30 days after that email. The stored PDF stays
until the last of these links has ended and nobody waits any more, and goes
with the next daily run.

Only one run goes on at a time, in the app or in the job. A run that is killed
blocks the next one for up to 15 minutes. The app and the job together send at
most **200 of these emails an hour**, because login emails use the same mail
server. One run of the job makes at most 50 PDFs and starts nothing new after
12 minutes. What is left waits for the next run. If your mail server allows
fewer emails, lower `DELETED_RULE_MAILS_PER_HOUR` in
[`lib/server/deletedRuleSender.ts`](../../lib/server/deletedRuleSender.ts).
Before its first email a run connects to the mail server and logs in. If that
fails, it mails nobody and counts no try, but still makes the PDFs. A run with
nobody to mail does not connect. If the connection drops before the mail server
accepts an email, the run tries to reconnect once and resend that email. If it
cannot reconnect or loses the connection again during the same run, it sends no
more PDF emails until the next run.

While anyone waits, each run logs one line, “People wait for the PDF of a
deleted Rule”. It says how many Rules and people wait, since when the oldest
one does, and the same for each kind, with Rule ids and never an address or a
name. The line is an error, and the job ends with exit code 1, when a run found
mail down, three Rules in a row failed, a PDF failed twice, or somebody has
waited longer than a day for another reason than a refused address. The line and
the exit code are set before the print follow-up starts.

| Kind | What it means | What to do |
| ---- | ------------- | ---------- |
| `notTriedYet` | Their turn has not come, or mail is down | If `stopped` is `mailDown`, fix mail (§8). The next run goes on by itself, with no last date. |
| `refused` | The mail server says the address does not exist | Nothing. It is tried less and less often, down to once a day. After 30 days of refusals of the same address that person loses access without a copy, and the line lists the Rule in `gaveUpRuleIds`. |
| `mailFailing` | The mail server does not take this one email | Look for the Rule id in the log, where the server's answer code is. 552 means the email is larger than the server allows: raise its limit. Tried again once a day, with no last date. |
| `unanswered` | The connection broke after the email was handed over, so it may have arrived | If it keeps coming back, look at the connection to the mail server. Tried again after 1, 2, 4 and then every 7 days, so somebody may get the email twice. |
| `pdfFailing` | The PDF cannot be made | Needs a developer: the log has the error next to the Rule id. The invited people can still read the Rule. Tried again once a day, with no last date. |

Do not go back to an older version of the app while Rules wait. It does not know
that they are deleted.

To count them without sending anything:

```bash
cloudron exec --app staging.communityrule.info -- node -e '
  const { PrismaClient } = require("@prisma/client");
  const db = new PrismaClient();
  db.publishedRule
    .count({ where: { deletingSince: { not: null } } })
    .then((n) => console.log("Rules waiting:", n))
    .finally(() => db.$disconnect());'
```

Manual run:

Both `/app/follow-up-mail.bundle.cjs` and the local
[`scripts/send-rule-follow-up.ts`](../../scripts/send-rule-follow-up.ts)
can send mail. Use the read-only checks above for status and volume.
Obtain separate authorization before running either.

Named admins can read finished-Rule counts (folded under five) at
`/rule-counts`, or `GET /api/ops/rule-counts` with the same session or
`Authorization: Bearer $OPS_PRUNE_TOKEN`. Places count by their number in the
list. All places written in someone's own words count together as "Not on the
list".

The team can read four totals a week at `/weekly-counts`, with the
workshop password: Rules started, save links sent, Rules finished and, of
those, Rules with a first invitation sent within seven days. Weeks begin on
Monday in Denver. The `WeeklyCount` table holds only the numbers, so nothing
in it can be corrected or traced back later:

- Test Rules made after the start stay in the totals. Test before the switch
  where possible. Record any later test activity. Keep `WEEKLY_COUNTS_START`
  aligned with the actual switch time.
- A total never holds up or undoes what it counts. A log line with the scope
  `weeklyCounts` means one event is missing from the total it names.
- A log line with the scope `createFlow.started` means more than 200 Rules
  were started in an hour, or someone is sending false ones. The rest of that
  hour is not counted.

### 9.2 Logs

App logs (stdout) and Cloudron request logs are deleted after **14
days**. That is the platform default and the shortest period Cloudron
allows.

Page timing logs (`POST /api/web-vitals` in `external` mode) record
origin + path only. Query strings are stripped before the line is
written, so invitation and login tokens never land in app logs.

Cloudron's reverse-proxy request logs still include the query string.
They follow the same 14-day window. Do not export those logs off the
host for longer than 14 days.

Sign-in mail failures log a request id, not the email address.

### 9.3 Visit totals

The app counts visits itself and keeps only totals. The team reads them at
`/weekly-counts`, below the four weekly totals, one week at a time:

- **Pages, by day.** Public pages count under their address. Other pages count
  under their kind, such as `/create/`, or as `/other/`. Pages that show a Rule
  (`/r/`, `/rules/`, `/invite/`) are not counted. A new page is counted as
  `/other/` until it is added to `publicPagePaths()` in `lib/publicPages.ts`.
- **Outside sites, by week.** Only the site's name. After 100 different names
  in a week, new names count as "Other".

Days and weeks are in Denver time. Visits count from the first deploy, also on
staging, so staging's totals move with its database to `communityrule.info`.
Browsers that ask not to be tracked send nothing. Robots that open pages like a
browser do count.

- A log line with the scope `visits` means one visit is missing from the total
  it names.
- A log line with the scope `visits.post` means 20,000 visits were counted in
  an hour. The rest of that hour is not counted. One network can add 1,000 an
  hour, and beyond that is not counted either.

**Umami is no longer used.** The app loads nothing from
`analytics.communityrule.info` any more. For the operator:

1. After the deploy, open a few public pages and check that their totals go up
   at `/weekly-counts`.
2. Remove the two old settings. They do nothing now:

   ```bash
   cloudron env unset --app staging.communityrule.info \
     NEXT_PUBLIC_UMAMI_SRC NEXT_PUBLIC_UMAMI_WEBSITE_ID
   ```

3. Leave the Umami app and its data as they are. It holds one row for every
   page view, so what happens to it is a separate decision: ask Dan before
   turning it off or deleting anything.

### 9.4 Backups

The [privacy draft](../privacy-policy-facts.md) describes a target of
`30 daily` and mentions separate pre-update snapshots. Ask MEDLab to verify
actual retention for each app and snapshot type. Record the observed settings
privately with the date, and refer discrepancies for privacy review. A
retention target cannot establish that a backup succeeded or is recoverable.
Before either address moves, have MEDLab verify a protected copy of the
final legacy backup for at least 90 days, separate from routine retention.
Record the storage location, retention deadline and isolated restore result
privately. Hold the move if any confirmation is missing.

## 10. Related docs

- [`../privacy-policy-facts.md`](../privacy-policy-facts.md) — periods
  and hosting facts for the privacy policy.
- [`ops-backend-deploy.md`](ops-backend-deploy.md) — first install, cutover
  plan and legacy rules archive.
- [Prisma migrations](../README.md#prisma-migrations) — contributor policy.
- [API reference](../api.md) — access and response types.
- [`../../CONTRIBUTING.md`](../../CONTRIBUTING.md) — local dev setup.
