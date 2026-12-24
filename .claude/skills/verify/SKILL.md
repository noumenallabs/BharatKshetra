---
name: verify
description: Check a change to Bharat Kshetra by running its gates, a real PostGIS database and the site in a browser. Use after changing code, data, migrations or styles, and before calling work finished.
---

# Verify Bharat Kshetra

## Fast checks, no database

```sh
pnpm install --frozen-lockfile
pnpm typecheck
pnpm lint            # warnings exist on main; errors do not
pnpm tokens:check && pnpm test:contract && pnpm openapi:check && pnpm ingest:check
pnpm test:unit       # about 10 minutes: ingest-pagination waits through real retry delays
```

## Against a real database

Use a local, disposable PostgreSQL with PostGIS.

```sh
export DATABASE_URL=postgresql://dvara_user:dvara_password@localhost:5432/dvara_db
pnpm db:migrate && pnpm db:seed
pnpm test:integration
pnpm build
pnpm start           # keep running in a second terminal
pnpm test:regression # desktop and mobile
pnpm test:a11y
```

Set `PLAYWRIGHT_CHROMIUM_EXECUTABLE` if Playwright has no browser. In a Claude cloud session it is `/opt/pw-browsers/chromium`.

## By change

- Temples or circuits: `pnpm data:check`, after reading `docs/data/pipeline.md`.
- `/api/v1` routes: `pnpm openapi:check` and the contract tests.
- Anything visible: check the home map, search and one temple page on a phone width, in English and Telugu.

## Never

- Use a hosted database for tests or seeding.
- Set `ALLOW_DEV_BYPASS=true` outside local work.
- Update visual snapshots to make a failure pass.

## Baseline

On `main`, 24 December 2026, with PostgreSQL 16 and PostGIS 3: the checks above passed, including 45 integration tests and 70 regression tests (4 skipped). The accessibility and visual suites were not run. CI uses PostgreSQL 17.
