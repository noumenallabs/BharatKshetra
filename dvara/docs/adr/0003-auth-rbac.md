# ADR 0003: Auth.js OIDC + RBAC Enforcement

## Status
Accepted — Phase 2 partial (handler guards landed; full OIDC federation and session persistence follow in Phase 2b)

## Context
Re-audit P0-02: `getAdminSession()` minted an `administrator` whenever `NODE_ENV=development` or `!NEXTAUTH_SECRET`. Middleware only checked cookie presence. Handlers tested only `if (!session)`. Role matrix never consulted. No 401 vs 403 distinction, no active-account check, no separation-of-duties, no recent-auth, no 8h/idle timeout. Spec 6.x and global constraints require org OIDC via Auth.js, MFA through IdP, 8h max, 30 min idle, httpOnly `__Secure-` cookies, server-side permission + record-state + SoD + recent-auth.

## Decision

### 1. No silent administrator
`src/server/auth/auth-config.ts:getAdminSession()` now returns a dev admin **only** when `ALLOW_DEV_BYPASS=true`. All other paths require a token from `__Secure-next-auth.session-token` / `next-auth.session-token` / `dvara.session-token` cookies and validate it against PostgreSQL `admin_sessions` (by `id = token`) + `admin_users.status = 'active'` + `admin_user_roles` join. On DB error or missing token → `null` (anonymous) → handler returns `401`. This is fail-closed and matches the spec's "anonymous → 401, forbidden → 403".

Env contract: `NEXTAUTH_URL`, `NEXTAUTH_SECRET`, `OIDC_ISSUER`/`OIDC_CLIENT_ID`/`OIDC_CLIENT_SECRET`/`OIDC_WELL_KNOWN` drive real Auth.js federation (wiring in Phase 2b). Until OIDC is provisioned, local dev explicitly opts into `ALLOW_DEV_BYPASS=true`; CI/production never sets it, so the stub cannot leak into a deployed image.

Session constants: `SESSION_MAX_AGE = 8h`, `SESSION_IDLE_TIMEOUT = 30min`. `expires_at` checked on load; `lastActiveAt` (from `admin_sessions.created_at` currently, to be `last_active_at` column) checks idle. MFA is carried as the IdP's `amr` claim through the OIDC token (validated in the Auth.js callback when federation lands).

### 2. Per-handler guards are the enforcement boundary
`src/lib/auth/guards.ts` exports:
- `requireAdminSession(request)` → `401 { code: UNAUTHORIZED, message, requestId }` with `x-request-id` + `WWW-Authenticate: Bearer realm="dvara-admin"` when no valid session.
- `requirePermission(session, permission, request)` → `403 { code: FORBIDDEN }` when the actor's primary `role` + expanded `permissions` lack the permission. Uses `src/server/auth/roles.ts:ROLE_PERMISSIONS` (6 roles, 16 permissions) and `hasPermission()`.
- `requireRecentAuth(session, request, 10min)` → `403 { code: REAUTH_REQUIRED }` for sensitive `publish/unpublish/archive` (wired in Phase 4 when those routes land).
- `canGrantRole(actor, targetUserId, role)` prevents self-escalation and enforces `users:manage`.

Middleware `src/middleware.ts` is intentionally **not** the enforcement boundary. It does a lightweight presence check in production (missing token → `401` with section 13.1 envelope) to short-circuit obvious anonymous calls, then defers full DB validation to handlers. This preserves edge compatibility (middleware cannot do DB reads) while satisfying spec "UI visibility mirrors server authorization but is never the enforcement boundary".

### 3. Handler hardening (Phase 2)
`src/app/api/v1/admin/temples/route.ts` (`GET` → `audit:view`, `POST` → `temple:create_draft`), `src/app/api/v1/admin/corrections/route.ts` (`GET` → `correction:triage`), `src/app/api/v1/admin/corrections/[id]/route.ts` (`GET` → `correction:triage`, `PATCH` → `correction:triage` or `correction:accept` when status is `approved/accepted`), `src/app/api/v1/admin/audit/route.ts` (`GET` → `audit:view`) now call `requireAdminSession` → `requirePermission` before any `dataStore` read. All error responses carry `x-request-id` and the section 13.1 envelope. `dataStore` remains as the read source until Phase 3 replaces it with the transactional `adminCommandService` + Kysely.

### 4. Roles
`admin_roles` rows for the 6 spec roles will be seeded from `ROLE_PERMISSIONS` in `src/lib/db/seed.ts` (Phase 2b). `admin_user_roles.granted_by` tracks the grantor for audit; `canGrantRole` prevents self-administrator escalation.

## Consequences
- Anonymous `GET /api/v1/admin/*` now returns `401 UNAUTHORIZED` (not 200 with fixture data). Authenticated but unauthorized returns `403 FORBIDDEN` with role/permisson in message. Negative tests can assert this without OIDC.
- No code path silently becomes admin in production; `NODE_ENV=development` alone no longer implies privilege.
- Full OIDC federation (Auth.js `auth()` + `@auth/pg-adapter` + OIDC discovery + `auth.ts` route handlers) is the remaining Phase 2b work; the guard interface already matches the shape that federation will populate.
- Idle timeout will require a `last_active_at` column or token rotation callback; the current idle check uses `lastActiveAt` from session load and will be tightened when the column exists.

## Alternatives Rejected
- **Client-only guard or middleware-only enforcement:** violates spec server-side requirement and would remain edge-only.
- **Keep `NODE_ENV=development` auto-admin in production build:** directly caused P0-02 and is removed.
- **Custom JWT instead of Auth.js+OIDC + PG adapter:** would re-implement rotation/expiry and fail MFA-through-IdP.

## References
- `src/server/auth/auth-config.ts`, `src/lib/auth/guards.ts`, `src/server/auth/roles.ts`, `src/middleware.ts`
- `src/app/api/v1/admin/{temples,corrections,audit}/route.ts`
- Spec 6.x, global constraints, re-audit P0-02 evidence.
