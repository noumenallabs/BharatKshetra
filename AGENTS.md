# AGENTS.md — Bharat Kshetra (The Living Temple Atlas)

## Purpose

Evidence-governed atlas of India's temples. Core product rule: the platform must always
preserve the distinction between epigraphical history, scholarly interpretation, living
ritual, oral tradition, and practical visit info. Content is evidence-attributed and
published through an editorial workflow, never silently edited.

## Stack

- Next.js 16 App Router + React 19, TypeScript strict, Tailwind CSS 4
- PostgreSQL 17 + PostGIS 3.5 via Kysely (typed query builder — no raw SQL strings in services)
- Graphile Worker for background jobs (`src/worker`)
- Auth.js with OIDC for admin, MapLibre + PMTiles for maps
- Package manager: **pnpm@9.15.3**, Node 22 (`.nvmrc`)

## Commands

```bash
pnpm dev                # Next.js dev server
pnpm dev:worker         # background worker (separate terminal)
pnpm typecheck          # tsc --noEmit
pnpm lint               # eslint
pnpm db:migrate         # migrations (pnpm db:migrate:test targets test DB)
pnpm db:seed            # seed launch content
pnpm test:unit          # node --test via tsx, tests/unit/**
pnpm test:integration   # tests/integration/** (needs DB)
pnpm test:contract      # tests/contract/** (OpenAPI contract tests)
pnpm test:e2e / test:a11y / test:visual   # Playwright-based suites
pnpm openapi:check      # validates API surface against openapi.yaml
pnpm ingest:check       # validates ingest registry
pnpm quality:check      # lint + typecheck + unit + contract + openapi + ingest (fast gate)
pnpm quality:gate       # quality:check + build + security:scan (pre-merge gate)
pnpm prepare:release    # semantic-release --dry-run (preview next version and release notes)
```

Tests use Node's built-in test runner (`tsx --test`), not Jest/Vitest. Playwright is only
used for `test:visual` / smoke specs.

## Architecture & Layer Rules

Modular monolith (ADR 0001). Request flow, outer to inner:

```
src/app/api/v1/**  →  src/lib/api/public-handlers.ts  →  src/lib/services  →  src/lib/repositories  →  src/lib/db (Kysely)
```

- **`src/lib/api/public-handlers.ts`** owns the exact HTTP transport contract (request-id
  echo, ETag/304, error envelope, validation errors). Don't bypass it in route handlers.
- **Services** (`src/lib/services`) enforce business rules and publication state.
  **Repositories** (`src/lib/repositories`) own SQL only.
- **Public API containment (ADR 0002)**: public `/api/v1/*` reads fail closed to
  published-only (`status = 'published'`) and never expose drafts. Undocumented public
  collections must 404 with the section 13.1 error envelope. All admin/corrections/audit
  mutations live under `/api/v1/admin/*` gated by `getAdminSession()` (ADR 0003).
- **Ingest** (`src/lib/ingest`): connector registry with idempotent jobs — connectors for
  OSM, Wikidata, Wikimedia Commons, AP Endowments (ADRs 0004/0005). New sources must go
  through the registry; check `pnpm ingest:check`.
- **Data gate**: any change to seed temples or circuits must pass `pnpm data:check`
  (CI step "Data gate"). Read **`docs/data/pipeline.md`** before adding data: every source
  must be about that temple, history and opening hours need a verbatim `evidence` quote,
  and a PR may add at most 1,000 records. Leave a field blank rather than guess.
- **Editorial workflow** (`src/lib/editorial`): revisions are immutable; publishing is a
  governed state transition.
- **Evidence tiers (v007)**: `temples.evidence_tier` is `source_attributed` (machine
  records with antiquity/authority evidence), `community_attributed` (crowd-sourced
  record without admission evidence — map pin + name only, no factual history; includes
  quarantined intake, which is placeable by construction), or `governed`
  (human editorial track — the default). The auto-admission pipeline
  (`src/lib/editorial/auto-admission.ts`, worker task `admission:publish`) publishes
  tiered drafts as the system actor; `validatePublishingGates` accepts an
  `autoAdmission` option that waives fact-check/SoD (and, for community pins, the
  content gates the pin surface never renders) but hard-fails everything else.
  Human QA is post-publish: a factual user correction against an auto-admitted record
  delists it (`correction_required`) until an admin verifies and republishes
  (see `updateCorrectionStatus` in `admin_catalog_service.ts`).
  Tier derivation lives only in `src/lib/ingest/evidence-tier.ts` — never re-implement it.
- **Verification metrics (v008)**: `verification_metrics` + `verification_events` hold a
  persisted 0–100 trust score per temple, recomputed deterministically in
  `src/lib/verification/score.ts` (tier base + content bonuses + citations − contradictions).
  Agent harnesses iterate via CLI JSON: `scripts/verification-queue.ts` (pull worst-verified
  records) → web search → `scripts/verification-findings.ts` (push citations/contradictions;
  citations land as fail-closed draft claims). Agents must never write the score directly.
  `scripts/verification-stats.ts` summarizes progress; disputed records surface for admins.
  Orchestrator-agent instructions: **`docs/operations/verification-agent-runbook.md`** — read it
  before driving the verification loop; the queue export is self-describing (`schemaVersion` 1.0).
- **App routes**: `src/app` is public site + `/admin` workbench; shared UI in
  `src/components` (atlas components under `src/components/atlas`).

## Production Invariants (do not break)

1. PostgreSQL is the single source of truth — no `localStorage` or in-memory mock
   fallback in production runtime paths.
2. Public reads/searches fail closed to approved, published revisions only.
3. Every historical assertion carries claim-level evidence classification
   (Inscription / Official Record, Scholarly Interpretation, Oral Tradition) with citations.
4. Canonical server-rendered HTML must remain fully usable without client JS or MapLibre.

## Gotchas

- `pnpm build` uses `--webpack` (not Turbopack); don't "fix" the flag.
- `ALLOW_DEV_BYPASS=true` enables a built-in admin session — never set it in production
  images or CI asserting real auth.
- API surface is contract-tested against `openapi.yaml`; run `pnpm openapi:check` after
  changing any `/api/v1` route.
- Husky + lint-staged run on commit (eslint --fix on ts/tsx).
- Releases use semantic-release (`.releaserc.json`); commit messages follow Conventional Commits.

## Read Before Touching

- `docs/adr/` — architecture decisions (monolith, API containment, auth, ingest)
- `docs/editorial/content-admission.md` — how content gets admitted/published
- `openapi.yaml` — the API contract (source of truth for `/api/v1`)
- `docs/operations/runbooks.md` — operational procedures

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
