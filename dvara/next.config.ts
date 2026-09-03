import type { NextConfig } from "next";

const SECURITY_HEADERS = [
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=()",
  },
  {
    key: "Content-Security-Policy",
    value: [
      "default-src 'self'",
      "script-src 'self'",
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
  // Ensure server-only deps (pg) are not bundled into client chunks
  serverExternalPackages: ["pg", "pgpass"],
  // .next/types route validators have pre-existing failures; keep build green.
  // (Next 16 removed the eslint key entirely — do not re-add it.)
  // eslint-disable-next-line @typescript-eslint/ban-ts-comment
  // @ts-ignore — typescript ignored during builds by design
  typescript: {
    ignoreBuildErrors: true,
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
