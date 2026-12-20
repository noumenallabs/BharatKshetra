import { getDb, sql, createUuidV7 } from "@/lib/db";
import { geographyRepository } from "@/lib/repositories/geography-repository";
import {
  templeRepository,
  type TempleFilterParams,
} from "@/lib/repositories/temple-repository";
import type {
  AdminTemple,
  AdminDistrict,
  AdminPilgrimageRoute,
  AdminSourceCitation,
  AdminCorrectionSubmission,
  AdminAuditEvent,
  AdminMediaItem,
} from "@/lib/admin/admin-data";
import type { Locale, Filters } from "@/lib/domain/schemas";
import {
  normalizeEditorialStatus,
  expandEditorialStatusToRawStatuses,
  resolveTraditionFilter,
  createEmptyCatalogStats,
  type AdminCatalogStats,
  type AdminTempleSortBy,
  type AdminTempleSortOrder,
} from "@/lib/admin/admin-catalog-filters";

// ── Admin Role Helpers ───────────────────────────────────────────────────────

export type AdminRole = string;

const PRIVILEGED_ROLES = new Set([
  "administrator",
  "admin",
  "chief_editor",
  "editor",
  "curator",
  "reviewer",
  "moderator",
]);

function canViewDrafts(role?: AdminRole): boolean {
  if (!role) return true; // server-side / system caller — allow; client callers pass role explicitly
  return PRIVILEGED_ROLES.has(role);
}

function assertCanViewDrafts(role?: AdminRole, includeDrafts?: boolean): void {
  if (includeDrafts && role && !canViewDrafts(role)) {
    throw new Error(`Role '${role}' is not authorized to view draft content`);
  }
}

function assertCanMutate(role?: AdminRole, action = "mutate"): void {
  if (role && !PRIVILEGED_ROLES.has(role)) {
    throw new Error(`Role '${role}' is not authorized to ${action}`);
  }
}

// ── Row mappers (DB -> Admin shape, with safe fallbacks) ────────────────────

function mapTempleRowToAdmin(row: any, district?: any): AdminTemple {
  const mappedStatus = normalizeEditorialStatus(row.status);
  return {
    id: row.id,
    slug: row.canonical_slug ?? row.slug ?? row.id,
    name: {
      en: row.name_en ?? row.nameEn ?? "Unknown Temple",
      te: row.name_te ?? row.nameTe ?? row.name_en ?? "Unknown",
    },
    locality: {
      en: row.locality_en ?? row.localityEn ?? district?.name_en ?? "Unknown",
      te: row.locality_te ?? row.localityTe ?? row.locality_en ?? "Unknown",
    },
    primaryDeity: row.primary_deity
      ? String(row.primary_deity).charAt(0).toUpperCase() +
        String(row.primary_deity).slice(1)
      : "Unknown",
    deityTe: undefined,
    complexType: "Standalone Temple Complex",
    tradition: row.tradition_name ?? row.tradition ?? "Unknown",
    traditionTe: undefined,
    dynasty: "Unknown",
    architectureStyle: "Unknown",
    century: "Unknown",
    centuryCe: 0,
    districtSlug:
      district?.slug ?? row.district_slug ?? row.districtSlug ?? "unknown",
    districtName:
      district?.name_en ?? district?.nameEn ?? row.district_name ?? "Unknown",
    districtNameTe: district?.name_te ?? district?.nameTe ?? undefined,
    stateSlug: row.state_slug ?? row.stateSlug ?? "unknown",
    setting: "Town",
    settingIcon: "building-2",
    coordinates: {
      lat: Number(row.latitude ?? row.lat ?? 0),
      lng: Number(row.longitude ?? row.lng ?? 0),
    },
    sthalaPurana:
      row.summary_en ??
      row.summaryEn ??
      row.sthala_purana ??
      "Stala Purana not yet curated.",
    sthalaPuranaTe: row.summary_te ?? row.summaryTe ?? undefined,
    sthalaVriksha: undefined,
    sacredTirtha: undefined,
    overview: row.summary_en ?? row.summaryEn ?? row.name_en ?? "",
    overviewTe: row.summary_te ?? row.summaryTe ?? undefined,
    architecturalHighlights: [],
    epigraphicalRecords: [],
    festivals: [],
    logistics: {
      dressCode: "Traditional attire recommended",
      timings: "06:00 AM – 08:00 PM",
      morning: undefined,
      evening: undefined,
      nearestRail: "Nearest railway station - TBC",
      nearestAirport: "Nearest airport - TBC",
      accommodationAvailable: false,
      annadanamAvailable: undefined,
      stepFreeApproach: undefined,
      photographyPolicy: undefined,
    },
    sources: [],
    status: mappedStatus,
    prominence: (row.prominence as AdminTemple["prominence"]) ?? "standard",
    evidenceTier:
      (row.evidence_tier as AdminTemple["evidenceTier"]) ?? "governed",
    autoAdmittedAt: row.auto_admitted_at ?? undefined,
    images: [],
    tags: [],
    rating: undefined,
    isFeatured: row.prominence === "flagship",
    updatedAt:
      row.updated_at ??
      row.updatedAt ??
      row.created_at ??
      new Date().toISOString(),
  };
}

function mapDistrictRowToAdmin(row: any): AdminDistrict {
  return {
    id: row.id,
    code: row.code,
    slug: row.slug,
    name: {
      en: row.name_en ?? row.nameEn ?? row.code,
      te: row.name_te ?? row.nameTe ?? row.name_en ?? "",
    },
    stateSlug: "andhra-pradesh",
    headquarters: row.headquarters ?? row.name_en ?? row.code,
    geographicalRegion: "Coastal Andhra",
    rivers: [],
    culturalSummary: row.cultural_summary ?? "",
    culturalSummaryTe: undefined,
    historicalSignificance: "",
    templeCount: Number(row.templeCount ?? row.temple_count ?? 0),
    coordinates: {
      lat: Number(row.centroid_lat ?? row.centroidLat ?? 0),
      lng: Number(row.centroid_lng ?? row.centroidLng ?? 0),
    },
    status: (row.status === "active"
      ? "active"
      : row.status === "draft"
        ? "draft"
        : "archived") as AdminDistrict["status"],
    updatedAt: row.updated_at ?? row.updatedAt ?? new Date().toISOString(),
  };
}

function mapRouteRowToAdmin(row: any, stops: any[] = []): AdminPilgrimageRoute {
  return {
    id: row.id,
    slug: row.slug,
    title: {
      en: row.title_en ?? row.titleEn ?? row.slug,
      te: row.title_te ?? row.titleTe ?? row.title_en ?? "",
    },
    description: row.summary_en ?? row.summaryEn ?? "",
    descriptionTe: row.summary_te ?? row.summaryTe ?? undefined,
    theme: row.theme ?? "General",
    geographicSpan: row.geographic_span ?? row.geographicSpan ?? "",
    waypoints: stops.map((s: any, idx: number) => ({
      templeId: s.temple_id ?? s.templeId ?? s.id ?? `stop-${idx}`,
      templeSlug: s.temple_slug ?? s.templeSlug ?? s.temple_id ?? `stop-${idx}`,
      templeName: {
        en:
          s.temple_name_en ??
          s.templeNameEn ??
          s.name_en ??
          s.temple_slug ??
          "Unknown",
        te: s.temple_name_te ?? s.templeNameTe ?? s.temple_name_en ?? "Unknown",
      },
      districtName: s.district_name ?? s.districtName ?? undefined,
      order: Number(s.stop_order ?? s.stopOrder ?? idx + 1),
      recommendedStay: "3 Hours",
      coordinates:
        s.latitude && s.longitude
          ? { lat: Number(s.latitude), lng: Number(s.longitude) }
          : undefined,
      notes: s.note_en ?? s.noteEn ?? undefined,
    })),
    totalDistanceKm: 0,
    estimatedDays: Math.max(1, Math.ceil(stops.length / 2)),
    transportAdvice: row.transport_caveat ?? row.transportCaveat ?? undefined,
    status: (row.status === "published"
      ? "published"
      : row.status === "archived"
        ? "archived"
        : "draft") as AdminPilgrimageRoute["status"],
    isFeatured: false,
    updatedAt:
      row.updated_at ??
      row.updatedAt ??
      row.created_at ??
      new Date().toISOString(),
  };
}

function mapSourceRowToAdmin(row: any): AdminSourceCitation {
  return {
    id: row.id,
    title: row.title ?? "Untitled Source",
    authorOrInscriber: row.author ?? row.publication ?? "Unknown",
    type: (row.type === "inscription"
      ? "epigraphical"
      : row.type === "institutional_publication"
        ? "scholarly_work"
        : "scholarly_work") as AdminSourceCitation["type"],
    yearOrPeriod: row.published_year ? String(row.published_year) : "Unknown",
    referenceNumber: row.id,
    excerpt: row.note ?? row.title ?? "",
    url: row.url ?? undefined,
    qualityLevel:
      (row.quality_level as AdminSourceCitation["qualityLevel"]) ?? "B",
    templeCount: undefined,
    updatedAt: row.created_at ?? new Date().toISOString(),
  };
}

function mapCorrectionRowToAdmin(
  row: any,
  temple?: any,
): AdminCorrectionSubmission {
  const categoryMap: Record<string, AdminCorrectionSubmission["category"]> = {
    sthala_purana: "sthala_purana",
    epigraphy: "epigraphy",
    logistics: "logistics",
    architecture: "architecture",
    coordinates: "coordinates",
    inscription: "epigraphy",
    other: "other",
  };
  const statusMap: Record<string, AdminCorrectionSubmission["status"]> = {
    new: "pending",
    triaged: "in_review",
    needs_source: "pending",
    accepted: "approved",
    rejected: "rejected",
    duplicate: "rejected",
    applied: "approved",
    closed: "approved",
    pending: "pending",
    approved: "approved",
    in_review: "in_review",
  };
  return {
    id: row.id,
    templeId: row.temple_id ?? row.templeId ?? "",
    templeSlug: temple?.canonical_slug ?? temple?.slug ?? row.temple_id ?? "",
    templeName:
      temple?.name_en ?? row.reported_name ?? row.temple_id ?? "Unknown Temple",
    submittedBy: row.submitted_by ?? "Community Contributor",
    email: row.contact_email ?? row.contactEmail ?? "",
    category: categoryMap[row.field ?? "other"] ?? "other",
    proposedChanges: row.suggested_correction ?? row.suggestedCorrection ?? "",
    currentValue: undefined,
    sourceReferences: row.source_url ?? row.sourceUrl ?? undefined,
    status: statusMap[row.status ?? "pending"] ?? "pending",
    adminNotes: undefined,
    rejectionReason: undefined,
    createdAt: row.created_at ?? new Date().toISOString(),
    updatedAt: row.created_at ?? new Date().toISOString(),
  };
}

function mapAuditRowToAdmin(row: any): AdminAuditEvent {
  return {
    id: row.id,
    timestamp: row.created_at ?? new Date().toISOString(),
    actor: {
      name: row.actor_id ?? "System",
      email: row.actor_id ?? "system@dvara.heritage.in",
      role: row.actor_role ?? row.actorRole ?? "system",
    },
    action:
      (row.action?.toUpperCase() as AdminAuditEvent["action"]) ?? "UPDATE",
    entityType: (row.entity_type as AdminAuditEvent["entityType"]) ?? "temple",
    entityId: row.entity_id ?? row.id,
    entityName: row.entity_id ?? row.id,
    summary:
      `${row.action ?? "update"} ${row.entity_type ?? "entity"} ${row.entity_id ?? ""}`.trim(),
    diffBefore: (row.diff as any)?.before ?? undefined,
    diffAfter: (row.diff as any)?.after ?? row.diff ?? undefined,
    ipAddress: undefined,
  };
}

function mapMediaRowToAdmin(row: any): AdminMediaItem {
  return {
    id: row.id,
    title: row.object_key ?? row.title ?? row.id,
    url:
      row.source_url ??
      (row.object_key?.startsWith("http")
        ? row.object_key
        : `/media/${row.object_key ?? row.id}`),
    type: "photo",
    templeId: undefined,
    templeName: undefined,
    districtSlug: undefined,
    license: row.license ?? "CC BY-SA 4.0",
    credit: row.rights_holder ?? row.creator ?? "Unknown",
    altTextEn: row.alt_text_en ?? row.altTextEn ?? row.object_key ?? "",
    altTextTe: row.alt_text_te ?? row.altTextTe ?? undefined,
    caption: row.caption_en ?? row.captionEn ?? undefined,
    tags: [],
    width: row.width ?? 0,
    height: row.height ?? 0,
    bytes: row.bytes ?? 0,
    moderationStatus:
      (row.moderation_status as AdminMediaItem["moderationStatus"]) ??
      "pending",
    createdAt: row.created_at ?? new Date().toISOString(),
  };
}

// ── Service ──────────────────────────────────────────────────────────────────

export interface AdminListTemplesOptions {
  includeDrafts?: boolean;
  role?: AdminRole;
  stateSlug?: string;
  limit?: number;
  cursor?: string;
  locale?: Locale;
  search?: string;
  districtSlug?: string;
  status?: string;
  deity?: string;
  tradition?: string;
  sortBy?: AdminTempleSortBy;
  sortOrder?: AdminTempleSortOrder;
}

export class AdminCatalogService {
  /**
   * Catalog-wide editorial metrics grouped by normalized status and state.
   */
  async getCatalogStats(
    options: { role?: AdminRole } = {},
  ): Promise<AdminCatalogStats> {
    assertCanViewDrafts(options.role, true);
    const db = getDb();

    const [statusRows, stateRows] = await Promise.all([
      db
        .selectFrom("temples as t")
        .select(["t.status", (eb) => eb.fn.count<number>("t.id").as("count")])
        .groupBy("t.status")
        .execute(),
      db
        .selectFrom("temples as t")
        .innerJoin("states as s", "s.id", "t.state_id")
        .select([
          "s.slug",
          "s.name_en as name",
          (eb) => eb.fn.count<number>("t.id").as("total"),
          sql<number>`COUNT(*) FILTER (WHERE t.status = 'published')`.as(
            "published",
          ),
        ])
        .groupBy(["s.slug", "s.name_en"])
        .orderBy(sql`COUNT(*)`, "desc")
        .orderBy("s.name_en", "asc")
        .execute(),
    ]);

    const result = createEmptyCatalogStats();
    for (const row of statusRows) {
      const count = Number(row.count ?? 0);
      const normalized = normalizeEditorialStatus(row.status);
      result.byStatus[normalized] += count;
      result.totalTemples += count;
    }

    result.stateCoverage = stateRows.map((row) => ({
      slug: row.slug,
      name: row.name,
      total: Number(row.total ?? 0),
      published: Number(row.published ?? 0),
    }));

    return result;
  }

  /**
   * Admin-scoped listTemples — status-aware, role-checked.
   * Mirrors public-catalog-service.ts:listTemples but without published-only filter when includeDrafts=true.
   * Reuses templeRepository for published-only fast path.
   */
  async listTemples(
    filters: TempleFilterParams & {
      status?: string;
      search?: string;
      deity?: string;
      sortBy?: AdminTempleSortBy;
      sortOrder?: AdminTempleSortOrder;
    } = {},
    options: AdminListTemplesOptions = {},
  ): Promise<{
    items: AdminTemple[];
    hasMore: boolean;
    nextCursor: string | null;
    total?: number;
  }> {
    const includeDrafts = options.includeDrafts ?? false;
    const role = options.role;
    try {
      assertCanViewDrafts(role, includeDrafts);
    } catch (e) {
      // role check failure — return empty for safety (fail closed on unauthorized draft view)
      if (includeDrafts) {
        return { items: [], hasMore: false, nextCursor: null, total: 0 };
      }
    }

    // Fast path: published-only delegates to templeRepository (reuse per spec).
    // Only when a single state is requested without extra admin filters;
    // otherwise fall through to the cross-state DB query below.
    if (
      !includeDrafts &&
      !filters.status &&
      !options.status &&
      !filters.deity &&
      !options.deity &&
      !options.tradition &&
      !filters.sortBy &&
      !options.sortBy &&
      options.stateSlug
    ) {
      try {
        const stateSlug = options.stateSlug;
        const state = await geographyRepository.getStateBySlug(stateSlug);
        if (!state)
          return { items: [], hasMore: false, nextCursor: null, total: 0 };
        const repoParams: TempleFilterParams = {
          ...filters,
          limit: options.limit,
          cursor: options.cursor,
          locale: options.locale,
          search: options.search ?? filters.search,
          districtSlug: options.districtSlug ?? filters.districtSlug,
        };
        const result = await templeRepository.listPublishedTemples(
          state.id,
          repoParams,
        );
        // Map TempleSummary -> AdminTemple via DB fetch for full shape? Use summary mapping
        // For performance, map summaries directly
        const items: AdminTemple[] = (result.items as any[]).map((s: any) =>
          mapTempleRowToAdmin(
            {
              id: s.id,
              canonical_slug: s.slug,
              name_en: s.name?.primary ?? s.nameEn ?? s.slug,
              name_te: s.name?.local ?? null,
              locality_en: s.locality ?? "",
              latitude: s.location?.latitude ?? 0,
              longitude: s.location?.longitude ?? 0,
              status: "published",
              prominence: "standard",
              summary_en: "",
              updated_at: new Date().toISOString(),
            },
            { slug: s.district?.slug, name_en: s.district?.name },
          ),
        );
        return {
          items,
          hasMore: result.hasMore,
          nextCursor: result.nextCursor,
          total: result.total,
        };
      } catch {
        // fall through to DB query
      }
    }

    // Admin query: include drafts — full Kysely query
    try {
      const db = getDb();
      // No stateSlug means all states (never default to one state's scope —
      // that hid every other state's drafts from the review queue).
      const requestedStateSlug = options.stateSlug ?? filters.stateSlug;
      let state: { id: string } | null = null;
      if (requestedStateSlug && requestedStateSlug !== "all") {
        state = await geographyRepository.getStateBySlug(requestedStateSlug);
        if (!state)
          return { items: [], hasMore: false, nextCursor: null, total: 0 };
      }

      const limit = Math.min(Math.max(options.limit ?? 100, 1), 500);
      let query = db
        .selectFrom("temples as t")
        .innerJoin("districts as d", "d.id", "t.district_id")
        .innerJoin("states as s", "s.id", "t.state_id")
        .leftJoin("temple_traditions as tt", (join) =>
          join
            .onRef("tt.temple_id", "=", "t.id")
            .on("tt.is_primary", "=", true as any),
        )
        .leftJoin("traditions as tr", "tr.id", "tt.tradition_id")
        .select([
          "t.id",
          "t.canonical_slug",
          "t.name_en",
          "t.name_te",
          "t.locality_en",
          "t.locality_te",
          "t.latitude",
          "t.longitude",
          "t.status",
          "t.prominence",
          "t.era_category",
          "t.summary_en",
          "t.summary_te",
          "t.updated_at",
          "t.created_at",
          "d.slug as districtSlug",
          "d.name_en as districtName",
          "d.name_te as districtNameTe",
          "s.slug as state_slug",
          "tr.slug as primary_deity",
          "tr.name_en as tradition_name",
        ]);
      if (state) {
        query = query.where("t.state_id", "=", (state as { id: string }).id);
      }

      const requestedStatus = options.status ?? filters.status;
      if (!includeDrafts) {
        query = query.where("t.status", "=", "published");
      } else if (requestedStatus && requestedStatus !== "all") {
        const rawStatuses = expandEditorialStatusToRawStatuses(requestedStatus);
        if (rawStatuses.length === 1) {
          query = query.where("t.status", "=", rawStatuses[0] as any);
        } else if (rawStatuses.length > 1) {
          query = query.where("t.status", "in", rawStatuses as any);
        }
      }

      const dSlug = options.districtSlug ?? filters.districtSlug;
      if (dSlug && dSlug !== "all") {
        // Guard the uuid comparison: a slug value would throw
        // "invalid input syntax for type uuid" and empty the whole list.
        query = query.where((eb) =>
          /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
            dSlug,
          )
            ? eb.or([eb("d.slug", "=", dSlug), eb("d.id", "=", dSlug)])
            : eb("d.slug", "=", dSlug),
        );
      }

      const requestedDeity = options.deity ?? filters.deity;
      if (requestedDeity && requestedDeity !== "all") {
        const deityLower = requestedDeity.trim().toLowerCase();
        query = query.where((eb) =>
          eb.exists(
            eb
              .selectFrom("temple_traditions as tt_d")
              .innerJoin("traditions as tr_d", "tr_d.id", "tt_d.tradition_id")
              .whereRef("tt_d.temple_id", "=", "t.id")
              .where((eb2) =>
                eb2.or([
                  sql<boolean>`LOWER(tr_d.slug) = ${deityLower}`,
                  sql<boolean>`LOWER(tr_d.name_en) = ${deityLower}`,
                ]),
              ),
          ),
        );
      }

      const requestedTradition =
        options.tradition ??
        (typeof filters.tradition === "string" ? filters.tradition : undefined);
      if (requestedTradition && requestedTradition !== "all") {
        const { slugs, namePattern } =
          resolveTraditionFilter(requestedTradition);
        query = query.where((eb) =>
          eb.exists(
            eb
              .selectFrom("temple_traditions as tt_t")
              .innerJoin("traditions as tr_t", "tr_t.id", "tt_t.tradition_id")
              .whereRef("tt_t.temple_id", "=", "t.id")
              .where((eb2) =>
                eb2.or([
                  eb2("tr_t.slug", "in", slugs),
                  sql<boolean>`LOWER(tr_t.name_en) LIKE '%' || ${namePattern} || '%'`,
                ]),
              ),
          ),
        );
      }

      const search = options.search ?? filters.search;
      if (search && search.trim().length > 0) {
        const q = search.trim();
        query = query.where((eb) =>
          eb.or([
            sql<boolean>`t.search_document_en @@ plainto_tsquery('english', unaccent(${q}))`,
            sql<boolean>`unaccent(t.name_en) ILIKE '%' || unaccent(${q}) || '%'`,
            sql<boolean>`coalesce(t.name_te, '') LIKE '%' || ${q} || '%'`,
          ]),
        );
      }

      // Real catalog total for the active filters (computed before cursor so
      // paginated requests still report the true filtered total).
      let total = 0;
      try {
        const countRow = await query
          .clearSelect()
          .select((eb) => eb.fn.count<number>("t.id").distinct().as("total"))
          .executeTakeFirst();
        total = Number(countRow?.total ?? 0);
      } catch {}

      const sortBy: AdminTempleSortBy =
        options.sortBy ?? filters.sortBy ?? "name";
      const sortOrder: AdminTempleSortOrder =
        options.sortOrder ?? filters.sortOrder ?? "asc";
      const op = sortOrder === "desc" ? "<" : ">";

      if (options.cursor) {
        try {
          const decoded = JSON.parse(
            Buffer.from(options.cursor, "base64").toString("utf8"),
          );
          const cursorVal = decoded.v ?? decoded.name;
          const cursorId = decoded.id;
          if (cursorVal !== undefined && cursorVal !== null && cursorId) {
            if (sortBy === "district") {
              query = query.where((eb) =>
                eb.or([
                  eb("d.name_en", op, cursorVal),
                  eb.and([
                    eb("d.name_en", "=", cursorVal),
                    eb("t.id", op, cursorId),
                  ]),
                ]),
              );
            } else if (sortBy === "updated") {
              query = query.where((eb) =>
                eb.or([
                  eb("t.updated_at", op, cursorVal),
                  eb.and([
                    eb("t.updated_at", "=", cursorVal),
                    eb("t.id", op, cursorId),
                  ]),
                ]),
              );
            } else if (sortBy === "century") {
              query = query.where((eb) =>
                eb.or([
                  eb("t.era_category", op, cursorVal),
                  eb.and([
                    eb("t.era_category", "=", cursorVal),
                    eb("t.id", op, cursorId),
                  ]),
                ]),
              );
            } else {
              query = query.where((eb) =>
                eb.or([
                  eb("t.name_en", op, cursorVal),
                  eb.and([
                    eb("t.name_en", "=", cursorVal),
                    eb("t.id", op, cursorId),
                  ]),
                ]),
              );
            }
          } else if (cursorId) {
            query = query.where("t.id", op, cursorId);
          }
        } catch {
          query = query.where("t.id", op, options.cursor);
        }
      }

      if (sortBy === "district") {
        query = query
          .orderBy("d.name_en", sortOrder)
          .orderBy("t.id", sortOrder);
      } else if (sortBy === "updated") {
        query = query
          .orderBy("t.updated_at", sortOrder)
          .orderBy("t.id", sortOrder);
      } else if (sortBy === "century") {
        query = query
          .orderBy("t.era_category", sortOrder)
          .orderBy("t.id", sortOrder);
      } else {
        query = query
          .orderBy("t.name_en", sortOrder)
          .orderBy("t.id", sortOrder);
      }

      const rows = await query.limit(limit + 1).execute();
      const hasMore = rows.length > limit;
      const page = hasMore ? rows.slice(0, limit) : rows;

      const items = page.map((r: any) =>
        mapTempleRowToAdmin(r, {
          slug: r.districtSlug,
          name_en: r.districtName,
          name_te: r.districtNameTe,
        }),
      );

      let nextCursor: string | null = null;
      if (hasMore && page.length > 0) {
        const last = page[page.length - 1] as any;
        const sortVal =
          sortBy === "district"
            ? last.districtName
            : sortBy === "updated"
              ? last.updated_at
              : sortBy === "century"
                ? last.era_category
                : last.name_en;
        nextCursor = Buffer.from(
          JSON.stringify({ v: sortVal, name: last.name_en, id: last.id }),
        ).toString("base64");
      }

      return { items, hasMore, nextCursor, total };
    } catch (err) {
      // DB not configured or query failed — fallback to empty (spec: fallback to [])
      return { items: [], hasMore: false, nextCursor: null, total: 0 };
    }
  }

  /**
   * Admin getTempleById — without published filter, with record_revisions + sources joins.
   */
  async getTempleById(
    id: string,
    options: {
      includeDrafts?: boolean;
      role?: AdminRole;
      locale?: Locale;
    } = {},
  ): Promise<AdminTemple | null> {
    try {
      assertCanViewDrafts(options.role, options.includeDrafts);
      const db = getDb();
      const row = await db
        .selectFrom("temples as t")
        .leftJoin("record_revisions as rr", "rr.id", "t.published_revision_id")
        .leftJoin("districts as d", "d.id", "t.district_id")
        .leftJoin("states as s", "s.id", "t.state_id")
        .leftJoin("temple_traditions as tt", (join) =>
          join
            .onRef("tt.temple_id", "=", "t.id")
            .on("tt.is_primary", "=", true as any),
        )
        .leftJoin("traditions as tr", "tr.id", "tt.tradition_id")
        .selectAll("t")
        .select([
          "rr.snapshot",
          "d.slug as districtSlug",
          "d.name_en as districtName",
          "d.name_te as districtNameTe",
          "s.slug as state_slug",
          "tr.slug as primary_deity",
        ])
        .where("t.id", "=", id)
        .executeTakeFirst();

      if (!row) return null;

      // If immutable snapshot exists, prefer it (admin can see published snapshot plus draft row)
      if ((row as any).snapshot && typeof (row as any).snapshot === "object") {
        const snap = (row as any).snapshot as Record<string, unknown>;
        // Snapshot may already be AdminTemple-shaped; return mapped
        if (snap.slug && snap.name) {
          return snap as unknown as AdminTemple;
        }
      }

      // Fetch sources for claims (admin-only join)
      try {
        const claims = await db
          .selectFrom("temple_claims as c")
          .leftJoin("claim_sources as cs", "cs.claim_id", "c.id")
          .leftJoin("sources as s", "s.id", "cs.source_id")
          .select(["c.id", "s.title as sourceTitle"])
          .where("c.temple_id", "=", id)
          .limit(10)
          .execute();
        void claims;
      } catch {}

      return mapTempleRowToAdmin(row, {
        slug: (row as any).districtSlug,
        name_en: (row as any).districtName,
        name_te: (row as any).districtNameTe,
      });
    } catch {
      return null;
    }
  }

  /**
   * Admin getTempleBySlug — without published filter, with record_revisions + sources joins.
   */
  async getTempleBySlug(
    slug: string,
    options: {
      includeDrafts?: boolean;
      role?: AdminRole;
      stateSlug?: string;
      locale?: Locale;
    } = {},
  ): Promise<AdminTemple | null> {
    try {
      assertCanViewDrafts(options.role, options.includeDrafts);
      const db = getDb();
      const stateSlug = options.stateSlug ?? "andhra-pradesh";
      // Optionally scope by state
      let query = db
        .selectFrom("temples as t")
        .leftJoin("record_revisions as rr", "rr.id", "t.published_revision_id")
        .leftJoin("districts as d", "d.id", "t.district_id")
        .leftJoin("states as s", "s.id", "t.state_id")
        .leftJoin("temple_traditions as tt", (join) =>
          join
            .onRef("tt.temple_id", "=", "t.id")
            .on("tt.is_primary", "=", true as any),
        )
        .leftJoin("traditions as tr", "tr.id", "tt.tradition_id")
        .selectAll("t")
        .select([
          "rr.snapshot",
          "d.slug as districtSlug",
          "d.name_en as districtName",
          "d.name_te as districtNameTe",
          "s.slug as state_slug",
          "tr.slug as primary_deity",
        ])
        .where((eb) =>
          /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
            slug,
          )
            ? eb.or([eb("t.canonical_slug", "=", slug), eb("t.id", "=", slug)])
            : eb("t.canonical_slug", "=", slug),
        );

      if (stateSlug) {
        try {
          const state = await geographyRepository.getStateBySlug(stateSlug);
          if (state) {
            query = query.where("t.state_id", "=", state.id);
          }
        } catch {}
      }

      const row = await query.executeTakeFirst();
      if (!row) return null;

      if ((row as any).snapshot && typeof (row as any).snapshot === "object") {
        const snap = (row as any).snapshot as Record<string, unknown>;
        if (snap.slug && snap.name) {
          return snap as unknown as AdminTemple;
        }
      }

      return mapTempleRowToAdmin(row, {
        slug: (row as any).districtSlug,
        name_en: (row as any).districtName,
        name_te: (row as any).districtNameTe,
      });
    } catch {
      return null;
    }
  }

  /** Alias for getTempleBySlug */
  async getTemple(
    stateSlugOrId: string = "andhra-pradesh",
    templeSlug: string,
    locale: Locale = "en",
    options: { role?: AdminRole } = {},
  ): Promise<AdminTemple | null> {
    return this.getTempleBySlug(templeSlug, {
      stateSlug: stateSlugOrId,
      locale,
      role: options.role,
      includeDrafts: true,
    });
  }

  /** Convenience alias for getTempleBySlug with state */
  async getTempleBySlugWithState(
    slug: string,
    stateSlug: string = "andhra-pradesh",
    locale: Locale = "en",
  ): Promise<AdminTemple | null> {
    return this.getTempleBySlug(slug, {
      stateSlug,
      locale,
      includeDrafts: true,
    });
  }

  /**
   * Create temple (admin-only). Reuses templeRepository pattern via direct Kysely.
   */
  async createTemple(
    input: Partial<AdminTemple> & { slug: string; name: AdminTemple["name"] },
    options: { role?: AdminRole; stateSlug?: string } = {},
  ): Promise<AdminTemple> {
    assertCanMutate(options.role, "create temples");
    const db = getDb();
    const stateSlug = options.stateSlug ?? input.stateSlug ?? "andhra-pradesh";
    const state = await geographyRepository.getStateBySlug(stateSlug);
    if (!state) throw new Error(`State not found: ${stateSlug}`);

    // Resolve district
    let districtId: string | null = null;
    if (input.districtSlug) {
      const district = await db
        .selectFrom("districts")
        .select(["id"])
        .where("slug", "=", input.districtSlug)
        .where("state_id", "=", state.id)
        .executeTakeFirst();
      districtId = district?.id ?? null;
    }
    if (!districtId) {
      const fallbackDistrict = await db
        .selectFrom("districts")
        .select(["id"])
        .where("state_id", "=", state.id)
        .orderBy("display_order", "asc")
        .limit(1)
        .executeTakeFirst();
      if (!fallbackDistrict) throw new Error("No district available for state");
      districtId = fallbackDistrict.id;
    }

    // Never trust a client-supplied id: only reuse it when it is a real UUID,
    // otherwise generate one (the editor sends the slug as a placeholder id
    // for new records, which is not a valid uuid PK).
    const rawId = (input as any).id;
    const id =
      typeof rawId === "string" &&
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        rawId,
      )
        ? rawId
        : createUuidV7();
    const now = new Date().toISOString();
    const slug = input.slug;

    // Minimal temple row — other fields defaulted
    await db
      .insertInto("temples")
      .values({
        id,
        state_id: state.id,
        district_id: districtId,
        canonical_slug: slug,
        status: (input.status as any) ?? "draft",
        prominence: (input.prominence as any) ?? "standard",
        name_en: input.name.en,
        name_en_status: "draft",
        name_te: input.name.te ?? null,
        name_te_status: input.name.te ? "draft" : null,
        locality_en: input.locality?.en ?? input.districtName ?? "Unknown",
        locality_en_status: "draft",
        locality_te: input.locality?.te ?? null,
        locality_te_status: input.locality?.te ? "draft" : null,
        summary_en: input.overview ?? input.sthalaPurana ?? "",
        summary_en_status: "draft",
        summary_te: input.overviewTe ?? null,
        summary_te_status: input.overviewTe ? "draft" : null,
        latitude: input.coordinates?.lat ?? 0,
        longitude: input.coordinates?.lng ?? 0,
        point_accuracy: "unverified",
        geohash: "",
        address_line: null,
        postal_code: null,
        location_source_id: state.id,
        location_verified_by: null,
        location_verified_at: null,
        published_revision_id: null,
        published_at: null,
        last_reviewed_at: null,
        created_at: now,
        updated_at: now,
      } as any)
      .execute();

    // Record revision for audit
    try {
      await db
        .insertInto("record_revisions")
        .values({
          id: createUuidV7(),
          entity_type: "temple",
          entity_id: id,
          revision_number: 1,
          snapshot: JSON.stringify(input) as any,
          created_by: options.role ?? "system",
          created_at: now,
        } as any)
        .execute();
    } catch {}

    // Audit event (real schema: actor_id/request_id are NOT NULL uuids;
    // roles are names, never uuids, so the actor uuid is fixed system).
    try {
      await db
        .insertInto("audit_events")
        .values({
          id: createUuidV7(),
          entity_type: "temple",
          entity_id: id,
          action: "CREATE",
          actor_id: "00000000-0000-0000-0000-000000000001",
          actor_role: options.role ?? "system",
          request_id: createUuidV7(),
          success: true,
          reason: `Admin create temple ${slug}`,
          diff: JSON.stringify({ after: input }) as any,
          created_at: now,
        } as any)
        .execute();
    } catch {}

    return {
      ...input,
      id,
      slug,
      districtSlug: input.districtSlug ?? "unknown",
      districtName: input.districtName ?? "Unknown",
      stateSlug,
      status: (input.status as AdminTemple["status"]) ?? "draft",
      prominence: (input.prominence as AdminTemple["prominence"]) ?? "standard",
      updatedAt: now,
    } as AdminTemple;
  }

  /** Alias for createTemple */
  async create(
    input: Partial<AdminTemple> & { slug: string; name: AdminTemple["name"] },
    options: { role?: AdminRole } = {},
  ): Promise<AdminTemple> {
    return this.createTemple(input, options);
  }

  /**
   * Update temple (admin-only).
   */
  async updateTemple(
    slugOrId: string,
    updates: Partial<AdminTemple>,
    options: { role?: AdminRole } = {},
  ): Promise<AdminTemple | null> {
    assertCanMutate(options.role, "update temples");
    const db = getDb();
    const existing = await db
      .selectFrom("temples")
      .selectAll()
      .where((eb) =>
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
          slugOrId,
        )
          ? eb.or([
              eb("canonical_slug", "=", slugOrId),
              eb("id", "=", slugOrId),
            ])
          : eb("canonical_slug", "=", slugOrId),
      )
      .executeTakeFirst();

    if (!existing) return null;

    const now = new Date().toISOString();
    const patch: Record<string, unknown> = { updated_at: now };
    if (updates.name?.en) {
      patch.name_en = updates.name.en;
      patch.name_en_status = "draft";
    }
    if (updates.name?.te !== undefined) {
      patch.name_te = updates.name.te;
      patch.name_te_status = updates.name.te ? "draft" : null;
    }
    if (updates.locality?.en) {
      patch.locality_en = updates.locality.en;
    }
    if (updates.locality?.te !== undefined) {
      patch.locality_te = updates.locality.te;
    }
    if (updates.overview !== undefined) {
      patch.summary_en = updates.overview;
    }
    if (updates.overviewTe !== undefined) {
      patch.summary_te = updates.overviewTe;
    }
    if (updates.status) {
      patch.status =
        updates.status === "review"
          ? "under_review"
          : updates.status === "needs_sources"
            ? "needs_revision"
            : updates.status;
      if (updates.status === "published") {
        patch.published_at = now;
      }
    }
    if (updates.prominence) {
      patch.prominence = updates.prominence;
    }
    if (updates.coordinates) {
      if (updates.coordinates.lat !== undefined)
        patch.latitude = updates.coordinates.lat;
      if (updates.coordinates.lng !== undefined)
        patch.longitude = updates.coordinates.lng;
    }
    if (updates.slug && updates.slug !== existing.canonical_slug) {
      patch.canonical_slug = updates.slug;
      // keep redirect (real schema: entity_type/entity_id/old_slug/state_id)
      try {
        await db
          .insertInto("slug_redirects")
          .values({
            id: createUuidV7(),
            entity_type: "temple",
            entity_id: existing.id,
            old_slug: existing.canonical_slug,
            state_id: (existing as any).state_id,
            created_at: now,
          } as any)
          .execute();
      } catch {}
    }

    // Primary deity <-> temple_traditions (traditions.slug holds deity slugs
    // like "shiva"). Replaces the primary link so drawer edits round-trip.
    if (updates.primaryDeity) {
      try {
        const trad = await db
          .selectFrom("traditions")
          .select(["id"])
          .where("slug", "=", updates.primaryDeity.toLowerCase())
          .executeTakeFirst();
        if (trad) {
          await db
            .deleteFrom("temple_traditions")
            .where("temple_id", "=", existing.id)
            .where("is_primary", "=", true as any)
            .execute();
          await db
            .insertInto("temple_traditions")
            .values({
              temple_id: existing.id,
              tradition_id: (trad as any).id,
              is_primary: true,
            } as any)
            .onConflict((oc) =>
              oc
                .columns(["temple_id", "tradition_id"])
                .doUpdateSet({ is_primary: true } as any),
            )
            .execute();
        }
      } catch {}
    }

    if (Object.keys(patch).length > 1) {
      await db
        .updateTable("temples")
        .set(patch as any)
        .where("id", "=", existing.id)
        .execute();
    }

    // Record revision diff
    try {
      const latestRev = await db
        .selectFrom("record_revisions")
        .select(["revision_number"])
        .where("entity_id", "=", existing.id)
        .orderBy("revision_number", "desc")
        .limit(1)
        .executeTakeFirst();
      const nextNum = (latestRev?.revision_number ?? 0) + 1;
      await db
        .insertInto("record_revisions")
        .values({
          id: createUuidV7(),
          entity_type: "temple",
          entity_id: existing.id,
          revision_number: nextNum,
          snapshot: JSON.stringify({ ...existing, ...patch }) as any,
          created_by: options.role ?? "system",
          created_at: now,
        } as any)
        .execute();
    } catch {}

    try {
      await db
        .insertInto("audit_events")
        .values({
          id: createUuidV7(),
          entity_type: "temple",
          entity_id: existing.id,
          action: "UPDATE",
          actor_id: "00000000-0000-0000-0000-000000000001",
          actor_role: options.role ?? "system",
          request_id: createUuidV7(),
          success: true,
          reason: `Admin update temple ${existing.canonical_slug}`,
          diff: JSON.stringify({ before: existing, after: patch }) as any,
          created_at: now,
        } as any)
        .execute();
    } catch {}

    const refreshed = await this.getTempleById(existing.id, {
      ...options,
      includeDrafts: true,
    });
    if (!refreshed) return null;
    return refreshed;
  }

  /** Alias for updateTemple */
  async update(
    slugOrId: string,
    updates: Partial<AdminTemple>,
    options: { role?: AdminRole } = {},
  ): Promise<AdminTemple | null> {
    return this.updateTemple(slugOrId, updates, options);
  }

  /**
   * Admin listDistricts — exposes draft/archived when includeDrafts=true.
   */
  async listDistricts(
    stateSlugOrId: string = "andhra-pradesh",
    options: {
      includeDrafts?: boolean;
      role?: AdminRole;
      includeGeometry?: boolean;
    } = {},
  ): Promise<AdminDistrict[]> {
    try {
      assertCanViewDrafts(options.role, options.includeDrafts);
      const db = getDb();
      const state = await geographyRepository.getStateBySlug(stateSlugOrId);
      if (!state) return [];

      let query = db
        .selectFrom("districts as d")
        .leftJoin("temples as t", (join) =>
          join
            .onRef("t.district_id", "=", "d.id")
            .on("t.status", "=", "published"),
        )
        .select([
          "d.id",
          "d.code",
          "d.slug",
          "d.name_en",
          "d.name_te",
          "d.centroid_lat",
          "d.centroid_lng",
          "d.status",
          "d.updated_at",
        ])
        .select(sql<number>`count(distinct "t"."id")::int`.as("templeCount"))
        .where("d.state_id", "=", state.id)
        .groupBy("d.id")
        .orderBy("d.display_order", "asc");

      if (!options.includeDrafts) {
        query = query.where("d.status", "=", "active");
      }

      const rows = await query.execute();
      return rows.map((r: any) => mapDistrictRowToAdmin(r));
    } catch {
      return [];
    }
  }

  /** Alias */
  async getDistricts(
    stateSlugOrId: string = "andhra-pradesh",
    options: { includeDrafts?: boolean; role?: AdminRole } = {},
  ): Promise<AdminDistrict[]> {
    return this.listDistricts(stateSlugOrId, options);
  }

  /**
   * Admin listRoutes — queries sacred_routes / sacred_route_stops without published-only filter when includeDrafts.
   */
  async listRoutes(
    stateSlugOrId: string = "andhra-pradesh",
    options: {
      includeDrafts?: boolean;
      role?: AdminRole;
      locale?: Locale;
    } = {},
  ): Promise<AdminPilgrimageRoute[]> {
    try {
      assertCanViewDrafts(options.role, options.includeDrafts);
      const db = getDb();
      const state = await geographyRepository.getStateBySlug(stateSlugOrId);
      if (!state) return [];

      let routeQuery = db
        .selectFrom("sacred_routes as r")
        .select([
          "r.id",
          "r.slug",
          "r.title_en",
          "r.title_te",
          "r.summary_en",
          "r.summary_te",
          "r.theme",
          "r.geographic_span",
          "r.suggested_duration",
          "r.transport_caveat",
          "r.is_illustrative_line",
          "r.status",
          "r.created_at",
          "r.updated_at",
        ])
        .where("r.state_id", "=", state.id)
        .orderBy("r.created_at", "asc");

      if (!options.includeDrafts) {
        routeQuery = routeQuery.where("r.status", "=", "published");
      }

      const routes = await routeQuery.execute();
      if (routes.length === 0) return [];

      const routeIds = routes.map((r: any) => r.id);
      const stops = await db
        .selectFrom("sacred_route_stops as srs")
        .innerJoin("temples as t", "t.id", "srs.temple_id")
        .select([
          "srs.route_id",
          "srs.id",
          "srs.stop_order",
          "srs.note_en",
          "srs.note_te",
          "t.id as temple_id",
          "t.canonical_slug as temple_slug",
          "t.name_en as temple_name_en",
          "t.name_te as temple_name_te",
          "t.latitude",
          "t.longitude",
        ])
        .where("srs.route_id", "in", routeIds)
        .orderBy("srs.stop_order", "asc")
        .execute()
        .catch(() => [] as any[]);

      const stopsByRoute = new Map<string, any[]>();
      for (const s of stops as any[]) {
        const arr = stopsByRoute.get(s.route_id) ?? [];
        arr.push(s);
        stopsByRoute.set(s.route_id, arr);
      }

      return routes.map((r: any) =>
        mapRouteRowToAdmin(r, stopsByRoute.get(r.id) ?? []),
      );
    } catch {
      return [];
    }
  }

  async getRoutes(
    stateSlugOrId: string = "andhra-pradesh",
    options: { includeDrafts?: boolean; role?: AdminRole } = {},
  ): Promise<AdminPilgrimageRoute[]> {
    return this.listRoutes(stateSlugOrId, options);
  }

  async getRoute(
    stateSlugOrId: string = "andhra-pradesh",
    routeSlug: string,
    options: { includeDrafts?: boolean; role?: AdminRole } = {},
  ): Promise<AdminPilgrimageRoute | null> {
    try {
      assertCanViewDrafts(options.role, options.includeDrafts);
      const db = getDb();
      const state = await geographyRepository.getStateBySlug(stateSlugOrId);
      if (!state) return null;

      let q = db
        .selectFrom("sacred_routes as r")
        .selectAll("r")
        .where("r.slug", "=", routeSlug)
        .where("r.state_id", "=", state.id);

      if (!options.includeDrafts) {
        q = q.where("r.status", "=", "published");
      }

      const route = await q.executeTakeFirst();
      if (!route) return null;

      const stops = await db
        .selectFrom("sacred_route_stops as srs")
        .innerJoin("temples as t", "t.id", "srs.temple_id")
        .select([
          "srs.id",
          "srs.stop_order",
          "srs.note_en",
          "srs.note_te",
          "t.id as temple_id",
          "t.canonical_slug as temple_slug",
          "t.name_en as temple_name_en",
          "t.name_te as temple_name_te",
          "t.latitude",
          "t.longitude",
        ])
        .where("srs.route_id", "=", (route as any).id)
        .orderBy("srs.stop_order", "asc")
        .execute()
        .catch(() => [] as any[]);

      return mapRouteRowToAdmin(route, stops as any[]);
    } catch {
      return null;
    }
  }

  async getRouteBySlug(
    slug: string,
    stateSlug: string = "andhra-pradesh",
    options: { includeDrafts?: boolean; role?: AdminRole } = {},
  ): Promise<AdminPilgrimageRoute | null> {
    return this.getRoute(stateSlug, slug, options);
  }

  /**
   * Admin listSources — sources + claim_sources.
   */
  async listSources(
    options: { role?: AdminRole; limit?: number } = {},
  ): Promise<AdminSourceCitation[]> {
    try {
      assertCanViewDrafts(options.role, false);
      const db = getDb();
      const limit = Math.min(Math.max(options.limit ?? 50, 1), 100);
      const rows = await db
        .selectFrom("sources")
        .selectAll()
        .orderBy("created_at", "desc")
        .limit(limit)
        .execute();
      if (rows.length === 0) return [];
      // Optionally enrich with claim counts
      const sourceIds = rows.map((r: any) => r.id);
      let claimCounts: any[] = [];
      try {
        claimCounts = await db
          .selectFrom("claim_sources")
          .select(["source_id", db.fn.countAll().as("count")])
          .where("source_id", "in", sourceIds)
          .groupBy("source_id")
          .execute();
      } catch {}
      const countMap = new Map(
        claimCounts.map((c: any) => [c.source_id, Number(c.count)]),
      );
      return rows.map((r: any) => {
        const mapped = mapSourceRowToAdmin(r);
        const cnt = countMap.get(r.id);
        if (cnt !== undefined) mapped.templeCount = cnt;
        return mapped;
      });
    } catch {
      return [];
    }
  }

  /**
   * Admin listCorrections — correction_submissions with temple join.
   */
  async listCorrections(
    options: { role?: AdminRole; status?: string; limit?: number } = {},
  ): Promise<AdminCorrectionSubmission[]> {
    try {
      const db = getDb();
      const limit = Math.min(Math.max(options.limit ?? 50, 1), 100);
      let query = db
        .selectFrom("correction_submissions as cs")
        .leftJoin("temples as t", "t.id", "cs.temple_id")
        .selectAll("cs")
        .select(["t.canonical_slug as templeSlug", "t.name_en as templeNameEn"])
        .orderBy("cs.created_at", "desc")
        .limit(limit);

      if (options.status) {
        query = query.where("cs.status", "=", options.status as any);
      }

      const rows = await query.execute();
      return rows.map((r: any) =>
        mapCorrectionRowToAdmin(
          r,
          r.templeSlug
            ? { canonical_slug: r.templeSlug, name_en: r.templeNameEn }
            : undefined,
        ),
      );
    } catch {
      return [];
    }
  }

  /**
   * Admin getCorrection by ID.
   */
  async getCorrection(id: string): Promise<AdminCorrectionSubmission | null> {
    try {
      const db = getDb();
      const r = await db
        .selectFrom("correction_submissions as cs")
        .leftJoin("temples as t", "t.id", "cs.temple_id")
        .selectAll("cs")
        .select(["t.canonical_slug as templeSlug", "t.name_en as templeNameEn"])
        .where("cs.id", "=", id as any)
        .executeTakeFirst();
      if (!r) return null;
      return mapCorrectionRowToAdmin(
        r,
        (r as any).templeSlug
          ? {
              canonical_slug: (r as any).templeSlug,
              name_en: (r as any).templeNameEn,
            }
          : undefined,
      );
    } catch {
      return null;
    }
  }

  /**
   * Admin updateCorrectionStatus.
   *
   * On "approved", the admin's acceptance IS the manual verification event for
   * the correction's post-publish QA loop: a safe field mapping is applied
   * (sthala_purana → summary_en with status "verified"), a fact-check approval
   * row records the human decision, and the temple is republished through the
   * gated path. Records whose gates refuse stay in correction_required with the
   * fix applied — the admin can finish via the normal publish workbench.
   */
  async updateCorrectionStatus(
    id: string,
    status: string,
    notes?: string,
    options: { role?: AdminRole; reviewedBy?: string } = {},
  ): Promise<AdminCorrectionSubmission> {
    const db = getDb();
    const now = new Date().toISOString();
    const dbStatus =
      status === "approved"
        ? "accepted"
        : status === "rejected"
          ? "rejected"
          : "in_review";

    await db
      .updateTable("correction_submissions" as any)
      .set({
        status: dbStatus,
        reviewed_by: options.reviewedBy ?? "admin",
        reviewed_at: now,
        notes: notes ?? null,
        updated_at: now,
      } as any)
      .where("id", "=", id as any)
      .execute();

    if (status === "approved") {
      await this.applyApprovedCorrection(id, notes, options);
    }

    const updated = await this.getCorrection(id);
    if (!updated) {
      throw new Error(`Correction with ID '${id}' not found`);
    }
    return updated;
  }

  /**
   * Applies an approved correction: field update + human fact-check approval +
   * republish attempt. Best-effort republish — gate failures leave the temple
   * in correction_required with the fix already applied, surfaced in the audit
   * event.
   */
  private async applyApprovedCorrection(
    correctionId: string,
    notes?: string,
    options: { role?: AdminRole; reviewedBy?: string } = {},
  ): Promise<void> {
    const db = getDb();
    const correction = await db
      .selectFrom("correction_submissions")
      .selectAll()
      .where("id", "=", correctionId as any)
      .executeTakeFirst();
    if (!correction || !(correction as any).temple_id) return;

    const templeId = (correction as any).temple_id as string;
    const temple = await db
      .selectFrom("temples")
      .selectAll()
      .where("id", "=", templeId)
      .executeTakeFirst();
    if (!temple) return;

    const field = String((correction as any).field ?? "");
    const suggested = String(
      (correction as any).suggested_correction ?? "",
    ).trim();
    const actorId = "00000000-0000-0000-0000-000000000001";

    // Safe field mapping: an admin-verified correction may assert "verified"
    // provenance on the field it fixes. Unmapped categories (logistics, other)
    // are left to the admin temple editor — the delist/republish cycle still
    // runs so the admin can fix them there.
    const appliedFields: Record<string, unknown> = {};
    if (field === "sthala_purana" && suggested.length >= 10) {
      appliedFields.summary_en = suggested;
      appliedFields.summary_en_status = "verified";
    }
    if (Object.keys(appliedFields).length > 0) {
      appliedFields.updated_at = new Date().toISOString();
      await db
        .updateTable("temples")
        .set(appliedFields as any)
        .where("id", "=", templeId)
        .execute();
    }

    // Human verification event (the admin accepted this correction).
    const { publishTemple } = await import("@/lib/editorial/publishing");
    const { createUuidV7: uuid } = await import("@/lib/db");
    const latestRev: any = await db
      .selectFrom("record_revisions")
      .select(["id"])
      .where("entity_type", "=", "temple")
      .where("entity_id", "=", templeId)
      .orderBy("revision_number", "desc")
      .executeTakeFirst();
    const revisionId: string | undefined = latestRev?.id;
    await db
      .insertInto("editorial_reviews")
      .values({
        id: uuid(),
        record_id: templeId,
        revision_id: revisionId ?? uuid(),
        stage: "fact_check",
        decision: "approved",
        // reviewed_by is a UUID column (system actor); the human reviewer is
        // recorded in the reason text.
        reason:
          `Correction verified and applied by ${options.reviewedBy ?? "admin"}: ${notes ?? field}`.slice(
            0,
            2000,
          ),
        blocking_issues: [] as any,
        reviewed_by: "00000000-0000-0000-0000-000000000001",
        reviewed_at: new Date().toISOString(),
      } as any)
      .execute();

    await db
      .updateTable("temples")
      .set({
        status: "ready_to_publish",
        updated_at: new Date().toISOString(),
      } as any)
      .where("id", "=", templeId)
      .where("status", "=", "correction_required")
      .execute();

    // The admin's acceptance IS the resolution — close the correction before
    // republishing, because the publishing gate treats "accepted" corrections
    // as unresolved blockers. If the republish then fails, the audit event
    // records it and the admin can retry via the publish workbench.
    await db
      .updateTable("correction_submissions")
      .set({ status: "closed", updated_at: new Date().toISOString() } as any)
      .where("id", "=", correctionId as any)
      .execute();

    const evidenceTier = (temple as any).evidence_tier as string | undefined;
    try {
      await publishTemple({
        templeId,
        actorId: uuid(),
        actorRole: "administrator" as any,
        reason: `Republished after verified correction ${correctionId}`,
        requestId: uuid(),
        autoAdmission:
          evidenceTier === "source_attributed" ||
          evidenceTier === "community_attributed"
            ? {
                tier: evidenceTier as
                  "source_attributed" | "community_attributed",
                reason: "republished after manual correction verification",
              }
            : undefined,
      });
    } catch (e: any) {
      await db
        .insertInto("audit_events")
        .values({
          id: uuid(),
          actor_id: actorId,
          action: "correction_republish_failed",
          entity_type: "temple",
          entity_id: templeId,
          actor_role: options.role ?? "administrator",
          diff: {
            correctionId,
            error: String(e?.message || e).slice(0, 500),
            blockingIssues: e?.blockingIssues ?? [],
          } as any,
          request_id: uuid(),
          success: false,
        } as any)
        .execute();
    }
  }

  /**
   * Admin listAuditEvents — audit_events + record_revisions for diffBefore/diffAfter.
   */
  async listAuditEvents(
    options: { role?: AdminRole; entityType?: string; limit?: number } = {},
  ): Promise<AdminAuditEvent[]> {
    try {
      const db = getDb();
      const limit = Math.min(Math.max(options.limit ?? 50, 1), 100);
      let query = db
        .selectFrom("audit_events")
        .selectAll()
        .orderBy("created_at", "desc")
        .limit(limit);

      if (options.entityType) {
        query = query.where("entity_type", "=", options.entityType as any);
      }

      const rows = await query.execute();

      // Optionally join record_revisions for diff enrichment
      let revisions: any[] = [];
      try {
        const entityIds = [
          ...new Set(rows.map((r: any) => r.entity_id).filter(Boolean)),
        ];
        if (entityIds.length > 0) {
          revisions = await db
            .selectFrom("record_revisions")
            .selectAll()
            .where("entity_id", "in", entityIds)
            .orderBy("created_at", "desc")
            .limit(100)
            .execute();
        }
      } catch {}

      const revByEntity = new Map<string, any>();
      for (const rev of revisions) {
        if (!revByEntity.has(rev.entity_id))
          revByEntity.set(rev.entity_id, rev);
      }

      return rows.map((r: any) => {
        const mapped = mapAuditRowToAdmin(r);
        const rev = revByEntity.get(r.entity_id);
        if (rev && !mapped.diffAfter) {
          mapped.diffAfter = rev.snapshot;
        }
        return mapped;
      });
    } catch {
      return [];
    }
  }

  /**
   * Admin listMedia — media_assets with temple_media join.
   */
  async listMedia(
    options: {
      role?: AdminRole;
      limit?: number;
      moderationStatus?: string;
    } = {},
  ): Promise<AdminMediaItem[]> {
    try {
      const db = getDb();
      const limit = Math.min(Math.max(options.limit ?? 50, 1), 100);
      let query = db
        .selectFrom("media_assets")
        .selectAll()
        .orderBy("created_at", "desc")
        .limit(limit);

      if (options.moderationStatus) {
        query = query.where(
          "moderation_status",
          "=",
          options.moderationStatus as any,
        );
      }

      const rows = await query.execute();
      return rows.map((r: any) => mapMediaRowToAdmin(r));
    } catch {
      return [];
    }
  }

  /** Convenience: fetch additional temples via service with fallback to [] (per wiring spec) */
  async fetchAdditionalTemples(): Promise<AdminTemple[]> {
    try {
      const res = await this.listTemples({}, { includeDrafts: true });
      const items = Array.isArray(res) ? res : (res.items ?? []);
      // Return only non-flagship or extra items? For now return all with fallback to []
      return items;
    } catch {
      return [];
    }
  }
}

export const adminCatalogService = new AdminCatalogService();
