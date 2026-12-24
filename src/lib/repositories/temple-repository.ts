import { getDb, sql } from "../db";
import {
  stDistanceMeters,
  stDWithinMeters,
  validateCoordinates,
} from "../db/spatial";
import {
  DEFAULT_NEARBY_LIMIT,
  DEFAULT_NEARBY_RADIUS_METERS,
  type NearbyTemple,
} from "../domain/nearby-temples";
import type { PointAccuracy, TempleSummary } from "../domain/schemas";
import { isUuid } from "../validations";
import { inPublicProjection } from "./public-gate";
import { hasFacility, hasSetting, hasTradition } from "./temple-filters";

/** A published temple on a line (a sacred river), with where it sits along that line. */
export interface TempleAlongLine {
  id: string;
  slug: string;
  stateSlug: string;
  nameEn: string;
  nameLocal: string | null;
  nameLocalLang: string | null;
  districtSlug: string;
  districtName: string;
  districtNameTe: string | null;
  latitude: number;
  longitude: number;
  prominence: string;
  pointAccuracy: string;
  /** 0 at the source, 1 at the mouth. */
  alongFraction: number;
  /** Distance from the line in metres. */
  distanceM: number;
}

export interface NearPoint {
  lat: number;
  lng: number;
}

/**
 * Parses the `near` query parameter: "lat,lng" in decimal degrees.
 * Returns null when the value is malformed or out of WGS84 range.
 * Pure: no database access.
 */
export function parseNear(raw: string | null | undefined): NearPoint | null {
  if (typeof raw !== "string") return null;
  const parts = raw.split(",").map((p) => p.trim());
  if (
    parts.length !== 2 ||
    parts.some((p) => p === "" || !/^[+-]?(\d+(\.\d*)?|\.\d+)$/.test(p))
  ) {
    return null;
  }
  const lat = Number(parts[0]);
  const lng = Number(parts[1]);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return null;
  return { lat, lng };
}

export interface TempleFilterParams {
  stateSlug?: string;
  districtSlug?: string;
  districtId?: string;
  tradition?: string | string[];
  setting?: string | string[];
  facility?: string | string[];
  prominence?: "flagship" | "standard";
  bbox?:
    | { minLng: number; minLat: number; maxLng: number; maxLat: number }
    | [number, number, number, number];
  cursor?: string;
  limit?: number;
  locale?: "en" | "te";
  sort?:
    | "name"
    | "recently-reviewed"
    | "prominence"
    | "centuryCe"
    | "district"
    | "recent"
    | "distance";
  order?: "asc" | "desc";
  search?: string;
  /** Reference point for distance ordering. Required when sort === "distance". */
  near?: NearPoint;
  /** When true, return only temples with verified, non-expired schedules currently open in Asia/Kolkata (IST). */
  openNow?: boolean;
}

export class TempleRepository {
  /**
   * List published temples adhering to Appendix A schema
   */
  async listPublishedTemples(
    stateId?: string | null,
    params: TempleFilterParams = {},
  ) {
    const db = getDb();
    const limit = Math.min(Math.max(params.limit ?? 20, 1), 100);
    const isDistanceSort = params.sort === "distance";
    if (isDistanceSort && !params.near) {
      throw Object.assign(
        new Error("sort=distance requires near=<lat>,<lng>"),
        { status: 400 },
      );
    }
    // Great-circle distance in metres from the `near` point (geography, WGS84 spheroid).
    // Only computed when `near` is given; otherwise selected as NULL.
    const distanceExpr = params.near
      ? stDistanceMeters("t.location", params.near.lng, params.near.lat)
      : sql<null>`NULL`;

    let query = db
      .selectFrom("temples as t")
      .innerJoin("districts as d", "d.id", "t.district_id")
      .innerJoin("states as st", "st.id", "t.state_id")
      .leftJoin("temple_schedules as sch", "sch.temple_id", "t.id")
      .select([
        "t.id",
        "t.canonical_slug as slug",
        "st.slug as stateSlug",
        "t.name_en as nameEn",
        "t.name_te as nameTe",
        "t.name_local as nameLocal",
        "t.name_local_lang as nameLocalLang",
        "t.locality_en as localityEn",
        "t.locality_te as localityTe",
        "d.id as districtId",
        "d.name_en as districtName",
        "d.slug as districtSlug",
        "d.name_te as districtNameTe",
        "t.latitude",
        "t.longitude",
        "t.point_accuracy as pointAccuracy",
        "t.prominence",
        "t.evidence_tier as evidenceTier",
        "t.last_reviewed_at as lastReviewedAt",
        "sch.timezone as scheduleTimezone",
        "sch.verified_at as scheduleVerifiedAt",
        "sch.expires_at as scheduleExpiresAt",
      ])
      .select(
        sql<string>`CASE 
          WHEN sch.verification_status = 'verified' THEN 'verified' 
          WHEN sch.verification_status = 'stale' THEN 'stale' 
          WHEN sch.verification_status = 'disputed' THEN 'disputed'
          ELSE 'unknown' 
        END`.as("scheduleStatus"),
      )
      .select(sql<number | null>`${distanceExpr}`.as("distanceM"))
      .where("t.status", "=", "published")
      .where(inPublicProjection("t.id"));

    // Distance ordering can only rank temples that have a point geometry.
    if (params.near) {
      query = query.where(sql<boolean>`t.location IS NOT NULL`);
    }

    if (stateId) {
      query = query.where("t.state_id", "=", stateId);
    }

    // District filter — guard uuid comparison to avoid invalid input syntax for type uuid
    if (params.districtSlug) {
      const slugIsUuid = isUuid(params.districtSlug);
      query = query.where((eb) =>
        slugIsUuid
          ? eb.or([
              eb("d.slug", "=", params.districtSlug!),
              eb("d.id", "=", params.districtSlug!),
            ])
          : eb("d.slug", "=", params.districtSlug!),
      );
    }
    if (params.districtId) {
      if (!isUuid(params.districtId)) {
        throw Object.assign(new Error("districtId must be a UUID"), {
          status: 400,
        });
      }
      query = query.where("t.district_id", "=", params.districtId);
    }

    // Prominence filter
    if (params.prominence) {
      query = query.where("t.prominence", "=", params.prominence);
    }

    // Tradition filter
    if (params.tradition) {
      const trads = Array.isArray(params.tradition)
        ? params.tradition
        : [params.tradition];
      if (trads.length > 0) {
        query = query.where(hasTradition("t.id", trads));
      }
    }

    // Setting filter
    if (params.setting) {
      const sets = Array.isArray(params.setting)
        ? params.setting
        : [params.setting];
      if (sets.length > 0) {
        query = query.where(hasSetting("t.id", sets));
      }
    }

    // Facility filter
    if (params.facility) {
      const facs = Array.isArray(params.facility)
        ? params.facility
        : [params.facility];
      if (facs.length > 0) {
        query = query.where(hasFacility("t.id", facs));
      }
    }

    // Search query filter (English FTS / Trigram)
    if (params.search) {
      const rawQ = params.search.trim();
      if (rawQ.length > 0) {
        query = query.where((eb) =>
          eb.or([
            sql<boolean>`t.search_document_en @@ plainto_tsquery('english', unaccent(${rawQ}))`,
            sql<boolean>`unaccent(t.name_en) ILIKE '%' || unaccent(${rawQ}) || '%'`,
            sql<boolean>`coalesce(t.name_te, '') LIKE '%' || ${rawQ} || '%'`,
            sql<boolean>`coalesce(t.name_local, '') LIKE '%' || ${rawQ} || '%'`,
          ]),
        );
      }
    }

    // PostGIS Bounding Box Filter
    if (params.bbox) {
      let minLng: number, minLat: number, maxLng: number, maxLat: number;
      if (Array.isArray(params.bbox)) {
        [minLng, minLat, maxLng, maxLat] = params.bbox;
      } else {
        ({ minLng, minLat, maxLng, maxLat } = params.bbox);
      }
      query = query.where(
        sql<boolean>`t.location && ST_MakeEnvelope(${minLng}, ${minLat}, ${maxLng}, ${maxLat}, 4326)`,
      );
    }

    // IST live open-now filter: only verified, non-expired, non-community schedules
    // with an active Asia/Kolkata window and no active closed exception.
    if (params.openNow) {
      query = query
        .where("t.evidence_tier", "!=", "community_attributed")
        .where("sch.verification_status", "=", "verified")
        .where(sql<boolean>`sch.expires_at > now()`)
        .where(
          sql<boolean>`EXISTS (
            SELECT 1 FROM schedule_windows sw
            WHERE sw.schedule_temple_id = t.id
              AND sw.label != 'office'
              AND sw.opens_at ~ '^[0-9]{1,2}:[0-9]{2}'
              AND sw.closes_at ~ '^[0-9]{1,2}:[0-9]{2}'
              AND (
                CASE
                  WHEN (split_part(sw.closes_at, ':', 1)::int * 60 + split_part(sw.closes_at, ':', 2)::int) = 0
                       AND (split_part(sw.opens_at, ':', 1)::int * 60 + split_part(sw.opens_at, ':', 2)::int) > 0
                    THEN sw.day_of_week = EXTRACT(ISODOW FROM (now() AT TIME ZONE 'Asia/Kolkata'))::int
                         AND (EXTRACT(HOUR FROM (now() AT TIME ZONE 'Asia/Kolkata'))::int * 60 + EXTRACT(MINUTE FROM (now() AT TIME ZONE 'Asia/Kolkata'))::int)
                             >= (split_part(sw.opens_at, ':', 1)::int * 60 + split_part(sw.opens_at, ':', 2)::int)
                  WHEN (split_part(sw.closes_at, ':', 1)::int * 60 + split_part(sw.closes_at, ':', 2)::int)
                       < (split_part(sw.opens_at, ':', 1)::int * 60 + split_part(sw.opens_at, ':', 2)::int)
                    THEN (
                      sw.day_of_week = EXTRACT(ISODOW FROM (now() AT TIME ZONE 'Asia/Kolkata'))::int
                      AND (EXTRACT(HOUR FROM (now() AT TIME ZONE 'Asia/Kolkata'))::int * 60 + EXTRACT(MINUTE FROM (now() AT TIME ZONE 'Asia/Kolkata'))::int)
                          >= (split_part(sw.opens_at, ':', 1)::int * 60 + split_part(sw.opens_at, ':', 2)::int)
                    ) OR (
                      sw.day_of_week = CASE WHEN EXTRACT(ISODOW FROM (now() AT TIME ZONE 'Asia/Kolkata'))::int = 1 THEN 7 ELSE EXTRACT(ISODOW FROM (now() AT TIME ZONE 'Asia/Kolkata'))::int - 1 END
                      AND (EXTRACT(HOUR FROM (now() AT TIME ZONE 'Asia/Kolkata'))::int * 60 + EXTRACT(MINUTE FROM (now() AT TIME ZONE 'Asia/Kolkata'))::int)
                          < (split_part(sw.closes_at, ':', 1)::int * 60 + split_part(sw.closes_at, ':', 2)::int)
                    )
                  ELSE
                    sw.day_of_week = EXTRACT(ISODOW FROM (now() AT TIME ZONE 'Asia/Kolkata'))::int
                    AND (EXTRACT(HOUR FROM (now() AT TIME ZONE 'Asia/Kolkata'))::int * 60 + EXTRACT(MINUTE FROM (now() AT TIME ZONE 'Asia/Kolkata'))::int)
                        >= (split_part(sw.opens_at, ':', 1)::int * 60 + split_part(sw.opens_at, ':', 2)::int)
                    AND (EXTRACT(HOUR FROM (now() AT TIME ZONE 'Asia/Kolkata'))::int * 60 + EXTRACT(MINUTE FROM (now() AT TIME ZONE 'Asia/Kolkata'))::int)
                        < (split_part(sw.closes_at, ':', 1)::int * 60 + split_part(sw.closes_at, ':', 2)::int)
                END
              )
          )`,
        )
        .where(
          sql<boolean>`NOT EXISTS (
            SELECT 1 FROM schedule_exceptions se
            WHERE se.schedule_temple_id = t.id
              AND se.status = 'closed'
              AND now() >= se.starts_at
              AND now() <= se.ends_at
          )`,
        );
    }

    // Cursor pagination.
    // Distance ordering uses a keyset cursor on (distance, id) rather than the name keyset,
    // so next pages stay stable and nextCursor is never null while hasMore is true.
    // The cursor carries { d: distanceMetres, id } of the last returned row (raw metres, not km,
    // so the comparison matches the ORDER BY exactly).
    if (isDistanceSort && params.cursor) {
      let decoded: { d?: unknown; id?: unknown };
      try {
        decoded = JSON.parse(
          Buffer.from(params.cursor, "base64").toString("utf8"),
        );
      } catch {
        throw Object.assign(
          new Error("cursor is not valid for sort=distance"),
          { status: 400 },
        );
      }
      if (
        typeof decoded.d !== "number" ||
        !Number.isFinite(decoded.d) ||
        typeof decoded.id !== "string"
      ) {
        throw Object.assign(
          new Error("cursor is not valid for sort=distance"),
          { status: 400 },
        );
      }
      const d = decoded.d;
      const id = decoded.id;
      query = query.where(
        sql<boolean>`(${distanceExpr} > ${d} OR (${distanceExpr} = ${d} AND t.id > ${id}))`,
      );
    } else if (params.cursor) {
      try {
        const decoded = JSON.parse(
          Buffer.from(params.cursor, "base64").toString("utf8"),
        );
        if (decoded.name && decoded.id) {
          query = query.where((eb) =>
            eb.or([
              eb("t.name_en", ">", decoded.name),
              eb.and([
                eb("t.name_en", "=", decoded.name),
                eb("t.id", ">", decoded.id),
              ]),
            ]),
          );
        } else if (decoded.id) {
          query = query.where("t.id", ">", decoded.id);
        }
      } catch {
        query = query.where("t.id", ">", params.cursor);
      }
    }

    // Sorting
    // `order` is ignored for sort=distance: it is always nearest-first (ascending).
    const sort = params.sort || "name";
    if (isDistanceSort) {
      query = query.orderBy(distanceExpr, "asc").orderBy("t.id", "asc");
    } else if (sort === "recently-reviewed" || sort === "recent") {
      query = query
        .orderBy("t.last_reviewed_at", "desc")
        .orderBy("t.id", "asc");
    } else if (sort === "prominence") {
      // Significance, not the alphabet: prominence by rank (a plain text sort puts "local" before
      // "standard"), then governed records, then names that start with a letter ("1 No. ..." last).
      query = query
        .orderBy(
          sql`CASE t.prominence WHEN 'flagship' THEN 0 WHEN 'standard' THEN 1 ELSE 2 END`,
          "asc",
        )
        .orderBy(
          sql`CASE t.evidence_tier WHEN 'governed' THEN 0 WHEN 'source_attributed' THEN 1 ELSE 2 END`,
          "asc",
        )
        .orderBy(sql`(t.name_en ~ '^[^A-Za-z]')`, "asc")
        .orderBy("t.name_en", "asc")
        .orderBy("t.id", "asc");
    } else {
      query = query.orderBy("t.name_en", "asc").orderBy("t.id", "asc");
    }

    const rows = await query.limit(limit + 1).execute();
    const hasMore = rows.length > limit;
    const itemsToReturn = hasMore ? rows.slice(0, limit) : rows;
    const templeIds = itemsToReturn.map((r) => r.id);

    // Batch fetch traditions, settings, facilities, primary media, and schedule windows/exceptions
    const [
      traditions,
      settings,
      mediaList,
      facilities,
      scheduleWindowsList,
      scheduleExceptionsList,
    ] = await Promise.all([
      templeIds.length > 0
        ? db
            .selectFrom("temple_traditions as tt")
            .innerJoin("traditions as tr", "tr.id", "tt.tradition_id")
            .select([
              "tt.temple_id as templeId",
              "tr.name_en as nameEn",
              "tr.slug as slug",
              "tt.is_primary as isPrimary",
            ])
            .where("tt.temple_id", "in", templeIds)
            .execute()
        : [],
      templeIds.length > 0
        ? db
            .selectFrom("temple_settings as ts")
            .innerJoin("settings as s", "s.id", "ts.setting_id")
            .select([
              "ts.temple_id as templeId",
              "s.name_en as nameEn",
              "s.slug as slug",
            ])
            .where("ts.temple_id", "in", templeIds)
            .execute()
        : [],
      templeIds.length > 0
        ? db
            .selectFrom("temple_media as tm")
            .innerJoin("media_assets as m", "m.id", "tm.media_id")
            .select([
              "tm.temple_id as templeId",
              "m.object_key as objectKey",
              "m.source_url as sourceUrl",
              "m.width",
              "m.height",
              "m.alt_text_en as altText",
            ])
            .where("tm.temple_id", "in", templeIds)
            .where("tm.is_primary", "=", true)
            .execute()
        : [],
      templeIds.length > 0
        ? db
            .selectFrom("temple_facilities as tf")
            .innerJoin("facility_types as ft", "ft.id", "tf.facility_id")
            .select([
              "tf.temple_id as templeId",
              "ft.slug as slug",
              "ft.name_en as nameEn",
            ])
            .where("tf.temple_id", "in", templeIds)
            .where("tf.status", "in", ["available", "limited"])
            .execute()
        : [],
      templeIds.length > 0
        ? db
            .selectFrom("schedule_windows")
            .select([
              "schedule_temple_id as templeId",
              "day_of_week as dayOfWeek",
              "opens_at as opensAt",
              "closes_at as closesAt",
              "label",
            ])
            .where("schedule_temple_id", "in", templeIds)
            .orderBy("day_of_week", "asc")
            .execute()
        : [],
      templeIds.length > 0
        ? db
            .selectFrom("schedule_exceptions")
            .select([
              "schedule_temple_id as templeId",
              "starts_at as startsAt",
              "ends_at as endsAt",
              "status",
            ])
            .where("schedule_temple_id", "in", templeIds)
            .where(sql<boolean>`ends_at >= now()`)
            .execute()
        : [],
    ]);

    const items: Array<TempleSummary & { distanceKm?: number }> =
      itemsToReturn.map((r) => {
        const primaryTradObj =
          traditions.find((t) => t.templeId === r.id && t.isPrimary) ||
          traditions.find((t) => t.templeId === r.id) ||
          null;
        const primaryTrad = primaryTradObj?.nameEn || null; // honest unknown — never synthesize tradition (P0-05)
        const templeSettings = settings
          .filter((s) => s.templeId === r.id)
          .map((s) => s.nameEn);
        const templeSettingSlugs = settings
          .filter((s) => s.templeId === r.id)
          .map((s) => s.slug);
        const templeFeatures = facilities
          .filter((f) => f.templeId === r.id)
          .map((f) => f.slug);
        const primaryMedia = mediaList.find((m) => m.templeId === r.id);
        const templeWindows = scheduleWindowsList
          .filter((w) => w.templeId === r.id)
          .map((w) => ({
            dayOfWeek: w.dayOfWeek,
            opensAt: w.opensAt,
            closesAt: w.closesAt,
            label: w.label,
          }));
        const toIsoTimestamp = (v: unknown): string | null => {
          if (!v) return null;
          if (v instanceof Date) return v.toISOString();
          return String(v);
        };
        const templeExceptions = scheduleExceptionsList
          .filter((ex) => ex.templeId === r.id)
          .map((ex) => ({
            startsAt: toIsoTimestamp(ex.startsAt) ?? "",
            endsAt: toIsoTimestamp(ex.endsAt) ?? "",
            status: ex.status,
          }))
          .filter((ex) => Boolean(ex.startsAt && ex.endsAt));
        const scheduleStatus =
          (r.scheduleStatus as "verified" | "stale" | "disputed" | "unknown") ||
          "unknown";
        const hasSchedule =
          r.evidenceTier !== "community_attributed" &&
          (scheduleStatus !== "unknown" || templeWindows.length > 0);
        const schedule = hasSchedule
          ? {
              timezone: r.scheduleTimezone || "Asia/Kolkata",
              verificationStatus: scheduleStatus,
              verifiedAt: toIsoTimestamp(r.scheduleVerifiedAt),
              expiresAt: toIsoTimestamp(r.scheduleExpiresAt),
              weekly: templeWindows,
              exceptions: templeExceptions,
            }
          : null;

        // distanceKm only when `near` was supplied (rounded to 2 decimals, great-circle).
        const distanceKm =
          params.near && typeof r.distanceM === "number"
            ? Math.round(r.distanceM / 10) / 100
            : undefined;

        const localName = r.nameLocal ?? r.nameTe ?? null;
        const localLang = localName
          ? (r.nameLocalLang ?? (r.nameTe ? "te" : null))
          : null;

        return {
          id: r.id,
          slug: r.slug,
          ...(distanceKm !== undefined ? { distanceKm } : {}),
          name: {
            primary: params.locale === "te" && r.nameTe ? r.nameTe : r.nameEn,
            local: localName,
            localLang,
          },
          district: {
            id: r.districtId,
            slug: r.districtSlug,
            name: r.districtName,
            localName: r.districtNameTe,
          },
          locality:
            params.locale === "te" && r.localityTe
              ? r.localityTe
              : r.localityEn,
          tradition: primaryTrad ?? "Unknown", // data honest null mapped to display Unknown only at view layer (P0-05)
          traditionSlug: primaryTradObj?.slug || null,
          settings: templeSettings.length > 0 ? templeSettings : [], // honest empty — never invent setting (P0-05)
          settingSlugs: templeSettingSlugs,
          features: templeFeatures,
          location: {
            latitude: r.latitude,
            longitude: r.longitude,
            accuracy: (r.pointAccuracy as PointAccuracy) || "unverified", // honest — geometry unverified until admitted
          },
          thumbnail: primaryMedia
            ? {
                url:
                  primaryMedia.sourceUrl ||
                  (primaryMedia.objectKey.startsWith("http")
                    ? primaryMedia.objectKey
                    : `/media/${primaryMedia.objectKey}`),
                width: primaryMedia.width,
                height: primaryMedia.height,
                alt: primaryMedia.altText,
              }
            : null,
          scheduleStatus,
          schedule,
          evidenceTier: r.evidenceTier,
          sourceStatus:
            ((r as any).sourceStatus as
              | "reviewed"
              | "unknown"
              | "disputed"
              | "history_reviewed_visit_stale"
              | "oral_tradition_only") || "unknown", // honest — never synthesize reviewed (P0-05)
          saved: false,
          canonicalUrl: `/${r.stateSlug}/temples/${r.slug}`,
        };
      });

    let nextCursor: string | null = null;
    if (hasMore && itemsToReturn.length > 0) {
      const last = itemsToReturn[itemsToReturn.length - 1];
      const cursorPayload = isDistanceSort
        ? { d: last.distanceM, id: last.id }
        : { name: last.nameEn, id: last.id };
      nextCursor = Buffer.from(JSON.stringify(cursorPayload)).toString(
        "base64",
      );
    }

    return {
      items,
      total: items.length,
      hasMore,
      nextCursor,
    };
  }

  /**
   * List up to `limit` published temples nearest to a reference coordinate across all states,
   * excluding the current temple and capping results to `radiusMeters`.
   */
  async listNearbyTemples(params: {
    excludeTempleId: string;
    lat: number;
    lng: number;
    limit?: number;
    radiusMeters?: number;
    locale?: "en" | "te";
  }): Promise<NearbyTemple[]> {
    const { excludeTempleId, lat, lng } = params;
    if (!validateCoordinates(lng, lat)) {
      return [];
    }

    const limit = Math.min(
      Math.max(params.limit ?? DEFAULT_NEARBY_LIMIT, 1),
      20,
    );
    const radiusMeters =
      typeof params.radiusMeters === "number" &&
      Number.isFinite(params.radiusMeters) &&
      params.radiusMeters > 0
        ? params.radiusMeters
        : DEFAULT_NEARBY_RADIUS_METERS;

    const db = getDb();
    const distanceExpr = stDistanceMeters("t.location", lng, lat);
    const isUuidExclude =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        excludeTempleId,
      );

    let query = db
      .selectFrom("temples as t")
      .innerJoin("districts as d", "d.id", "t.district_id")
      .innerJoin("states as st", "st.id", "t.state_id")
      .select([
        "t.id",
        "t.canonical_slug as slug",
        "st.slug as stateSlug",
        "t.name_en as nameEn",
        "t.name_te as nameTe",
        "d.name_en as districtName",
        "d.slug as districtSlug",
        "d.name_te as districtNameTe",
        "t.latitude",
        "t.longitude",
      ])
      .select(sql<number>`${distanceExpr}`.as("distanceM"))
      .where("t.status", "=", "published")
      .where(inPublicProjection("t.id"))
      .where(sql<boolean>`t.location IS NOT NULL`)
      .where(stDWithinMeters("t.location", lng, lat, radiusMeters));

    if (excludeTempleId) {
      query = isUuidExclude
        ? query.where("t.id", "!=", excludeTempleId)
        : query.where("t.canonical_slug", "!=", excludeTempleId);
    }

    const rows = await query
      .orderBy(distanceExpr, "asc")
      .orderBy("t.id", "asc")
      .limit(limit)
      .execute();

    if (rows.length === 0) {
      return [];
    }

    const templeIds = rows.map((r) => r.id);
    const traditions = await db
      .selectFrom("temple_traditions as tt")
      .innerJoin("traditions as tr", "tr.id", "tt.tradition_id")
      .select([
        "tt.temple_id as templeId",
        "tr.name_en as nameEn",
        "tt.is_primary as isPrimary",
      ])
      .where("tt.temple_id", "in", templeIds)
      .execute();

    return rows.map((r) => {
      const primaryTradObj =
        traditions.find((t) => t.templeId === r.id && t.isPrimary) ||
        traditions.find((t) => t.templeId === r.id) ||
        null;
      const rawTrad = primaryTradObj?.nameEn?.trim() || null;
      const tradition =
        rawTrad && rawTrad.toLowerCase() !== "unknown" ? rawTrad : null;
      const distanceM = typeof r.distanceM === "number" ? r.distanceM : 0;
      const distanceKm = Math.max(0, Math.round(distanceM / 10) / 100);

      return {
        id: r.id,
        slug: r.slug,
        stateSlug: r.stateSlug,
        name: params.locale === "te" && r.nameTe ? r.nameTe : r.nameEn,
        nameTe: r.nameTe,
        tradition,
        districtName: r.districtName,
        districtSlug: r.districtSlug,
        districtNameTe: r.districtNameTe,
        canonicalUrl: `/${r.stateSlug}/temples/${r.slug}`,
        distanceKm,
        lat: typeof r.latitude === "number" ? r.latitude : null,
        lng: typeof r.longitude === "number" ? r.longitude : null,
      };
    });
  }

  /**
   * Fetch full published temple profile with all relations (Appendix B)
   */
  async getPublishedTempleBySlug(
    stateId: string,
    slug: string,
    locale: "en" | "te" = "en",
  ) {
    const db = getDb();

    // 1. Fetch base temple record (Fail-closed: published only)
    const isSlugUuid = isUuid(slug);
    const temple = await db
      .selectFrom("temples as t")
      .innerJoin("districts as d", "d.id", "t.district_id")
      .innerJoin("states as s", "s.id", "t.state_id")
      .selectAll("t")
      .select([
        "d.id as districtId",
        "d.slug as districtSlug",
        "d.name_en as districtName",
        "d.name_te as districtNameTe",
        "s.id as stateId",
        "s.code as stateCode",
        "s.slug as stateSlug",
        "s.name_en as stateNameEn",
      ])
      .where("t.state_id", "=", stateId)
      .where((eb) =>
        isSlugUuid
          ? eb.or([eb("t.canonical_slug", "=", slug), eb("t.id", "=", slug)])
          : eb("t.canonical_slug", "=", slug),
      )
      .where("t.status", "=", "published")
      .where(inPublicProjection("t.id"))
      .executeTakeFirst();

    if (!temple) return null;

    const templeId = temple.id;

    // 2. Fetch parallel child relations
    const [
      traditions,
      settings,
      claims,
      specialities,
      practices,
      schedule,
      facilities,
      festivals,
      media,
      routeStops,
      alternateNames,
    ] = await Promise.all([
      db
        .selectFrom("temple_traditions as tt")
        .innerJoin("traditions as tr", "tr.id", "tt.tradition_id")
        .select([
          "tr.id",
          "tr.slug",
          "tr.name_en as nameEn",
          "tr.name_te as nameTe",
          "tt.is_primary as isPrimary",
        ])
        .where("tt.temple_id", "=", templeId)
        .execute(),

      db
        .selectFrom("temple_settings as ts")
        .innerJoin("settings as s", "s.id", "ts.setting_id")
        .select([
          "s.id",
          "s.slug",
          "s.name_en as nameEn",
          "s.name_te as nameTe",
          "s.icon",
        ])
        .where("ts.temple_id", "=", templeId)
        .execute(),

      db
        .selectFrom("temple_claims as c")
        .leftJoin("claim_sources as cs", "cs.claim_id", "c.id")
        .leftJoin("sources as s", "s.id", "cs.source_id")
        .select([
          "c.id",
          "c.kind",
          "c.period_start as periodStart",
          "c.period_end as periodEnd",
          "c.period_label as periodLabel",
          "c.text",
          "c.confidence",
          "c.disputed",
          "c.dispute_note as disputeNote",
          "s.id as sourceId",
          "s.title as sourceTitle",
          "s.author as sourceAuthor",
          "s.quality_level as sourceQualityLevel",
          "s.url as sourceUrl",
        ])
        .where("c.temple_id", "=", templeId)
        .where("c.review_status", "=", "approved")
        .orderBy("c.display_order", "asc")
        .execute(),

      db
        .selectFrom("temple_specialities")
        .selectAll()
        .where("temple_id", "=", templeId)
        .orderBy("display_order", "asc")
        .execute(),

      db
        .selectFrom("temple_practices")
        .selectAll()
        .where("temple_id", "=", templeId)
        .execute(),

      db
        .selectFrom("temple_schedules")
        .selectAll()
        .where("temple_id", "=", templeId)
        .executeTakeFirst(),

      db
        .selectFrom("temple_facilities as tf")
        .innerJoin("facility_types as ft", "ft.id", "tf.facility_id")
        .select([
          "ft.id",
          "ft.slug",
          "ft.name_en as nameEn",
          "ft.name_te as nameTe",
          "tf.status",
          "tf.note_en as noteEn",
          "tf.note_te as noteTe",
        ])
        .where("tf.temple_id", "=", templeId)
        .execute(),

      db
        .selectFrom("temple_festivals as tfest")
        .innerJoin("festivals as f", "f.id", "tfest.festival_id")
        .select([
          "tfest.id",
          "tfest.name",
          "tfest.description",
          "tfest.annual_date as annualDate",
          "tfest.lunar_date as lunarDate",
        ])
        .where("tfest.temple_id", "=", templeId)
        .execute(),

      db
        .selectFrom("temple_media as tm")
        .innerJoin("media_assets as m", "m.id", "tm.media_id")
        .selectAll("m")
        .select([
          "tm.is_primary as isPrimary",
          "tm.display_order as displayOrder",
        ])
        .where("tm.temple_id", "=", templeId)
        .where("m.moderation_status", "=", "approved")
        .orderBy("tm.display_order", "asc")
        .execute(),

      db
        .selectFrom("sacred_route_stops as srs")
        .innerJoin("sacred_routes as sr", "sr.id", "srs.route_id")
        .select([
          "sr.id",
          "sr.slug",
          "sr.title_en as titleEn",
          "sr.title_te as titleTe",
          "srs.stop_order as stopOrder",
        ])
        .where("srs.temple_id", "=", templeId)
        .where("sr.status", "=", "published")
        .execute(),

      db
        .selectFrom("temple_names")
        .selectAll()
        .where("temple_id", "=", templeId)
        .orderBy("display_order", "asc")
        .execute(),
    ]);

    // 3. Fetch schedule windows if schedule exists
    let scheduleWindows: Array<{
      id: string;
      schedule_temple_id: string;
      day_of_week: number;
      opens_at: string;
      closes_at: string;
      label: string;
    }> = [];
    if (schedule) {
      scheduleWindows = await db
        .selectFrom("schedule_windows")
        .selectAll()
        .where("schedule_temple_id", "=", templeId)
        .orderBy("day_of_week", "asc")
        .execute();
    }

    const detailLocalName = temple.name_local ?? temple.name_te ?? null;
    const detailLocalLang = detailLocalName
      ? (temple.name_local_lang ?? (temple.name_te ? "te" : null))
      : null;

    return {
      id: temple.id,
      slug: temple.canonical_slug,
      revisionId: temple.published_revision_id || temple.id,
      locale,
      evidenceTier: temple.evidence_tier,
      name: {
        primary:
          locale === "te" && temple.name_te ? temple.name_te : temple.name_en,
        en: temple.name_en,
        local: detailLocalName,
        localLang: detailLocalLang,
        alternates: alternateNames.map((an) => ({
          locale: an.locale,
          kind: an.kind,
          text: an.text,
        })),
      },
      state: {
        id: temple.stateId,
        slug: temple.stateSlug,
        name: temple.stateNameEn,
      },
      district: {
        id: temple.districtId,
        slug: temple.districtSlug,
        name: temple.districtName,
        localName: temple.districtNameTe,
      },
      locality: {
        en: temple.locality_en,
        te: temple.locality_te,
      },
      // Deep-linked map cards need the point for Directions and distance (same shape as TempleSummary).
      location:
        temple.latitude !== null && temple.longitude !== null
          ? {
              latitude: temple.latitude,
              longitude: temple.longitude,
              accuracy:
                (temple.point_accuracy as PointAccuracy) || "unverified",
            }
          : null,
      traditions: traditions.map((tr) => ({
        id: tr.id,
        slug: tr.slug,
        name: locale === "te" && tr.nameTe ? tr.nameTe : tr.nameEn,
        primary: tr.isPrimary,
      })),
      settings: settings.map((st) => ({
        id: st.id,
        slug: st.slug,
        name: locale === "te" && st.nameTe ? st.nameTe : st.nameEn,
        icon: st.icon,
      })),
      overview: {
        summary:
          locale === "te" && temple.summary_te
            ? temple.summary_te
            : temple.summary_en,
        summaryEn: temple.summary_en,
        summaryTe: temple.summary_te,
        status: temple.summary_en_status || "reviewed",
      },
      claims: claims.map((c) => ({
        id: c.id,
        kind: c.kind,
        periodStart: c.periodStart,
        periodEnd: c.periodEnd,
        periodLabel: c.periodLabel,
        text: c.text,
        confidence: c.confidence,
        disputed: c.disputed,
        disputeNote: c.disputeNote,
        sources: c.sourceId
          ? [
              {
                id: c.sourceId,
                title: c.sourceTitle,
                author: c.sourceAuthor,
                qualityLevel: c.sourceQualityLevel,
                url: c.sourceUrl,
              },
            ]
          : [],
      })),
      specialities: specialities.map((s) => ({ id: s.id, text: s.text })),
      practices: practices.map((p) => ({
        id: p.id,
        name: p.name,
        description: p.description,
      })),
      schedule: schedule
        ? {
            timezone: "Asia/Kolkata",
            weekly: scheduleWindows.map((w) => ({
              dayOfWeek: w.day_of_week,
              opensAt: w.opens_at,
              closesAt: w.closes_at,
              label: w.label,
            })),
            exceptions: [],
            notes:
              locale === "te" && schedule.notes_te
                ? schedule.notes_te
                : schedule.notes_en,
            verificationStatus: schedule.verification_status as
              "verified" | "stale" | "disputed" | "unknown",
            verifiedAt: schedule.verified_at as string | null,
            expiresAt: schedule.expires_at as string | null,
          }
        : null,
      visit: {
        bestWindow: null as string | null,
        etiquette: null as string | null,
        photographyPolicy: "restricted",
        dressGuidance: null as string | null,
        accessibilityNote: null as string | null,
        transportNote: null as string | null,
        nearestRail: null as string | null,
        nearestAirport: null as string | null,
        officialPhone: null as string | null,
        officialWebsite: null as string | null,
      },
      facilities: facilities.map((f) => ({
        id: f.id,
        slug: f.slug,
        name: locale === "te" && f.nameTe ? f.nameTe : f.nameEn,
        status: f.status,
        note: locale === "te" && f.noteTe ? f.noteTe : f.noteEn,
      })),
      festivals: festivals.map((fest) => ({
        id: fest.id,
        name: fest.name,
        description: fest.description,
        annualDate: fest.annualDate,
        lunarDate: fest.lunarDate,
      })),
      media: media.map((m) => ({
        id: m.id,
        url:
          m.source_url ||
          (m.object_key.startsWith("http")
            ? m.object_key
            : `/media/${m.object_key}`),
        width: m.width,
        height: m.height,
        alt: locale === "te" && m.alt_text_te ? m.alt_text_te : m.alt_text_en,
        caption: locale === "te" && m.caption_te ? m.caption_te : m.caption_en,
        isPrimary: m.isPrimary,
        license: m.license,
      })),
      sourceStatus: {
        status: "reviewed",
        lastReviewedAt:
          temple.last_reviewed_at || temple.published_at || temple.created_at,
        reviewNote: null,
      },
      relatedRoutes: routeStops.map((rs) => ({
        id: rs.id,
        slug: rs.slug,
        title: locale === "te" && rs.titleTe ? rs.titleTe : rs.titleEn,
        stopOrder: rs.stopOrder,
      })),
      publishedAt: temple.published_at,
      updatedAt: temple.updated_at,
    };
  }

  /**
   * Published temples within `corridorMeters` of a line (a sacred river), ordered by where
   * they sit along it: the line runs source first, so the order is source to mouth.
   * The degree pre-filter lets the location index narrow the scan before the exact
   * geodesic test.
   */
  async listTemplesAlongLine(params: {
    line: { type: "LineString"; coordinates: Array<[number, number]> };
    corridorMeters: number;
    limit?: number;
    tradition?: string[];
    setting?: string[];
    facility?: string[];
  }): Promise<TempleAlongLine[]> {
    const db = getDb();
    const limit = Math.min(Math.max(params.limit ?? 1000, 1), 2000);
    const lineGeom = sql`ST_SetSRID(ST_GeomFromGeoJSON(${JSON.stringify(params.line)}), 4326)`;
    // One degree of latitude is about 111 km; widen by half for longitude at Indian latitudes.
    const corridorDegrees = (params.corridorMeters / 111_000) * 1.5;

    let query = db
      .selectFrom("temples as t")
      .innerJoin("districts as d", "d.id", "t.district_id")
      .innerJoin("states as st", "st.id", "t.state_id")
      .select([
        "t.id",
        "t.canonical_slug as slug",
        "st.slug as stateSlug",
        "t.name_en as nameEn",
        "t.name_local as nameLocal",
        "t.name_local_lang as nameLocalLang",
        "t.name_te as nameTe",
        "d.slug as districtSlug",
        "d.name_en as districtName",
        "d.name_te as districtNameTe",
        "t.latitude",
        "t.longitude",
        "t.prominence",
        "t.point_accuracy as pointAccuracy",
      ])
      .select(
        sql<number>`ST_LineLocatePoint(${lineGeom}, t.location)`.as(
          "alongFraction",
        ),
      )
      .select(
        sql<number>`ST_Distance(t.location::geography, ${lineGeom}::geography)`.as(
          "distanceM",
        ),
      )
      .where("t.status", "=", "published")
      .where(inPublicProjection("t.id"))
      .where(sql<boolean>`t.location IS NOT NULL`)
      .where(
        sql<boolean>`ST_DWithin(t.location, ${lineGeom}, ${corridorDegrees})`,
      )
      .where(
        sql<boolean>`ST_DWithin(t.location::geography, ${lineGeom}::geography, ${params.corridorMeters})`,
      );

    if (params.tradition && params.tradition.length > 0) {
      query = query.where(hasTradition("t.id", params.tradition));
    }
    if (params.setting && params.setting.length > 0) {
      query = query.where(hasSetting("t.id", params.setting));
    }
    if (params.facility && params.facility.length > 0) {
      query = query.where(hasFacility("t.id", params.facility));
    }

    const rows = await query
      .orderBy(sql`ST_LineLocatePoint(${lineGeom}, t.location)`, "asc")
      .orderBy("t.id", "asc")
      .limit(limit)
      .execute();

    return rows.map((r) => ({
      id: String(r.id),
      slug: String(r.slug),
      stateSlug: String(r.stateSlug),
      nameEn: String(r.nameEn),
      nameLocal:
        (r.nameLocal as string | null) ?? (r.nameTe as string | null) ?? null,
      nameLocalLang:
        (r.nameLocalLang as string | null) ?? (r.nameTe ? "te" : null),
      districtSlug: String(r.districtSlug),
      districtName: String(r.districtName),
      districtNameTe: (r.districtNameTe as string | null) ?? null,
      latitude: Number(r.latitude),
      longitude: Number(r.longitude),
      prominence: String(r.prominence),
      pointAccuracy: String(r.pointAccuracy ?? "approximate"),
      alongFraction: Math.min(1, Math.max(0, Number(r.alongFraction) || 0)),
      distanceM: Math.max(0, Number(r.distanceM) || 0),
    }));
  }
}

export const templeRepository = new TempleRepository();

export type PublishedTempleProfile = NonNullable<
  Awaited<ReturnType<TempleRepository["getPublishedTempleBySlug"]>>
>;
