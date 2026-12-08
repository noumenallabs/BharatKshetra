import fs from "node:fs";
import path from "node:path";
import { v5 as uuidv5 } from "uuid";
import { getDb, closeDb, SEED } from "../src/lib/db";
import type { UrbanTempleRecord } from "./validate-seed-pass";

const SEED_NS = "6ba7b810-9dad-11d1-80b4-00c04fd430c8";

function deterministicUuid(name: string): string {
  return uuidv5(name, SEED_NS);
}

const TRADITION_TO_ID: Record<string, string> = {
  vaishnava: SEED.traditionVishnu,
  vishnu: SEED.traditionVishnu,
  shaiva: SEED.traditionShiva,
  shiva: SEED.traditionShiva,
  shakta: SEED.traditionShakti,
  shakti: SEED.traditionShakti,
  narasimha: SEED.traditionNarasimha,
  rama: SEED.traditionRama,
  saura: SEED.traditionSun,
  sun: SEED.traditionSun,
  ganapatya: SEED.traditionGanapati,
  ganapati: SEED.traditionGanapati,
  hanuman: SEED.traditionHanuman,
  kaumara: SEED.traditionSubrahmanya,
  subrahmanya: SEED.traditionSubrahmanya,
  smarta: SEED.traditionShiva,
  other: SEED.traditionShiva,
};

const SETTING_TO_ID: Record<string, string> = {
  hill: SEED.settingHill,
  river: SEED.settingRiver,
  coast: SEED.settingCoast,
  town: SEED.settingTown,
  forest: SEED.settingForest,
  cave: SEED.settingCave,
  island: SEED.settingIsland,
  rural: SEED.settingRural,
};

function titleCaseSlug(slug: string): string {
  return slug
    .split("-")
    .map((part) => (part ? part[0].toUpperCase() + part.slice(1) : ""))
    .join(" ");
}

export async function seedPass1Urban() {
  if (!process.env.DATABASE_URL) {
    console.error("DATABASE_URL is not set. Cannot seed Pass 1 urban temples.");
    process.exitCode = 1;
    return;
  }

  const passDir = path.resolve(process.cwd(), "src/lib/db/seeds/pass1-urban");
  if (!fs.existsSync(passDir)) {
    console.error(`Pass 1 directory not found: ${passDir}`);
    process.exitCode = 1;
    return;
  }

  const files = fs
    .readdirSync(passDir)
    .filter((f) => f.endsWith(".json"))
    .sort();

  const records: UrbanTempleRecord[] = [];
  for (const file of files) {
    const chunk = JSON.parse(fs.readFileSync(path.join(passDir, file), "utf8")) as UrbanTempleRecord[];
    records.push(...chunk);
  }

  const db = getDb();
  const stateRows = await db.selectFrom("states").select(["id", "slug", "code"]).execute();
  const stateBySlug = new Map(stateRows.map((s) => [s.slug, s]));

  const districtRows = await db
    .selectFrom("districts")
    .select(["id", "state_id", "slug"])
    .execute();
  const districtByKey = new Map(
    districtRows.map((d) => [`${d.state_id}:${d.slug}`, d.id])
  );

  let upsertedTemples = 0;
  let createdDistricts = 0;
  let activatedStates = 0;
  const touchedStateIds = new Set<string>();

  for (const t of records) {
    const state = stateBySlug.get(t.state_slug);
    if (!state) {
      console.warn(`Skipping ${t.slug}: unknown state_slug '${t.state_slug}'`);
      continue;
    }

    if (!touchedStateIds.has(state.id)) {
      touchedStateIds.add(state.id);
      await db
        .updateTable("states")
        .set({ status: "active" })
        .where("id", "=", state.id)
        .where("status", "!=", "active")
        .execute();
      activatedStates++;
    }

    const districtKey = `${state.id}:${t.district_slug}`;
    let districtId = districtByKey.get(districtKey);

    if (!districtId) {
      districtId = deterministicUuid(`district:${t.state_slug}:${t.district_slug}`);
      const bvId = deterministicUuid(`bv:district:${t.state_slug}:${t.district_slug}`);
      const districtCode = `${state.code}-${t.district_slug
        .replace(/[^a-z0-9]/gi, "")
        .slice(0, 3)
        .toUpperCase()}`;

      await db
        .insertInto("boundary_versions")
        .values({
          id: bvId,
          entity_type: "district",
          entity_id: districtId,
          source: "pass1-urban-swarm",
          license: "internal-draft",
          effective_date: "2026-12-07",
          checksum: `p1-${bvId.slice(-6)}`,
          simplification_level: 0,
        } as any)
        .onConflict((oc: any) => oc.column("id").doNothing())
        .execute();

      await db
        .insertInto("districts")
        .values({
          id: districtId,
          state_id: state.id,
          code: districtCode,
          slug: t.district_slug,
          name_en: titleCaseSlug(t.district_slug),
          name_en_status: "verified",
          name_te: null,
          name_te_status: "draft",
          boundary_version_id: bvId,
          centroid_lat: t.latitude,
          centroid_lng: t.longitude,
          display_order: 50,
          status: "active",
        } as any)
        .onConflict((oc: any) => oc.columns(["state_id", "slug"]).doNothing())
        .execute();

      const resolved = await db
        .selectFrom("districts")
        .select(["id"])
        .where("state_id", "=", state.id)
        .where("slug", "=", t.district_slug)
        .executeTakeFirst();

      if (resolved) {
        districtId = resolved.id;
        districtByKey.set(districtKey, districtId);
        createdDistricts++;
      }
    }

    if (!districtId) continue;

    const sourceId = deterministicUuid(`source:${t.source_url}`);
    await db
      .insertInto("sources")
      .values({
        id: sourceId,
        title: `${t.name_en} — Primary Reference`,
        url: t.source_url,
        type: t.official_url ? "official" : "gazetteer",
        quality_level: t.evidence_level,
        note: t.official_url ? `Official portal: ${t.official_url}` : null,
      } as any)
      .onConflict((oc: any) => oc.column("id").doNothing())
      .execute();

    const templeId = deterministicUuid(`temple:${t.state_slug}:${t.slug}`);
    const isTeluguState =
      t.state_slug === "andhra-pradesh" || t.state_slug === "telangana";
    const nameTe = isTeluguState && t.name_local ? t.name_local : null;
    const geohash = `u${t.latitude.toFixed(4)}${t.longitude.toFixed(4)}`.slice(0, 12);

    await db
      .insertInto("temples")
      .values({
        id: templeId,
        state_id: state.id,
        district_id: districtId,
        canonical_slug: t.slug,
        status: "published",
        prominence: t.prominence || "standard",
        name_en: t.name_en,
        name_en_status: "verified",
        name_te: nameTe,
        name_te_status: nameTe ? "verified" : "draft",
        locality_en: t.locality_en,
        locality_en_status: "verified",
        locality_te: null,
        summary_en: t.summary_en.slice(0, 2000),
        summary_en_status: "verified",
        latitude: t.latitude,
        longitude: t.longitude,
        point_accuracy: "verified",
        geohash,
        location_source_id: sourceId,
        published_at: new Date().toISOString(),
        last_reviewed_at: new Date().toISOString(),
      } as any)
      .onConflict((oc: any) =>
        oc.columns(["state_id", "canonical_slug"]).doUpdateSet({
          district_id: districtId,
          prominence: t.prominence || "standard",
          name_en: t.name_en,
          name_te: nameTe,
          locality_en: t.locality_en,
          summary_en: t.summary_en.slice(0, 2000),
          latitude: t.latitude,
          longitude: t.longitude,
          status: "published",
        })
      )
      .execute();

    const savedTemple = await db
      .selectFrom("temples")
      .select(["id"])
      .where("state_id", "=", state.id)
      .where("canonical_slug", "=", t.slug)
      .executeTakeFirst();
    const resolvedTempleId = savedTemple?.id ?? templeId;

    const traditionId =
      TRADITION_TO_ID[t.tradition.toLowerCase()] ?? SEED.traditionShiva;
    await db
      .insertInto("temple_traditions")
      .values({
        temple_id: resolvedTempleId,
        tradition_id: traditionId,
        is_primary: true,
      } as any)
      .onConflict((oc: any) => oc.columns(["temple_id", "tradition_id"]).doNothing())
      .execute();

    const settingId = SETTING_TO_ID[t.setting.toLowerCase()] ?? SEED.settingTown;
    await db
      .insertInto("temple_settings")
      .values({
        temple_id: resolvedTempleId,
        setting_id: settingId,
      } as any)
      .onConflict((oc: any) => oc.columns(["temple_id", "setting_id"]).doNothing())
      .execute();

    if (t.historical_claim) {
      const claimId = deterministicUuid(`claim:pass1:${t.state_slug}:${t.slug}:0`);
      const confidence =
        t.evidence_level === "A" || t.evidence_level === "B"
          ? "high"
          : t.evidence_level === "C"
            ? "medium"
            : "low";
      const kind =
        t.evidence_level === "A"
          ? "inscription"
          : t.evidence_level === "B"
            ? "historical_record"
            : t.evidence_level === "C"
              ? "official_record"
              : "tradition";

      await db
        .insertInto("temple_claims")
        .values({
          id: claimId,
          temple_id: resolvedTempleId,
          locale: "en",
          kind,
          text: t.historical_claim,
          confidence,
          disputed: false,
          display_order: 0,
          review_status: "verified",
        } as any)
        .onConflict((oc: any) => oc.column("id").doNothing())
        .execute();

      await db
        .insertInto("claim_sources")
        .values({
          claim_id: claimId,
          source_id: sourceId,
        } as any)
        .onConflict((oc: any) => oc.columns(["claim_id", "source_id"]).doNothing())
        .execute();
    }

    upsertedTemples++;
  }

  console.log(
    `Pass 1 urban seed complete (${files.length} shards): ${upsertedTemples} temples upserted, ${createdDistricts} districts created, ${activatedStates} states checked/activated.`
  );
  await closeDb();
}

if (require.main === module || process.argv[1]?.includes("seed-pass1-urban")) {
  seedPass1Urban().catch((err) => {
    console.error("Pass 1 urban seed failed:", err);
    process.exit(1);
  });
}
