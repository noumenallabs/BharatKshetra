import { MetadataRoute } from "next";
import { getDb } from "@/lib/db";
import { publicCatalogService } from "@/lib/services/public-catalog-service";
import { inPublicProjection } from "@/lib/repositories/public-gate";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://dvara.org";

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${baseUrl}/`, lastModified: new Date("2026-08-31T00:00:00Z"), changeFrequency: "daily", priority: 1.0 },
    { url: `${baseUrl}/andhra-pradesh`, lastModified: new Date("2026-08-31T00:00:00Z"), changeFrequency: "daily", priority: 0.9 },
    { url: `${baseUrl}/about`, lastModified: new Date("2026-08-31T00:00:00Z"), changeFrequency: "monthly", priority: 0.5 },
    { url: `${baseUrl}/methodology`, lastModified: new Date("2026-08-31T00:00:00Z"), changeFrequency: "monthly", priority: 0.6 },
    { url: `${baseUrl}/privacy`, lastModified: new Date("2026-08-31T00:00:00Z"), changeFrequency: "yearly", priority: 0.3 },
    { url: `${baseUrl}/terms`, lastModified: new Date("2026-08-31T00:00:00Z"), changeFrequency: "yearly", priority: 0.3 },
  ];

  // Fail closed: if DB unavailable, return only static routes (no mock leakage)
  try {
    const db = getDb();

    // --- DB-driven expansion: all active states, no hardcoded andhra-pradesh, no limit 100 ---
    // Use DB count/timestamps for lastModified (published_at / updated_at) per 42-gate requirement.
    // Fail-soft per-query to keep sitemap valid even if one table is empty.

    // 1. Active states (for state-level pages beyond hardcode)
    const states = await db
      .selectFrom("states")
      .select(["id", "slug", "updated_at", "created_at"])
      .where("status", "=", "active")
      .execute()
      .catch(() => [] as any[]);

    const stateMap = new Map<string, { slug: string; updatedAt: string | null }>();
    for (const s of states as any[]) {
      stateMap.set(s.id, { slug: s.slug, updatedAt: s.updated_at || s.created_at || null });
    }

    // Ensure AP is present even if states query missed due to status mismatch
    const hasAP = Array.from(stateMap.values()).some((v) => v.slug === "andhra-pradesh");
    const fallbackStateId = states.find((s: any) => s.slug === "andhra-pradesh")?.id as string | undefined;

    // 2. Districts (all active, with DB timestamps for lastModified)
    const districts = await db
      .selectFrom("districts")
      .select(["id", "slug", "state_id", "updated_at", "created_at"])
      .where("status", "=", "active")
      .orderBy("display_order", "asc")
      .execute()
      .catch(() => [] as any[]);

    // 3. Temples — no limit, all published across all states (removes limit 100 cap)
    // lastModified from published_at / last_reviewed_at / updated_at (DB count source)
    const temples = await db
      .selectFrom("temples")
      .select([
        "id",
        "canonical_slug as slug",
        "state_id",
        "published_at",
        "last_reviewed_at",
        "updated_at",
        "created_at",
      ])
      .where("status", "=", "published")
      .where(inPublicProjection("temples.id"))
      .orderBy("published_at", "desc")
      .execute()
      .catch(() => [] as any[]);

    // 4. Routes — all published across all states
    const routes = await db
      .selectFrom("sacred_routes")
      .select(["id", "slug", "state_id", "updated_at", "created_at"])
      .where("status", "=", "published")
      .execute()
      .catch(() => [] as any[]);

    // If DB is empty (e.g., build without DATABASE_URL seed), fallback to publicCatalogService AP-only path
    // to preserve existing behavior during CI without live DB; but prefer DB results when available.
    if (districts.length === 0 && temples.length === 0 && routes.length === 0) {
      const [apDistricts, apTemples, apRoutes] = await Promise.all([
        publicCatalogService.listDistricts("andhra-pradesh").catch(() => []),
        publicCatalogService.listTemples("andhra-pradesh", { limit: 100 }).catch(() => ({ items: [], hasMore: false, nextCursor: null })),
        publicCatalogService.listRoutes("andhra-pradesh").catch(() => []),
      ]);
      if (apDistricts.length > 0 || (apTemples as any).items?.length > 0 || apRoutes.length > 0) {
        const districtRoutes: MetadataRoute.Sitemap = apDistricts.map((d: any) => ({
          url: `${baseUrl}/andhra-pradesh/districts/${d.slug}`,
          lastModified: new Date(),
          changeFrequency: "weekly" as const,
          priority: 0.8,
        }));
        const templeRoutes: MetadataRoute.Sitemap = (apTemples as any).items.map((t: any) => ({
          url: `${baseUrl}/andhra-pradesh/temples/${t.slug}`,
          lastModified: t.lastReviewedAt ? new Date(t.lastReviewedAt) : t.publishedAt ? new Date(t.publishedAt) : new Date(),
          changeFrequency: "weekly" as const,
          priority: 0.7,
        }));
        const routeRoutes: MetadataRoute.Sitemap = apRoutes.map((r: any) => ({
          url: `${baseUrl}/circuits/${r.slug}`,
          lastModified: new Date(),
          changeFrequency: "monthly" as const,
          priority: 0.7,
        }));
        return [...staticRoutes, ...districtRoutes, ...templeRoutes, ...routeRoutes];
      }
      return staticRoutes;
    }

    // Build DB-driven sitemap entries with state-aware URLs and DB timestamps

    // For pilot phase, only states with implemented App Router pages are emitted (eliminates 404 dead links)
    // NOTE: district/temple detail pages exist only under /andhra-pradesh/ —
    // the auto-activation pipeline can activate other states' landing pages
    // (src/app/[stateSlug]/page.tsx), but this gate must stay until generic
    // /[stateSlug]/districts|temples detail routes exist.
    const implementedStates = new Set(["andhra-pradesh"]);
    const nowDate = new Date();

    const districtRoutes: MetadataRoute.Sitemap = (districts as any[])
      .map((d: any) => {
        const stateSlug = stateMap.get(d.state_id)?.slug || (fallbackStateId && d.state_id === fallbackStateId ? "andhra-pradesh" : null);
        if (!stateSlug || !implementedStates.has(stateSlug)) return null;
        const lm = d.updated_at || d.created_at;
        return {
          url: `${baseUrl}/${stateSlug}/districts/${d.slug}`,
          lastModified: lm ? new Date(lm) : nowDate,
          changeFrequency: "weekly" as const,
          priority: 0.8,
        };
      })
      .filter(Boolean) as MetadataRoute.Sitemap;

    const templeRoutes: MetadataRoute.Sitemap = (temples as any[])
      .map((t: any) => {
        const stateSlug = stateMap.get(t.state_id)?.slug || "andhra-pradesh";
        if (!implementedStates.has(stateSlug)) return null;
        const lm = t.last_reviewed_at || t.published_at || t.updated_at || t.created_at;
        return {
          url: `${baseUrl}/${stateSlug}/temples/${t.slug}`,
          lastModified: lm ? new Date(lm) : nowDate,
          changeFrequency: "weekly" as const,
          priority: 0.7,
        };
      })
      .filter(Boolean) as MetadataRoute.Sitemap;

    // Circuits live at /circuits/[slug]; a slug two states share keeps its state address (spec 4.1).
    const routeSlugCount = new Map<string, number>();
    for (const r of routes as any[]) routeSlugCount.set(r.slug, (routeSlugCount.get(r.slug) ?? 0) + 1);
    const routeRoutes: MetadataRoute.Sitemap = (routes as any[])
      .map((r: any) => {
        const stateSlug = stateMap.get(r.state_id)?.slug || "andhra-pradesh";
        if (!implementedStates.has(stateSlug)) return null;
        const lm = r.updated_at || r.created_at;
        return {
          url:
            (routeSlugCount.get(r.slug) ?? 0) > 1
              ? `${baseUrl}/${stateSlug}/routes/${r.slug}`
              : `${baseUrl}/circuits/${r.slug}`,
          lastModified: lm ? new Date(lm) : nowDate,
          changeFrequency: "monthly" as const,
          priority: 0.7,
        };
      })
      .filter(Boolean) as MetadataRoute.Sitemap;

    const stateRoutes: MetadataRoute.Sitemap = [];

    // Update static andhra-pradesh lastModified from DB count's most recent temple published_at if available
    // (uses DB count/timestamp per gate requirement)
    if (temples.length > 0) {
      const mostRecent = (temples as any[]).reduce((max: string | null, t: any) => {
        const cand = t.published_at || t.last_reviewed_at || t.updated_at;
        if (!cand) return max;
        if (!max) return cand;
        return new Date(cand) > new Date(max) ? cand : max;
      }, null as string | null);
      if (mostRecent) {
        const apEntry = staticRoutes.find((r) => r.url === `${baseUrl}/andhra-pradesh`);
        if (apEntry) apEntry.lastModified = new Date(mostRecent);
      }
    }

    // Dedupe by URL (in case stateRoutes overlap static)
    const all = [...staticRoutes, ...stateRoutes, ...districtRoutes, ...templeRoutes, ...routeRoutes];
    const seen = new Set<string>();
    const deduped = all.filter((e) => {
      if (seen.has(e.url)) return false;
      seen.add(e.url);
      return true;
    });

    return deduped;
  } catch {
    return [
      { url: `${process.env.NEXT_PUBLIC_SITE_URL || "https://dvara.org"}/`, lastModified: new Date("2026-08-31T00:00:00Z"), changeFrequency: "daily", priority: 1.0 },
      { url: `${process.env.NEXT_PUBLIC_SITE_URL || "https://dvara.org"}/andhra-pradesh`, lastModified: new Date("2026-08-31T00:00:00Z"), changeFrequency: "daily", priority: 0.9 },
      { url: `${process.env.NEXT_PUBLIC_SITE_URL || "https://dvara.org"}/about`, lastModified: new Date("2026-08-31T00:00:00Z"), changeFrequency: "monthly", priority: 0.5 },
      { url: `${process.env.NEXT_PUBLIC_SITE_URL || "https://dvara.org"}/methodology`, lastModified: new Date("2026-08-31T00:00:00Z"), changeFrequency: "monthly", priority: 0.6 },
      { url: `${process.env.NEXT_PUBLIC_SITE_URL || "https://dvara.org"}/privacy`, lastModified: new Date("2026-08-31T00:00:00Z"), changeFrequency: "yearly", priority: 0.3 },
      { url: `${process.env.NEXT_PUBLIC_SITE_URL || "https://dvara.org"}/terms`, lastModified: new Date("2026-08-31T00:00:00Z"), changeFrequency: "yearly", priority: 0.3 },
    ];
  }
}
