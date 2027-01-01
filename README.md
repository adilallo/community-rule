# Community Rule

A Next.js application for community decision-making and governance
documentation — author, browse, and share governance "rules" built from
curated templates and a guided wizard.

Live at [communityrule.info](https://communityrule.info). Packaged as a
Cloudron app for MEDLab; see
[docs/guides/ops-backend-deploy.md](docs/guides/ops-backend-deploy.md)
for the deployment handoff.

## Quick start

1. Use the Node.js version in [`.nvmrc`](.nvmrc) with its bundled npm.
   Follow [local setup](CONTRIBUTING.md#local-setup) to configure `.env`
   and start Postgres on your machine.
2. [Install dependencies and load the sample Rules](CONTRIBUTING.md#install-and-run).
3. Open [Community Rule](http://127.0.0.1:3000). Try
   [sign-in without sending mail](CONTRIBUTING.md#try-sign-in-and-drafts).

Before posting an issue, [check what is safe to share](CONTRIBUTING.md#public-reports).
For security concerns or information shared by mistake, see the
[security and privacy guidance](SECURITY.md).

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Next.js dev server (Turbopack). |
| `npm run build` / `npm start` | Production build / serve. |
| `npm test` | Vitest unit + component tests with coverage. |
| `npm run test:component` | Components only — faster inner loop. |
| `npm run e2e` | Playwright E2E + visual regression. |
| `npm run migrate:smoke` | Throwaway Postgres + `prisma migrate deploy` (Docker required). |
| `npm run storybook` | Storybook on port 6006. |
| `npm run knip` | Detect unused files / exports. |
| `npm run lhci` | Lighthouse CI performance pass. |
| `npm run performance:budget` | Hold a local production build (`npm run start:e2e`) to `performance-budgets.json`. |

See [`package.json`](package.json) for the full list (visual regression,
bundle analysis, seeding, etc.).

## Project layout

```text
app/             Next.js app router — route groups (marketing), (marketing-case-study),
                 (app), (admin), (dev); shared components under app/components/;
                 admin-only widgets under app/(admin)/<route>/_components/
lib/             Shared library code (server, validation, create-flow logic)
prisma/          Schema, migrations, seed
messages/en/     Localized UI copy (single-locale today; English)
public/          Static assets
stories/         Storybook stories
tests/           Vitest + Playwright suites (mirror source paths)
docs/            Human-facing documentation — start at docs/README.md
.cursor/rules/   Per-file conventions (auto-loaded by Cursor)
scripts/         Build, release, and smoke-test scripts
```

## Tech stack

Next.js 16 · React 19 · TypeScript · Tailwind CSS 4 · Prisma 6 ·
PostgreSQL · Vitest · Playwright · Storybook 10 · Lighthouse CI.

## Documentation

- [docs/README.md](docs/README.md) — API reference and guides.
- [docs/create-flow.md](docs/create-flow.md) — create-rule wizard canon.
- [docs/testing-guide.md](docs/testing-guide.md) — testing philosophy.
- [docs/guides/ops-backend-deploy.md](docs/guides/ops-backend-deploy.md)
  — Cloudron deploy + cutover plan.
- [CONTRIBUTING.md](CONTRIBUTING.md) — setup, verification and Gitea workflow.
- [AGENTS.md](AGENTS.md) — orientation for AI coding agents.

## License

Application source code is licensed under the
[GNU General Public License v3.0](LICENSE), the same license as the
legacy [GitLab project](https://gitlab.com/medlabboulder/communityrule).
Copyright (C) 2020 Media Enterprise Design Lab.

User-facing content (guides, template copy, marketing text) is licensed
under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/),
as stated on [communityrule.info/about](https://communityrule.info/about/).

The list of places is made from [GeoNames](https://www.geonames.org/) data,
licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). It
is not in this repository. We leave out some entries, shorten the labels and
add search forms of the names.
