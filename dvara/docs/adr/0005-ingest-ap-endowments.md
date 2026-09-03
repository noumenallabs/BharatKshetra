# ADR 0005: Auto-Maintenance — AP Endowments Connector (Rejected — No Allowlisted Open Dataset)

**Status:** Accepted — rejected until open license documented
**Connector:** `ap-endowments` · Schedule `0 6 * * 1` · `licenseAllowlist: []` → `status rejected`

**Context:** Websearch 2026-09-01 across `ap.data.gov.in`, `data.gov.in`, `tirupati.ap.gov.in/endowments-department`, `thehindubusinessline`, `services.india.gov.in` found no dedicated “Andhra Pradesh temples” dataset with explicit open license (CC-BY, ODbL, CC0) suitable for automated reuse. Related hits were tourism policy PDFs, revenue tables for ASI central monuments, or district portals without dataset API + license text.

**Decision:** Keep `ap-endowments` connector registered but **rejected** (`GET /api/v1/admin/ingest` returns `status rejected` and Trigger disabled). No domain writes occur. Boundary checks remain editorial-approved `boundary_versions` import with checksum watcher — the watcher may alert on `ap-districts.geojson` checksum change but does not auto-apply geometry.

**To activate:** Provide an allowlisted open dataset URL + license text (e.g., AP OGD API `https://ap.data.gov.in/catalog/...` with `CC-BY-4.0`); add it to `apEndowmentsConnector.licenseAllowlist` and set `quality_level='B'`; publish ADR delta. Until then, district geometry stays manual.

**Evidence:** `src/lib/ingest/connectors/ap-endowments.ts`, `docs/adr/0005-ingest-ap-endowments.md`, `src/app/api/v1/admin/ingest/route.ts`, `src/app/admin/ingest/page.tsx` rejected badge.
