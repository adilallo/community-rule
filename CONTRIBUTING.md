# Contributing to Community Rule

## Public reports

[Gitea issues](https://git.medlab.host/CommunityRule/community-rule/issues),
comments and pull requests are public. For a bug or suggestion, name the page
and environment, then describe the steps and expected result using made-up
examples. Leave out names, addresses, account details, private Rule content
and sign-in, invite or share links. Check the title too. Crop the address bar
and redact screenshots **before** uploading. Skip attachments if unsure.

Keep security flaws and sensitive problems out of public reports. If you
posted private information by mistake, edit or remove it and the affected
attachments immediately. Treat exposed links as compromised. Copies may
remain in notifications or history, so don't repeat the details in a reply.

## Local setup

Use Git, Node.js **22.24.0** LTS with its bundled npm **10.9.9**, and Docker
with Compose. These commands use a POSIX shell.

Fork [Community Rule](https://git.medlab.host/CommunityRule/community-rule)
on Gitea and copy your fork's clone URL. Maintainers can use the source
repository directly. Replace the placeholder before running these commands.

```bash
git clone YOUR_CLONE_URL community-rule
cd community-rule
```

If you use nvm, run `nvm install` in the checkout to select the version
in [`.nvmrc`](.nvmrc). Check `node -v` and `npm -v` before installing packages.

### Configure a local database

Use only test data. Start in a shell without shared database, mail or
Cloudron settings. Exported variables can override the local file.

```bash
cp .env.example .env
db=$(docker compose run --rm -d -p 127.0.0.1:5432:5432 postgres)
docker exec "$db" pg_isready -h 127.0.0.1 -U communityrule
```

Wait for “accepting connections” before migrating. Repeat the last command
if needed. The database URL in `.env` matches the Compose defaults. If
5432 is taken, pick a free host port and update both the port after
`127.0.0.1:` and `CLOUDRON_POSTGRESQL_URL` in `.env`. If you use a separate
database name, pass `-e POSTGRES_DB=your_name` before `postgres` and change
the database name in the URL too.

In the ignored `.env`, replace `SESSION_SECRET` with a fresh random value
of at least 16 characters. Leave `CLOUDRON_MAIL_SMTP_*` commented out.
Set `UPLOAD_ROOT=./var/uploads` to try local image uploads. Never commit
this file or share server logs.

### Install and run

```bash
npm ci
npm run db:deploy
npx prisma db seed
npm run dev -- --hostname 127.0.0.1
```

`npm ci` installs the locked dependencies and generates Prisma Client.
Keep optional dependencies enabled for the native CSS and Next.js tools.
Use a separate install on each platform. To type-check a fresh checkout
before starting Next.js, run `npx next typegen` to create `next-env.d.ts`.

When changing dependencies, edit `package.json` in a clean checkout without
`node_modules`. Run `npm install --package-lock-only --ignore-scripts` with
the pinned runtime so the lock retains optional packages for other platforms.
Check `npm ci` and `npm run build` on macOS arm64 and Linux amd64. Neither
should change `package-lock.json`.

Review the runtime and dependencies before
[Node.js 22 support ends](https://github.com/nodejs/Release#release-schedule)
on April 30, 2027. Update `.nvmrc`, the Docker base image, both engine pins
and the lockfile together, then repeat the platform checks.

`db:deploy` applies committed migrations to the database you configured.
The seed loads templates, methods, facets and example Rules. Skip it only
when you want an empty database.

Open [the app](http://127.0.0.1:3000) and check that
[/api/health](http://127.0.0.1:3000/api/health) reports
`"database":"connected"`. With fixtures, [/api/templates](http://127.0.0.1:3000/api/templates)
should list templates. For another app port, append `--port 3100` to the
dev command and use that port throughout.

### Try sign-in and drafts

1. Open [Log in](http://127.0.0.1:3000/login) and request a link for
   `reader@example.test`. Without SMTP, the dev server writes the one-time
   link to its terminal. Keep it private.
2. Open that local link in the same browser and confirm sign-in. Check
   Profile. Signed-in drafts sync through `/api/drafts/me` by default.
   Anonymous progress stays in the browser. To test without sync, set
   `NEXT_PUBLIC_ENABLE_BACKEND_SYNC=false` and restart the server.

For an optional local inbox, run the following in a second terminal.

```bash
inbox=$(docker compose run --rm -d -p 127.0.0.1:1025:1025 -p 127.0.0.1:8025:8025 mailhog)
```

Set `CLOUDRON_MAIL_SMTP_SERVER=127.0.0.1` and `CLOUDRON_MAIL_SMTP_PORT=1025`
in `.env`, leave SMTP credentials unset and restart the dev server. Request
a new link and open [MailHog](http://127.0.0.1:8025). To return to terminal
links, comment out both settings and restart.

Stop Next.js with Ctrl+C. Run `docker stop "$db"` in the shell where you
started Postgres and `docker stop "$inbox"` if you started MailHog, in its
own shell. Compose keeps the database volume for the next run.

## Verification

Follow the [testing guide](docs/testing-guide.md#running-tests) in order.

```bash
npx tsc --noEmit
npm run knip
npm test
npx next build
```

- Add tests alongside related cases under [tests/](tests/). Reuse
  [test fixtures](tests/fixtures/) or make up new data. Leave
  `TEST_DATABASE_URL` unset for the regular unit run.
- Before release, run [`npm run test:pre-release`](docs/testing-guide.md#pre-release-checks)
  with local Docker. Confirm every database and security suite ran with
  zero skips. The command creates and removes its own Postgres database.
- For UI changes, inspect `npm run storybook`. Run `npm run storybook:build`
  for story changes. For routes, auth or critical journeys, install browsers
  with `npx playwright install` and run `npm run e2e` against your own local
  server. See the testing guide for sign-in fixtures and browser limitations.
  Investigate visual differences before changing any baseline.
- For `prisma/` changes, add a migration instead of editing one already
  applied to a shared database. Run `npm run migrate:smoke` with local
  Docker. The pre-release command includes this migration check.

See the [documentation index](docs/README.md) for the API and guides,
[create flow](docs/create-flow.md) for wizard behavior and
[AGENTS.md](AGENTS.md) for implementation conventions.

## Gitea workflow

1. **Contributors** with a fork as `origin` should add the source repository
   once, then branch from its latest `main` without tracking it.

   ```bash
   git remote add upstream https://git.medlab.host/CommunityRule/community-rule.git
   git fetch upstream main
   git switch --no-track -c fix/login-hint upstream/main
   ```

   **Maintainers** working in the source repository use
   `adilallo/<type>/<short-name>`. For assigned tickets, prefix the short
   name with the ticket key on the branch only.

   ```bash
   git fetch origin main
   git switch --no-track -c adilallo/maintenance/update-guides origin/main
   ```

2. Make one focused change, run the checks above and review
   `git diff --cached` after staging only the intended files. Use a
   conventional commit such as `docs: explain local sign-in`. **Keep
   ticket IDs out of code comments, commits, PR titles and descriptions.**
3. Check `git status -sb` and confirm the push destination is your fork
   or authorized feature branch. Run `git push -u origin HEAD` from that
   branch. Never push to or track `main` from a feature branch.
4. Open a pull request on Gitea from the pushed branch to
   `CommunityRule/community-rule` → `main`. Use the
   [PR template](.gitea/pull_request_template.md) in order. Include steps,
   expected results, checks and limitations. Embed sanitized screenshots
   for visual changes and leave the Screenshots heading empty otherwise.
   Review the rendered description, target and commit before submitting.
