import { nonHinduFaith } from "./faith-scope";
import { nonShrineKind } from "./shrine-scope";
import { sql } from "kysely";
import { getDb } from "@/lib/db";
import {
  NormalizedPatchSchema,
  RawRecordSchema,
  type Connector,
  type RawRecord,
} from "./connector";
import { payloadChecksum } from "./idempotency";
import { isLicenseAllowed } from "./registry";
import { requireIndiaState } from "./india-states";

export async function stageCandidate(
  connector: Connector,
  input: RawRecord,
  state: string | null,
) {
  const raw = RawRecordSchema.parse(input);
  if (!isLicenseAllowed(connector, raw.license))
    throw new Error("Unapproved source license");
  const patch = NormalizedPatchSchema.parse(connector.normalize(raw, state));
  const stateSlug = patch.stateSlug ?? state;
  if (stateSlug) requireIndiaState(connector.id, stateSlug);
  const name = patch.nameEn.trim();
  const excluded = nonHinduFaith(name, patch.nameTe) ?? nonShrineKind(name);
  const osm = connector.id === "osm";
  if (osm && !/^osm:(node|way|relation)\/[1-9]\d*$/.test(raw.externalId)) {
    throw new Error("Missing OSM object type or id");
  }
  const checksum = payloadChecksum(raw.payload);
  const url =
    raw.sourceUrl && /^https?:\/\//i.test(raw.sourceUrl) ? raw.sourceUrl : null;
  return getDb()
    .transaction()
    .execute(async (tx) => {
      // Serialize competing versions of one source identity. A replay of an older
      // version can never reverse moderation, rename a place or revive a withdrawal.
      await sql`SELECT pg_advisory_xact_lock(hashtextextended(${connector.id + ":" + raw.externalId},0))`.execute(
        tx,
      );
      const staged = await sql<{ id: string }>`INSERT INTO place_candidates
      (connector_id,external_id,checksum,source_url,source_license,fetched_at,payload,normalized)
      VALUES (${connector.id},${raw.externalId},${checksum},${url},${raw.license},
        ${raw.fetchedAt},${JSON.stringify(raw.payload)}::jsonb,${JSON.stringify(patch)}::jsonb)
      ON CONFLICT DO NOTHING RETURNING id`.execute(tx);
      const candidateId = staged.rows[0]?.id;
      if (!candidateId) return false;
      if (excluded) {
        await sql`UPDATE place_candidates SET status='rejected' WHERE id=${candidateId}`.execute(tx);
        return false;
      }
      const linked = await sql<{
        place_id: string;
      }>`SELECT place_id FROM place_external_ids
      WHERE connector_id=${connector.id} AND external_id=${raw.externalId}`.execute(
        tx,
      );
      let placeId = linked.rows[0]?.place_id ?? null;
      const { latitude, longitude } = patch;
      const located =
        latitude !== undefined &&
        longitude !== undefined &&
        latitude >= 6 &&
        latitude <= 38 &&
        longitude >= 68 &&
        longitude <= 98;
      if (
        !placeId &&
        stateSlug &&
        located &&
        name &&
        !/^OSM Hindu shrine\s/i.test(name)
      ) {
        // Uncertain spatial matches stay in the queue. Only an exact, unique
        // name match within 100 m may link two different source identities.
        await sql`SELECT pg_advisory_xact_lock(hashtextextended(lower(${name}),1))`.execute(
          tx,
        );
        const matches = await sql<{ id: string }>`SELECT id FROM places
        WHERE lower(primary_name)=lower(${name}) AND state_slug=${stateSlug}
        AND ST_DWithin(geom::geography, ST_SetSRID(ST_MakePoint(${longitude},${latitude}),4326)::geography,100)
        LIMIT 2`.execute(tx);
        if (matches.rows.length === 1) placeId = matches.rows[0].id;
        if (osm && url && !matches.rows.length) {
          const slug = raw.externalId.replace(/[:/]/g, "-");
          const inserted = await sql<{ id: string }>`INSERT INTO places
          (slug,primary_name,geom,accuracy,state_slug,district_slug,tradition,setting,source_name,source_url,source_license)
          VALUES (${slug},${name},ST_SetSRID(ST_MakePoint(${longitude},${latitude}),4326),
            'approximate',${stateSlug},${patch.districtSlug ?? null},${patch.traditionSlugs?.[0] ?? null},
            ${patch.settingSlugs?.[0] ?? null},'OpenStreetMap contributors',${url},${raw.license})
          RETURNING id`.execute(tx);
          placeId = inserted.rows[0].id;
        }
        if (placeId) {
          await sql`INSERT INTO place_external_ids(place_id,connector_id,external_id)
          VALUES (${placeId},${connector.id},${raw.externalId})`.execute(tx);
          if (patch.nameTe)
            await sql`INSERT INTO place_names(place_id,locale,script,text,kind,source_name)
          VALUES (${placeId},'te','Telu',${patch.nameTe},'local',${connector.id}) ON CONFLICT DO NOTHING`.execute(
              tx,
            );
        }
      }
      if (placeId)
        await sql`UPDATE place_candidates SET place_id=${placeId},
      status=${linked.rows.length ? "pending" : "linked"} WHERE id=${candidateId}`.execute(
          tx,
        );
      if (url)
        for (const claim of patch.claims ?? []) {
          if (!claim.text.trim()) continue;
          const key = payloadChecksum([
            connector.id,
            raw.externalId,
            url,
            claim.kind,
            claim.text,
          ]);
          await sql`INSERT INTO suggested_claims(candidate_id,place_id,source_name,source_url,kind,body,fingerprint)
        VALUES (${candidateId},${placeId},${connector.id},${url},${claim.kind},${claim.text},${key})
        ON CONFLICT DO NOTHING`.execute(tx);
        }
      return true;
    });
}
