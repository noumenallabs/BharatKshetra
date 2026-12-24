import {
  formatMissingTempleProposedChanges,
  normalizeCorrectionStatus,
  type CorrectionStatus,
  type MissingTempleDetails,
} from "@/lib/corrections-helpers";
import { getDb, createUuidV7, sql } from "@/lib/db";
import { geographyRepository } from "@/lib/repositories/geography-repository";
import {
  templeRepository,
  type TempleFilterParams,
} from "@/lib/repositories/temple-repository";
import type { Filters, Locale, TempleSummary } from "@/lib/domain/schemas";
import { inPublicProjection } from "@/lib/repositories/public-gate";
import { hasSetting } from "@/lib/repositories/temple-filters";
import { isUuid } from "@/lib/validations";
import {
  RIVER_CORRIDOR_METERS,
  SACRED_RIVERS,
  SACRED_RIVERS_SOURCE,
  getSacredRiver,
  sacredRiverLine,
  type SacredRiver,
} from "@/lib/geo/sacred-rivers";
import {
  SEARCH_DEFAULT_LIMIT,
  SEARCH_MAX_LIMIT,
  decodeSearchCursor,
  encodeSearchCursor,
  parseSearchSetting,
  parseSearchTradition,
  parseSearchType,
  type SearchTypeParam,
} from "@/lib/search/search-cursor";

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
  /** Slug of the owning state, so nationwide listings can link to district pages. */
  stateSlug?: string | null;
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
  featuredTemples?: Array<{
    id: string;
    slug: string;
    name: { primary: string; local: string | null };
  }>;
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
    kind: "temple" | "district" | "circuit" | "state";
    slug: string;
    title: string;
    titleTe?: string;
    titleLocal?: string;
    titleLocalLang?: string;
    subtitle: string;
    /** Empty for states and circuits. */
    districtSlug: string;
    /** The owning state; for a state result, its own slug. */
    stateSlug?: string;
    districtName?: string;
    /** Primary landscape setting slug from `temple_settings` + `settings` (temples only, omitted when absent). */
    setting?: string;
    /** All landscape setting slugs for the temple (omitted when empty). */
    settings?: string[];
    /** Primary tradition or deity label from `temple_traditions` + `traditions` (temples only, omitted when absent). */
    deity?: string;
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
  email: string;
  category: string;
  proposedChanges: string;
  sourceReferences?: string;
  consentGiven?: boolean;
  missingTemple?: MissingTempleDetails;
}

export interface PublicCorrectionStatus {
  id: string;
  status: CorrectionStatus;
  templeName: string;
  category: string;
  submittedAt: string;
  reviewedAt: string | null;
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
        .where(inPublicProjection("temples.id"))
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

    const slugIsUuid = isUuid(slug);
    const state = await db
      .selectFrom("states")
      .selectAll()
      .where((eb) =>
        slugIsUuid
          ? eb.or([
              eb("slug", "=", slug),
              eb("id", "=", slug),
              eb("code", "=", slug.toUpperCase()),
            ])
          : eb.or([eb("slug", "=", slug), eb("code", "=", slug.toUpperCase())]),
      )
      .where("status", "=", "active")
      .executeTakeFirst();

    if (!state) return null;

    const templeCountRes = await db
      .selectFrom("temples")
      .select(db.fn.countAll().as("count"))
      .where("state_id", "=", state.id)
      .where("status", "=", "published")
      .where(inPublicProjection("temples.id"))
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
    _options?: { includeGeometry?: boolean; locale?: Locale },
  ): Promise<PublicDistrictSummary[]> {
    if (
      !stateSlugOrId ||
      stateSlugOrId === "all" ||
      stateSlugOrId === "pan-india"
    ) {
      const rows = await geographyRepository.listDistricts(null, filters);
      return rows.map((r) => ({
        id: r.id,
        code: r.code,
        slug: r.slug,
        name: { en: r.nameEn, te: r.nameTe },
        centroid: { latitude: r.centroidLat, longitude: r.centroidLng },
        templeCount: r.templeCount,
        hasMatch: r.hasMatch,
        stateSlug: r.stateSlug ?? null,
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
      stateSlug: r.stateSlug ?? state.slug ?? null,
    }));
  }

  /**
   * Convenience alias for getDistricts
   */
  async getDistricts(
    stateSlugOrId: string = "all",
    filters?: Filters,
    options?: { includeGeometry?: boolean; locale?: Locale },
  ) {
    return await this.listDistricts(stateSlugOrId, filters, options);
  }

  /**
   * Fetch single district by slug with published temple count and featured temples
   */
  async getDistrict(
    stateSlugOrId: string = "andhra-pradesh",
    districtSlug: string,
  ): Promise<PublicDistrictDetail | null> {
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
      .where(inPublicProjection("temples.id"))
      .executeTakeFirst();

    const featuredTemples = await db
      .selectFrom("temples")
      .select([
        "id",
        "canonical_slug as slug",
        "name_en as nameEn",
        "name_te as nameTe",
      ])
      .where("district_id", "=", district.id)
      .where("status", "=", "published")
      .where(inPublicProjection("temples.id"))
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
      centroid: {
        latitude: district.centroidLat,
        longitude: district.centroidLng,
      },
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
    params: PublicTempleQueryParams = {},
  ): Promise<PublicTempleListResult> {
    const filterParams: TempleFilterParams = {
      ...params,
      districtSlug: params.district || params.districtSlug,
    };

    if (
      !stateSlugOrId ||
      stateSlugOrId === "all" ||
      stateSlugOrId === "pan-india"
    ) {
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
   * List up to `limit` published temples nearest to a reference coordinate across all states,
   * excluding the current temple and capping results to a regional search radius.
   */
  async listNearbyTemples(params: {
    excludeTempleId: string;
    lat: number;
    lng: number;
    limit?: number;
    radiusMeters?: number;
    locale?: Locale;
  }) {
    return await templeRepository.listNearbyTemples(params);
  }

  /**
   * The sacred rivers as a GeoJSON FeatureCollection, for drawing and tapping on the map.
   * Static: the lines come from the repo, not the database.
   */
  listSacredRivers() {
    return {
      type: "FeatureCollection" as const,
      source: SACRED_RIVERS_SOURCE,
      corridorKm: RIVER_CORRIDOR_METERS / 1000,
      features: SACRED_RIVERS.map((r) => ({
        type: "Feature" as const,
        id: r.slug,
        properties: riverProperties(r),
        geometry: sacredRiverLine(r),
      })),
    };
  }

  /**
   * One sacred river and the published temples within its corridor, ordered source to mouth.
   * Returns null for an unknown river.
   */
  async getRiverTemples(
    slug: string,
    filters: {
      tradition?: string[];
      setting?: string[];
      facility?: string[];
    } = {},
  ) {
    const river = getSacredRiver(slug);
    if (!river) return null;
    const rows = await templeRepository.listTemplesAlongLine({
      line: sacredRiverLine(river),
      corridorMeters: RIVER_CORRIDOR_METERS,
      ...filters,
    });
    return {
      river: {
        ...riverProperties(river),
        corridorKm: RIVER_CORRIDOR_METERS / 1000,
        geometry: sacredRiverLine(river),
      },
      count: rows.length,
      items: rows.map((r) => ({
        id: r.id,
        slug: r.slug,
        name: {
          primary: r.nameEn,
          local: r.nameLocal,
          localLang: r.nameLocalLang,
        },
        state: { slug: r.stateSlug },
        district: {
          slug: r.districtSlug,
          name: r.districtName,
          localName: r.districtNameTe,
        },
        location: {
          latitude: r.latitude,
          longitude: r.longitude,
          pointAccuracy: r.pointAccuracy,
        },
        prominence: r.prominence,
        alongKm: Math.round(r.alongFraction * river.lengthKm),
        distanceFromRiverKm: Math.round(r.distanceM / 100) / 10,
      })),
    };
  }

  /**
   * Fetch single published temple detail, projected from the relational tables.
   * Never returns the `record_revisions` snapshot: that is the internal audit copy
   * (full temple row, every claim including drafts, publisher and reason), not the
   * public shape, and public reads show approved claims only (ADR 0002).
   * Strictly fails closed (returns null) for unpublished or non-existent temples.
   */
  async getTemple(
    stateSlugOrId: string = "all",
    templeSlug: string,
    locale: Locale = "en",
  ) {
    const db = getDb();
    const isAll =
      !stateSlugOrId ||
      stateSlugOrId === "all" ||
      stateSlugOrId === "pan-india";
    const state = isAll ? null : await this.getStateBySlug(stateSlugOrId);
    if (!isAll && !state) return null;

    // Guard uuid comparison: binding a slug (e.g. "synth-temple-10-ntr") as
    // t.id raises `invalid input syntax for type uuid` in Postgres. Same guard
    // as geography-repository getDistrictBySlug.
    const isUuidTemple = isUuid(templeSlug);
    let templeQuery = db
      .selectFrom("temples as t")
      .select(["t.id", "t.state_id as stateId", "t.canonical_slug as slug"])
      .where((eb) =>
        isUuidTemple
          ? eb.or([
              eb("t.canonical_slug", "=", templeSlug),
              eb("t.id", "=", templeSlug),
            ])
          : eb("t.canonical_slug", "=", templeSlug),
      )
      .where("t.status", "=", "published") // Fail closed!
      .where(inPublicProjection("t.id"));

    if (state) {
      templeQuery = templeQuery.where("t.state_id", "=", state.id);
    }

    const temple = await templeQuery.executeTakeFirst();
    if (!temple) return null;

    return await templeRepository.getPublishedTempleBySlug(
      temple.stateId,
      temple.slug,
      locale,
    );
  }

  /**
   * Alias for getTempleBySlug
   */
  async getTempleBySlug(
    slug: string,
    stateSlug: string = "all",
    locale: Locale = "en",
  ) {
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
    options: {
      limit?: number;
      cursor?: string;
      stateSlug?: string;
      type?: SearchTypeParam | string;
      setting?: string;
      tradition?: string;
    } = {},
  ): Promise<PublicSearchResult> {
    const db = getDb();
    const q = query.trim();

    const normalizedType = parseSearchType(options.type);
    if (normalizedType === null) {
      throw Object.assign(
        new Error(
          "type must be one of: all, temple, district, circuit, route, state.",
        ),
        {
          status: 400,
        },
      );
    }

    const normalizedSetting = parseSearchSetting(options.setting);
    if (normalizedSetting === null) {
      throw Object.assign(
        new Error("setting must be a valid landscape setting slug."),
        {
          status: 400,
        },
      );
    }

    const normalizedTradition = parseSearchTradition(options.tradition);
    if (normalizedTradition === null) {
      throw Object.assign(
        new Error("tradition must be a valid tradition slug."),
        {
          status: 400,
        },
      );
    }

    const offset = options.cursor ? decodeSearchCursor(options.cursor) : 0;

    const isStateFiltered = Boolean(
      options.stateSlug &&
      options.stateSlug !== "all" &&
      options.stateSlug !== "pan-india",
    );

    if (!q && !normalizedSetting && !normalizedTradition && !isStateFiltered) {
      return { query: "", results: [], nextCursor: null };
    }

    const limit = Math.min(
      Math.max(options.limit ?? SEARCH_DEFAULT_LIMIT, 1),
      SEARCH_MAX_LIMIT,
    );
    let stateId: string | null = null;
    if (isStateFiltered) {
      const state = await this.getStateBySlug(options.stateSlug!);
      if (!state) return { query: q, results: [], nextCursor: null };
      stateId = state.id;
    }

    // Only temples carry landscape settings and traditions. If either filter is active with a non-temple type, return empty.
    if (
      (normalizedSetting || normalizedTradition) &&
      normalizedType !== "all" &&
      normalizedType !== "temple"
    ) {
      return { query: q, results: [], nextCursor: null };
    }

    const includeTemples =
      normalizedType === "all" || normalizedType === "temple";
    const includeDistricts =
      !normalizedSetting &&
      !normalizedTradition &&
      Boolean(q) &&
      (normalizedType === "all" || normalizedType === "district");
    const includeCircuits =
      !normalizedSetting &&
      !normalizedTradition &&
      Boolean(q) &&
      (normalizedType === "all" || normalizedType === "circuit");
    const includeStates =
      !normalizedSetting &&
      !normalizedTradition &&
      Boolean(q) &&
      !stateId &&
      (normalizedType === "all" || normalizedType === "state");

    const isSingleSource =
      Number(includeTemples) +
        Number(includeDistricts) +
        Number(includeCircuits) +
        Number(includeStates) ===
      1;
    const singleFetchLimit = limit + 1;
    const mergedFetchLimit = offset + limit + 1;

    // 1. Search Published Temples using indexed immutable_unaccent() trigram & FTS predicates
    // inside a read-only transaction when `q` is present so SET LOCAL pg_trgm.similarity_threshold
    // never leaks to pooled connections.
    type TempleSearchRow = {
      id: string;
      slug: string;
      nameEn: string;
      nameTe: string | null;
      nameLocal: string | null;
      nameLocalLang: string | null;
      localityEn: string;
      localityTe: string | null;
      districtName: string;
      districtSlug: string;
      stateName: string;
      stateSlug: string;
      prominence: string;
      evidenceTier: string;
      rankScore: number;
    };

    const templePromise: Promise<TempleSearchRow[]> = !includeTemples
      ? Promise.resolve([])
      : q
        ? db
            .transaction()
            .setAccessMode("read only")
            .execute(async (trx) => {
              await sql`SET LOCAL pg_trgm.similarity_threshold = 0.2`.execute(
                trx,
              );

              let directMatches = trx
                .selectFrom("temples as t")
                .select("t.id as id")
                .where("t.status", "=", "published")
                .where((eb) =>
                  eb.or([
                    sql<boolean>`t.search_document_en @@ plainto_tsquery('english', immutable_unaccent(${q}))`,
                    sql<boolean>`immutable_unaccent(t.name_en) % immutable_unaccent(${q})`,
                    sql<boolean>`t.name_te % ${q}`,
                    sql<boolean>`t.name_local % ${q}`,
                    sql<boolean>`immutable_unaccent(t.name_en) ILIKE '%' || immutable_unaccent(${q}) || '%'`,
                    sql<boolean>`t.name_te ILIKE '%' || ${q} || '%'`,
                    sql<boolean>`t.name_local ILIKE '%' || ${q} || '%'`,
                    sql<boolean>`immutable_unaccent(t.locality_en) ILIKE '%' || immutable_unaccent(${q}) || '%'`,
                  ]),
                );

              if (stateId) {
                directMatches = directMatches.where("t.state_id", "=", stateId);
              }

              const altNameMatches = trx
                .selectFrom("temple_names as tn")
                .select("tn.temple_id as id")
                .where((ebTn) =>
                  ebTn.or([
                    sql<boolean>`(immutable_unaccent(tn.text) % immutable_unaccent(${q}) AND similarity(immutable_unaccent(tn.text), immutable_unaccent(${q})) > 0.25)`,
                    sql<boolean>`immutable_unaccent(tn.text) ILIKE '%' || immutable_unaccent(${q}) || '%'`,
                  ]),
                );

              let templeQuery = trx
                .with("candidate_ids", () =>
                  directMatches.union(altNameMatches),
                )
                .selectFrom("candidate_ids as c")
                .innerJoin("temples as t", "t.id", "c.id")
                .innerJoin("districts as d", "d.id", "t.district_id")
                .innerJoin("states as s", "s.id", "t.state_id")
                .select([
                  "t.id",
                  "t.canonical_slug as slug",
                  "t.name_en as nameEn",
                  "t.name_te as nameTe",
                  "t.name_local as nameLocal",
                  "t.name_local_lang as nameLocalLang",
                  "t.locality_en as localityEn",
                  "t.locality_te as localityTe",
                  "d.name_en as districtName",
                  "d.slug as districtSlug",
                  "s.name_en as stateName",
                  "s.slug as stateSlug",
                  "t.prominence",
                  "t.evidence_tier as evidenceTier",
                ])
                .select(
                  sql<number>`(
                    -- FTS English rank (weight: 5.0)
                    coalesce(ts_rank_cd(t.search_document_en, plainto_tsquery('english', unaccent(${q}))), 0) * 5.0
                    -- Trigram similarity on English name (weight: 4.0)
                    + (similarity(unaccent(t.name_en), unaccent(${q})) * 4.0)
                    -- Trigram similarity on Telugu / local-script name (weight: 4.0)
                    + (GREATEST(similarity(coalesce(t.name_te, ''), ${q}), similarity(coalesce(t.name_local, ''), ${q})) * 4.0)
                    -- Exact name match boost (weight: 8.0)
                    + (CASE WHEN lower(unaccent(t.name_en)) = lower(unaccent(${q})) OR t.name_te = ${q} OR t.name_local = ${q} THEN 8.0 ELSE 0.0 END)
                    -- Name prefix match boost (weight: 4.0)
                    + (CASE WHEN lower(unaccent(t.name_en)) LIKE lower(unaccent(${q})) || '%' OR t.name_te LIKE ${q} || '%' OR t.name_local LIKE ${q} || '%' THEN 4.0 ELSE 0.0 END)
                    -- Editorial prominence boost (weight: 1.0)
                    + (CASE WHEN t.prominence = 'flagship' THEN 1.0 ELSE 0.0 END)
                    -- Evidence tier ordering: governed above source-attributed above community
                    + (CASE t.evidence_tier WHEN 'governed' THEN 1.0 WHEN 'source_attributed' THEN 0.5 ELSE 0.0 END)
                  )`.as("rankScore"),
                )
                .where("t.status", "=", "published")
                .where(inPublicProjection("t.id"));

              if (normalizedSetting) {
                templeQuery = templeQuery.where(
                  hasSetting("t.id", [normalizedSetting]),
                );
              }

              if (normalizedTradition) {
                templeQuery = templeQuery.where((eb) =>
                  eb.exists(
                    eb
                      .selectFrom("temple_traditions as tt")
                      .innerJoin("traditions as tr", "tr.id", "tt.tradition_id")
                      .whereRef("tt.temple_id", "=", "t.id")
                      .where("tr.slug", "=", normalizedTradition),
                  ),
                );
              }

              if (stateId) {
                templeQuery = templeQuery.where("t.state_id", "=", stateId);
              }

              templeQuery = templeQuery
                .orderBy(sql`"rankScore"`, "desc")
                .orderBy("t.name_en", "asc")
                .orderBy("t.id", "asc");

              if (isSingleSource) {
                templeQuery = templeQuery
                  .limit(singleFetchLimit)
                  .offset(offset);
              } else {
                templeQuery = templeQuery.limit(mergedFetchLimit);
              }

              return templeQuery.execute();
            })
        : (() => {
            let templeQuery = db
              .selectFrom("temples as t")
              .innerJoin("districts as d", "d.id", "t.district_id")
              .innerJoin("states as s", "s.id", "t.state_id")
              .select([
                "t.id",
                "t.canonical_slug as slug",
                "t.name_en as nameEn",
                "t.name_te as nameTe",
                "t.name_local as nameLocal",
                "t.name_local_lang as nameLocalLang",
                "t.locality_en as localityEn",
                "t.locality_te as localityTe",
                "d.name_en as districtName",
                "d.slug as districtSlug",
                "s.name_en as stateName",
                "s.slug as stateSlug",
                "t.prominence",
                "t.evidence_tier as evidenceTier",
              ])
              .select(
                sql<number>`(
                  (CASE WHEN t.prominence = 'flagship' THEN 1.0 ELSE 0.0 END)
                  + (CASE t.evidence_tier WHEN 'governed' THEN 1.0 WHEN 'source_attributed' THEN 0.5 ELSE 0.0 END)
                )`.as("rankScore"),
              )
              .where("t.status", "=", "published")
              .where(inPublicProjection("t.id"));

            if (normalizedSetting) {
              templeQuery = templeQuery.where(
                hasSetting("t.id", [normalizedSetting]),
              );
            }

            if (normalizedTradition) {
              templeQuery = templeQuery.where((eb) =>
                eb.exists(
                  eb
                    .selectFrom("temple_traditions as tt")
                    .innerJoin("traditions as tr", "tr.id", "tt.tradition_id")
                    .whereRef("tt.temple_id", "=", "t.id")
                    .where("tr.slug", "=", normalizedTradition),
                ),
              );
            }

            if (stateId) {
              templeQuery = templeQuery.where("t.state_id", "=", stateId);
            }

            templeQuery = templeQuery
              .orderBy(sql`"rankScore"`, "desc")
              .orderBy("t.name_en", "asc")
              .orderBy("t.id", "asc");

            if (isSingleSource) {
              templeQuery = templeQuery.limit(singleFetchLimit).offset(offset);
            } else {
              templeQuery = templeQuery.limit(mergedFetchLimit);
            }

            return templeQuery.execute();
          })();

    // 2. Search Active Districts
    const districtPromise = !includeDistricts
      ? Promise.resolve([])
      : (() => {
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
              "s.slug as stateSlug",
            ])
            .select(
              sql<number>`(
                (similarity(unaccent(d.name_en), unaccent(${q})) * 5.0)
                + (similarity(coalesce(d.name_te, ''), ${q}) * 5.0)
                + (CASE WHEN lower(unaccent(d.name_en)) = lower(unaccent(${q})) OR d.name_te = ${q} THEN 8.0 ELSE 0.0 END)
                + (CASE WHEN lower(unaccent(d.name_en)) LIKE lower(unaccent(${q})) || '%' THEN 4.0 ELSE 0.0 END)
              )`.as("rankScore"),
            )
            .where("d.status", "=", "active")
            .where((eb) =>
              eb.or([
                sql<boolean>`similarity(unaccent(d.name_en), unaccent(${q})) > 0.2`,
                sql<boolean>`similarity(coalesce(d.name_te, ''), ${q}) > 0.2`,
                sql<boolean>`unaccent(d.name_en) ILIKE '%' || unaccent(${q}) || '%'`,
                sql<boolean>`d.name_te ILIKE '%' || ${q} || '%'`,
                sql<boolean>`d.code ILIKE ${q}`,
              ]),
            );

          if (stateId) {
            districtQuery = districtQuery.where("d.state_id", "=", stateId);
          }

          districtQuery = districtQuery
            .orderBy(sql`"rankScore"`, "desc")
            .orderBy("d.name_en", "asc")
            .orderBy("d.id", "asc");

          if (isSingleSource) {
            districtQuery = districtQuery
              .limit(singleFetchLimit)
              .offset(offset);
          } else {
            districtQuery = districtQuery.limit(Math.min(mergedFetchLimit, 50));
          }

          return districtQuery.execute();
        })();

    // 3. Search published circuits (sacred routes) by title.
    const circuitPromise = !includeCircuits
      ? Promise.resolve([])
      : (() => {
          let circuitQuery = db
            .selectFrom("sacred_routes as r")
            .innerJoin("states as s", "s.id", "r.state_id")
            .select([
              "r.id",
              "r.slug",
              "r.title_en as titleEn",
              "r.title_te as titleTe",
              "r.geographic_span as geographicSpan",
              "s.slug as stateSlug",
              "s.name_en as stateName",
            ])
            .select(
              sql<number>`(
                (similarity(unaccent(r.title_en), unaccent(${q})) * 4.0)
                + (similarity(coalesce(r.title_te, ''), ${q}) * 4.0)
                + (CASE WHEN lower(unaccent(r.title_en)) LIKE lower(unaccent(${q})) || '%' THEN 4.0 ELSE 0.0 END)
              )`.as("rankScore"),
            )
            .where("r.status", "=", "published")
            .where((eb) =>
              eb.or([
                sql<boolean>`similarity(unaccent(r.title_en), unaccent(${q})) > 0.2`,
                sql<boolean>`unaccent(r.title_en) ILIKE '%' || unaccent(${q}) || '%'`,
                sql<boolean>`r.title_te ILIKE '%' || ${q} || '%'`,
              ]),
            );
          if (stateId) {
            circuitQuery = circuitQuery.where("r.state_id", "=", stateId);
          }

          circuitQuery = circuitQuery
            .orderBy(sql`"rankScore"`, "desc")
            .orderBy("r.title_en", "asc")
            .orderBy("r.id", "asc");

          if (isSingleSource) {
            circuitQuery = circuitQuery.limit(singleFetchLimit).offset(offset);
          } else {
            circuitQuery = circuitQuery.limit(Math.min(mergedFetchLimit, 50));
          }

          return circuitQuery.execute();
        })();

    // 4. States and union territories by name (only when not already scoped to one state).
    const statePromise = !includeStates
      ? Promise.resolve([])
      : (() => {
          let stateQuery = db
            .selectFrom("states as s")
            .select([
              "s.id",
              "s.slug",
              "s.name_en as nameEn",
              "s.name_te as nameTe",
            ])
            .select(
              sql<number>`(
                (similarity(unaccent(s.name_en), unaccent(${q})) * 5.0)
                + (CASE WHEN lower(unaccent(s.name_en)) LIKE lower(unaccent(${q})) || '%' THEN 4.0 ELSE 0.0 END)
              )`.as("rankScore"),
            )
            .where("s.status", "!=", "archived")
            .where((eb) =>
              eb.or([
                sql<boolean>`similarity(unaccent(s.name_en), unaccent(${q})) > 0.3`,
                sql<boolean>`unaccent(s.name_en) ILIKE unaccent(${q}) || '%'`,
                sql<boolean>`s.name_te ILIKE ${q} || '%'`,
              ]),
            )
            .orderBy(sql`"rankScore"`, "desc")
            .orderBy("s.name_en", "asc")
            .orderBy("s.id", "asc");

          if (isSingleSource) {
            stateQuery = stateQuery.limit(singleFetchLimit).offset(offset);
          } else {
            stateQuery = stateQuery.limit(Math.min(mergedFetchLimit, 36));
          }

          return stateQuery.execute();
        })();

    const [templeResults, districtResults, circuitResults, stateResults] =
      await Promise.all([
        templePromise,
        districtPromise,
        circuitPromise,
        statePromise,
      ]);

    const results: PublicSearchResult["results"] = [];

    for (const st of stateResults) {
      results.push({
        id: st.id,
        kind: "state",
        slug: st.slug,
        title: locale === "te" && st.nameTe ? st.nameTe : st.nameEn,
        titleTe: st.nameTe || undefined,
        subtitle: "State",
        districtSlug: "",
        stateSlug: st.slug,
        rankScore: Number(st.rankScore),
      });
    }

    for (const r of circuitResults) {
      results.push({
        id: r.id,
        kind: "circuit",
        slug: r.slug,
        title: locale === "te" && r.titleTe ? r.titleTe : r.titleEn,
        titleTe: r.titleTe || undefined,
        subtitle: [r.geographicSpan, r.stateName].filter(Boolean).join(" • "),
        districtSlug: "",
        stateSlug: r.stateSlug,
        rankScore: Number(r.rankScore),
      });
    }

    for (const d of districtResults) {
      results.push({
        id: d.id,
        kind: "district",
        slug: d.slug,
        title: locale === "te" && d.nameTe ? d.nameTe : d.nameEn,
        titleTe: d.nameTe || undefined,
        subtitle: [locale === "te" ? "జిల్లా" : "District", d.stateName]
          .filter(Boolean)
          .join(" • "),
        districtSlug: d.slug,
        districtName: d.nameEn,
        stateSlug: d.stateSlug,
        rankScore: Number(d.rankScore),
      });
    }

    for (const t of templeResults) {
      const loc = locale === "te" && t.localityTe ? t.localityTe : t.localityEn;
      const subtitle = [loc, t.districtName, t.stateName]
        .filter(Boolean)
        .join(" • ");
      const localName = t.nameLocal ?? t.nameTe ?? null;
      const localLang = localName
        ? (t.nameLocalLang ?? (t.nameTe ? "te" : null))
        : null;
      results.push({
        id: t.id,
        kind: "temple",
        slug: t.slug,
        title: locale === "te" && t.nameTe ? t.nameTe : t.nameEn,
        titleTe: t.nameTe || undefined,
        titleLocal: localName || undefined,
        titleLocalLang: localLang || undefined,
        subtitle,
        districtSlug: t.districtSlug,
        districtName: t.districtName,
        stateSlug: t.stateSlug,
        evidenceTier: t.evidenceTier,
        rankScore: Number(t.rankScore),
      });
    }

    let pageItems: PublicSearchResult["results"];
    let hasMore: boolean;

    if (isSingleSource) {
      hasMore = results.length > limit;
      pageItems = hasMore ? results.slice(0, limit) : results;
    } else {
      results.sort((a, b) => {
        const scoreDiff = (b.rankScore ?? 0) - (a.rankScore ?? 0);
        if (scoreDiff !== 0) return scoreDiff;
        const titleDiff = a.title.localeCompare(b.title);
        if (titleDiff !== 0) return titleDiff;
        return a.id.localeCompare(b.id);
      });
      hasMore = results.length > offset + limit;
      pageItems = results.slice(offset, offset + limit);
    }

    // Batch-enrich only the temples in the returned page with settings and primary tradition/deity.
    const pageTempleIds = pageItems
      .filter((item) => item.kind === "temple")
      .map((item) => item.id);
    if (pageTempleIds.length > 0) {
      const [traditions, settings] = await Promise.all([
        db
          .selectFrom("temple_traditions as tt")
          .innerJoin("traditions as tr", "tr.id", "tt.tradition_id")
          .select([
            "tt.temple_id as templeId",
            "tr.name_en as nameEn",
            "tr.name_te as nameTe",
            "tt.is_primary as isPrimary",
          ])
          .where("tt.temple_id", "in", pageTempleIds)
          .execute(),
        db
          .selectFrom("temple_settings as ts")
          .innerJoin("settings as stg", "stg.id", "ts.setting_id")
          .select([
            "ts.temple_id as templeId",
            "stg.slug as slug",
            "stg.name_en as nameEn",
          ])
          .where("ts.temple_id", "in", pageTempleIds)
          .execute(),
      ]);

      for (const item of pageItems) {
        if (item.kind !== "temple") continue;
        const primaryTrad =
          traditions.find((tr) => tr.templeId === item.id && tr.isPrimary) ||
          traditions.find((tr) => tr.templeId === item.id);
        if (primaryTrad) {
          const deityLabel =
            locale === "te" && primaryTrad.nameTe
              ? primaryTrad.nameTe
              : primaryTrad.nameEn;
          if (deityLabel) {
            item.deity = deityLabel;
          }
        }

        const templeSettingSlugs = settings
          .filter((stg) => stg.templeId === item.id)
          .map((stg) => stg.slug)
          .filter(Boolean);
        if (templeSettingSlugs.length > 0) {
          item.settings = templeSettingSlugs;
          item.setting =
            normalizedSetting && templeSettingSlugs.includes(normalizedSetting)
              ? normalizedSetting
              : templeSettingSlugs[0];
        }
      }
    }

    const nextOffset = offset + pageItems.length;
    const nextCursor =
      hasMore && nextOffset <= 5000 ? encodeSearchCursor(nextOffset) : null;

    return {
      query: q,
      results: pageItems,
      nextCursor,
    };
  }

  /**
   * List published sacred routes
   */
  async listRoutes(
    stateSlugOrId: string = "andhra-pradesh",
  ): Promise<PublicRouteSummary[]> {
    const state = await this.getStateBySlug(stateSlugOrId);
    if (!state) return [];
    const routes = await this.publishedRoutes(state.id);
    return routes.map(({ stateSlug: _s, stateName: _n, ...route }) => route);
  }

  /** Every published sacred route in every state, each with its state for linking. */
  async listRoutesNationwide(): Promise<
    Array<PublicRouteSummary & { stateSlug: string; stateName: string }>
  > {
    return await this.publishedRoutes(null);
  }

  private async publishedRoutes(stateId: string | null) {
    const db = getDb();
    let query = db
      .selectFrom("sacred_routes as r")
      .innerJoin("states as st", "st.id", "r.state_id")
      .select([
        "st.slug as stateSlug",
        "st.name_en as stateName",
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
      .where("r.status", "=", "published")
      .orderBy("r.created_at", "asc");
    if (stateId) query = query.where("r.state_id", "=", stateId);
    const routes = await query.execute();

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
      const stopCount = Number(
        stopCounts.find((sc) => sc.routeId === r.id)?.count ?? 0,
      );
      return {
        stateSlug: r.stateSlug,
        stateName: r.stateName,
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
  async getRoutes(
    stateSlugOrId: string = "andhra-pradesh",
    _locale: Locale = "en",
  ) {
    return await this.listRoutes(stateSlugOrId);
  }

  /**
   * Fetch single published sacred route detail with ordered stops
   */
  async getRoute(
    stateSlugOrId: string = "andhra-pradesh",
    routeSlug: string,
  ): Promise<PublicRouteDetail | null> {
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
      .where(inPublicProjection("t.id"))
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
   * States that publish a circuit with this slug. Slugs are unique per state, so a slug can in
   * principle name circuits in two states; `/circuits/[slug]` uses this to tell them apart.
   */
  async listRouteStatesBySlug(
    routeSlug: string,
  ): Promise<Array<{ stateSlug: string; stateName: string; title: string }>> {
    const db = getDb();
    const rows = await db
      .selectFrom("sacred_routes as r")
      .innerJoin("states as s", "s.id", "r.state_id")
      .select([
        "s.slug as stateSlug",
        "s.name_en as stateName",
        "r.title_en as title",
      ])
      .where("r.slug", "=", routeSlug)
      .where("r.status", "=", "published")
      .orderBy("s.slug", "asc")
      .execute();
    return rows;
  }

  /**
   * Alias for getRouteBySlug
   */
  async getRouteBySlug(
    slug: string,
    stateSlug: string = "andhra-pradesh",
    _locale: Locale = "en",
  ) {
    return await this.getRoute(stateSlug, slug);
  }

  /**
   * Retrieve saved temple summaries by ID array across all states
   */
  async getSavedTemples(templeIds: string[]) {
    if (!templeIds || templeIds.length === 0) return [];
    const db = getDb();

    const rows = await db
      .selectFrom("temples as t")
      .innerJoin("districts as d", "d.id", "t.district_id")
      .innerJoin("states as s", "s.id", "t.state_id")
      .selectAll("t")
      .select([
        "d.id as districtId",
        "d.name_en as districtName",
        "d.slug as districtSlug",
        "d.name_te as districtNameTe",
        "s.slug as stateSlug",
      ])
      .where("t.id", "in", templeIds)
      .where("t.status", "=", "published")
      .where(inPublicProjection("t.id"))
      .execute();

    return rows.map((r) => ({
      id: r.id,
      slug: r.canonical_slug,
      stateSlug: r.stateSlug,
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
      canonicalUrl: `/${r.stateSlug}/temples/${r.canonical_slug}`,
    }));
  }

  /**
   * Submit a public correction suggestion into PostgreSQL
   */
  async submitCorrection(
    input: PublicCorrectionInput,
  ): Promise<{ id: string; status: string }> {
    const db = getDb();
    // Static TEMPLES_DATA ids (e.g. "temple-tirumala-venkateswara") are not DB
    // UUIDs — binding one as temple_id raises invalid-UUID/FK 500s. Only use a
    // supplied templeId when UUID-shaped AND present; else resolve via slug.
    const isMissingTemple = input.category === "missing_temple";
    let resolvedTempleId: string | undefined;
    if (!isMissingTemple && input.templeId && isUuid(input.templeId)) {
      const ex = await db
        .selectFrom("temples")
        .select(["id"])
        .where("id", "=", input.templeId)
        .executeTakeFirst();
      if (ex) resolvedTempleId = ex.id;
    }

    if (!isMissingTemple && !resolvedTempleId && input.templeSlug) {
      const t = await db
        .selectFrom("temples")
        .select(["id"])
        .where("canonical_slug", "=", input.templeSlug)
        .executeTakeFirst();
      if (t) resolvedTempleId = t.id;
    }

    const id = createUuidV7();
    const suggestedCorrection = isMissingTemple
      ? formatMissingTempleProposedChanges(
          input.proposedChanges,
          input.missingTemple,
        )
      : input.proposedChanges;

    await db
      .insertInto("correction_submissions")
      .values({
        id,
        temple_id: isMissingTemple ? null : resolvedTempleId || null,
        reported_name: input.templeName?.trim() || null,
        submitted_by: input.submittedBy?.trim() || null,
        field: input.category || "general",
        suggested_correction: suggestedCorrection,
        source_url: input.sourceReferences || null,
        contact_email: input.email || null,
        consent_given: input.consentGiven ?? true,
        status: "new",
      })
      .execute();

    // Queue all public corrections for moderator review without altering temples.status.
    // Unauthenticated input must never auto-delist published records.
    return { id, status: "accepted" };
  }

  /**
   * Public read-only status lookup for a correction submission by Archival Reference ID.
   * Explicitly omits contributor PII (contact_email, submitted_by) and reviewer metadata
   * (reviewed_by, internal admin notes).
   */
  async getCorrectionStatus(
    id: string,
  ): Promise<PublicCorrectionStatus | null> {
    const db = getDb();
    const row = await db
      .selectFrom("correction_submissions")
      .leftJoin("temples", "temples.id", "correction_submissions.temple_id")
      .select([
        "correction_submissions.id as id",
        "correction_submissions.status as status",
        "correction_submissions.reported_name as reported_name",
        "correction_submissions.field as field",
        "correction_submissions.created_at as created_at",
        "correction_submissions.reviewed_at as reviewed_at",
        "temples.name_en as temple_name_en",
      ])
      .where("correction_submissions.id", "=", id)
      .executeTakeFirst();

    if (!row) return null;

    return {
      id: row.id,
      status: normalizeCorrectionStatus(row.status),
      templeName:
        row.temple_name_en?.trim() ||
        row.reported_name?.trim() ||
        "Temple Submission",
      category: row.field || "other",
      submittedAt:
        typeof row.created_at === "string"
          ? row.created_at
          : new Date(row.created_at).toISOString(),
      reviewedAt: row.reviewed_at
        ? typeof row.reviewed_at === "string"
          ? row.reviewed_at
          : new Date(row.reviewed_at).toISOString()
        : null,
    };
  }
}

export const publicCatalogService = new PublicCatalogService();

function riverProperties(r: SacredRiver) {
  return {
    slug: r.slug,
    nameEn: r.nameEn,
    nameLocal: r.nameLocal,
    sourceLabel: r.sourceLabel,
    mouthLabel: r.mouthLabel,
    mouthKind: r.mouthKind,
    lengthKm: r.lengthKm,
  };
}
