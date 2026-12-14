import { sql } from "kysely";
import { getPublicDb } from "@/lib/db/public";
import { placeSchema, placeSummarySchema } from "@/lib/domain/place";
import type { TempleFilterParams } from "./temple-repository";

const columns = sql`p.id, p.slug, p.primary_name AS name, ST_Y(p.geom) AS latitude,
    ST_X(p.geom) AS longitude, p.accuracy, p.state_slug AS "stateSlug", p.district_slug AS "districtSlug",
    p.tradition,p.setting, d.place_id IS NOT NULL AS "hasDossier",
    json_build_object('name',p.source_name,'url',p.source_url,'license',p.source_license) AS attribution`;

export async function findPlace(
  slug: string,
  state?: string,
  acceptId = false,
) {
  const byId = acceptId && /^[0-9a-f-]{36}$/i.test(slug);
  const result = await sql`SELECT ${columns}, d.snapshot AS dossier
    FROM public_places p LEFT JOIN public_dossiers d ON d.place_id=p.id
    WHERE (p.slug=${slug} ${byId ? sql`OR p.id::text=${slug}` : sql``})
    AND ${stateFilter(state)} ORDER BY (p.slug=${slug}) DESC LIMIT 1`.execute(
    getPublicDb(),
  );
  if (!result.rows.length) return null;
  return placeSchema.parse(result.rows[0]);
}

export async function redirectSlug(state: string, slug: string) {
  const result = await sql<{ slug: string }>`SELECT slug FROM public_redirects
    WHERE state_slug=${state} AND old_slug=${slug} ORDER BY slug LIMIT 1`.execute(
    getPublicDb(),
  );
  return result.rows[0]?.slug ?? slug;
}

function stateFilter(state?: string) {
  return !state || state === "all" || state === "pan-india"
    ? sql`true`
    : sql`p.state_slug=${state}`;
}

export interface PlaceFilters extends TempleFilterParams {
  district?: string;
  hasDossier?: boolean;
  ids?: string[];
  offset?: number;
}

function filters(params: PlaceFilters) {
  const clauses = [stateFilter(params.stateSlug)];
  const district = params.district ?? params.districtSlug;
  if (district) clauses.push(sql`p.district_slug=${district}`);
  if (params.hasDossier !== undefined)
    clauses.push(sql`(d.place_id IS NOT NULL)=${params.hasDossier}`);
  if (params.search)
    clauses.push(sql`strpos(lower(p.primary_name),lower(${params.search}))>0`);
  if (params.ids) clauses.push(sql`p.id::text = ANY(${params.ids}::text[])`);
  for (const key of ["tradition", "setting"] as const) {
    const value = params[key];
    if (!value?.length) continue;
    clauses.push(
      sql`${sql.ref("p." + key)} = ANY(${Array.isArray(value) ? value : [value]}::text[])`,
    );
  }
  // Facilities have no published projection yet. Unknown facilities cannot count as a match.
  if (params.facility?.length) clauses.push(sql`false`);
  if (params.bbox) {
    const box = params.bbox;
    const [west, south, east, north] = Array.isArray(box)
      ? box
      : [box.minLng, box.minLat, box.maxLng, box.maxLat];
    clauses.push(
      sql`p.geom && ST_MakeEnvelope(${west},${south},${east},${north},4326)`,
    );
  }
  return sql.join(clauses, sql` AND `);
}

export async function browsePlaces(params: PlaceFilters = {}) {
  const limit = Math.min(Math.max(params.limit ?? 25, 1), 100);
  const offset = params.offset ?? 0;
  const order = params.order === "desc" ? sql`DESC` : sql`ASC`;
  const near = params.near;
  const distance = near
    ? sql`ST_Distance(p.geom::geography, ST_SetSRID(ST_Point(${near.lng},${near.lat}),4326)::geography)`
    : sql`NULL::float8`;
  const byDistance = params.sort === "distance";
  const sort = byDistance
    ? distance
    : params.sort === "prominence"
      ? sql`(d.place_id IS NULL),p.primary_name`
      : params.sort === "district"
        ? sql`p.district_slug`
        : params.sort === "recent"
          ? sql`p.updated_at`
          : sql`p.primary_name`;
  let after = sql`true`;
  if (byDistance && params.cursor) {
    try {
      const { metres, slug } = JSON.parse(
        Buffer.from(params.cursor, "base64url").toString(),
      );
      if (
        !Number.isFinite(metres) ||
        metres < 0 ||
        typeof slug !== "string" ||
        !slug
      )
        throw new Error();
      after =
        params.order === "desc"
          ? sql`(${distance},p.slug) < (${metres}::float8,${slug})`
          : sql`(${distance},p.slug) > (${metres}::float8,${slug})`;
    } catch {
      throw Object.assign(new Error("Invalid distance cursor"), {
        status: 400,
      });
    }
  }
  const result = await sql<{
    metres: number;
    slug: string;
  }>`SELECT ${columns}, ${distance} AS metres
    FROM public_places p LEFT JOIN public_dossiers d ON d.place_id=p.id
    WHERE ${filters(params)} AND ${after}
    ORDER BY ${sort} ${order},p.slug ${order} LIMIT ${limit + 1} OFFSET ${byDistance ? 0 : offset}`.execute(
    getPublicDb(),
  );
  const last = result.rows[limit - 1];
  const items = placeSummarySchema
    .array()
    .parse(
      result.rows
        .slice(0, limit)
        .map((row) =>
          near
            ? { ...row, distanceKm: Math.round(row.metres / 10) / 100 }
            : row,
        ),
    );
  const hasMore = result.rows.length > limit;
  return {
    items,
    hasMore,
    nextCursor: !hasMore
      ? null
      : byDistance
        ? Buffer.from(
            JSON.stringify({ metres: last.metres, slug: last.slug }),
          ).toString("base64url")
        : String(offset + limit),
  };
}

export async function catalogVersion() {
  const result = await sql<{
    version: string;
  }>`SELECT version::text FROM catalog_version WHERE singleton`.execute(
    getPublicDb(),
  );
  if (!result.rows.length) throw new Error("Catalog version missing");
  return result.rows[0].version;
}

export async function stateRows() {
  return (
    await sql<{
      id: string;
      slug: string;
      code: string;
      name_en: string;
      name_te: string | null;
      districts: number;
      places: number;
    }>`
    SELECT s.*, (SELECT count(*)::int FROM public_districts WHERE state_id=s.id) AS districts,
      (SELECT count(*)::int FROM public_places WHERE state_slug=s.slug) AS places
    FROM public_states s ORDER BY s.name_en`.execute(getPublicDb())
  ).rows;
}

export async function districtRows(state: string, params: PlaceFilters = {}) {
  return (
    await sql<{
      id: string;
      state_id: string;
      state_slug: string;
      code: string;
      slug: string;
      name_en: string;
      name_te: string | null;
      centroid_lat: number;
      centroid_lng: number;
      places: number;
    }>`
    SELECT g.*, s.slug AS state_slug, coalesce(t.places,0) AS places FROM public_districts g JOIN public_states s ON g.state_id=s.id
    LEFT JOIN (SELECT p.state_slug,p.district_slug,count(*)::int AS places FROM public_places p
      LEFT JOIN public_dossiers d ON p.id=d.place_id WHERE ${filters(params)} GROUP BY p.state_slug,p.district_slug) t
      ON t.state_slug=s.slug AND t.district_slug=g.slug
    WHERE ${state === "all" || state === "pan-india" ? sql`true` : sql`s.slug=${state} OR s.id::text=${state}`}
    ORDER BY g.name_en,g.id`.execute(getPublicDb())
  ).rows;
}

export async function placeTile(
  z: number,
  x: number,
  y: number,
  params: PlaceFilters,
) {
  // Aggregate in tile pixels so the grid scales with zoom. A singleton keeps its clickable identity.
  const features =
    z < 8
      ? sql`
    SELECT CASE WHEN count(*)=1 THEN min(id) END AS id,
      CASE WHEN count(*)=1 THEN min(slug) END AS slug,
      CASE WHEN count(*)=1 THEN min(name) END AS name,
      CASE WHEN count(*)=1 THEN min(state) END AS state,
      CASE WHEN count(*)=1 THEN min(district) END AS district,
      CASE WHEN count(*)=1 THEN min(tradition) END AS tradition,
      CASE WHEN count(*)=1 THEN min(setting) END AS setting,
      bool_or(has_dossier) AS has_dossier,
      CASE WHEN count(*)>1 THEN count(*)::int END AS point_count,
      ST_MakePoint(round(avg(ST_X(geom))),round(avg(ST_Y(geom)))) AS geom
    FROM candidates WHERE geom IS NOT NULL GROUP BY floor(ST_X(geom)/256),floor(ST_Y(geom)/256)`
      : sql`SELECT * FROM candidates WHERE geom IS NOT NULL`;
  const result = await sql<{
    tile: Buffer;
  }>`WITH bounds AS (SELECT ST_TileEnvelope(${z}::int,${x}::int,${y}::int) AS box),
    candidates AS (SELECT p.id::text,p.slug,p.primary_name AS name,p.state_slug AS state,
      p.district_slug AS district,p.tradition,p.setting,(d.place_id IS NOT NULL) AS has_dossier,
      ST_AsMVTGeom(ST_Transform(p.geom,3857),bounds.box) AS geom FROM public_places p
      CROSS JOIN bounds LEFT JOIN public_dossiers d ON d.place_id=p.id
      WHERE p.geom && ST_Transform(bounds.box,4326) AND ${filters(params)}),
    features AS (${features})
    SELECT ST_AsMVT(features,'places',4096,'geom') AS tile FROM features`.execute(
    getPublicDb(),
  );
  return result.rows[0].tile;
}

export async function sitemapEntries(limit: number, offset: number) {
  return (
    await sql<{ path: string; updated: Date | null }>`
    SELECT path,updated FROM (
      SELECT '/temples/' || p.slug AS path,greatest(p.updated_at,d.published_at) AS updated
        FROM public_places p LEFT JOIN public_dossiers d ON p.id=d.place_id
      UNION ALL SELECT '/' || slug,NULL FROM public_states
      UNION ALL SELECT '/' || s.slug || '/' || g.slug,NULL FROM public_districts g
        JOIN public_states s ON g.state_id=s.id
    ) entries ORDER BY path LIMIT ${limit} OFFSET ${offset}`.execute(
      getPublicDb(),
    )
  ).rows;
}

export async function sitemapCount() {
  return (
    await sql<{ total: number }>`SELECT ((SELECT count(*) FROM public_places)
    +(SELECT count(*) FROM public_states)+(SELECT count(*) FROM public_districts))::int AS total`.execute(
      getPublicDb(),
    )
  ).rows[0].total;
}
