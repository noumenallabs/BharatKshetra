# QA Hands-On Report — 2026-09-03 (`qa-sweep-2026-09-03`, rerunnable via `scripts/qa-sweep.mjs`)

23/23 checks green. Every feature below was driven in a real browser (chromium 1440×900),
not just screenshotted. Bugs found → fixed → re-verified in the same pass, except where noted OPEN.

## P0 — fixed and verified

1. **Publish/unpublish 500 — schema drift.** `audit_events` DDL lacked `actor_role` + `diff`;
   inserts also omitted NOT NULL `request_id` and `success`. `record_revisions` DDL used
   `record_type/record_id` + no `revision_number` while type + all 6 code sites use
   `entity_type/entity_id/revision_number`. Whole editorial workflow could never have run.
   Fix: migrations `v003_audit_events_drift`, `v004_record_revisions_drift`; threaded `requestId`
   through `publishTemple`/`unpublishTemple` + both admin routes; `success: true` on inserts.
   Verified: unpublish→archived(404)→republish round-trip on `synth-temple-10-ntr`, restored to
   published. Gates correctly reject gate-less synthetics (`PUBLISHING_GATE_FAILED`).
2. **pg bundled into client graph → all routes 500 (dev).** `admin-context.tsx` dynamically imported
   server-only `admin_catalog_service` (→`lib/db`→`pg`) from a client effect; first `/admin` visit
   poisoned Turbopack's shared graph. Fix: `webpackIgnore` + comment (designed fallback path);
   proper fix needs admin list endpoints (districts/sources/media/audit don't exist) for
   client→API rehydration. Verified: home/API/admin all 200 after.

## P1 — fixed and verified

3. **Corrections dropdown submit 500.** Static `TEMPLES_DATA` ids (`temple-tirumala-…`) are not DB
   UUIDs; `submitCorrection` bound them as `temple_id` → invalid-UUID/FK 500. Fix: use `templeId`
   only if UUID-shaped AND present, else slug-resolve, else null (free-text). Verified 202 accepted.
4. **Corrections false-error.** API returns `{status:"accepted"}` (jsonOk is raw, no `success` flag);
   form required `data.success` → showed red "Failed…" on every SUCCESSFUL submit (row created).
   Fix: accept `data.status === "accepted"`. Verified emerald alert; QA rows deleted (table back to 0).
5. **Saved → hydration failure on every reload.** `SavedPlacesProvider` read localStorage during render;
   server HTML (`Saved`) ≠ client (`Saved(1)`) → pageerror + full re-render for every user with saves.
   Fix: init empty (SSR-match), hydrate in mount effect — both context files. Verified: save → reload
   clean, badge hydrates to `Saved(1)`.

## P2 — fixed and verified

6. **Unsplash stub images blocked by CSP.** All 49 refs (admin stubs, `TEMPLES_DATA` fixtures, form
   placeholder hints) pointed at `images.unsplash.com`, absent from `img-src` → broken thumbs +
   console violations. Fix: new `public/images/temple-placeholder.svg` (brand-toned SVG), all refs
   swapped (`grep unsplash src` → 0). Verified: thumbs render 800px wide, zero violations
   (`P2-thumbs-fixed.png`).

## P3 — noted, not fixed (needs product call)

7. **Admin list capped at 50, reported as total.** DB holds 78 published temples; workbench
   `listTemples` defaults `limit 50` and the page prints "Showing 50 of 50". Either paginate with a
   real total or surface "first 50". Low stakes (internal tool), one-line decision.

## Clarifications (not bugs)

- Admin UI has no login page by design (localStorage workbench); writes are API-gated (`requireAdminSession`
  → 401; dev bypass `ALLOW_DEV_BYPASS=true` is explicit). Verified publish validation-first 400s fail closed.
- States-strip chips are non-interactive `span`s (only AP active) — "soon" tooltip is the design.
- `fullPage:true` captures include off-canvas sheets — viewport shots govern layout verdicts.
- Sweep H1 leaves one `QA probe` row by design; delete with:
  `psql $DATABASE_URL -c "delete from correction_submissions where suggested_correction ilike '%QA probe%';"`

## Evidence

`results.json` (23 pass/0 fail + per-check JS errors), ~15 PNGs in this run dir; snapshots in
`docs/qa/runs/snapshot-2026-09-03-local/`. Gates: `tsc` 0 errors in `src/`, lint 0 errors, `pnpm build` exit 0.
