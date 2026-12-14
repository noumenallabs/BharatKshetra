# Place and dossier implementation plan

Baseline is main at c49f1d9 after PR 2. The earlier audit used 71f766f. Recheck each finding against the merged baseline. For example, submission was already queue-only and production build type checking was already enabled.

| Phase | Implementation order and acceptance gate                                                                                                                                             |
| ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 0     | Remove startup content writes. Explicitly seed reference data. Check correction isolation, trusted ingress, challenge handling, production guards and fixture imports.               |
| 1     | Install additive migrations and roles. Test immutable revisions, stale writes, rollback, role isolation, migration replay, contracts and public visibility.                          |
| 2     | Serve attributed pins and cited history through the map, drawer and canonical HTML. Test a region with more than 100 places, keyboard interaction and a JavaScript-disabled browser. |
| 3     | Configure issuer-neutral OIDC with provisioned identities. Exercise authorized editorial actions and session expiry.                                                                 |
| 4     | Stage source observations and suggestions, then test repeated fixture imports and worker permissions.                                                                                |
| 5     | Verify localized presentation, accessibility, documentation and all repository gates. Track remaining legacy consumers before deleting compatibility fields.                         |

## Decisions

See [place ownership](../adr/0006-place-vs-dossier.md) and [publication and permissions](../adr/0007-published-read-model.md). Keep the verification loop draft-only. Use a configured OIDC issuer and challenge service. Withhold nationwide administrative overlays until a versioned boundary dataset is validated. Preserve legacy tables during the rehearsal.

## Rehearsal on a disposable database

1. Restore a sanitized copy locally into a database ending in `_rehearsal` or use a fresh `_test` database. Export its loopback `DATABASE_URL` without query options. Confirm the database name and role with `SELECT current_database(), current_user`. Keep the web process and workers offline during the comparison.
2. Record baseline counts by state, status and evidence tier, external identities, duplicate slugs and uncited claims. Run `pnpm db:migrate --status`, then `pnpm db:migrate:test` to install and replay schema migrations on that copy. The latter uses DATABASE_URL and **writes schema changes**. Use `pnpm db:seed` only for a fresh fixture database.
3. Run `pnpm exec tsx scripts/place-migration-dry-run.ts`. It stages legacy places with stable IDs, names and legacy external references, keeps places withdrawn and creates governed drafts. It repeats the operation inside one transaction and rolls it back. Record the first and repeat counts. Require zero repeat additions and reconcile every unresolved row, duplicate identity, invalid location and missing attribution before cutover.
4. Check that public counts and IDs match their pre-rehearsal values. Reconcile claim text and citations against retained legacy tables. The rehearsal grants no credit for unverified evidence. Run the integration suite against an isolated fixture database and verify the restricted role and public routes before considering release.
5. Discard the rehearsal copy after recording the diff. There is no production conversion command in this runbook. On a failed cutover, pause writes and serve the last verified projection-compatible release or a maintenance response. Preserve audit and revision records. Never restore synthetic content as a fallback.

## Local verification checkpoint, 14 December 2026

Branch `audit/place-dossier-v2` starts at `c49f1d9`. Recovery commit `876dd7b` and the original recovery bundle remain intact. The dependency changes were already present at `34cf5f8` when verification resumed. Regenerating OpenAPI synchronized the correction email pattern with the installed Zod version.

### Package security

Rechecked the pre-update manifest and lockfile from `fdfdf05` in isolation and compared them with the local branch using pnpm 9.15.3. Production and development trees share dependencies, so their counts overlap.

| Command             | Before | Critical before | After |
| ------------------- | -----: | --------------: | ----: |
| `pnpm audit`        |     39 |               5 |     0 |
| `pnpm audit --prod` |     21 |               4 |     0 |
| `pnpm audit --dev`  |     20 |               1 |     0 |

Runtime updates include Next.js 16.4.5, MapLibre 5.24.1, Zod 4.6.7, Sharp 0.35.5 and source-map-js 1.2.2. Tooling updates include matching eslint-config-next, targeted brace-expansion and cross-spawn versions, glob for test-exclude and minimatch for affected versions. The glob and minimatch overrides cross major versions. Keep coverage and lint in the upgrade checks. Frozen lockfile validation passed. All three audits returned zero known advisories on both Node 22 and 24.

### Phase checks and remaining work

- **0** — Reference seed replay and `pnpm fixtures:check` passed. A real browser submission returned 202, created a review row and left the public pin active. Turnstile was tested with a stub. Live challenge keys, a trusted ingress and a remote database CA remain unverified.
- **1** — A fresh local database applied 13 migrations then zero on replay. The rollback-only CLI ran on an empty legacy catalog. A nonempty fixture test covered unresolved slugs and rollback. The seven passing `pnpm test:integration` tests include role isolation, publication and session checks. A representative sanitized legacy export still needs reconciliation before conversion. No production records were migrated.
- **2** — Chromium used local PostGIS tiles with 121 fixture places and a stub basemap. Selection, source attribution, the JavaScript-disabled list and canonical detail passed. Nationwide source data and authoritative boundary overlays remain outstanding. The public circuits projection is empty.
- **3** — The local staff fixture exercised edit, review, publish, draft isolation, republish and unpublish. Live OIDC, remaining legacy admin screens and full merge moderation still need work.
- **4** — Restricted Graphile enqueue and execution, OSM replay and partial feeds passed using fixture inputs. AP Endowments remains disabled pending a licence allowlist. Separate deployed worker credentials, live connector runs and external cache purging remain unverified.
- **5** — `pnpm test:coverage` passed all 228 unit and contract tests with 85.47% lines, 76.16% branches and 85.66% functions. OpenAPI, ingest, formatting baseline, production build, typecheck and lint passed. Lint reported 427 warnings. Further localization, legacy columns, branding, broader accessibility and the legacy visual suite remain open.

The production build, typecheck and lint ran on Node 22.24.0. The PostGIS and browser suites ran on Node 24.22.3 with PostgreSQL 17 and PostGIS 3.5.2. Eight checks passed across 1440×900 and 360×800 Chromium, including keyboard dismissal, focus restoration and axe on the missing-place drawer. The server was bound to loopback with the local staff fixture. For reproduction, use a disposable migrated and seeded database ending in `_test` and run the following commands in separate shells with the same database settings.

```sh
ALLOW_DEV_BYPASS=true pnpm exec next dev --webpack -H 127.0.0.1 -p 3000
ALLOW_DEV_BYPASS=true CI=1 PLAYWRIGHT_BASE_URL=http://127.0.0.1:3000 pnpm exec playwright test tests/e2e tests/a11y --project=B1-chromium-V1-1440x900 --project=B1-chromium-V6-360x800 --workers=1 --retries=0
```
