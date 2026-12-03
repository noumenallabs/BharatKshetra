import { getDb, createUuidV7, sql } from "@/lib/db";
import { geographyRepository } from "@/lib/repositories/geography-repository";
import { templeRepository, type TempleFilterParams } from "@/lib/repositories/temple-repository";
import type { Filters, Locale, TempleSummary } from "@/lib/domain/schemas";

// Correction categories that dispute factual content (vs. logistics/other).
// On auto-admitted records these delist the temple until an admin verifies.
const FACTUAL_CORRECTION_CATEGORIES = ["sthala_purana", "epigraphy", "architecture", "coordinates"];

export interface PublicState {
  id: string;
  code: string;
  slug: string;
  name: { en: string; te: string | null };
  countryCode: "IN";
  districtCount: number;
  publishedTempleCount: number;
  boundaryVersionId: string;
  status: "active";
}

export interface PublicDistrictSummary {
  id: string;
  code: string;
  slug: string;
  name: { en: string; te: string | null };
  centroid: { latitude: number; longitude: number };
  templeCount: number;
  hasMatch: boolean;
  geometry?: unknown;
}

export interface PublicDistrictDetail {
  id: string;
  stateId: string;
  code: string;
  slug: string;
  name: { en: string; te: string | null };
  publishedTempleCount: number;
  centroid: { latitude: number; longitude: number };
  headquarters?: string;
  coverageNote?: string;
  featuredTemples?: Array<{ id: string; slug: string; name: { primary: string; local: string | null } }>;
}

export interface PublicTempleQueryParams extends TempleFilterParams {
  stateSlug?: string;
  district?: string;
}

export interface PublicTempleListResult {
  items: TempleSummary[];
  hasMore: boolean;
  nextCursor: string | null;
  total?: number;
}

export interface PublicSearchResult {
  query: string;
  results: Array<{
    id: string;
    kind: "temple" | "district";
    slug: string;
    title: string;
    titleTe?: string;
    subtitle: string;
    districtSlug: string;
    districtName?: string;
    evidenceTier?: string;
    rankScore?: number;
  }>;
  nextCursor: string | null;
}

export interface PublicRouteSummary {
  id: string;
  slug: string;
  title: { en: string; te: string | null };
  summary: { en: string; te: string | null };
  theme: string;
  geographicSpan: string;
  suggestedDuration: string | null;
  transportCaveat: string | null;
  isIllustrativeLine: boolean;
  stopCount: number;
  sourceStatusLabel: string;
}

export interface PublicRouteDetail {
  id: string;
  slug: string;
  title: { en: string; te: string | null };
  summary: { en: string; te: string | null };
  theme: string;
  geographicSpan: string;
  suggestedDuration: string | null;
  transportCaveat: string | null;
  isIllustrativeLine: boolean;
  stops: Array<{
    id: string;
    stopOrder: number;
    templeId: string;
    templeSlug: string;
    name: { primary: string; local: string | null };
    location: { latitude: number; longitude: number };
    note?: { en: string | null; te: string | null };
  }>;
}

export interface PublicCorrectionInput {
  templeId?: string;
  templeSlug?: string;
  templeName: string;
  submittedBy: string;
  email: string;  category: string;
  proposedChanges: string;
  sourceReferences?: string;
  consentGiven?: boolean;
}

export class PublicCatalogService {
  /**
   * Fetch active state metadata by slug (default: "andhra-pradesh")
   */
  async getStateBySlug(slug: string = "andhra-pradesh") {
    return await geographyRepository.getStateBySlug(slug);
  }

  /**
   * Fetch active state metadata with authoritative published counts
   */
  async getState(slug: string = "andhra-pradesh"): Promise<PublicState | null> {
    const db = getDb();

    if (slug === "all" || slug === "pan-india") {
      const districtCountRes = await db
        .selectFrom("districts")
        .select(db.fn.countAll().as("count"))
        .where("status", "=", "active")
        .executeTakeFirst();

      const templeCountRes = await db
        .selectFrom("temples")
        .select(db.fn.countAll().as("count"))
        .where("status", "=", "published")
        .executeTakeFirst();

      return {
        id: "pan-india",
        code: "IN",
        slug: "all",
        name: { en: "All India", te: "అఖిల భారత" },
        countryCode: "IN",
        districtCount: Number(districtCountRes?.count ?? 0),
        publishedTempleCount: Number(templeCountRes?.count ?? 0),
        boundaryVersionId: "soi-india-v1",
        status: "active",
      };
    }

    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(slug);
    const state = await db
      .selectFrom("states")
      .selectAll()
      .where((eb) =>
        isUuid
          ? eb.or([eb("slug", "=", slug), eb("id", "=", slug), eb("code", "=", slug.toUpperCase())])
          : eb.or([eb("slug", "=", slug), eb("code", "=", slug.toUpperCase())])
      )
      .where("status", "=", "active")
      .executeTakeFirst();

    if (!state) return null;

    const templeCountRes = await db
      .selectFrom("temples")
      .select(db.fn.countAll().as("count"))
      .where("state_id", "=", state.id)
      .where("status", "=", "published")
      .executeTakeFirst();

    const districtCountRes = await db
      .selectFrom("districts")
      .select(db.fn.countAll().as("count"))
      .where("state_id", "=", state.id)
      .where("status", "=", "active")
      .executeTakeFirst();

    return {
      id: state.id,
      code: state.code,
      slug: state.slug,
      name: { en: state.name_en, te: state.name_te },
      countryCode: "IN",
      districtCount: Number(districtCountRes?.count ?? 0),
      publishedTempleCount: Number(templeCountRes?.count ?? 0),
      boundaryVersionId: state.boundary_version_id,
      status: "active",
    };
  }

  /**
   * Fetch state with authoritative published counts
   */
  async getStateWithCounts(stateSlugOrId: string = "andhra-pradesh") {
    return await this.getState(stateSlugOrId);
  }

  /**
   * List districts for a state with dynamic aggregate published temple counts.
   * If stateSlugOrId is "all", "pan-india", or omitted, retrieves all districts nationwide.
   */
  async listDistricts(
    stateSlugOrId: string = "all",
    filters?: Filters,
    _options?: { includeGeometry?: boolean; locale?: Locale }
  ): Promise<PublicDistrictSummary[]> {
    if (!stateSlugOrId || stateSlugOrId === "all" || stateSlugOrId === "pan-india") {
      const rows = await geographyRepository.listDistricts(null, filters);
      return rows.map((r) => ({
        id: r.id,
        code: r.code,
        slug: r.slug,
        name: { en: r.nameEn, te: r.nameTe },
        centroid: { latitude: r.centroidLat, longitude: r.centroidLng },
        templeCount: r.templeCount,
        hasMatch: r.hasMatch,
      }));
    }

    const state = await this.getStateBySlug(stateSlugOrId);
    if (!state) return [];

    const rows = await geographyRepository.listDistricts(state.id, filters);

    return rows.map((r) => ({
      id: r.id,
      code: r.code,
      slug: r.slug,
      name: { en: r.nameEn, te: r.nameTe },
      centroid: { latitude: r.centroidLat, longitude: r.centroidLng },
      templeCount: r.templeCount,
      hasMatch: r.hasMatch,
    }));
  }

  /**
   * Convenience alias for getDistricts
   */
  async getDistricts(
    stateSlugOrId: string = "all",
    filters?: Filters,
    options?: { includeGeometry?: boolean; locale?: Locale }
  ) {
    return await this.listDistricts(stateSlugOrId, filters, options);
  }

  /**
   * Fetch single district by slug with published temple count and featured temples
   */
  async getDistrict(stateSlugOrId: string = "andhra-pradesh", districtSlug: string): Promise<PublicDistrictDetail | null> {
    const db = getDb();
    const state = await this.getStateBySlug(stateSlugOrId);
    if (!state) return null;

    const district = await db
      .selectFrom("districts as d")
      .select([
        "d.id",
        "d.state_id as stateId",
        "d.code",
        "d.slug",
        "d.name_en as nameEn",
        "d.name_te as nameTe",
        "d.centroid_lat as centroidLat",
        "d.centroid_lng as centroidLng",
      ])
      .where("d.slug", "=", districtSlug)
      .where("d.status", "=", "active")
      .where("d.state_id", "=", state.id)
      .executeTakeFirst();

    if (!district) return null;

    const countRes = await db
      .selectFrom("temples")
      .select(db.fn.countAll().as("count"))
      .where("district_id", "=", district.id)
      .where("status", "=", "published")
      .executeTakeFirst();

    const featuredTemples = await db
      .selectFrom("temples")
      .select(["id", "canonical_slug as slug", "name_en as nameEn", "name_te as nameTe"])
      .where("district_id", "=", district.id)
      .where("status", "=", "published")
      .orderBy("prominence", "asc")
      .limit(6)
      .execute();

    return {
      id: district.id,
      stateId: district.stateId,
      code: district.code,
      slug: district.slug,
      name: { en: district.nameEn, te: district.nameTe },
      publishedTempleCount: Number(countRes?.count ?? 0),
      centroid: { latitude: district.centroidLat, longitude: district.centroidLng },
      featuredTemples: featuredTemples.map((t) => ({
        id: t.id,
        slug: t.slug,
        name: { primary: t.nameEn, local: t.nameTe },
      })),
    };
  }

  /**
   * Fetch district by slug (alias)
   */
  async getDistrictBySlug(slug: string, stateSlug: string = "andhra-pradesh") {
    return await this.getDistrict(stateSlug, slug);
  }

  /**
   * List published temples with multi-facet filtering and cursor pagination
   */
  async listTemples(
    stateSlugOrId: string = "all",
    params: PublicTempleQueryParams = {}
  ): Promise<PublicTempleListResult> {
    const filterParams: TempleFilterParams = {
      ...params,
      districtSlug: params.district || params.districtSlug,
    };

    if (!stateSlugOrId || stateSlugOrId === "all" || stateSlugOrId === "pan-india") {
      return await templeRepository.listPublishedTemples(null, filterParams);
    }

    const state = await this.getStateBySlug(stateSlugOrId);
    if (!state) {
      return { items: [], hasMore: false, nextCursor: null, total: 0 };
    }

    return await templeRepository.listPublishedTemples(state.id, filterParams);
  }

  /**
   * Alias for getTemples
   */
  async getTemples(params: PublicTempleQueryParams) {
    const stateSlug = params.stateSlug || "all";
    return await this.listTemples(stateSlug, params);
  }

  /**
   * Fetch single published temple detail.
   * If an immutable revision snapshot exists in `record_revisions`, returns that snapshot.
   * Otherwise projects from joined relational tables.
   * Strictly fails closed (returns null) for unpublished or non-existent temples.
   */
  async getTemple(
    stateSlugOrId: string = "all",
    templeSlug: string,
    locale: Locale = "en"
  ) {
    const db = getDb();
    const isAll = !stateSlugOrId || stateSlugOrId === "all" || stateSlugOrId === "pan-india";
    const state = isAll ? null : await this.getStateBySlug(stateSlugOrId);
    if (!isAll && !state) return null;

    // Guard uuid comparison: binding a slug (e.g. "synth-temple-10-ntr") as
    // t.id raises `invalid input syntax for type uuid` in Postgres. Same guard
    // as geography-repository getDistrictBySlug.
    const isUuidTemple = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(templeSlug);
    // Check if published temple exists and has a recorded immutable revision snapshot
    let templeQuery = db
      .selectFrom("temples as t")
      .leftJoin("record_revisions as rr", "rr.id", "t.published_revision_id")
      .select([
        "t.id",
        "t.state_id as stateId",
        "t.canonical_slug as slug",
        "t.status",
        "t.published_revision_id as revisionId",
        "rr.snapshot",
      ])
      .where((eb) =>
        isUuidTemple
          ? eb.or([eb("t.canonical_slug", "=", templeSlug), eb("t.id", "=", templeSlug)])
          : eb("t.canonical_slug", "=", templeSlug)
      )
      .where("t.status", "=", "published"); // Fail closed!

    if (state) {
      templeQuery = templeQuery.where("t.state_id", "=", state.id);
    }

    const temple = await templeQuery.executeTakeFirst();
    if (!temple) return null;

    if (temple.snapshot && typeof temple.snapshot === "object") {
      const snap = temple.snapshot as Record<string, unknown>;
      return {
        ...snap,
        locale,
        revisionId: temple.revisionId ?? temple.id,
      };
    }

    return await templeRepository.getPublishedTempleBySlug(temple.stateId, temple.slug, locale);
  }

  /**
   * Alias for getTempleBySlug
   */
  async getTempleBySlug(slug: string, stateSlug: string = "all", locale: Locale = "en") {
    return await this.getTemple(stateSlug, slug, locale);
  }

  /**
   * PostgreSQL Full-Text Search combining:
   * 1. tsvector English ranking (search_document_en)
   * 2. pg_trgm trigram similarity on English & Telugu names
   * 3. unaccent normalization
   * 4. Multi-entity search across published Temples and active Districts nationwide
   */
  async search(
    query: string,
    locale: Locale = "en",
    options: { limit?: number; cursor?: string; stateSlug?: string } = {}
  ): Promise<PublicSearchResult> {
    const db = getDb();
    const q = query.trim();
    if (!q) return { query: "", results: [], nextCursor: null };

    const limit = Math.min(Math.max(options.limit ?? 10, 1), 20);
    const isStateFiltered = Boolean(options.stateSlug && options.stateSlug !== "all" && options.stateSlug !== "pan-india");
    let stateId: string | null = null;
    if (isStateFiltered) {
      const state = await this.getStateBySlug(options.stateSlug!);
      if (!state) return { query: q, results: [], nextCursor: null };
      stateId = state.id;
    }

    // 1. Search Published Temples
    let templeQuery = db
      .selectFrom("temples as t")
      .innerJoin("districts as d", "d.id", "t.district_id")
      .innerJoin("states as s", "s.id", "t.state_id")
      .select([
        "t.id",
        "t.canonical_slug as slug",
        "t.name_en as nameEn",
        "t.name_te as nameTe",
        "t.locality_en as localityEn",
        "t.locality_te as localityTe",
        "d.name_en as districtName",
        "d.slug as districtSlug",
        "s.name_en as stateName",
        "t.prominence",
        "t.evidence_tier as evidenceTier",
      ])
      .select(
        sql<number>`(
          -- FTS English rank (weight: 5.0)
          coalesce(ts_rank_cd(t.search_document_en, plainto_tsquery('english', unaccent(${q}))), 0) * 5.0
          -- Trigram similarity on English name (weight: 4.0)
          + (similarity(unaccent(t.name_en), unaccent(${q})) * 4.0)
          -- Trigram similarity on Telugu name (weight: 4.0)
          + (similarity(coalesce(t.name_te, ''), ${q}) * 4.0)
          -- Exact name match boost (weight: 8.0)
          + (CASE WHEN lower(unaccent(t.name_en)) = lower(unaccent(${q})) OR t.name_te = ${q} THEN 8.0 ELSE 0.0 END)
          -- Name prefix match boost (weight: 4.0)
          + (CASE WHEN lower(unaccent(t.name_en)) LIKE lower(unaccent(${q})) || '%' OR t.name_te LIKE ${q} || '%' THEN 4.0 ELSE 0.0 END)
          -- Editorial prominence boost (weight: 1.0)
          + (CASE WHEN t.prominence = 'flagship' THEN 1.0 ELSE 0.0 END)
          -- Evidence tier ordering: governed above source-attributed above community
          + (CASE t.evidence_tier WHEN 'governed' THEN 1.0 WHEN 'source_attributed' THEN 0.5 ELSE 0.0 END)
        )`.as("rankScore")
      )
      .where("t.status", "=", "published")
      .where((eb) =>
        eb.or([
          sql<boolean>`t.search_document_en @@ plainto_tsquery('english', unaccent(${q}))`,
          sql<boolean>`similarity(unaccent(t.name_en), unaccent(${q})) > 0.2`,
          sql<boolean>`similarity(coalesce(t.name_te, ''), ${q}) > 0.2`,
          sql<boolean>`unaccent(t.name_en) ILIKE '%' || unaccent(${q}) || '%'`,
          sql<boolean>`t.name_te ILIKE '%' || ${q} || '%'`,
          sql<boolean>`unaccent(t.locality_en) ILIKE '%' || unaccent(${q}) || '%'`,
          eb.exists(
            eb
              .selectFrom("temple_names as tn")
              .whereRef("tn.temple_id", "=", "t.id")
              .where((ebTn) =>
                ebTn.or([
                  sql<boolean>`similarity(unaccent(tn.text), unaccent(${q})) > 0.25`,
                  sql<boolean>`unaccent(tn.text) ILIKE '%' || unaccent(${q}) || '%'`,
                ])
              )
          ),
        ])
      );

    if (stateId) {
      templeQuery = templeQuery.where("t.state_id", "=", stateId);
    }

    const templeResults = await templeQuery
      .orderBy(sql`"rankScore"`, "desc")
      .orderBy("t.name_en", "asc")
      .limit(limit)
      .execute();

    // 2. Search Active Districts
    let districtQuery = db
      .selectFrom("districts as d")
      .innerJoin("states as s", "s.id", "d.state_id")
      .select([
        "d.id",
        "d.slug",
        "d.name_en as nameEn",
        "d.name_te as nameTe",
        "d.code",
        "s.name_en as stateName",
      ])
      .select(
        sql<number>`(
          (similarity(unaccent(d.name_en), unaccent(${q})) * 5.0)
          + (similarity(coalesce(d.name_te, ''), ${q}) * 5.0)
          + (CASE WHEN lower(unaccent(d.name_en)) = lower(unaccent(${q})) OR d.name_te = ${q} THEN 8.0 ELSE 0.0 END)
          + (CASE WHEN lower(unaccent(d.name_en)) LIKE lower(unaccent(${q})) || '%' THEN 4.0 ELSE 0.0 END)
        )`.as("rankScore")
      )
      .where("d.status", "=", "active")
      .where((eb) =>
        eb.or([
          sql<boolean>`similarity(unaccent(d.name_en), unaccent(${q})) > 0.2`,
          sql<boolean>`similarity(coalesce(d.name_te, ''), ${q}) > 0.2`,
          sql<boolean>`unaccent(d.name_en) ILIKE '%' || unaccent(${q}) || '%'`,
          sql<boolean>`d.name_te ILIKE '%' || ${q} || '%'`,
          sql<boolean>`d.code ILIKE ${q}`,
        ])
      );

    if (stateId) {
      districtQuery = districtQuery.where("d.state_id", "=", stateId);
    }

    const districtResults = await districtQuery
      .orderBy(sql`"rankScore"`, "desc")
      .limit(5)
      .execute();

    const results: PublicSearchResult["results"] = [];

    for (const d of districtResults) {
      results.push({
        id: d.id,
        kind: "district",
        slug: d.slug,
        title: locale === "te" && d.nameTe ? d.nameTe : d.nameEn,
        titleTe: d.nameTe || undefined,
        subtitle: `${d.code} District • ${d.stateName}`,
        districtSlug: d.slug,
        districtName: d.nameEn,
        rankScore: Number(d.rankScore),
      });
    }

    for (const t of templeResults) {
      const loc = locale === "te" && t.localityTe ? t.localityTe : t.localityEn;
      const subtitle = [loc, t.districtName, t.stateName].filter(Boolean).join(" • ");
      results.push({
        id: t.id,
        kind: "temple",
        slug: t.slug,
        title: locale === "te" && t.nameTe ? t.nameTe : t.nameEn,
        titleTe: t.nameTe || undefined,
        subtitle,
        districtSlug: t.districtSlug,
        districtName: t.districtName,
        evidenceTier: t.evidenceTier,
        rankScore: Number(t.rankScore),
      });
    }

    results.sort((a, b) => (b.rankScore ?? 0) - (a.rankScore ?? 0));

    return {
      query: q,
      results: results.slice(0, limit),
      nextCursor: null,
    };
  }

  /**
   * List published sacred routes
   */
  async listRoutes(stateSlugOrId: string = "andhra-pradesh"): Promise<PublicRouteSummary[]> {
    const db = getDb();
    const state = await this.getStateBySlug(stateSlugOrId);
    if (!state) return [];

    const routes = await db
      .selectFrom("sacred_routes as r")
      .select([
        "r.id",
        "r.slug",
        "r.title_en as titleEn",
        "r.title_te as titleTe",
        "r.summary_en as summaryEn",
        "r.summary_te as summaryTe",
        "r.theme",
        "r.geographic_span as geographicSpan",
        "r.suggested_duration as suggestedDuration",
        "r.transport_caveat as transportCaveat",
        "r.is_illustrative_line as isIllustrativeLine",
        "r.source_status_label as sourceStatusLabel",
      ])
      .where("r.state_id", "=", state.id)
      .where("r.status", "=", "published")
      .orderBy("r.created_at", "asc")
      .execute();

    const routeIds = routes.map((r) => r.id);
    const stopCounts =
      routeIds.length > 0
        ? await db
            .selectFrom("sacred_route_stops")
            .select(["route_id as routeId", db.fn.countAll().as("count")])
            .where("route_id", "in", routeIds)
            .groupBy("route_id")
            .execute()
        : [];

    return routes.map((r) => {
      const stopCount = Number(stopCounts.find((sc) => sc.routeId === r.id)?.count ?? 0);
      return {
        id: r.id,
        slug: r.slug,
        title: { en: r.titleEn, te: r.titleTe },
        summary: { en: r.summaryEn, te: r.summaryTe },
        theme: r.theme,
        geographicSpan: r.geographicSpan,
        suggestedDuration: r.suggestedDuration,
        transportCaveat: r.transportCaveat,
        isIllustrativeLine: r.isIllustrativeLine,
        stopCount,
        sourceStatusLabel: r.sourceStatusLabel,
      };
    });
  }

  /**
   * Alias for getRoutes
   */
  async getRoutes(stateSlugOrId: string = "andhra-pradesh", _locale: Locale = "en") {
    return await this.listRoutes(stateSlugOrId);
  }

  /**
   * Fetch single published sacred route detail with ordered stops
   */
  async getRoute(stateSlugOrId: string = "andhra-pradesh", routeSlug: string): Promise<PublicRouteDetail | null> {
    const db = getDb();
    const state = await this.getStateBySlug(stateSlugOrId);
    if (!state) return null;

    const route = await db
      .selectFrom("sacred_routes as r")
      .selectAll("r")
      .where("r.slug", "=", routeSlug)
      .where("r.state_id", "=", state.id)
      .where("r.status", "=", "published")
      .executeTakeFirst();

    if (!route) return null;

    const stops = await db
      .selectFrom("sacred_route_stops as srs")
      .innerJoin("temples as t", "t.id", "srs.temple_id")
      .select([
        "srs.id",
        "srs.stop_order as stopOrder",
        "srs.note_en as noteEn",
        "srs.note_te as noteTe",
        "t.id as templeId",
        "t.canonical_slug as templeSlug",
        "t.name_en as templeNameEn",
        "t.name_te as templeNameTe",
        "t.latitude",
        "t.longitude",
      ])
      .where("srs.route_id", "=", route.id)
      .where("t.status", "=", "published")
      .orderBy("srs.stop_order", "asc")
      .execute();

    return {
      id: route.id,
      slug: route.slug,
      title: { en: route.title_en, te: route.title_te },
      summary: { en: route.summary_en, te: route.summary_te },
      theme: route.theme,
      geographicSpan: route.geographic_span,
      suggestedDuration: route.suggested_duration,
      transportCaveat: route.transport_caveat,
      isIllustrativeLine: route.is_illustrative_line,
      stops: stops.map((s) => ({
        id: s.id,
        stopOrder: s.stopOrder,
        templeId: s.templeId,
        templeSlug: s.templeSlug,
        name: { primary: s.templeNameEn, local: s.templeNameTe },
        location: { latitude: s.latitude, longitude: s.longitude },
        note: { en: s.noteEn, te: s.noteTe },
      })),
    };
  }

  /**
   * Alias for getRouteBySlug
   */
  async getRouteBySlug(slug: string, stateSlug: string = "andhra-pradesh", _locale: Locale = "en") {
    return await this.getRoute(stateSlug, slug);
  }

  /**
   * Retrieve saved temple summaries by ID array
   */
  async getSavedTemples(templeIds: string[]) {
    if (!templeIds || templeIds.length === 0) return [];
    const db = getDb();
    const state = await this.getStateBySlug("andhra-pradesh");
    if (!state) return [];

    const rows = await db
      .selectFrom("temples as t")
      .innerJoin("districts as d", "d.id", "t.district_id")
      .selectAll("t")
      .select([
        "d.id as districtId",
        "d.name_en as districtName",
        "d.slug as districtSlug",
        "d.name_te as districtNameTe",
      ])
      .where("t.id", "in", templeIds)
      .where("t.status", "=", "published")
      .execute();

    return rows.map((r) => ({
      id: r.id,
      slug: r.canonical_slug,
      name: {
        primary: r.name_en,
        local: r.name_te,
      },
      district: {
        id: r.districtId,
        slug: r.districtSlug,
        name: r.districtName,
        localName: r.districtNameTe,
      },
      locality: r.locality_en,
      tradition: "General Hindu",
      settings: ["Town"],
      location: {
        latitude: r.latitude,
        longitude: r.longitude,
        accuracy: r.point_accuracy,
      },
      scheduleStatus: "verified",
      sourceStatus: "reviewed",
      saved: true,
      canonicalUrl: `/andhra-pradesh/temples/${r.canonical_slug}`,
    }));
  }

  /**
   * Submit a public correction suggestion into PostgreSQL
   */
  async submitCorrection(input: PublicCorrectionInput): Promise<{ id: string; status: string }> {
    const db = getDb();
    // Static TEMPLES_DATA ids (e.g. "temple-tirumala-venkateswara") are not DB
    // UUIDs — binding one as temple_id raises invalid-UUID/FK 500s. Only use a
    // supplied templeId when UUID-shaped AND present; else resolve via slug.
    const uuidRe = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    let resolvedTempleId: string | undefined;
    if (input.templeId && uuidRe.test(input.templeId)) {
      const ex = await db
        .selectFrom("temples")
        .select(["id"])
        .where("id", "=", input.templeId)
        .executeTakeFirst();
      if (ex) resolvedTempleId = ex.id;
    }

    if (!resolvedTempleId && input.templeSlug) {
      const t = await db
        .selectFrom("temples")
        .select(["id"])
        .where("canonical_slug", "=", input.templeSlug)
        .executeTakeFirst();
      if (t) resolvedTempleId = t.id;
    }

    const id = createUuidV7();

    await db
      .insertInto("correction_submissions")
      .values({
        id,
        temple_id: resolvedTempleId || null,
        field: input.category || "general",
        suggested_correction: input.proposedChanges,
        source_url: input.sourceReferences || null,
        contact_email: input.email || null,
        consent_given: input.consentGiven ?? true,
        status: "new",
      })
      .execute();

    // Post-publish QA for auto-admitted records: a factual correction delists
    // the record immediately (published → correction_required; public reads
    // filter status='published') until an admin verifies and republishes.
    // Non-factual categories and governed records just queue for triage.
    if (resolvedTempleId && FACTUAL_CORRECTION_CATEGORIES.includes(input.category as any)) {
      const t = await db
        .selectFrom("temples")
        .select(["id", "status", "evidence_tier"])
        .where("id", "=", resolvedTempleId)
        .executeTakeFirst();
      if (t && t.status === "published" && t.evidence_tier !== "governed") {
        const now = new Date().toISOString();
        await db
          .updateTable("temples")
          .set({ status: "correction_required", updated_at: now } as any)
          .where("id", "=", t.id)
          .where("status", "=", "published")
          .execute();
        await db
          .insertInto("audit_events")
          .values({
            id: createUuidV7(),
            actor_id: "00000000-0000-0000-0000-000000000001",
            action: "correction_delist",
            entity_type: "temple",
            entity_id: t.id,
            actor_role: "system",
            diff: { from: "published", to: "correction_required", correctionId: id, category: input.category } as any,
            request_id: id,
            success: true,
          } as any)
          .execute();
      }
    }

    return { id, status: "accepted" };
  }
}

export const publicCatalogService = new PublicCatalogService();
