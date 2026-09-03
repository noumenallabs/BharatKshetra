export function buildSecurityHeaders(): Record<string, string> {
  const csp = [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://cdn.jsdelivr.net https://unpkg.com", // Next.js inline + MapLibre
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com https://*.openfreemap.org",
    "img-src 'self' data: blob: https://*.dvara.org https://*.cloudfront.net https://*.amazonaws.com https://*.basemaps.cartocdn.com https://*.openstreetmap.org https://*.openfreemap.org",
    "connect-src 'self' https://*.dvara.org https://*.cloudfront.net https://*.basemaps.cartocdn.com https://*.openstreetmap.org https://*.openfreemap.org",
    "worker-src 'self' blob:",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join("; ");
  return {
    "Content-Security-Policy": csp,
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Permissions-Policy": "camera=(), microphone=(), geolocation=(self)",
    "Strict-Transport-Security": "max-age=31536000; includeSubDomains; preload",
    "X-DNS-Prefetch-Control": "off",
  };
}
