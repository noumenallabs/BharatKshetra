# ADR 0002: Public API Containment

## Status
Accepted

## Context
Dvara spec section 13.2 defines the exact public writable/readable surface. Section 13.1 defines the error envelope. Re-audit P0-01 found standalone `GET /api/v1/sources` and `GET /api/v1/media` returning every fixture without publication/moderation/rights filtering, and `GET /api/v1/routes` not enforcing published-only in handler layer. Public API must fail closed to immutable published revisions and undocumented collections must not be retrievable from the public namespace.

Spec also requires:
- `x-request-id` echoed/propagated
- `ETag` + conditional `If-None-Match` → `304`
- `Cache-Control` per section 13.4
- `400 { fieldErrors }` for validation
- Not-found as `404 { error: { code, message, requestId } }`

## Decision
We decommission public sources and media collections and enforce published-only at the service boundary:

1. **`GET /api/v1/sources` and `GET /api/v1/media` return `404 NOT_FOUND` with section 13.1 error envelope** from the public namespace. Source and media reads remain only under `/api/v1/admin/*` (authenticated, authorized). The handlers are intentionally not `410` because no public successor exists; callers must not discover the collections publicly.

   - Implementation: `src/app/api/v1/sources/route.ts` and `src/app/api/v1/media/route.ts` return `NextResponse.json({ error: { code: "NOT_FOUND", message, requestId } }, { status: 404, headers: { "x-request-id": requestId } })` using `createUuidV7()` fallback for requestId when `x-request-id` absent.

2. **`GET /api/v1/temples`, `GET /api/v1/temples/{slug}`, `GET /api/v1/routes`, `GET /api/v1/routes/{slug}`, `GET /api/v1/search`, and `GET /api/v1/districts*` are published-only.** The enforcement lives in `src/lib/services/public-catalog-service.ts` via `WHERE status = 'published'` (temples, routes) / `WHERE status = 'active'` (districts) and `WHERE status = 'published'` on sacred_route_stops; `src/lib/repositories/temple-repository.ts:listPublishedTemples` also adds `WHERE status='published'`. `src/lib/api/public-handlers.ts:GET_routes/GET_route` delegates to that service and maps `null` → `404 NOT_FOUND`. No public handler ever lists drafts.

3. **Exact transport contract lives in `src/lib/api/public-handlers.ts`:** `getRequestId()` (header or UUIDv7), `computeETag()` (`W/"<sha256hex[0:16]>"`), `jsonOk()` (304 on `If-None-Match` match else 200 with `ETag` + `x-request-id` + `Cache-Control`), `errorResponse()` (section 13.1 envelope with `requestId` header). `GET /api/v1/temples` validates via `templeFilterQuerySchema` and returns `400 VALIDATION_ERROR { fieldErrors }`. `GET /api/v1/search` rejects `>100` chars and empty → `200 { query:"", results:[] }`. `POST /api/v1/corrections` validates via `correctionSubmissionSchema` and returns `202 { status:"accepted" }`.

4. **No other public collection is exposed.** `src/app/api/v1/admin/*` is the only boundary for corrections list/detail, audit, sources, media, and temple mutations; it is gated by `getAdminSession()` (see ADR-0003 forthcoming).

## Consequences
- A `GET` to `/api/v1/sources` or `/api/v1/media` from the public namespace is indistinguishable from an unknown route (`404 NOT_FOUND` with `requestId`), satisfying the "no undocumented internal collections" gate.
- All public list/detail reads can be safely cached (`public, max-age=60..300, s-maxage=300..3600, stale-while-revalidate`) because they are revision-stable; `ETag` enables conditional reads without leaking unpublished data.
- Contract tests under `tests/contract/public-api.test.ts` assert the 404 envelope with `x-request-id` echo and the 400/200 validation paths; they are the executable form of this ADR.
- Alternative "keep public source/media with `?status=published` filter" was rejected because spec 13.2 lists no such public collection at all — exposing it even filtered would retain an undocumented surface.

## References
- Spec 13.1 / 13.2 / 13.4
- Re-audit P0-01 evidence: `src/data/store.ts:501,539,857`, `src/app/api/v1/sources/route.ts:5`, `src/app/api/v1/media/route.ts:6`
- Implementation: `src/lib/api/public-handlers.ts`, `src/lib/services/public-catalog-service.ts`, `src/lib/repositories/temple-repository.ts`, `src/app/api/v1/{sources,media,routes}/route.ts`
- Tests: `tests/contract/public-api.test.ts`
