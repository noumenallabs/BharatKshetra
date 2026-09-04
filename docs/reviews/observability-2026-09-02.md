# Observability Review — Dvara — 2026-09-02

**Scope:** `instrumentation.ts` (root), `src/instrumentation.ts`, `src/lib/logger.ts` (PII redaction, `createModuleLogger`), `sentry.*.config.ts` (stubbed), `x-request-id` correlation, `next.config.ts`, `src/middleware.ts`, `src/lib/observability/telemetry.ts`, `src/lib/api/public-handlers.ts`, `src/lib/auth/guards.ts`
**Skills applied:** `.agents/skills/observability/SKILL.md` (audit by severity, sensitive-data, correlation, expected/unexpected errors) + `.agents/skills/sentry-and-otel-setup/SKILL.md` (Sentry/OTel Next.js setup, sampling, source maps, instrumentation hook)
**Project-local only. No `.env` values read.**

---

## Executive Summary

Dvara has a **well-designed logger and correlation skeleton** but **no active error/trace backend**. `src/lib/logger.ts` implements correct defense-in-depth PII redaction + `createModuleLogger`/`withRequestId`. `src/middleware.ts` + all API handlers correctly propagate `x-request-id`. However **two `instrumentation.ts` files compete**, Sentry configs are empty stubs, pino/OTel/Sentry SDKs are not installed, and no route bridges `requestId` into logs or traces. Result: you can correlate HTTP request/response today, but you cannot correlate logs↔traces↔errors for a single request.

**Verdict:** Correlation transport ✓, Structured logging infra ✓, Error/trace collection ✗ (stubbed), Instrumentation wiring ✗ (split files).

---

## Findings by Severity

### 🔴 Critical

**C1 — Duplicate instrumentation hooks; only one will run**
- **Files:** `instrumentation.ts:8` (OTel+Sentry) vs `src/instrumentation.ts:6` (auto-seed)
- **Evidence:** Root hook dynamically imports `sentry.server.config` and conditionally starts `NodeSDK` when `OTEL_EXPORTER_OTLP_ENDPOINT` is set; handles `nodejs` and `edge` runtimes. Src hook only checks `DATABASE_URL` and seeds `districts`. Next.js with `experimental.instrumentationHook: true` (`next.config.ts:36`) loads **one** file (resolution prefers root or `src/` depending on version — never both). `diff` confirms no overlap.
- **Impact:** Either OTel/Sentry never starts (if `src/` wins) or DB auto-seed never runs (if root wins). In current `.next` build, `instrumentation.js` exists from root; seed path is silent in production — startup invariant ("verified launch content if 0 districts") is lost.
- **Fix:** Merge into single `instrumentation.ts` at project root. Keep OTel/Sentry bootstrap top, then seed check. Example order: `if (NEXT_RUNTIME===nodejs){ await import s entry; if(OTLP) start SDK; if(DATABASE_URL) seedCheck(); }` Ensure dynamic imports remain for build without SDKs. Delete `src/instrumentation.ts` after merge.

### 🟠 High

**H1 — Sentry is fully stubbed; no error/trace sink active**
- **Files:** `sentry.client.config.ts:2`, `sentry.server.config.ts:1` — both `export {}` with comment "stub until `pnpm add @sentry/nextjs`"
- **Evidence:** `package.json` has no `@sentry/nextjs`, no `@opentelemetry/*`, no `pino`. Root `instrumentation.ts:12` gracefully no-ops on `await import("./sentry.server.config")` catch. No `sentry.edge.config.ts`, no `withSentryConfig` in `next.config.ts:30`.
- **Impact:** Client and server exceptions, Server Actions, fetch spans, and Prisma queries are not captured anywhere. On-call cannot answer "what failed / where (server vs browser vs external)?" Per observability skill § Source Maps And Tools, using Sentry vs changing tool is mandatory — stub violates it.
- **Fix (when explicitly requested):** `pnpm add @sentry/nextjs`, then restore configs from `sentry-and-otel-setup` skill assets: set `dsn: process.env.SENTRY_DSN` / `NEXT_PUBLIC_SENTRY_DSN`, `environment: process.env.NODE_ENV`, `tracesSampleRate: production ? 0.1 : 1.0`, `sampleRate: 1.0`, `beforeSend` filtering `ResizeObserver`, `enabled: !!process.env.SENTRY_DSN`. Add `sentry.edge.config.ts`, wrap `next.config.ts` with `withSentryConfig({silent:true, org, project},{hideSourceMaps:true,widenClientFileUpload:true})`. Keep dynamic import guard so build without env still succeeds.

**H2 — Logger exists but is never used in request path; `requestId` not bridged to logs/traces**
- **Files:** `src/lib/logger.ts:199-289` defines `logger`, `createModuleLogger`, `withRequestId`; grep `src/` shows zero imports of `logger`/`createModuleLogger` outside its own file. `src/lib/api/public-handlers.ts:11`, `src/lib/auth/guards.ts:7`, all admin routes call `getRequestId()` but never call `logger.info({requestId})` nor `Sentry.setTag`.
- **Impact:** Structured JSON logs contain service/env/level/message/timestamp but missing `module`/`requestId` for every API request. Cannot correlate logs↔HTTP `x-request-id`↔trace without manual plumbing. Unexpected vs expected errors indistinguishable (all `errorResponse` return same shape without `level`).
- **Fix:** In each handler, create `const log = createModuleLogger("api:public:states", {requestId})` (or `withRequestId(requestId, "admin:ingest")`) and log at boundaries: `log.info({route, durationMs},"request ok")`, `log.warn({statusCode:404},"not found")`, `log.error({err},"handler failed")`. Optionally add `AsyncLocalStorage` request store so Server Components can retrieve `requestId` without threading.

**H3 — No source maps / release tracking**
- **Files:** `next.config.ts:30` no `withSentryConfig`; no `env.SENTRY_RELEASE` / commit SHA wiring.
- **Impact:** Even after Sentry install, stack traces will be minified without upload. Cannot map to commit.
- **Fix:** When Sentry is installed, ensure CI sets `SENTRY_RELEASE`/`SENTRY_AUTH_TOKEN` and enables source-map upload. Already covered by skill § Source Maps.

### 🟡 Medium

**M1 — `x-request-id` correlation is transport-complete but semantically inconsistent**
- **Files:** `src/middleware.ts:13` uses `crypto.randomUUID()` (v4) as fallback; `src/lib/api/public-handlers.ts:12`, `src/lib/auth/guards.ts:7`, `src/app/api/v1/states/route.ts:5` use `createUuidV7()` (v7) as fallback. `src/app/search/page.tsx:53` hard-codes `headers:{"x-request-id":"search-page"}` and `src/app/page.tsx:19` hard-codes `"home"`.
- **Impact:** Middleware + handlers double-generate IDs when a downstream handler is called directly without middleware (e.g., tests, direct `fetch` in Server Component). Hard-coded IDs collapse all searches into one correlation key — breaks 1:1 request tracing and cardinality control.
- **Fix:** Unify on `createUuidV7()` (sortable, time-ordered, better for logs). In middleware, `existingRequestId = request.headers.get("x-request-id") || createUuidV7()` — import `createUuidV7` via JSR interop or keep `crypto.randomUUID` but document mismatch. In client-initiated fetches, generate `crypto.randomUUID()` per fetch or omit header so middleware assigns one; never hard-code.

**M2 — Two logging implementations diverge on PII handling**
- **Files:** `src/lib/logger.ts:33-103` redacts via `SENSITIVE_KEY_RE`, `SENSITIVE_EXACT` (16 keys), email regex, `Bearer` prefix, deep recursion + pino `redact.paths`. `src/lib/observability/telemetry.ts:10` only redacts `logPayload.email === "[REDACTED]"` — single-field check.
- **Impact:** If any code imports `logStructured` from `telemetry.ts` instead of `logger.ts`, PII (password, token, cookie, ssn, authorization) flows unsanitized. `logStructured` also lacks `module`, `requestId`, `statusCode` fields — cannot join with correlation ID.
- **Fix:** Deprecate `src/lib/observability/telemetry.ts` or make it delegate: `export const logStructured = (level, msg, ctx) => logger[level.toLowerCase()](ctx, msg)`. Remove duplicate `LogContext` type; canonical is `src/lib/logger.ts:18`.

**M3 — OTel sampling / cardinality not configured; metrics absent**
- **Files:** `instrumentation.ts:20-62` creates `NodeSDK` with `getNodeAutoInstrumentations()` default — no sampling, no metric exporter. No `tracesSampleRate` analogue for OTel; no custom metrics (error rate, latency, timeouts) per observability skill § Traces, Metrics, Alerts.
- **Impact:** When `OTEL_EXPORTER_OTLP_ENDPOINT` is set (today unset), all spans ship at 100% — risks quota/cost blowup and high-cardinality labels if route params (e.g., `districtSlug`) become span attributes.
- **Fix:** Configure `ParentBasedSampler` with `TraceIdRatioBased(0.1)` in prod, 1.0 in dev; filter `http.route` to low-cardinality template (`/api/v1/districts/:districtSlug` not literal slug). Keep metrics minimal: `http.server.duration`, `http.server.error_rate` with labels `route_template`, `status_code_class`, `method` — never `email`, `userId`, or full query.

**M4 — No error boundaries / global error handlers**
- **Files:** `find src/app -name "error.tsx" -o -name "global-error.tsx"` → empty; `src/app` has no Sentry error boundary per `sentry-and-otel-setup` skill §6-8.
- **Impact:** Browser React errors render Next default overlay, not captured by Sentry (when enabled), no fallback UI, no `requestId` in client error.
- **Fix:** Add `src/app/error.tsx` and `src/app/global-error.tsx` from skill assets: wrap with `Sentry.captureException`, show `requestId` and retry button, forward to logger.

### 🟢 Low / Nits

**L1 — Logger top-level string not redacted**
- **File:** `src/lib/logger.ts:77-79` early return for `typeof input === "string"` — email/Bearer at top level bypasses redact. Call-site note exists but no runtime guard.
- **Fix:** If `typeof value === "string"` in `pinoLog`, run `redactValue("__msg__", value)` before emit, or document that callers must use `logger.info({email}, msg)` not `logger.info(emailString)`.

**L2 — `logger.child` fallback ignores `level` propagation**
- **File:** `src/lib/logger.ts:269` fallback child hard-codes `level: "info"` — dynamic `process.env.LOG_LEVEL` changes not reflected.
- **Fix:** Return `get level(){return process.env.LOG_LEVEL??"info"}` getter.

**L3 — `sentry-and-otel-setup` skill lists `replaysSessionSampleRate` but no replay config needed yet**
- No action until Sentry installed.

**L4 — `public-handlers.ts` hashes ETag from `JSON.stringify(data)` — non-stable key order can thrash cache**
- Not observability-blocking; consider `stableStringify`.

---

## Audit Detail: `instrumentation.ts` (Root)

| Check | Result |
|---|---|
| `experimental.instrumentationHook: true` in `next.config.ts:36` | ✓ |
| Dynamic imports, no hard dep on `@sentry/nextjs` / `@opentelemetry/*` | ✓ `instrumentation.ts:12,23-36` — try/catch no-ops |
| OTel only when `OTEL_EXPORTER_OTLP_ENDPOINT` set | ✓ `instrumentation.ts:21` |
| OTLP URL normalization (`/v1/traces` suffix) | ✓ `instrumentation.ts:48-51` |
| `OTEL_EXPORTER_OTLP_HEADERS` parsing | ✓ `instrumentation.ts:80-93` |
| Semantic conventions fallback | ✓ `instrumentation.ts:35-46` |
| Edge runtime loads sentry config | ✓ `instrumentation.ts:71-77` |
| Sentry DSN guard | ✓ via config import; actual guard will be `enabled: !!SENTRY_DSN` after install |
| **Gap: Not merged with auto-seed** | ✗ C1 |

**File:** `instrumentation.ts` — correct OTel pattern from skill §4; keep as canonical.

## Audit Detail: `src/instrumentation.ts`

Single-purpose startup seed; violates skill § Do Not by splitting hook. Merge and delete — see C1.

## Audit Detail: `src/lib/logger.ts` (PII Redaction, `createModuleLogger`)

**Redaction taxonomy (comprehensive):**
- Key pattern `SENSITIVE_KEY_RE:34` catches `password|secret|token|authorization|cookie|auth|sentry|dsn|api_key|private|credential|ssn|credit` (case-insensitive).
- Exact denylist `SENSITIVE_EXACT:39` catches 16 lowercased keys (`password`, `email`, `phone`, `ssn`, `credit_card`, etc.).
- Value patterns: email `^[^\s@]+@[^\s@]+\.[^\s@]+$` and `^Bearer\s+` (`38,68-69`).
- Deep recursion `redactDeep:75` preserves structure (arrays + nested objects).
- Pino `redact.paths:138-157` mirrors same keys (defense-in-depth).

**`createModuleLogger` (`278-284`):**
```ts
export function createModuleLogger(moduleName, baseContext={}){
  const bindings = {module: moduleName, ...safeContext(baseContext)};
  return logger.child(bindings);
}
```
Correctly includes `module` and propagates `requestId` when caller supplies `{requestId}`. `withRequestId:287` convenience is present.

**`logger` shape (`200-272`):** `debug/info/warn/error/fatal` each support `(ctx,msg)` and `(string)` overload, delegate to `pinoLog` with `safeContext` then `getPino()`. Fallback `fallbackLog:172` emits JSON with `timestamp/service/env/level/message + ...safeContext(ctx)`. Child fallback correctly closes over `childBindings` and deep-merges subsequent `obj`.

**Findings:** L1, L2 only. No secret leak path.

## Audit Detail: Sentry Configs (Stubbed)

- `sentry.client.config.ts:2` and `sentry.server.config.ts:4` are intentional stubs so `next build` succeeds before SDK install — correct per instrumentation dynamic import.
- Missing: `sentry.edge.config.ts`, `TracesSampler`, `replaysSessionSampleRate`, `beforeSend` PII filter, `release`/`environment`, `enabled` guard, source-map upload. All required before enabling in production per skill §5-6.

## Audit Detail: `x-request-id` Correlation

**Lifecycle (end-to-end):**

1. **Middleware** `src/middleware.ts:13-14` reads `x-request-id` or `crypto.randomUUID()`, sets on `requestHeaders` (downstream Server Components/RSC can read via `headers().get("x-request-id")`) and `response.headers:31`.
2. **API routes** each call `getRequestId(request)` — `request.headers.get("x-request-id") || createUuidV7()` (`public-handlers.ts:12`, `guards.ts:7`, `states/route.ts:5`, `sources/route.ts:5`, `media/route.ts:5`, admin routes). All `NextResponse.json` include `headers:{"x-request-id": requestId}` and error bodies include `error.requestId`.
3. **Admin guards** `guards.ts:32,54,88,117` return envelope errors with `requestId` and `x-request-id` header.
4. **Middleware admin early-401** `middleware.ts:85,91` also includes `requestId` and `x-request-id`.
5. **OpenAPI** `src/lib/contracts/check-openapi.ts:24` documents `x-request-id` as known header — correct.

**Gaps:** M1 (uuid flavor mismatch + hard-coded `"search-page"`/`"home"`), H2 (no bridge to logger/Sentry), M3 (no OTel `traceId` ↔ `requestId` linkage via `baggage`).

**Good:** `next.config.ts` does not strip `x-request-id`; all handlers use `...rateLimitHeaders` alongside it (ingest route).

---

## Context to Add or Remove

**Add:**
- Merge instrumentation per C1.
- In every API handler, add 2 lines: `const log = createModuleLogger("api:<resource>", {requestId})` + `log.info({route, method, statusCode, durationMs},"handled")` on success, `log.error({err, statusCode}, "handler failed")` on catch. Distinguish expected (404/400 validation — `warn`) vs unexpected (500 — `error`) per observability skill § Logs And Errors.
- Add `Sentry.setTag("requestId", requestId)` and `Sentry.setContext("request",{id:requestId})` in guards/public-handlers when Sentry is active.
- Propagate `traceparent`/`baggage` from incoming `x-request-id` via OTel `W3CBaggagePropagator` — `requestId` as `baggage: request-id=...` so OTel trace and HTTP correlation align.
- Add `error.tsx` / `global-error.tsx` + edge config when Sentry is installed.

**Remove/Replace:**
- Delete `src/lib/observability/telemetry.ts` or make it a thin wrapper around `logger` (M2).
- Remove hard-coded `"search-page"` / `"home"` requestIds; let middleware assign.
- Remove top-level `console.log("[startup] ...")` in seed path after merge; replace with `createModuleLogger("startup").info({count},"auto-seed check")` so it flows through pino.

**Keep (do not change tool):** Stay on Sentry+OTel (current skeleton) per skill § Source Maps And Tools — do not introduce Datadog.

## Sensitive Data Protected

| Vector | Status | Evidence |
|---|---|---|
| Password/secret/token/authorization/cookie logged | **Protected** | `logger.ts:34,39,138-157` redacts keys + `Bearer` values; middleware `WWW-Authenticate: Bearer [REDACTED]` (`middleware.ts:85`) and guards use `[REDACTED]` |
| Email/PII in logs | **Protected** | `SENSITIVE_VALUE_RE_EMAIL:36` and `SENSITIVE_EXACT email/phone/ssn` replace with `[REDACTED]`; `redactDeep` recurses into nested objects |
| Client form data to Sentry | **Protected today** (stub) — when enabled, add `beforeSend` to scrub `event.request.data` / `breadcrumbs` | Skill § Logs And Errors, § beforeSend example |
| Cardinality risk (email/user UUID as metric label) | **Not yet protected** — no metrics; when added, forbid `email`/`userId` as label | Observability skill § Traces, Metrics, Alerts |
| `telemetry.ts` bypass | **Risk** | Only redacts `email` field — use `logger.ts` exclusively |

Do not enable `replaysSessionSampleRate` without PII scrubbing in client config.

## Recommended Tests or Checks

1. **PII redaction unit test** — `tests/unit/logger.redaction.test.ts`: assert `redactDeep({password:"s3cr3t", nested:{authorization:"Bearer xyz"}, email:"a@b.com"})` deep-replaces with `[REDACTED]`; assert `createModuleLogger("test",{requestId:"123", token:"abc"})` never logs `abc`.
2. **Correlation integration test** — `tests/integration/requestId.test.ts`: `fetch("/api/v1/states")` without header → `response.headers.get("x-request-id")` is UUID v7 and `body.error?.requestId` matches or `body` echo; second fetch with `x-request-id: my-id` → echoed verbatim.
3. **Instrumentation merge test** — build-time check: `node -e "import('./instrumentation.ts')"` succeeds without OTel/Sentry installed; seed path test with `DATABASE_URL` set and 0 districts seeds, non-zero skips.
4. **Expected vs unexpected** — `tests/unit/public-handlers.test.ts`: 404/400 responses do **not** emit `Sentry.captureException` (when enabled) and log at `warn`; 500 logs at `error` and calls `Sentry.captureException`.
5. **Sentry beforeSend filter** (post-install): send `ResizeObserver loop` error → dropped; send `Bearer token` in breadcrumb → redacted.
6. **Middleware check** `pnpm test:unit` + `pnpm openapi:check` validates `x-request-id` in response spec.

## Remaining Limits & Next Steps

- **No active backend.** OTel endpoint `OTEL_EXPORTER_OTLP_ENDPOINT` unset; Sentry DSN unset; SDKs not installed. Sampling, alerts, dashboards pending. Do not trigger production alerts without env confirmation per skill § Tests And Validation.
- **No metrics/traces in prod yet.** After merging instrumentation and installing SDK, verify in staging: `curl -H "x-request-id: test-123" /api/v1/temples | jq .requestId` and check Sentry trace has `requestId` tag.
- **Source maps** require `SENTRY_AUTH_TOKEN`/`SENTRY_ORG`/`SENTRY_PROJECT` at build time — confirm CI wiring.
- **Async request context** not yet available — Server Components cannot read `requestId` without explicit header forwarding; consider `AsyncLocalStorage` only if complexity justified.

---

## Files Changed (none — review only)

## References

- `.agents/skills/observability/SKILL.md:18-76` — Do not read `.env`/DSNs, findings format, structured logs, correlation, high-cardinality guard
- `.agents/skills/sentry-and-otel-setup/SKILL.md:15-339` — wizard, configs, instrumentation hook, logger wrapper, sampling
- `instrumentation.ts:8-93` — OTel+Sentry hook
- `src/instrumentation.ts:6-32` — seed hook (merge target)
- `src/lib/logger.ts:33-289` — redaction + `createModuleLogger`/`withRequestId`
- `sentry.client.config.ts:2`, `sentry.server.config.ts:1` — stubs
- `src/middleware.ts:13-31,85-91` — `x-request-id` propagation
- `src/lib/api/public-handlers.ts:11-72`, `src/lib/auth/guards.ts:7-120` — per-handler correlation
- `src/lib/observability/telemetry.ts:1-24` — divergent logger (deprecate)
- `next.config.ts:36` — `instrumentationHook: true`
