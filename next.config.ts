import type { NextConfig } from "next";

if (process.env.NODE_ENV === "production" && process.env.ALLOW_DEV_BYPASS === "true") {
  throw new Error("ALLOW_DEV_BYPASS must never be enabled in production.");
}

const SECURITY_HEADERS = [
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(self)",
  },
  {
    key: "Content-Security-Policy",
    value: [
      "default-src 'self'",
      // Static/ISR pages cannot carry per-request nonces on Next.js RSC inline scripts;
      // /admin/* and /api/* enforce strict per-request nonces in src/proxy.ts.
      "script-src 'self' 'unsafe-inline' https://challenges.cloudflare.com",
      "frame-src https://challenges.cloudflare.com",
      "object-src 'none'",
      "base-uri 'self'",
      "frame-ancestors 'none'",
      // 'unsafe-inline' required: React styles via inline style={} (see src/proxy.ts)
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "font-src 'self' https://fonts.gstatic.com https://*.openfreemap.org",
      "img-src 'self' data: blob: https://*.dvara.org https://*.cloudfront.net https://*.amazonaws.com https://*.basemaps.cartocdn.com https://*.openstreetmap.org https://*.openfreemap.org",
      "connect-src 'self' https://*.dvara.org https://*.cloudfront.net https://*.basemaps.cartocdn.com https://*.openstreetmap.org https://*.openfreemap.org",
      "worker-src 'self' blob:",
      "form-action 'self'",
    ].join("; "),
  },
];

const nextConfig: NextConfig = {
  // MapLibre v6 ESM has dynamic worker imports incompatible with Turbopack.
  // We load it via CDN script tag instead.
  // NOTE (Next 16): instrumentation.js is available by default — no
  // experimental.instrumentationHook needed (dev warns it is unrecognized).
  // optimizePackageImports stays under experimental: dev lists it as a valid
  // experiment and the installed NextConfig type has no top-level key.
  // eslint-disable-next-line @typescript-eslint/ban-ts-comment
  // @ts-ignore — optimizePackageImports type moved across Next versions; runtime is correct
  experimental: {
    optimizePackageImports: ["lucide-react"],
  } as unknown as { optimizePackageImports: string[] },
  // Silence Next.js 16 Turbopack + webpack config coexistence error in production builds
  turbopack: {},
  // Ensure server-only deps (pg) are not bundled into client chunks
  serverExternalPackages: ["pg", "pgpass"],
  // Enforce TypeScript checks during builds (P1.5).
  typescript: {
    ignoreBuildErrors: false,
  },
  webpack: (config, { isServer }) => {
    if (!isServer) {
      config.resolve.fallback = {
        ...(config.resolve.fallback ?? {}),
        fs: false,
        net: false,
        tls: false,
        dns: false,
        pg: false,
        "pg-native": false,
        util: false,
      };
      // Prevent pg and its deps from being bundled into client
      config.externals = [...(config.externals ?? []), { pg: "commonjs pg", pgpass: "commonjs pgpass" }];
    }
    return config;
  },
  async headers() {
    return [{ source: "/:path*", headers: SECURITY_HEADERS }];
  },
};

export default nextConfig;
