# ADR 0001: Modular Monolith Architecture for Dvara

## Status
Accepted

## Context
Dvara requires an evidence-governed sacred geography atlas platform combining a high-performance public interactive atlas, server-rendered canonical public web surfaces, an authoritative administrative and editorial workbench, REST v1 public APIs, and background job processing (image derivatives, malware scans, sitemap generation, stale visit freshness, search indexing).

The system must guarantee:
1. PostgreSQL 17 / PostGIS 3.5 is the sole durable source of truth.
2. Public reads expose immutable published revisions only.
3. Authenticated administrative commands modify drafts with optimistic concurrency (`If-Match`) and append-only transactional audits.
4. Asynchronous worker processes handle media derivatives, malware scans, retention purges, and search document generation without blocking synchronous request loops.

## Decision
We implement a **Modular Monolith** pattern organized around explicit domain boundaries:
- `apps/web`: Next.js 16 App Router application hosting the public living atlas, canonical SSR routes, and authenticated `/admin` portal.
- `apps/worker`: Node.js Graphile Worker runner executing background jobs.
- `packages/domain`: Framework-agnostic domain business logic (geography, temples, evidence governance, visit freshness, editorial state machines, corrections, media).
- `packages/database`: Kysely database schema, migrations, connection pooling, and typed query repositories.
- `packages/contracts`: Zod schemas, OpenAPI 3.1 specifications, and API contract definitions.
- `packages/observability`: OpenTelemetry instrumentation, structured logging, and metrics.

## Consequences
- **Single Deployment Pipeline**: Unified versioning, shared types, zero network hop latency between domain services and database repositories.
- **Strict Boundary Enforcement**: Route handlers and UI components must interact with domain services and repositories rather than mutating raw database tables.
- **Resilience**: Independent worker failure does not crash synchronous public atlas browsing.
