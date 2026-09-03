# Security Headers Review — Dvara — 2026-09-02

**Scope:** `next.config.ts` `headers()` + `src/middleware.ts` against OWASP Secure Headers 2024 baseline (6 headers). Stack: Next.js 15+ App Router (observed `next@16.3.3`), headers via both `next.config.ts` static and `middleware.ts` dynamic (`NextResponse.headers.set()` with per-request nonce).

**Method:** Deterministic header-string classifier per `.agents/skills/security-headers/SKILL.md` Steps 2–4 and `references/owasp-six-baseline.md` + `references/violation-classes.md` (four classes: `missing-header`, `over-permissive`, `deprecated-value`, `conflicting-source`). Source files read at review time; no live `curl -I` (project-local only).

**Sources audited:**
- `/Users/M338688/Desktop/vibe-apps/bharatakshetras/dvara/next.config.ts` — `SECURITY_HEADERS` + `headers()` returns `[{ source: "/:path*", headers: SECURITY_HEADERS }]`
- `/Users/M338688/Desktop/vibe-apps/bharatakshetras/dvara/src/middleware.ts` — `middleware()` sets headers per-request; matcher `"/((?!_next/static|_next/image|favicon.ico).*)"` (covers `/api/*` unlike skill example which excludes `api`)

---

## 1. Inventory — effective runtime headers

At runtime, **`middleware.ts` wins** over `next.config.ts` (Next.js applies `middleware` headers after `headers()` and `NextResponse.headers.set()` overrides). Effective values are therefore the `middleware.ts` values. `next.config.ts` acts as static fallback.

| Source | Raw values (truncated) |
|---|---|
| `next.config.ts` CSP | `default-src 'self'; script-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'; style-src 'self' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: blob: https://*.dvara.org https://*.cloudfront.net https://*.amazonaws.com; connect-src 'self' https://*.dvara.org https://*.cloudfront.net; worker-src 'self' blob:; form-action 'self'` |
| `middleware.ts` CSP | `default-src 'self'; script-src 'self' 'nonce-<base64-uuid>' https://cdn.jsdelivr.net https://unpkg.com; style-src 'self' 'nonce-<base64-uuid>' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: blob: https://*.dvara.org https://*.cloudfront.net https://*.amazonaws.com; connect-src 'self' https://*.dvara.org https://*.cloudfront.net; worker-src 'self' blob:; object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'self'` |
| HSTS (both) | `max-age=63072000; includeSubDomains; preload` |
| X-Content-Type-Options (both) | `nosniff` |
| X-Frame-Options (both) | `DENY` |
| Referrer-Policy (both) | `strict-origin-when-cross-origin` |
| Permissions-Policy (both) | `camera=(), microphone=(), geolocation=()` |
| Extra (middleware only) | `X-DNS-Prefetch-Control: off`, `x-nonce: <nonce>`, `x-request-id: <uuid>` |

No `Content-Security-Policy-Report-Only` staging header is shipped (enforcing mode is correct for production).

---

## 2. Per-header verdict (OWASP 6-header baseline)

| # | Header | OWASP baseline directive | `next.config.ts` | `middleware.ts` (effective) | Verdict | Evidence & checks |
|---|---|---|---|---|---|---|
| 1 | `Content-Security-Policy` | `default-src 'self'; script-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none';` minimum | **PASS** (fallback) | **PASS** | **PASS** | Both contain `default-src 'self'`, `object-src 'none'`, `base-uri 'self'`, `frame-ancestors 'none'`. No `unsafe-inline`, no `unsafe-eval`, no `*`, no `data:` in `script-src`. `middleware.ts` injects per-request `'nonce-<base64>'` via `crypto.randomUUID()` (SKILL Step 4: nonces REQUIRE middleware — correctly implemented). `style-src` likewise uses `'nonce-'` + specific `https://fonts.googleapis.com`. Tightening directives (`img-src`, `connect-src`, `worker-src`, `form-action`) are scoped to `*.dvara.org`, `*.cloudfront.net`, `*.amazonaws.com`. **Over-permissive: none.** `script-src https://cdn.jsdelivr.net https://unpkg.com` is an intentional allowlist for MapLibre CDN script (see `next.config.ts` comment about MapLibre v6 ESM + CDN tag) — narrower than `*`/`unsafe-inline`, not flagged as over-permissive per `violation-classes.md`. |
| 2 | `Strict-Transport-Security` | `max-age=63072000; includeSubDomains; preload` | **PASS** | **PASS** | **PASS** | Exact match in both files: `max-age=63072000; includeSubDomains; preload` (2 years, includes subdomains, preload intent). No `max-age=0` (over-permissive) violation. |
| 3 | `X-Content-Type-Options` | `nosniff` | **PASS** | **PASS** | **PASS** | Both set `nosniff` (only valid value per `owasp-six-baseline.md`). No other value possible. |
| 4 | `X-Frame-Options` | `DENY` (or CSP `frame-ancestors` as replacement) | **PASS** | **PASS** | **PASS** | Both set `DENY`. No deprecated `ALLOW-FROM` (deprecated 2019) and no `ALLOWALL`. CSP `frame-ancestors 'none'` provides modern replacement — belt-and-suspenders per baseline (correct). |
| 5 | `Referrer-Policy` | `strict-origin-when-cross-origin` | **PASS** | **PASS** | **PASS** | Both set `strict-origin-when-cross-origin` (leaks origin cross-origin, full URL same-origin). Not `unsafe-url` (over-permissive) — correct. |
| 6 | `Permissions-Policy` | `camera=(), microphone=(), geolocation=()` (disable by default, opt-in per feature) | **PASS** | **PASS** | **PASS** | Both set `camera=(), microphone=(), geolocation=()` — disables all three by default. No `camera=*` (over-permissive) — correct. Note: baseline minimum; can expand to `fullscreen`, `payment`, etc. as needed. |

**Overall 6-header result: 6/6 PASS.** No `missing-header` found.

---

## 3. Cross-cutting classifier checks

### 3.1 Over-permissive directives — PASS (none found)

Checked per `references/violation-classes.md#over-permissive`:

- CSP: no `default-src *`, no `script-src 'unsafe-inline'`, no `'unsafe-eval'`, no `script-src *`, no `script-src data:`, no `ALLOWALL`/`unsafe-url`. `img-src data: blob:` and `worker-src blob:` are scoped to image/worker contexts, not script execution, and are required for map tiles and MapLibre workers — not flagged.
- HSTS: not `max-age=0`.
- X-Frame-Options: not `ALLOWALL`.
- Referrer-Policy: not `unsafe-url`.
- Permissions-Policy: not `camera=*` etc.

### 3.2 Missing nonces — PASS (correctly implemented)

- `src/middleware.ts:9` generates per-request nonce: `Buffer.from(crypto.randomUUID()).toString("base64")`.
- Propagates via request header `x-nonce` (`requestHeaders.set("x-nonce", nonce)`) for Server Components and via response header `x-nonce` and `script-src 'nonce-${nonce}'` / `style-src 'nonce-${nonce}'`.
- `next.config.ts` CSP has no nonce — expected, because `next.config.ts` is static at build time (SKILL Step 4 explicitly notes nonces cannot be built statically). Middleware override supplies the nonce at runtime, so no missing-nonce violation at effective layer.

### 3.3 Deprecated values — PASS (none shipped)

- No `X-Frame-Options: ALLOW-FROM` (skill flags as `deprecated-value` — not present).
- No `X-XSS-Protection`, no `Expect-CT`, no `Public-Key-Pins` — correctly absent (all deprecated per `owasp-six-baseline.md` excluded list).
- No CDN-override headers observed in repo.

### 3.4 Conflicting-source — INFORMATIONAL (CSP only)

**Flagged:** `Content-Security-Policy` is set in **both** `next.config.ts` and `src/middleware.ts` with **different values** (middleware adds `'nonce-...'` + `https://cdn.jsdelivr.net https://unpkg.com` to `script-src` and `'nonce-...'` to `style-src`). Per `references/violation-classes.md#conflicting-source`, middleware wins at runtime, which is the intended behavior here (comment in `middleware.ts:41` states "Mirrors next.config.ts fallback but injects 'nonce-...'"). The other five headers have identical values in both sources — no conflict.

- **Classification:** `conflicting-source` (maintenance hazard) for CSP only — not a security regression, but an operator expectation hazard. An editor changing `next.config.ts` CSP expecting enforcement will be silently overridden by `middleware.ts`.
- **Recommendation:** consolidate CSP to **one authoritative source**. Since nonces are required, the canonical fix per SKILL Step 4 is to **keep CSP exclusively in `middleware.ts`** and remove it from `next.config.ts:SECURITY_HEADERS` (or keep `next.config.ts` as documented fallback with a comment that middleware is authoritative). This reduces diff surface and eliminates the fourth violation class.

---

## 4. Additional hardening observations (outside OWASP 6, informational)

| Observation | Severity | Detail |
|---|---|---|
| `X-Powered-By` not disabled | Low | `next.config.ts` does not set `poweredByHeader: false`. Next.js defaults to `X-Powered-By: Next.js`, which leaks framework version. Not part of OWASP 6 but Step 1 of the skill notes it should be removed. Recommend adding `poweredByHeader: false` to `nextConfig`. |
| `X-DNS-Prefetch-Control: off` | Info | Set in `middleware.ts:36`. Defense-in-depth, not in OWASP 6, harmless — keep. |
| Internal headers `x-nonce`, `x-request-id` | Info | Correctly set in middleware for nonce propagation and correlation (`requestHeaders.set("x-nonce",...)`, `response.headers.set("x-request-id",...)`). Error branch (`src/middleware.ts:70-78`) correctly preserves security headers on 401 responses (otherwise auth failures would leak headers). |
| Matcher includes `/api/*` | Info | `src/middleware.ts:112` matcher `"/((?!_next/static|_next/image|favicon.ico).*)"` includes API routes (skill example excludes `api`). This is desirable — API responses should also carry HSTS/CSP/nosniff. No change needed. |
| `style-src 'self' 'nonce-'` | Info | Requires that any inline `<style>` in the app uses `nonce={headers().get('x-nonce')}` (middleware comment notes `read via headers().get('x-nonce')`). Verify app code actually applies the nonce to style tags; otherwise inline styles will be blocked. |

---

## 5. Remediation plan — ordered by SKILL.md Step 3 severity

Priority reflects exploitation impact, not file location. All P1–P4 headers already pass — items below are hardening and hygiene, not vulnerability fixes.

| Priority | Header | Action | Owner file | Effort |
|---|---|---|---|---|
| **P1 — HSTS** | `Strict-Transport-Security` | **No fix required — PASS.** Retain `max-age=63072000; includeSubDomains; preload`. Before submitting to `hstspreload.org`, confirm every subdomain serves HTTPS with the same header (preload is one-way, per skill Edge Cases). | `next.config.ts`, `middleware.ts` | — |
| **P2 — CSP** | `Content-Security-Policy` | **Consolidate source (conflicting-source hygiene).** Remove CSP from `next.config.ts:SECURITY_HEADERS` and keep it only in `middleware.ts` where nonces are injected. Add comment in `next.config.ts` pointing to `middleware.ts` as authoritative CSP. If `cdn.jsdelivr.net`/`unpkg.com` are no longer needed after MapLibre stabilizes to local import, remove those origins to tighten `script-src`. | `next.config.ts`, `middleware.ts` | Low |
| **P3 — X-Content-Type-Options** | `X-Content-Type-Options` | **No fix required — PASS.** Keep `nosniff` in both layers. | — | — |
| **P4 — Referrer-Policy** | `Referrer-Policy` | **No fix required — PASS.** Keep `strict-origin-when-cross-origin`. | — | — |
| **P5 — X-Frame-Options / frame-ancestors** | `X-Frame-Options` + CSP `frame-ancestors` | **No fix required — PASS.** Retain `DENY` + `frame-ancestors 'none'` (belt-and-suspenders for legacy browsers). If the app ever needs to be framed by a trusted parent, switch to `SAMEORIGIN` + `frame-ancestors 'self' https://trusted.example.com` per baseline. | — | — |
| **P6 — Permissions-Policy** | `Permissions-Policy` | **No fix required — PASS.** Current `camera=(), microphone=(), geolocation=()` meets minimum. Consider expanding to full deny-list (`fullscreen=(), payment=(), usb=()` etc.) when threat model warrants; opt-in per route that needs camera/mic. | — | — |
| **P7 — Hygiene** | `X-Powered-By` | **Add `poweredByHeader: false` to `nextConfig` in `next.config.ts`.** | `next.config.ts` | One line |
| **P8 — Verification** | All | **Adopt Report-Only rollout for future CSP tightening** (skill Step 3: start `Content-Security-Policy-Report-Only` to measure breakage before enforcing). Wire `report-uri` or `report-to` if tightening `script-src` further. | `middleware.ts` | Low |

### Suggested code changes (minimal)

```ts
// next.config.ts — add hygiene + consolidate CSP
const nextConfig: NextConfig = {
  poweredByHeader: false, // P7
  experimental: { instrumentationHook: true } as unknown as { instrumentationHook: boolean },
  async headers() {
    // CSP is authoritative in src/middleware.ts (nonce injection); do not duplicate here.
    return [{ source: "/:path*", headers: SECURITY_HEADERS_WITHOUT_CSP }];
  },
};
```

No `over-permissive` directive to remove; no deprecated value to migrate.

---

## 6. Verification steps (post-deploy, per SKILL Step 5)

```bash
# 1. Local build verification
bun run build && bun run start &
curl -sI http://localhost:3000/ | sort | grep -iE "content-security-policy|strict-transport|x-content-type|x-frame|referrer|permissions-policy|x-powered-by"

# Expect (middleware wins):
# content-security-policy: default-src 'self'; script-src 'self' 'nonce-...' https://cdn.jsdelivr.net https://unpkg.com; ...
# strict-transport-security: max-age=63072000; includeSubDomains; preload
# x-content-type-options: nosniff
# x-frame-options: DENY
# referrer-policy: strict-origin-when-cross-origin
# permissions-policy: camera=(), microphone=(), geolocation=()
# x-powered-by should be absent after P7

# 2. Ensure 401 error path still emits headers
curl -sI http://localhost:3000/api/v1/admin/users | sort | grep -iE "content-security-policy|strict-transport"

# 3. Third-party grade
# https://securityheaders.com/?q=https://<production-host>
# grade A or A+ indicates baseline in place; below A means a header is missing/misconfigured

# 4. CSP breakage check
# Open browser console on a map page; look for CSP violations. If styles/scripts are blocked, confirm
# those tags carry nonce={headers().get('x-nonce')} (see middleware.ts propagating x-nonce).
```

---

## 7. Summary

**6/6 OWASP baseline headers PASS** at effective (middleware) layer. No `missing-header`, no `over-permissive`, no `deprecated-value`. Single `conflicting-source` informational for CSP (dual-source with middleware win — intentional nonce pattern, but should be consolidated to middleware as sole authority). No inline `unsafe-inline`/`unsafe-eval`, no wildcard script sources, no `ALLOW-FROM`. Nonces correctly generated per-request and propagated. Preload-ready HSTS, correct `nosniff`/`DENY`/`strict-origin-when-cross-origin`/disabled `Permissions-Policy`. One hygiene addition recommended: `poweredByHeader: false`.

**Risk rating:** **Low** — headers are hardened to OWASP 2024 baseline; remaining items are maintenance hygiene, not exploitable gaps.

---
*Generated by `security-headers` skill audit (OWASP Secure Headers Project 2024 baseline + Next.js 15 headers docs, verified 2026-04-18 per SKILL.md). Project-local review only; production edge (Vercel/Cloudflare) overrides not assessed — re-verify with `curl -I` against deployed URL.*
