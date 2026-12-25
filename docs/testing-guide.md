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

**Prisma** (`prisma/**` changes): **requires Docker.**

```bash
npm run migrate:smoke
```

Starts a throwaway Postgres on `127.0.0.1:5433`, runs `prisma migrate
deploy`, checks the connection, then removes the container. Port **5433**
avoids clashing with `docker compose` on **5432**. If you already use
Compose on 5432: `docker compose up -d postgres` then
`CLOUDRON_POSTGRESQL_URL=postgresql://communityrule:communityrule@127.0.0.1:5432/communityrule npm run db:deploy`.

Do not rewrite migrations already applied to shared DBs — see
[CONTRIBUTING.md](../CONTRIBUTING.md) and
[guides/backend-roadmap.md](guides/backend-roadmap.md) §8.

**Rule access writes** (`tests/unit/ruleAccessDatabase.test.ts`): these prove
that paired writes undo each other, which mocks cannot. `npm test` skips them
unless `TEST_DATABASE_URL` is set. Give them a migrated, throwaway database on
this machine; they add and drop a trigger on its tables.

```bash
TEST_DATABASE_URL=postgresql://… npx vitest run tests/unit/ruleAccessDatabase.test.ts
```

**Invitations and daily limits** (`tests/unit/invitationDatabase.test.ts`) and
**the follow-up mail** (`tests/unit/ruleFollowUpDatabase.test.ts`) use the same
variable: the limits count stored rows, and the mail claims them.

**Uploaded files in the daily cleanup**
(`tests/unit/pruneUploadsDatabase.test.ts`): the same setup. It runs the
cleanup over the whole database, so never point it at one you want to keep.

**Deleting a Rule or an account** (`tests/unit/ruleDeletionDatabase.test.ts`):
the same setup. They prove that nobody who was invited loses access before their
PDF is mailed, also when mail is down or the server stops halfway.

**Pilot and team Rule seeds** (`tests/unit/seedPilotRulesDatabase.test.ts`,
`tests/unit/seedTeamRuleDatabase.test.ts`): the same setup. They rewrite
and delete Rules with a pilot's or the team Rule's name. They prove that both
seeds leave a Rule alone when someone deletes it between the read and the write,
and that the pilot seed also does so when someone claims it.

**Emailed links** (`tests/unit/emailedLinksDatabase.test.ts`): the same setup,
for login and email-change links. They prove that a link whose save fails can be
opened again, and that two requests cannot both spend one link.

**Save your progress to Profile** (`tests/e2e/save-progress-to-profile.spec.ts`):
the tests that open a real login link need a local server with a throwaway
database and no `CLOUDRON_MAIL_SMTP_SERVER`, so the links go to its log. Without
`E2E_SERVER_LOG` they are skipped and the rest run against any server.

```bash
npx next dev -H 127.0.0.1 -p 3140 > /tmp/dev.log 2>&1 &
E2E_SERVER_LOG=/tmp/dev.log BASE_URL=http://127.0.0.1:3140 \
  npx playwright test tests/e2e/save-progress-to-profile.spec.ts --project=chromium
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
