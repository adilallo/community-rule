# Testing guide

This is the **why** of testing in CommunityRule. For file layout, helper
APIs, and required imports see `.cursor/rules/testing.mdc`.

## Running tests

```bash
npx tsc --noEmit
npm run knip            # unused files / exports (see knip.json; local only)
npm test
npx next build
npm run e2e                          # when routes, auth, or critical flows change
npm run storybook:build              # when stories/ change
npm run test:component               # components only, faster inner loop
npm run visual:test                  # compare UI changes with approved images
```

### Pre-release checks

After [installing dependencies](../CONTRIBUTING.md#install-and-run), start
local Docker with a Unix socket and run this command in Bash. You can leave
your development database running. No app server, seed or `.env` is needed.

```bash
npm run test:pre-release
```

Docker uses `postgres:16-alpine` and downloads it on first use if missing.
The script creates a uniquely named container and database, publishes Postgres
on a free port on `127.0.0.1`, applies all committed migrations and runs
`SELECT 1`. It supplies its own database URLs and disables SMTP. Tests use
synthetic records and mock mail delivery.

Vitest runs one file at a time, including every `tests/unit/*Database.test.ts`
file, alongside session, Rule access, upload, security header, cross-site
request and retention checks. Read the per-file passed, failed and skipped
counts. A missing or empty suite, a skipped test, a failure or an unhandled
error fails the command. On exit, including after an error or Ctrl+C, the
script removes its own container and anonymous volume by container ID.
A name collision stops setup without removing the existing container.

For `prisma/` changes, run `npm run migrate:smoke` for just the migration
and connection check. Use a new migration to correct a migration already
applied to a shared database. See the [migration guide](README.md#prisma-migrations).

### Database test safety

For the fast unit run, leave `TEST_DATABASE_URL` unset. `npm test` then
skips the Postgres suites. **Never point these tests at a development or
shared database.** Use the pre-release command to give them a fresh one.

- `ruleAccessDatabase` checks that paired writes roll back together.
  `draftCleanupDatabase` checks which saved draft and uploads survive
  finishing a Rule. Both install temporary triggers.
- `draftReplaceDatabase` checks concurrent saves from two devices and
  rejects permission to replace a draft that has since changed.
- `emailedLinksDatabase` checks login and email-change links. A failed save
  must leave the link usable, and two requests cannot both spend it.
  Deleting an account deletes its unused login links.
- `invitationDatabase` counts stored invitations against daily limits.
  `ruleFollowUpDatabase` checks which due messages a worker claims.
  `ruleCountsDatabase` checks which finished Rules count toward launch totals.
- `weeklyCountsDatabase` checks that Postgres picks the week and that counts
  arriving at once all add up. It deletes rows for weeks from 2030 on.
  `visitCountsDatabase` checks the visit totals. It empties both the
  `PageVisitCount` and `OutsideSiteCount` tables. Both tests require a
  loopback host, an explicit port and a matching database name, and refuse
  port 5432.
- `inviteSessionDatabase` calls every route under `app/api` with an opened
  invitation and expects a signed-out visitor's answer everywhere except for
  the invited Rule.
- `invitationAccountDatabase` checks that invitations match by their account,
  also when two changes arrive at once.
- `loginLinkUploadsDatabase` checks who can open a guest's logo once a login
  link carries their draft. It runs the daily cleanup on the whole database.
- `guestFinishDatabase` checks that a guest's Finish sent twice leaves one
  Rule with the newest answers, also when an older press arrives last. Presses
  at the same time wait for each other on a database lock.
- `guestRulesOfTwoSourcesDatabase` checks which finished Rules a login is
  offered, and that only the Rules the page showed reach the account it shows.
- `accountRoomDatabase` checks that uploads arriving at once cannot take an
  account past its limit, that an account over it keeps its files, and that
  neither another account nor the daily cleanup holds an upload up.
  It needs a loopback host, an explicit port and a matching database name.
- `uploadCleanupDatabase` checks that the daily cleanup keeps a logo or a
  guest Rule that is saved or claimed while it runs. It also bundles
  `scripts/prune-sessions.ts` and runs it with a temporary upload folder,
  without one, with a file that cannot be deleted, and paused. It compares
  what `--list` prints with what the next run deletes.
  It deletes a Rule and an account with such a file, and runs
  `scripts/list-files-without-record.ts`.
  It needs a loopback host, an explicit port and a matching database name.
- `tests/unit/seedPilotRulesDatabase.test.ts` and
  `tests/unit/seedTeamRuleDatabase.test.ts` rewrite and delete Rules with
  a pilot’s name or the team Rule’s name. Each uses two connections to
  verify that the seed leaves a Rule alone if someone claims or deletes it
  between the read and the write.
- `storedWordsDatabase` saves, copies and exports a Rule people agreed to.
  It checks that an older Rule keeps its printed words and its date.
- `ruleDeletionDatabase` checks that nobody who was invited loses access
  before their PDF is mailed, also when mail is down or the server stops
  halfway.
- `onePdfAtATimeDatabase` runs processes that make a PDF at the same time and
  stops one of them. It ends one database connection of its own and changes no
  rows. It requires a loopback host, an explicit port and a matching database
  name, and refuses port 5432.
- `deletedRuleSenderDatabase` checks which of those PDFs go out first, how many
  an hour, and that two runs never mail at the same time. `followUpJobDatabase`
  builds the hourly job with the command in the Dockerfile and runs it against
  a mail server inside the test. Both empty the `DeletedRuleCopy` and `JobLease`
  tables and delete every Rule that is being deleted. Both require a loopback
  host, an explicit port and a matching database name, and refuse port 5432.
- `placesDatabase` checks that a load that fails leaves the old place list
  in use. It empties the `Place` table and matches the typed place of every
  Rule. It requires a loopback host, an explicit port and a matching
  database name, and refuses port 5432.
- `archivedRulesDatabase` checks that an import leaves out a Rule that was
  taken down. It empties the `ArchivedRule` table. It requires a loopback
  host, an explicit port and a matching database name, and
  refuses port 5432.

### Local browser tests

Install the browsers with `npx playwright install` and make sure `openssl`
is on your path. Use a clean local checkout with no private dotenv files.
Leave `CI`, `BASE_URL` and `E2E_SERVER_LOG` unset for a managed run.

```bash
npm run e2e -- --workers=2
```

Playwright builds once, copies `public` and `.next/static` into the standalone
build and waits for `/site-map` over HTTPS on loopback port 3619. Set
`E2E_PORT` to a free local port if needed. Chromium, Firefox, WebKit and
mobile share one server. Only the managed run accepts its temporary
certificate. The production security headers stay in place, including the
instruction to upgrade HTTP requests to HTTPS.

`npm run e2e:serve` runs the same tests. You can leave the preview server
stopped. Keep `start:e2e` for the separate Lighthouse performance checks.

Press and Kit default to off. Use the exact values `true` or `false` for
each run. Playwright sets `ENABLE_PRESS` and `ENABLE_KIT` on its own server.
It disables database access, SMTP and analytics and keeps the Privacy and
Terms pages off. Managed workers clear the database, session secret and
login log settings, so the sign-in and opened-invitation fixtures stay off.

```bash
E2E_PRESS=false E2E_KIT=false npm run e2e -- --workers=2 tests/e2e/site-map.spec.ts
E2E_PRESS=true E2E_KIT=true npm run e2e -- --workers=2 tests/e2e/site-map.spec.ts tests/e2e/section-menu.spec.ts
```

Both runs check the response, security header, stylesheet and public banner.
The first checks for no Press link and a 404 at `/press`. The second checks
for a 200 and follows the link to the Press heading. Check the skipped count
in the section menu tests because they skip pages that return a 404.

To use a server you already started, set `BASE_URL` to its local origin.
This bypasses the build and server setup. Use a trusted HTTPS certificate
for all four projects and set `E2E_PRESS` to match the server’s setting.
CI also expects an existing server and defaults to HTTP on loopback port
3010 when `BASE_URL` is absent. Never use a live or shared site.

### Visual comparisons and updates

`npm run visual:test` compares all four local projects.
`npm run seed-snapshots:local` compares Chromium only. For the Linux
comparison, run `npm run seed-snapshots` with Docker on a local Unix socket.
Comparisons report missing or changed images without writing references.

For a seeded Home comparison, use the Linux command. It copies tracked
source files into a disposable Playwright container. Stage new source files
first. The image version comes from the lockfile. The runner installs the
pinned Node and npm versions and runs `npm ci --engine-strict` in isolation.
To limit parallelism, use `SNAPSHOT_WORKERS=2 npm run seed-snapshots`.

The runner shares a loopback interface with a fresh `postgres:16-alpine`
container. It mounts no checkout and publishes no ports. It checks the
database before migration, checks seed writes on their own connections
and requires 13 templates and four Rules. The build and HTTPS server use
that database. After the build the runner disconnects the external network
and verifies 13 distinct templates through the running server before
taking screenshots. Installation, build, comparison and cleanup failures
return a nonzero status. Both containers and the database volume are
removed on exit, including after Ctrl+C.

Only after visual review, select one existing, unchanged reference by filename
from `tests/e2e/visual-regression.spec.ts-snapshots/`. For example, to replace
the Chromium homepage viewport image, run

```bash
npm run visual:update -- homepage-viewport-chromium.png
```

This runs just the matching Linux test and replaces that one file after
success and container cleanup. Inspect the image and Git diff before committing.
Do not regenerate all images to clear a failure.

The stored images show the site with Press, the kit, the privacy policy and
the terms all off, which is how the test server starts.

Linux and macOS share every image except the article's. macOS draws and
measures text slightly differently, which adds up over that long page, so
macOS has its own `blog-post-mac-*.png`. The command above refuses these. To
replace one, run on a Mac, for example,

```bash
npx playwright test tests/e2e/visual-regression.spec.ts --project=chromium --grep="blog post page$" --update-snapshots=all
```

Then look at the whole image, compare it with the Linux one for the same
browser, and check that Git lists no other changed image.

### Browser sign-in fixtures

**Save your progress to Profile** (`tests/e2e/save-progress-to-profile.spec.ts`),
**Send invitations with a login** (`tests/e2e/invite-login.spec.ts`),
**Coming back to a changed Rule** (`tests/e2e/reopen-edited-rule.spec.ts`),
**A draft for each account** (`tests/e2e/draft-of-each-account.spec.ts`) and
**Words of a saved draft** (`tests/e2e/words-of-a-saved-draft.spec.ts`): the
login-link cases need a separate local server with a throwaway database
and no `CLOUDRON_MAIL_SMTP_SERVER`. Without `E2E_SERVER_LOG` those cases
are skipped and the remaining tests can use the managed server.

Use a clean checkout without private dotenv files. Prepare a disposable
loopback database with the [migrations and seed](../CONTRIBUTING.md#install-and-run).
Verify the database name and mapped port (never 5432). Set `FIXTURE_DB`
privately in each terminal to that same database’s connection string. Use synthetic data.
The waiting-logo case and **A guest's logo on the save link**
(`tests/e2e/save-link-logo.spec.ts`) need a disposable `UPLOAD_ROOT` on
this server. Both use the same private server log through `E2E_SERVER_LOG`.

Turn off shell tracing in both terminals before handling fixture settings.
In the first terminal, choose a free port and start the server. The command
prints only the private directory path. Keep the log private because it
contains one-time login links.

```bash
fixture=$(mktemp -d) || exit 1
mkdir "$fixture/uploads" || exit 1
(umask 077 && openssl rand -hex 32 >"$fixture/session-secret") || exit 1
printf '%s\n' "$fixture"
CLOUDRON_POSTGRESQL_URL="${FIXTURE_DB:?Set the disposable database first}" \
  TEST_DATABASE_URL= DATABASE_URL= CLOUDRON_MAIL_SMTP_SERVER= \
  SESSION_SECRET="$(cat "$fixture/session-secret")" UPLOAD_ROOT="$fixture/uploads" \
  CLOUDRON_APP_ORIGIN=http://127.0.0.1:3140 \
  npx next dev -H 127.0.0.1 -p 3140 >"$fixture/server.log" 2>&1
```

Once the server is ready, use the same port in a second terminal. Set
`fixture` to the directory path printed above.

```bash
E2E_SERVER_LOG="${fixture:?Set the private directory}/server.log" \
  BASE_URL=http://127.0.0.1:3140 \
  npm run e2e -- tests/e2e/save-progress-to-profile.spec.ts \
  tests/e2e/invite-login.spec.ts tests/e2e/reopen-edited-rule.spec.ts \
  tests/e2e/save-link-logo.spec.ts tests/e2e/draft-of-each-account.spec.ts \
  tests/e2e/words-of-a-saved-draft.spec.ts --project=chromium --workers=2
```

**A deleted account's login link** (`tests/e2e/deleted-account-link.spec.ts`)
adds an account and login links. It skips without the server’s disposable
database, session secret and log. Use the same running server and private
directory.

```bash
TEST_DATABASE_URL="${FIXTURE_DB:?Set the same disposable database}" \
  SESSION_SECRET="$(cat "${fixture:?Set the private directory}/session-secret")" \
  E2E_SERVER_LOG="$fixture/server.log" BASE_URL=http://127.0.0.1:3140 \
  npm run e2e -- tests/e2e/deleted-account-link.spec.ts --project=chromium --workers=2
```

**An invitation in the browser** (`tests/e2e/opened-invitation.spec.ts`)
checks what someone can do with an opened invitation and no login. It adds
Rules, invitations and login links without removing them. It skips without
both the server’s disposable database and its session secret. Use the same
running server and private directory in the second terminal.

```bash
TEST_DATABASE_URL="${FIXTURE_DB:?Set the same disposable database}" \
  SESSION_SECRET="$(cat "${fixture:?Set the private directory}/session-secret")" \
  BASE_URL=http://127.0.0.1:3140 \
  npm run e2e -- tests/e2e/opened-invitation.spec.ts --project=chromium --workers=2
```

**A login that ended** (`tests/e2e/ended-login.spec.ts`) ends sessions and
adds Rules. It skips without the server’s disposable database, session secret
and log. Use the same running server and private directory.

```bash
TEST_DATABASE_URL="${FIXTURE_DB:?Set the same disposable database}" \
  SESSION_SECRET="$(cat "${fixture:?Set the private directory}/session-secret")" \
  E2E_SERVER_LOG="$fixture/server.log" BASE_URL=http://127.0.0.1:3140 \
  npm run e2e -- tests/e2e/ended-login.spec.ts --project=chromium --workers=2
```

**No room for files** (`tests/e2e/no-room-for-files.spec.ts`): the two
messages need no database. **A full account** makes accounts and a Rule and
leaves them. It skips without the server’s disposable database and log. Use the
same running server and private directory.

```bash
TEST_DATABASE_URL="${FIXTURE_DB:?Set the same disposable database}" \
  E2E_SERVER_LOG="${fixture:?Set the private directory}/server.log" \
  BASE_URL=http://127.0.0.1:3140 \
  npm run e2e -- tests/e2e/no-room-for-files.spec.ts --project=chromium --workers=2
```

**A file that is not there** (`tests/e2e/missing-file.spec.ts`): the test with
an account leaves an account and a Rule behind and skips itself without the same
variables as **No room for files**.

**A place from the list** (`tests/e2e/community-place.spec.ts`): one test
adds a place to the server’s own list, picks it and finishes a Rule. It takes
the place out again and leaves the Rule. It skips without the server’s
disposable database. Use the same running server in the second terminal.

```bash
TEST_DATABASE_URL="${FIXTURE_DB:?Set the same disposable database}" \
  BASE_URL=http://127.0.0.1:3140 \
  npm run e2e -- tests/e2e/community-place.spec.ts --project=chromium --workers=2
```

**Links to the earlier site** (`tests/e2e/old-links.spec.ts`): the test adds
made-up Rules to the archive, opens their old links and takes them out again.
It skips without the server’s disposable database.

```bash
TEST_DATABASE_URL="${FIXTURE_DB:?Set the same disposable database}" \
  BASE_URL=http://127.0.0.1:3140 \
  npm run e2e -- tests/e2e/old-links.spec.ts --project=chromium --workers=2
```

**A room that asks for login links** (`tests/e2e/login-link-room.spec.ts`)
opens thirty browsers on one network. It skips without the server log.

```bash
E2E_SERVER_LOG="${fixture:?Set the private directory}/server.log" \
  BASE_URL=http://127.0.0.1:3140 \
  npm run e2e -- tests/e2e/login-link-room.spec.ts --project=chromium --workers=2
```

**Rules started** (`tests/e2e/started-rules.spec.ts`) counts the requests that
leave the browser, on any server. Its cases with an account skip without the
server log. To compare each case with the weekly total in the database, start
the server with `WEEKLY_COUNTS_START` in the past, such as
`2026-01-05T00:00:00-07:00`, and run this file by itself with one worker.

```bash
TEST_DATABASE_URL="${FIXTURE_DB:?Set the same disposable database}" \
  WEEKLY_COUNTS_START=2026-01-05T00:00:00-07:00 \
  E2E_SERVER_LOG="${fixture:?Set the private directory}/server.log" \
  BASE_URL=http://127.0.0.1:3140 \
  npm run e2e -- tests/e2e/started-rules.spec.ts --project=chromium --workers=1
```

Stop the server with Ctrl+C. Delete the private directory including the
secret, log and uploads, and dispose of the test database. Never share or
commit these files.

WebKit and mobile require HTTPS because the site upgrades HTTP requests.

## Philosophy

- **Test behaviour, not implementation.** Assert on what a user can see and
  do (visible text, roles, labels, keyboard paths). Avoid leaning on
  internal class names, hook internals, or memoization details.
- **One consolidated file per component.** A component's standard suite,
  variant assertions, and behaviour-specific cases all live in
  `tests/components/<Name>.test.tsx`.
- **Accessibility is non-negotiable.** Every component suite runs
  `jest-axe`; full-page WCAG runs in Playwright. A failing axe check is a
  failing build.
- **E2E is sparse and high-signal.** Playwright covers critical journeys,
  visual regression of major pages, and a handful of edge cases — not
  per-component clicks. Component coverage is the job of Vitest.

## Layered coverage

| Layer | Tool | Scope |
| --- | --- | --- |
| Unit | Vitest | Pure logic, reducers, utilities (`tests/unit/`). |
| Component | Vitest + RTL | DS components in isolation (`tests/components/`). |
| Page / context | Vitest + RTL | Screens and provider wiring (`tests/pages/`, `tests/contexts/`). |
| Accessibility (page) | Playwright + axe | WCAG 2.1 AA on key pages (`tests/accessibility/e2e/`). |
| E2E | Playwright | Critical journeys, visual regression, edge cases (`tests/e2e/`). |

## What to test vs. skip

**Test:**

- Public behaviour — visible text, roles, ARIA, keyboard activation.
- State transitions users observe (error → success, disabled → enabled).
- Interaction contracts (click handlers, form submission, dropdown
  selection).
- Accessibility invariants.

**Skip:**

- Pure styling that changes with the design system (exact shadow radius,
  minor spacing).
- Hook internals or memoization specifics.
- Responsive visibility in JSDOM — use Playwright instead.

## Adding tests for a new component

1. Create `app/components/<Name>/`.
2. Create `tests/components/<Name>.test.tsx` and call `componentTestSuite`
   (see `.cursor/rules/testing.mdc`).
3. Add behaviour-specific `describe` blocks for any unique interactions.
4. Run `npm run test:component -- --run tests/components/<Name>.test.tsx`.

## Storybook is documentation, not tests

Stories are visual examples for design review and Code Connect — they do
not replace component tests. Run `npm run storybook` locally to browse.
