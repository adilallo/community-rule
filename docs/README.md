# Documentation

## Contributors

- [Set up the app and submit a change](../CONTRIBUTING.md). See the
  [project overview](../README.md) for scripts and the [agent guide](../AGENTS.md)
  for the [implementation conventions](../.cursor/rules/).
- [Find an API route](api.md) by method, access requirement and response type.
- [Change the create flow](create-flow.md). Check wizard steps, URLs, entry
  points, draft recovery and publishing before moving a screen.
- [Match a Figma component to its implementation](figma-component-registry.md).
- [Choose and run tests](testing-guide.md), including migration smoke tests.

### Prisma migrations

1. Change the [schema](../prisma/schema.prisma) locally. With Prisma pointed
   at a disposable development database, run `npx prisma migrate dev`.
2. Review the generated SQL and commit the [migration](../prisma/migrations/)
   with the schema. Never rewrite a migration already applied to a shared
   database. Correct drift with a new migration.
3. For changes under `prisma/`, follow [Running tests](testing-guide.md#running-tests)
   for the migration smoke check. Use an isolated Docker environment.
4. On an authorized deployment, [container startup](../scripts/start.sh)
   runs `prisma migrate deploy` before the server starts. If it fails,
   stop and follow the [operator runbook](guides/ops-runbook.md#33-migrations).
   Never reset a shared database.

## Authors

- [Write an article or prepare an Anthology zine](guides/content-creation.md).
- [Edit UI text and register translations](guides/i18n-translation-workflow.md).
- [Name and place images, icons and other assets](guides/static-assets.md).

## Operators

- [Check backups, release an update, roll back or rehearse recovery](guides/ops-runbook.md).
  Start with the [deployment prerequisites](guides/ops-runbook.md#3-deploy-a-new-version).
- [Prepare a first install](guides/ops-backend-deploy.md). This handoff also
  records the proposed legacy cutover. Confirm current conditions and obtain
  separate approval before acting on that plan.
- [Review the privacy facts](privacy-policy-facts.md) with the operator and
  counsel. The policy draft alone cannot establish actual retention.

## Historical reference

These records explain earlier decisions. Use the guides above for current
procedures and the [API reference](api.md) for shipped endpoints.

- [Relaunch brief](relaunch-brief.md)
- [Backend roadmap](guides/backend-roadmap.md)
- [Original backend ticket list](guides/backend-linear-tickets.md)
- [Recommendation matrix design](guides/template-recommendation-matrix.md)
- [Next.js 16 performance evaluation](perf/next16-eval.md)
