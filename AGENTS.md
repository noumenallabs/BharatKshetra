# Bharat Kshetra — contributor guide

## Product invariants

1. A place is an attributed location. Keep source identity, licence, coordinates and accuracy together. Preserve the object type in OSM identities. Sparse data and empty results are valid.
2. A dossier carries reviewed content. Classify claims as `inscription`, `official_record`, `scholarly` or `oral_tradition` and cite each claim. Keep practical visit information and its verification window separate.
3. Readers see active places and published dossier snapshots only. Editing a draft or submitting a correction must leave public content intact. Avoid runtime fixtures and local mock fallbacks.
4. Keep browse links, pagination and canonical temple pages usable without JavaScript. Use map tiles for pins. Verify keyboard focus, source attribution and missing-place behavior.

## Architecture

Use Next.js 16 App Router, React 19, strict TypeScript, Tailwind CSS 4, PostgreSQL 17 with PostGIS 3.5 and Kysely. Read [ADR 0006](docs/adr/0006-place-vs-dossier.md) and [ADR 0007](docs/adr/0007-published-read-model.md) before changing data ownership. Earlier admission and verification documents describe the legacy schema.

- Route public transport through `src/lib/api/public-handlers.ts`. Preserve request IDs, validation errors, ETags and cache behavior. Services own business rules. Keep parameterized queries in repositories.
- Use `src/lib/db/public.ts` and `src/lib/repositories/public-place.ts` for catalog reads. Public readers assume `bk_public`. Keep admin writes and worker jobs on their respective connections. Exercise grants in Postgres.
- Maintain Zod DTOs under `src/lib/domain`. Regenerate the place, version and tile sections of `openapi.yaml` with `pnpm openapi:check --write` and inspect the diff. Other operations still need manual contract maintenance.
- Use `src/lib/editorial/dossier.ts` for save, review, publish and unpublish. Check the expected revision under a row lock. Publication, immutable revision, projection, catalog version, audit event and invalidation outbox must commit together. Keep flagship review and publication independent of the author.
- Gate admin writes with `getAdminSession()` and the permissions in `src/server/auth/roles.ts`. The public corrections endpoint only queues a report. Keep the development bypass disabled in production and in real authentication tests.
- Register connectors in `src/lib/ingest/registry.ts`. Stage observations through `place_candidates` and keep suggestions draft-only. Replays must be idempotent. Partial imports must preserve missing records. Graphile Worker tasks live under `src/worker`.
- The verification CLI uses `templeId` for a place UUID. The queue targets places without a published dossier or an outstanding draft suggestion. Findings require a reviewable source URL. Preserve the boundary between suggestions and publication.

## Commands and fixtures

Use Node 22 and pnpm 9.15.3. See [local setup and role configuration](README.md) before running commands. Export a disposable loopback `DATABASE_URL` ending in `_test` for database and browser tests. CLI tools may run outside Next.js environment loading.

```sh
pnpm install --frozen-lockfile
pnpm db:migrate:test
pnpm db:seed
pnpm dev
```

The migration test writes to the current database and repeats migrations to check idempotence. Seeding installs reference data. Keep test content in isolated fixtures. Follow the [rollback-only rehearsal](docs/operations/place-dossier.md) for legacy conversion.

Run `pnpm lint`, `pnpm typecheck`, `pnpm test:unit`, `pnpm test:contract`, `pnpm test:integration`, `pnpm openapi:check`, `pnpm ingest:check` and `pnpm build` as appropriate. Preserve the webpack build flag. Unit, contract and integration suites use Node's test runner through tsx. Run the desktop and mobile Playwright commands in the README for visitor-facing changes. Check skipped tests and report any verification that needs external configuration.

Follow Conventional Commits. Preserve unrelated edits and inspect the staged diff after lint-staged runs.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
