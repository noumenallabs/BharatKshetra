import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { v7 as uuidv7 } from "uuid";

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Generate per-request CSP nonce (OWASP baseline requires nonces; next.config is static)
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");

  // Propagate nonce and correlation ID to downstream Server Components via request headers
  // Unified on UUID v7 (time-ordered, sortable) — matches createUuidV7 everywhere else
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  const existingRequestId = request.headers.get("x-request-id") || uuidv7();
  requestHeaders.set("x-request-id", existingRequestId);
  // Propagate OTel trace context (W3C traceparent/baggage) when present and
  // bind requestId into baggage so OTel trace ↔ HTTP correlation align
  const traceparent = request.headers.get("traceparent");
  if (traceparent) requestHeaders.set("traceparent", traceparent);
  const incomingBaggage = request.headers.get("baggage");
  const requestIdBaggage = `request-id=${existingRequestId}`;
  if (incomingBaggage) {
    // Avoid duplicating request-id if already present
    const hasRequestId = incomingBaggage.includes("request-id=");
    requestHeaders.set("baggage", hasRequestId ? incomingBaggage : `${incomingBaggage},${requestIdBaggage}`);
  } else {
    requestHeaders.set("baggage", requestIdBaggage);
  }

  const response = NextResponse.next({
    request: { headers: requestHeaders },
  });

  // 1. Locale Cookie Handling (bharatkshetra.locale, default 'en', 180 days)
  const localeCookie =
    request.cookies.get("bharatkshetra.locale") ||
    request.cookies.get("dvara.locale");
  if (!localeCookie) {
    response.cookies.set("bharatkshetra.locale", "en", {
      maxAge: 180 * 24 * 60 * 60,
      path: "/",
      sameSite: "lax",
    });
  }

  // 2. Request Correlation ID (echo to response) + OTel context
  response.headers.set("x-request-id", existingRequestId);
  if (traceparent) response.headers.set("traceparent", traceparent);
  const baggageOut = requestHeaders.get("baggage");
  if (baggageOut) response.headers.set("baggage", baggageOut);

  // 3. OWASP Secure Headers baseline (6 headers)
  // X-Content-Type-Options
  response.headers.set("X-Content-Type-Options", "nosniff");
  // X-Frame-Options (belt-and-suspenders with CSP frame-ancestors)
  response.headers.set("X-Frame-Options", "DENY");
  // Referrer-Policy
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  // Permissions-Policy - disable by default, opt-in per feature
  response.headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=(self)");
  // Strict-Transport-Security - OWASP baseline max-age=63072000 with subdomains + preload
  response.headers.set("Strict-Transport-Security", "max-age=63072000; includeSubDomains; preload");
  // Cross-Origin-Opener-Policy - isolate top-level browsing context while allowing popups
  response.headers.set("Cross-Origin-Opener-Policy", "same-origin-allow-popups");
  // X-DNS-Prefetch-Control (defense-in-depth, not part of OWASP 6 but harmless)
  response.headers.set("X-DNS-Prefetch-Control", "off");

  // Content-Security-Policy:
  // Dynamic admin/API routes enforce strict per-request nonces (no 'unsafe-inline').
  // Public static/ISR routes are pre-rendered at build time without per-request nonces
  // on Next.js RSC hydration <script> tags, so they require 'unsafe-inline' while
  // keeping script sources strictly restricted to 'self' (plus 'unsafe-eval' in dev).
  const isDynamicStrictRoute = pathname.startsWith("/admin") || pathname.startsWith("/api");
  const scriptSrc = isDynamicStrictRoute
    ? process.env.NODE_ENV === "production"
      ? `script-src 'self' 'nonce-${nonce}'`
      : `script-src 'self' 'nonce-${nonce}' 'unsafe-eval'`
    : process.env.NODE_ENV === "production"
      ? `script-src 'self' 'unsafe-inline'`
      : `script-src 'self' 'unsafe-inline' 'unsafe-eval'`;
  // style-src: 'unsafe-inline' WITHOUT a nonce. React applies ALL component
  // styling via inline style={} attributes, which cannot carry nonces — and per
  // CSP spec, a valid nonce makes browsers IGNORE 'unsafe-inline'. Since this
  // app ships zero <style nonce> blocks (all dynamic styling is inline style={}
  // or stylesheets from 'self'), nonce-less 'unsafe-inline' is the correct call
  // (Next.js officially recommends it for style-src). script-src stays
  // nonce-strict (no unsafe-inline/unsafe-eval in prod) — that is where XSS
  // risk lives; inline styles cannot execute script.
  const csp = [
    "default-src 'self'",
    // Public pages may load Cloudflare Turnstile (corrections spam check); admin/API stay nonce-only.
    isDynamicStrictRoute ? scriptSrc : scriptSrc + " https://challenges.cloudflare.com",
    "frame-src https://challenges.cloudflare.com",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com https://*.openfreemap.org",
    "img-src 'self' data: blob: https://*.bharatkshetra.org https://*.dvara.org https://*.cloudfront.net https://*.amazonaws.com https://*.basemaps.cartocdn.com https://*.openstreetmap.org https://*.openfreemap.org",
    "connect-src 'self' https://*.bharatkshetra.org https://*.dvara.org https://*.cloudfront.net https://*.basemaps.cartocdn.com https://*.openstreetmap.org https://*.openfreemap.org",
    "worker-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'self'",
    "frame-ancestors 'none'",
    "form-action 'self'",
  ].join("; ");
  response.headers.set("Content-Security-Policy", csp);
  // Expose nonce to app for <script nonce={}> and <style nonce={}> (read via headers().get('x-nonce'))
  response.headers.set("x-nonce", nonce);

  // 4. Admin API & Admin UI Protection — lightweight presence check.
  // Full authentication + authorization is enforced per-handler via
  // requireAdminSession()/requirePermission() (fail-closed DB validation).
  // Middleware only provides early 401 for completely anonymous callers in production.
  if (pathname.startsWith("/admin") || pathname.startsWith("/api/v1/admin")) {
    if (process.env.NODE_ENV === "production") {
      const sessionToken =
        request.cookies.get("__Secure-next-auth.session-token") ||
        request.cookies.get("next-auth.session-token") ||
        request.cookies.get("bharatkshetra.session-token") ||
        request.cookies.get("bharatkshetra.session_token") ||
        request.cookies.get("dvara.session-token") ||
        request.cookies.get("dvara.session_token");
      if (!sessionToken) {
        if (pathname.startsWith("/api/")) {
          return NextResponse.json(
            {
              error: {
                code: "UNAUTHORIZED",
                message: "Authentication is required to access this resource.",
                requestId: existingRequestId,
              },
            },
            {
              status: 401,
              headers: {
                "x-request-id": existingRequestId,
                "WWW-Authenticate": 'Bearer realm="bharatkshetra-admin"',
                // Preserve security headers on error responses as well
                "Content-Security-Policy": csp,
                "Strict-Transport-Security": "max-age=63072000; includeSubDomains; preload",
                "X-Content-Type-Options": "nosniff",
                "X-Frame-Options": "DENY",
                "Referrer-Policy": "strict-origin-when-cross-origin",
                "Permissions-Policy": "camera=(), microphone=(), geolocation=(self)",
                "x-nonce": nonce,
              },
            }
          );
        }
        const loginUrl = new URL("/api/auth/signin", request.url);
        loginUrl.searchParams.set("callbackUrl", pathname);
        return NextResponse.redirect(loginUrl);
      }
    }
  }

  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
