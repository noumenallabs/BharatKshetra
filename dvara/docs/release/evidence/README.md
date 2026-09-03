# Dvara Release Evidence — 2026-09-02

Audited build **b79171af** at **2026-09-02T06:26:17Z**.

This directory retains reproducible artifacts for every gate in `docs/release/public-beta-evidence.md`. Prior unretained command claims are not evidence per re-audit policy — only files under this directory prove a gate.

## Quick verify

```bash
# All retained logs
ls -R docs/release/evidence
# Provenance with SHA256
cat docs/release/evidence/provenance.json | python3 -m json.tool
# Verify checksums
sha256sum docs/release/evidence/*/*.log
# Gate map
cat docs/release/evidence/beta-gate-criteria.md
# Coverage
cat docs/release/evidence/coverage/summary.json | python3 -m json.tool
```

## What is GREEN vs RED today

- **GREEN (static):** typecheck 0 errors, lint 0 errors (390 warnings pre-existing), build compiled 46/46 pages, openapi 9258 bytes valid, contract 36/36 pass, unit 36/36 pass, ingest 4 connectors, security audit 0 vulns — all retained with provenance.
- **YELLOW (harness ready, run deferred):** visual 2 PNGs (V1 1440x900 + V5 390x844) + 708 tests listed, a11y 80+ aria attrs / axe placeholder, perf lighthouse placeholder — full runs require live PG + pnpm dev :3000 per DAG Track B.
- **RED (pending live systems):** PG/PostGIS integration, e2e editorial workflow, terraform validate (binary absent → exit 1, shape validated in main.tf), deployment smoke — placeholders document exact command to retain.

See `beta-gate-criteria.md` for per-gate mapping and `docs/release/public-beta-evidence.md` for the full 42-item checklist (still RED per re-audit until live-DB counts verified).
