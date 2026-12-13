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
