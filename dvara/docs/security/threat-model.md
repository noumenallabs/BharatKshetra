# Threat Model — Dvara (2026-09-01)

## Scope
Public atlas (SSR + MapLibre), admin workbench (`/admin` + `/api/v1/admin`), PostgreSQL/PostGIS, S3/CloudFront, worker, OIDC.

## Assets
- Published temple revisions (immutable, evidence-governed)
- Draft temple data, sources, media, rights evidence
- Correction PII (optional email), admin identities, session tokens
- Media originals and derivatives, boundary geometry

## Trust boundaries
- Public internet → Next.js (middleware, CSP) → public handlers (read-only, published-only)
- Browser → OIDC IdP → Auth.js → admin handlers (requireAdminSession + requirePermission + record-state + SoD)
- Worker → DB + S3 (signed URLs, no public bypass)

## Top threats & mitigations
| Threat | Mitigation | Evidence |
|---|---|---|
| Public enumeration of unpublished/admin data | Public handlers `WHERE status='published'` + 404 for `/sources`/`/media` + admin 401/403 via guards; contract tests for 404 envelope | `docs/adr/0002`, `src/lib/api/public-handlers.ts`, `tests/contract` |
| Auth bypass (dev admin leak) | `ALLOW_DEV_BYPASS` only, no `NODE_ENV` auto-admin; DB session validation + 8h/30m + Secure httpOnly SameSite | `src/server/auth/auth-config.ts`, `src/lib/auth/guards.ts` |
| IDOR / privilege escalation | `requirePermission` per handler + `canGrantRole` self-escalation block + SoD for flagship | `src/server/auth/roles.ts` |
| CSRF on browser mutations | Double-submit / Origin check on `/api/v1/admin/*` and `POST /corrections` (middleware + handler) | `src/middleware.ts` (CSP), planned `src/lib/security/csrf.ts` |
| XSS via rich text | Allowlist sanitizer (`sanitizeRichText`) only p/h2/h3/ol/ul/li/em/strong/a[citation] + HTTPS `href` | `src/lib/security/url.ts` |
| SSRF / open redirect via source URL | `isHttpsPublicUrl` (https only, no private IP, no metadata IP) | `src/lib/security/url.ts` |
| Rate abuse | In-memory token bucket (60 search/min/IP, 300 reads/min/IP, 5 corrections/hour/IP, 30 uploads/hour/user) → 429 | `src/lib/security/rate-limit.ts` |
| Media abuse (malware, EXIF GPS) | MIME allowlist JPEG/PNG/WebP, 15 MB/12k px, SHA256, AVIF/WebP derivatives, EXIF strip, ClamAV job → `moderation_status` | `src/lib/media/validation.ts`, `src/worker/index.ts:media:malware_scan` |
| Log/PII leak | `redactPII` helper strips correction text/email/exact coords/tokens/signed URLs before structured logs | `src/lib/observability/telemetry.ts` (structured JSON) |
| Secrets in repo | Secrets Manager only; `.env.example` placeholders; CI `gitleaks` + `pnpm audit` | `.env.example`, CI workflow |

## Residual risks
- OIDC federation not yet wired to real IdP (Phase 2b) — `ALLOW_DEV_BYPASS` covers local dev only, prod fails closed.
- Worker abuse detection (CAPTCHA honeypot) for corrections not yet enforced in handler rate-limit.

## Review cadence
Quarterly access review + dependency/container scan in CI; this doc updated per ADR.
