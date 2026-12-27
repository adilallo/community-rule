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
npm run visual:update                # after UI changes to visual regression tests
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
- `loginLinkUploadsDatabase` checks who can open a guest's logo once a login
  link carries their draft. It runs the daily cleanup on the whole database.
- `guestFinishDatabase` checks that a guest's Finish sent twice leaves one
  Rule. Presses at the same time wait for each other on a database lock.
- `uploadCleanupDatabase` checks that the daily cleanup keeps a logo or a
  guest Rule that is saved or claimed while it runs. It also bundles
  `scripts/prune-sessions.ts` and runs it with a temporary upload folder,
  without one, and with a file that cannot be deleted.
  It deletes a Rule and an account with such a file, and runs
  `scripts/list-files-without-record.ts`.
  It needs a loopback host, an explicit port and a matching database name.
- `tests/unit/seedPilotRulesDatabase.test.ts` and
  `tests/unit/seedTeamRuleDatabase.test.ts` rewrite and delete Rules with
  a pilot’s name or the team Rule’s name. Each uses two connections to
  verify that the seed leaves a Rule alone if someone claims it between
  the read and the write.
- `storedWordsDatabase` saves, copies and exports a Rule people agreed to.
  It checks that an older Rule keeps its printed words and its date.
- `placesDatabase` checks that a load that fails leaves the old place list
  in use. It empties the `Place` table and matches the typed place of every
  Rule. It requires a loopback host, an explicit port and a matching
  database name, and refuses port 5432.

### Browser sign-in fixtures

**Save your progress to Profile** (`tests/e2e/save-progress-to-profile.spec.ts`),
**Send invitations with a login** (`tests/e2e/invite-login.spec.ts`) and
**Coming back to a changed Rule** (`tests/e2e/reopen-edited-rule.spec.ts`): the
tests that open a real login link need a local server with a throwaway
database and no `CLOUDRON_MAIL_SMTP_SERVER`, so the links go to its log. Without
`E2E_SERVER_LOG` they are skipped and the rest run against any server. The
one with a waiting logo also needs `UPLOAD_ROOT`, a folder for uploads.

```bash
UPLOAD_ROOT=/tmp/uploads npx next dev -H 127.0.0.1 -p 3140 > /tmp/dev.log 2>&1 &
E2E_SERVER_LOG=/tmp/dev.log BASE_URL=http://127.0.0.1:3140 \
  npx playwright test tests/e2e/save-progress-to-profile.spec.ts \
  tests/e2e/invite-login.spec.ts tests/e2e/reopen-edited-rule.spec.ts \
  --project=chromium
```

**A guest's logo on the save link** (`tests/e2e/save-link-logo.spec.ts`): the
same server and `E2E_SERVER_LOG`, with `UPLOAD_ROOT` set to a throwaway folder.

**A login that ended** (`tests/e2e/ended-login.spec.ts`): the same server and
`E2E_SERVER_LOG`, with `TEST_DATABASE_URL` and `SESSION_SECRET` of that server.
The tests end sessions and add Rules, so the database must be a throwaway one.

**A room that asks for login links** (`tests/e2e/login-link-room.spec.ts`): the
same server and `E2E_SERVER_LOG`. Thirty browsers ask from one network.

**An invitation in the browser** (`tests/e2e/opened-invitation.spec.ts`): what
someone can do with an opened invitation and no login. The tests add their own
Rules, invitations and login links, so they need the server's throwaway
database and `SESSION_SECRET`, and are skipped without both.

```bash
TEST_DATABASE_URL=postgresql://… SESSION_SECRET=… BASE_URL=http://127.0.0.1:3140 \
  npx playwright test tests/e2e/opened-invitation.spec.ts --project=chromium
```

Safari's engine turns `http://127.0.0.1` into `https` because of the site's
security header, so `webkit` and `mobile` need an `https` address.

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
