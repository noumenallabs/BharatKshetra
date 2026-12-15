import { getDb, sql } from "../db";
import type { Filters } from "../domain/schemas";
import { inPublicProjection } from "./public-gate";

export interface DistrictSummaryRow {
  id: string;
  code: string;
  slug: string;
  nameEn: string;
  nameTe: string | null;
  centroidLat: number;
  centroidLng: number;
  displayOrder: number;
  templeCount: number;
  hasMatch: boolean;
  /** Owning state's slug; lets all-India views link to /{state}/districts/{slug}. */
  stateSlug?: string | null;
}

export class GeographyRepository {
  /**
   * Fetch active state by slug or ID
   */
  async getStateBySlug(slugOrId: string) {
    const db = getDb();
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(slugOrId);
    const result = await db
      .selectFrom("states")
      .selectAll()
      .where((eb) =>
        isUuid
          ? eb.or([
              eb("slug", "=", slugOrId),
              eb("code", "=", slugOrId.toUpperCase()),
              eb("id", "=", slugOrId),
            ])
          : eb.or([
              eb("slug", "=", slugOrId),
              eb("code", "=", slugOrId.toUpperCase()),
            ])
      )
      .where("status", "=", "active")
      .executeTakeFirst();

    return result || null;
  }

  /**
   * List districts for a state or nationwide with dynamic aggregate published temple counts
   */
  async listDistricts(stateId?: string | null, filters?: Filters): Promise<DistrictSummaryRow[]> {
    const db = getDb();

    let query = db
      .selectFrom("districts as d")
      .leftJoin("temples as t", (join) =>
        join
          .onRef("t.district_id", "=", "d.id")
          .on("t.status", "=", "published")
          .on(inPublicProjection("t.id"))
      )
      .leftJoin("states as st", "st.id", "d.state_id")
      .select([
        "st.slug as stateSlug",
        "d.id",
        "d.code",
        "d.slug",
        "d.name_en as nameEn",
        "d.name_te as nameTe",
        "d.centroid_lat as centroidLat",
        "d.centroid_lng as centroidLng",
        "d.display_order as displayOrder",
      ])
      .select(sql<number>`count(distinct "t"."id")::int`.as("templeCount"))
      .where("d.status", "=", "active")
      .groupBy(["d.id", "st.slug"])
      .orderBy("d.display_order", "asc");

    if (stateId) {
      query = query.where("d.state_id", "=", stateId);
    }

    if (filters) {
      if (filters.tradition && filters.tradition.length > 0) {
        query = query.where((eb) =>
          eb.exists(
            eb
              .selectFrom("temple_traditions as tt")
              .innerJoin("traditions as tr", "tr.id", "tt.tradition_id")
              .whereRef("tt.temple_id", "=", "t.id")
              .where("tr.slug", "in", filters.tradition)
          )
        );
      }
      if (filters.setting && filters.setting.length > 0) {
        query = query.where((eb) =>
          eb.exists(
            eb
              .selectFrom("temple_settings as ts")
              .innerJoin("settings as s", "s.id", "ts.setting_id")
              .whereRef("ts.temple_id", "=", "t.id")
              .where("s.slug", "in", filters.setting)
          )
        );
      }
      if (filters.facility && filters.facility.length > 0) {
        query = query.where((eb) =>
          eb.exists(
            eb
              .selectFrom("temple_facilities as tf")
              .innerJoin("facility_types as ft", "ft.id", "tf.facility_id")
              .whereRef("tf.temple_id", "=", "t.id")
              .where("ft.slug", "in", filters.facility)
              .where("tf.status", "in", ["available", "limited"])
          )
        );
      }
    }

    const rows = await query.execute();

    return rows.map((r) => ({
      id: r.id,
      code: r.code,
      slug: r.slug,
      nameEn: r.nameEn,
      nameTe: r.nameTe,
      centroidLat: r.centroidLat,
      centroidLng: r.centroidLng,
      displayOrder: r.displayOrder,
      templeCount: Number(r.templeCount || 0),
      hasMatch: Number(r.templeCount || 0) > 0,
      stateSlug: r.stateSlug ?? null,
    }));
  }

  /**
   * Fetch single active district by slug with published temple count
   */
  async getDistrictBySlug(stateId: string, slug: string) {
    const db = getDb();
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(slug);

    const district = await db
      .selectFrom("districts")
      .selectAll()
      .where("state_id", "=", stateId)
      .where((eb) => (isUuid ? eb.or([eb("slug", "=", slug), eb("id", "=", slug)]) : eb("slug", "=", slug)))
      .where("status", "=", "active")
      .executeTakeFirst();

    if (!district) return null;

    const countRes = await db
      .selectFrom("temples")
      .select(db.fn.countAll<number>().as("count"))
      .where("district_id", "=", district.id)
      .where("status", "=", "published")
      .where(inPublicProjection("temples.id"))
      .executeTakeFirst();

    return {
      ...district,
      publishedTempleCount: Number(countRes?.count || 0),
    };
  }

  /**
   * Fetch PostGIS GeoJSON representation of district boundaries
   */
  async getDistrictBoundaryGeoJson(stateId: string, slug?: string) {
    const db = getDb();

    let query = db
      .selectFrom("districts")
      .select([
        "id",
        "code",
        "slug",
        "name_en",
        "name_te",
        sql<string>`ST_AsGeoJSON(coalesce(simplified_geometry, geometry))`.as("geojson"),
      ])
      .where("state_id", "=", stateId)
      .where("status", "=", "active");

    if (slug) {
      query = query.where("slug", "=", slug);
    }

    const rows = await query.execute();
    return rows;
  }
}

export const geographyRepository = new GeographyRepository();
