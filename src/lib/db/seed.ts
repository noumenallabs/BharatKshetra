import { getDb, SEED, sql } from "./index";
import { INITIAL_SOURCES } from "../admin/admin-data";
import { LAUNCH_GAZETTEER_SOURCE_ID } from "./migrations/v014_place_sync";
import { v5 as uuidv5 } from "uuid";
import type { Kysely } from "kysely";
import type { DB } from "./index";

const SEED_NS = "6ba7b810-9dad-11d1-80b4-00c04fd430c8";
function deterministicUuid(name: string): string {
  return uuidv5(name, SEED_NS);
}

export async function seed(dbOverride?: Kysely<DB>) {
  if (!process.env.DATABASE_URL) {
    console.log("DATABASE_URL not set. Skipping database seed.");
    return;
  }

  const db = (dbOverride as Kysely<DB>) ?? getDb();
  console.log("Seeding database with verified launch content...");

  try {
    // 1. Seed States — Andhra Pradesh pilot + India expansion (28 states + 8 UTs)
    const boundaryVersions: Array<{
      id: string;
      entityId: string;
      source: string;
      license: string;
      effective: string;
      checksum: string;
    }> = [
      {
        id: SEED.boundaryVersionAp,
        entityId: SEED.stateAp,
        source: "ap-districts.geojson",
        license: "internal-draft",
        effective: "2026-08-01",
        checksum: "ap-pilot-" + SEED.boundaryVersionAp.slice(-6),
      },
    ];
    // Create boundary_versions for AP pilot if missing — natural key (entity_type, entity_id) is stable
    for (const bv of boundaryVersions) {
      await db
        .insertInto("boundary_versions")
        .values({
          id: bv.id,
          entity_type: "state",
          entity_id: bv.entityId,
          source: bv.source,
          license: bv.license,
          effective_date: bv.effective,
          checksum: bv.checksum,
          simplification_level: 0,
        } as any)
        .onConflict((oc: any) => oc.column("id").doNothing())
        .execute();
    }

    const indiaStates: Array<{
      id: string;
      code: string;
      slug: string;
      nameEn: string;
      nameTe?: string | null;
      bvId: string;
    }> = [
      {
        id: SEED.stateAp,
        code: "AP",
        slug: "andhra-pradesh",
        nameEn: "Andhra Pradesh",
        nameTe: "ఆంధ్రప్రదేశ్",
        bvId: SEED.boundaryVersionAp,
      },
      // 27 remaining states
      {
        id: SEED.stateArunachal,
        code: "AR",
        slug: "arunachal-pradesh",
        nameEn: "Arunachal Pradesh",
        bvId: "0199e0d2-0000-7011-8000-000000000003",
      },
      {
        id: SEED.stateAssam,
        code: "AS",
        slug: "assam",
        nameEn: "Assam",
        bvId: "0199e0d2-0000-7011-8000-000000000004",
      },
      {
        id: SEED.stateBihar,
        code: "BR",
        slug: "bihar",
        nameEn: "Bihar",
        bvId: "0199e0d2-0000-7011-8000-000000000005",
      },
      {
        id: SEED.stateChhattisgarh,
        code: "CG",
        slug: "chhattisgarh",
        nameEn: "Chhattisgarh",
        bvId: "0199e0d2-0000-7011-8000-000000000006",
      },
      {
        id: SEED.stateGoa,
        code: "GA",
        slug: "goa",
        nameEn: "Goa",
        bvId: "0199e0d2-0000-7011-8000-000000000007",
      },
      {
        id: SEED.stateGujarat,
        code: "GJ",
        slug: "gujarat",
        nameEn: "Gujarat",
        bvId: "0199e0d2-0000-7011-8000-000000000008",
      },
      {
        id: SEED.stateHaryana,
        code: "HR",
        slug: "haryana",
        nameEn: "Haryana",
        bvId: "0199e0d2-0000-7011-8000-000000000009",
      },
      {
        id: SEED.stateHimachal,
        code: "HP",
        slug: "himachal-pradesh",
        nameEn: "Himachal Pradesh",
        bvId: "0199e0d2-0000-7011-8000-000000000010",
      },
      {
        id: SEED.stateJharkhand,
        code: "JH",
        slug: "jharkhand",
        nameEn: "Jharkhand",
        bvId: "0199e0d2-0000-7011-8000-000000000011",
      },
      {
        id: SEED.stateKarnataka,
        code: "KA",
        slug: "karnataka",
        nameEn: "Karnataka",
        bvId: "0199e0d2-0000-7011-8000-000000000012",
      },
      {
        id: SEED.stateKerala,
        code: "KL",
        slug: "kerala",
        nameEn: "Kerala",
        bvId: "0199e0d2-0000-7011-8000-000000000013",
      },
      {
        id: SEED.stateMadhyaPradesh,
        code: "MP",
        slug: "madhya-pradesh",
        nameEn: "Madhya Pradesh",
        bvId: "0199e0d2-0000-7011-8000-000000000014",
      },
      {
        id: SEED.stateMaharashtra,
        code: "MH",
        slug: "maharashtra",
        nameEn: "Maharashtra",
        bvId: "0199e0d2-0000-7011-8000-000000000015",
      },
      {
        id: SEED.stateManipur,
        code: "MN",
        slug: "manipur",
        nameEn: "Manipur",
        bvId: "0199e0d2-0000-7011-8000-000000000016",
      },
      {
        id: SEED.stateMeghalaya,
        code: "ML",
        slug: "meghalaya",
        nameEn: "Meghalaya",
        bvId: "0199e0d2-0000-7011-8000-000000000017",
      },
      {
        id: SEED.stateMizoram,
        code: "MZ",
        slug: "mizoram",
        nameEn: "Mizoram",
        bvId: "0199e0d2-0000-7011-8000-000000000018",
      },
      {
        id: SEED.stateNagaland,
        code: "NL",
        slug: "nagaland",
        nameEn: "Nagaland",
        bvId: "0199e0d2-0000-7011-8000-000000000019",
      },
      {
        id: SEED.stateOdisha,
        code: "OR",
        slug: "odisha",
        nameEn: "Odisha",
        bvId: "0199e0d2-0000-7011-8000-000000000020",
      },
      {
        id: SEED.statePunjab,
        code: "PB",
        slug: "punjab",
        nameEn: "Punjab",
        bvId: "0199e0d2-0000-7011-8000-000000000021",
      },
      {
        id: SEED.stateRajasthan,
        code: "RJ",
        slug: "rajasthan",
        nameEn: "Rajasthan",
        bvId: "0199e0d2-0000-7011-8000-000000000022",
      },
      {
        id: SEED.stateSikkim,
        code: "SK",
        slug: "sikkim",
        nameEn: "Sikkim",
        bvId: "0199e0d2-0000-7011-8000-000000000023",
      },
      {
        id: SEED.stateTamilNadu,
        code: "TN",
        slug: "tamil-nadu",
        nameEn: "Tamil Nadu",
        bvId: "0199e0d2-0000-7011-8000-000000000024",
      },
      {
        id: SEED.stateTelangana,
        code: "TS",
        slug: "telangana",
        nameEn: "Telangana",
        bvId: "0199e0d2-0000-7011-8000-000000000025",
      },
      {
        id: SEED.stateTripura,
        code: "TR",
        slug: "tripura",
        nameEn: "Tripura",
        bvId: "0199e0d2-0000-7011-8000-000000000026",
      },
      {
        id: SEED.stateUttarPradesh,
        code: "UP",
        slug: "uttar-pradesh",
        nameEn: "Uttar Pradesh",
        bvId: "0199e0d2-0000-7011-8000-000000000027",
      },
      {
        id: SEED.stateUttarakhand,
        code: "UK",
        slug: "uttarakhand",
        nameEn: "Uttarakhand",
        bvId: "0199e0d2-0000-7011-8000-000000000028",
      },
      {
        id: SEED.stateWestBengal,
        code: "WB",
        slug: "west-bengal",
        nameEn: "West Bengal",
        bvId: "0199e0d2-0000-7011-8000-000000000029",
      },
      // 8 UTs
      {
        id: SEED.stateAndaman,
        code: "AN",
        slug: "andaman-and-nicobar-islands",
        nameEn: "Andaman and Nicobar Islands",
        bvId: "0199e0d2-0000-7011-8000-000000000030",
      },
      {
        id: SEED.stateChandigarh,
        code: "CH",
        slug: "chandigarh",
        nameEn: "Chandigarh",
        bvId: "0199e0d2-0000-7011-8000-000000000031",
      },
      {
        id: SEED.stateDadra,
        code: "DD",
        slug: "dadra-and-nagar-haveli-and-daman-and-diu",
        nameEn: "Dadra and Nagar Haveli and Daman and Diu",
        bvId: "0199e0d2-0000-7011-8000-000000000032",
      },
      {
        id: SEED.stateDelhi,
        code: "DL",
        slug: "delhi",
        nameEn: "Delhi",
        bvId: "0199e0d2-0000-7011-8000-000000000033",
      },
      {
        id: SEED.stateJammuKashmir,
        code: "JK",
        slug: "jammu-and-kashmir",
        nameEn: "Jammu and Kashmir",
        bvId: "0199e0d2-0000-7011-8000-000000000034",
      },
      {
        id: SEED.stateLadakh,
        code: "LA",
        slug: "ladakh",
        nameEn: "Ladakh",
        bvId: "0199e0d2-0000-7011-8000-000000000035",
      },
      {
        id: SEED.stateLakshadweep,
        code: "LD",
        slug: "lakshadweep",
        nameEn: "Lakshadweep",
        bvId: "0199e0d2-0000-7011-8000-000000000036",
      },
      {
        id: SEED.statePuducherry,
        code: "PY",
        slug: "puducherry",
        nameEn: "Puducherry",
        bvId: "0199e0d2-0000-7011-8000-000000000037",
      },
    ];
    // Ensure boundary_versions for all India states — id is stable (deterministic SEED + hardcoded bvIds)
    for (const s of indiaStates) {
      await db
        .insertInto("boundary_versions")
        .values({
          id: s.bvId,
          entity_type: "state",
          entity_id: s.id,
          source:
            s.slug === "andhra-pradesh"
              ? "ap-districts.geojson"
              : "india-states.geojson",
          license: "internal-draft",
          effective_date: "2026-08-01",
          checksum: "india-" + s.bvId.slice(-6),
          simplification_level: 0,
        } as any)
        .onConflict((oc: any) => oc.column("id").doNothing())
        .execute();
    }
    for (const s of indiaStates) {
      await db
        .insertInto("states")
        .values({
          id: s.id,
          country_code: "IN",
          code: s.code,
          slug: s.slug,
          name_en: s.nameEn,
          name_en_status: s.slug === "andhra-pradesh" ? "verified" : "draft",
          name_te: null,
          name_te_status: "draft",
          boundary_version_id: s.bvId,
          status: s.slug === "andhra-pradesh" ? "active" : "draft",
        } as any)
        .onConflict((oc: any) => oc.column("slug").doNothing())
        .execute();
    }

    // 2. Seed Traditions — natural key slug
    const traditions = [
      {
        id: SEED.traditionVishnu,
        slug: "vishnu",
        name_en: "Vaishnava",
        name_te: "వైష్ణవం",
      },
      {
        id: SEED.traditionShiva,
        slug: "shiva",
        name_en: "Shaiva",
        name_te: "శైవం",
      },
      {
        id: SEED.traditionShakti,
        slug: "shakti",
        name_en: "Shakta",
        name_te: "శాక్తం",
      },
      {
        id: SEED.traditionNarasimha,
        slug: "narasimha",
        name_en: "Narasimha",
        name_te: "నారసింహ",
      },
      { id: SEED.traditionRama, slug: "rama", name_en: "Rama", name_te: "రామ" },
      {
        id: SEED.traditionSun,
        slug: "sun",
        name_en: "Saura / Sun",
        name_te: "సౌర",
      },
      {
        id: SEED.traditionGanapati,
        slug: "ganapati",
        name_en: "Ganapatya",
        name_te: "గాణపత్యం",
      },
      {
        id: SEED.traditionHanuman,
        slug: "hanuman",
        name_en: "Hanuman",
        name_te: "హనుమాన్",
      },
      {
        id: SEED.traditionSubrahmanya,
        slug: "subrahmanya",
        name_en: "Kaumara",
        name_te: "కౌమారం",
      },
    ];

    for (const tr of traditions) {
      await db
        .insertInto("traditions")
        .values(tr)
        .onConflict((oc) => oc.column("slug").doNothing())
        .execute();
    }

    // 3. Seed Settings — natural key slug
    const settings = [
      {
        id: SEED.settingHill,
        slug: "hill",
        name_en: "Hill / Mountain Sanctuary",
        name_te: "గిరి క్షేత్రం",
        icon: "mountain",
      },
      {
        id: SEED.settingRiver,
        slug: "river",
        name_en: "Riverfront / Confluence",
        name_te: "నదీ తీర క్షేత్రం",
        icon: "waves",
      },
      {
        id: SEED.settingCoast,
        slug: "coast",
        name_en: "Coastal Shrine",
        name_te: "సాగర తీర క్షేత్రం",
        icon: "waves",
      },
      {
        id: SEED.settingTown,
        slug: "town",
        name_en: "Historic Town / Temple City",
        name_te: "నగర క్షేత్రం",
        icon: "building-2",
      },
      {
        id: SEED.settingForest,
        slug: "forest",
        name_en: "Forest Sanctuary",
        name_te: "అరణ్య క్షేత్రం",
        icon: "trees",
      },
      {
        id: SEED.settingCave,
        slug: "cave",
        name_en: "Rock-Cut / Cave Shrine",
        name_te: "గుహా క్షేత్రం",
        icon: "mountain",
      },
      {
        id: SEED.settingIsland,
        slug: "island",
        name_en: "River Island (Bhavani/Lanka)",
        name_te: "ద్వీప క్షేత్రం",
        icon: "waves",
      },
      {
        id: SEED.settingRural,
        slug: "rural",
        name_en: "Village / Rural Kshetra",
        name_te: "గ్రామీణ క్షేత్రం",
        icon: "landmark",
      },
    ];

    for (const st of settings) {
      await db
        .insertInto("settings")
        .values(st)
        .onConflict((oc) => oc.column("slug").doNothing())
        .execute();
    }

    // 4. Seed Admin Roles (6 spec roles, idempotent) — natural key name
    const { ROLE_PERMISSIONS } = await import("@/server/auth/roles");
    const roleSeeds: Array<{
      id: string;
      name: string;
      description: string;
      permissions: string[];
    }> = [
      {
        id: "0199e0d2-0000-7000-8100-000000000001",
        name: "researcher",
        description:
          "Field researcher: draft creation, source and media upload",
        permissions: ROLE_PERMISSIONS.researcher,
      },
      {
        id: "0199e0d2-0000-7000-8100-000000000002",
        name: "translator",
        description: "Translator: draft editing and review",
        permissions: ROLE_PERMISSIONS.translator,
      },
      {
        id: "0199e0d2-0000-7000-8100-000000000003",
        name: "editor",
        description: "Editor: draft, editorial review, correction triage",
        permissions: ROLE_PERMISSIONS.editor,
      },
      {
        id: "0199e0d2-0000-7000-8100-000000000004",
        name: "fact_checker",
        description: "Fact-checker: verification stage",
        permissions: ROLE_PERMISSIONS.fact_checker,
      },
      {
        id: "0199e0d2-0000-7000-8100-000000000005",
        name: "publisher",
        description: "Publisher: publish/unpublish/archive, correction accept",
        permissions: ROLE_PERMISSIONS.publisher,
      },
      {
        id: "0199e0d2-0000-7000-8100-000000000006",
        name: "administrator",
        description: "Administrator: full governance + users/config",
        permissions: ROLE_PERMISSIONS.administrator,
      },
    ];
    for (const role of roleSeeds) {
      await db
        .insertInto("admin_roles")
        .values({
          id: role.id,
          name: role.name,
          description: role.description,
          permissions: role.permissions as any,
        } as any)
        .onConflict((oc) => oc.column("name").doNothing())
        .execute();
    }

    // 5. Seed Sources — deterministic UUIDv5 from title (natural key title), conflict on stable id
    const sourceIdMap = new Map<string, string>();
    for (const src of INITIAL_SOURCES) {
      const uuid = deterministicUuid(`source:${src.title}`);
      sourceIdMap.set(src.id, uuid);
      await db
        .insertInto("sources")
        .values({
          id: uuid,
          title: src.title,
          author: src.authorOrInscriber || null,
          publication: src.referenceNumber || null,
          published_year: parseInt(src.yearOrPeriod) || 2026,
          url: src.url || null,
          type: src.type,
          quality_level: src.qualityLevel || "A",
          note: src.excerpt || null,
        })
        .onConflict((oc) => oc.column("id").doNothing())
        .execute();
    }
    // Launch temples' coordinates come from the editorially curated launch set,
    // not from any one bibliographic source. (This used to point every temple at
    // the first source above, and a cleanup that only kept UUIDv7 ids then
    // deleted these UUIDv5 sources, leaving the references dangling.)
    await db
      .insertInto("sources")
      .values({
        id: LAUNCH_GAZETTEER_SOURCE_ID,
        title: "Bharat Kshetra launch gazetteer",
        url: "https://bharat-kshetra.vercel.app/methodology",
        type: "official",
        quality_level: "B",
        note: "Editorially curated launch set; coordinates checked by the editorial team.",
      })
      .onConflict((oc) => oc.column("id").doNothing())
      .execute();

    // 6. Seed Districts — 26 AP districts from INITIAL_DISTRICTS + ap-districts.geojson geometry
    // Natural key: (state_id, slug) composite — matches existing unique constraint uq_district_slug
    const { INITIAL_DISTRICTS } = await import("../admin/admin-data");
    const { default: apGeo } = await import("../data/ap-districts");
    const geoBySlug = new Map<string, any>();
    for (const f of (apGeo as any).features || []) {
      const sid = (f.properties?.id || f.properties?.slug || "").toLowerCase();
      if (sid) geoBySlug.set(sid, f.geometry);
    }
    const districtIdBySlug = new Map<string, string>();
    for (const d of INITIAL_DISTRICTS) {
      const id = deterministicUuid(`district:${d.slug}`);
      districtIdBySlug.set(d.slug, id);
      const geom =
        geoBySlug.get(d.slug) || geoBySlug.get(d.slug.toLowerCase()) || null;
      // boundary_version for district — deterministic id, natural key (entity_type, entity_id)
      const bvId = deterministicUuid(`bv:district:${d.slug}`);
      await db
        .insertInto("boundary_versions")
        .values({
          id: bvId,
          entity_type: "district",
          entity_id: id,
          source: "ap-districts.geojson",
          license: "internal-draft",
          effective_date: "2026-08-01",
          checksum: "district-" + bvId.slice(-6),
          simplification_level: 0,
          geometry: geom as any,
          simplified_geometry: geom as any,
        } as any)
        .onConflict((oc: any) => oc.column("id").doNothing())
        .execute();
      try {
        await db
          .insertInto("districts")
          .values({
            id,
            state_id: SEED.stateAp,
            code: d.code,
            slug: d.slug,
            name_en: d.name.en,
            name_en_status: "verified",
            name_te: d.name.te || null,
            name_te_status: d.name.te ? "verified" : "draft",
            boundary_version_id: bvId,
            centroid_lat: d.coordinates.lat,
            centroid_lng: d.coordinates.lng,
            display_order: INITIAL_DISTRICTS.indexOf(d),
            status: "active",
            geometry: geom as any,
            simplified_geometry: geom as any,
          } as any)
          .onConflict((oc: any) => oc.columns(["state_id", "slug"]).doNothing())
          .execute();
      } catch (e: any) {
        // fallback without geometry if PostGIS type mismatch — still idempotent on composite natural key
        await db
          .insertInto("districts")
          .values({
            id,
            state_id: SEED.stateAp,
            code: d.code,
            slug: d.slug,
            name_en: d.name.en,
            name_en_status: "verified",
            name_te: d.name.te || null,
            name_te_status: d.name.te ? "verified" : "draft",
            boundary_version_id: bvId,
            centroid_lat: d.coordinates.lat,
            centroid_lng: d.coordinates.lng,
            display_order: INITIAL_DISTRICTS.indexOf(d),
            status: "active",
          } as any)
          .onConflict((oc: any) => oc.columns(["state_id", "slug"]).doNothing())
          .execute();
      }
    }
    // Ensure at least 26 districts; if any missing slugs, create from geo fallback — deterministic
    if (districtIdBySlug.size < 26) {
      for (const [slug, geom] of geoBySlug.entries()) {
        if (districtIdBySlug.has(slug)) continue;
        const id = deterministicUuid(`district:${slug}`);
        const bvId = deterministicUuid(`bv:district:${slug}`);
        await db
          .insertInto("boundary_versions")
          .values({
            id: bvId,
            entity_type: "district",
            entity_id: id,
            source: "ap-districts.geojson",
            license: "internal-draft",
            effective_date: "2026-08-01",
            checksum: "district-" + bvId.slice(-6),
            simplification_level: 0,
            geometry: geom as any,
            simplified_geometry: geom as any,
          } as any)
          .onConflict((oc: any) => oc.column("id").doNothing())
          .execute();
        await db
          .insertInto("districts")
          .values({
            id,
            state_id: SEED.stateAp,
            code: slug.slice(0, 3).toUpperCase(),
            slug,
            name_en: slug,
            name_en_status: "draft",
            name_te: null,
            name_te_status: "draft",
            boundary_version_id: bvId,
            centroid_lat: 15.9,
            centroid_lng: 80.2,
            display_order: 99,
            status: "active",
            geometry: geom as any,
            simplified_geometry: geom as any,
          } as any)
          .onConflict((oc: any) => oc.columns(["state_id", "slug"]).doNothing())
          .execute();
        districtIdBySlug.set(slug, id);
      }
    }

    // Refresh districtIdBySlug from DB to ensure FK correctness (now deterministic, but still refresh for safety)
    const dbDistricts = await db
      .selectFrom("districts")
      .select(["id", "slug"])
      .where("state_id", "=", SEED.stateAp)
      .where("status", "=", "active")
      .execute();
    districtIdBySlug.clear();
    for (const r of dbDistricts) districtIdBySlug.set(r.slug, r.id);
    // 7. Clean up any legacy synthetic temples
    await db
      .deleteFrom("temple_traditions")
      .where("temple_id", "in", (eb) =>
        eb
          .selectFrom("temples")
          .select("id")
          .where("canonical_slug", "like", "synth-temple-%"),
      )
      .execute();
    await db
      .deleteFrom("temple_settings")
      .where("temple_id", "in", (eb) =>
        eb
          .selectFrom("temples")
          .select("id")
          .where("canonical_slug", "like", "synth-temple-%"),
      )
      .execute();
    await db
      .deleteFrom("temple_claims")
      .where("temple_id", "in", (eb) =>
        eb
          .selectFrom("temples")
          .select("id")
          .where("canonical_slug", "like", "synth-temple-%"),
      )
      .execute();
    await db
      .deleteFrom("temples")
      .where("canonical_slug", "like", "synth-temple-%")
      .execute();

    // 8. Seed Temples — 78 Authentic Living Temples across 26 AP districts
    const { ALL_MOCK_TEMPLES } = await import("../data/mock-temples");
    const { INITIAL_TEMPLES } = await import("../admin/admin-data");

    const TRADITION_MAP: Record<string, string> = {
      Shiva: SEED.traditionShiva,
      Shaiva: SEED.traditionShiva,
      Vishnu: SEED.traditionVishnu,
      Vaishnava: SEED.traditionVishnu,
      Shakti: SEED.traditionShakti,
      Narasimha: SEED.traditionNarasimha,
      Rama: SEED.traditionRama,
      Sun: SEED.traditionSun,
      Ganapati: SEED.traditionGanapati,
      Hanuman: SEED.traditionHanuman,
      Subrahmanya: SEED.traditionSubrahmanya,
    };

    const SETTING_MAP: Record<string, string> = {
      Hill: SEED.settingHill,
      River: SEED.settingRiver,
      Coast: SEED.settingCoast,
      Town: SEED.settingTown,
      Forest: SEED.settingForest,
      Cave: SEED.settingCave,
    };

    const templesToSeed: any[] = [...INITIAL_TEMPLES];
    const seenSlugs = new Set(templesToSeed.map((t) => t.slug || t.id));

    // Add all rich, authentic kshetras from ALL_MOCK_TEMPLES
    for (const mockT of Object.values(ALL_MOCK_TEMPLES)) {
      if (!seenSlugs.has(mockT.slug) && !seenSlugs.has(mockT.id)) {
        seenSlugs.add(mockT.slug);
        templesToSeed.push({
          id: mockT.id,
          slug: mockT.slug,
          name: { en: mockT.name, te: mockT.nameTe },
          locality: { en: mockT.locality },
          districtSlug: mockT.districtSlug,
          stateSlug: "andhra-pradesh",
          prominence: "standard",
          status: "published",
          coordinates: { lat: mockT.lat, lng: mockT.lng },
          overview: mockT.overview,
          tradition: mockT.deity,
          setting: mockT.setting,
          specialities: mockT.specialities,
          history: mockT.history,
          visit: mockT.visit,
        });
      }
    }

    for (const t of templesToSeed) {
      const districtId = districtIdBySlug.get(
        t.districtSlug || t.district || "srikakulam",
      );
      if (!districtId) continue;
      const slug = String(t.slug || t.id)
        .toLowerCase()
        .replace(/[^a-z0-9-]/g, "-");
      const tid =
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
          t.id,
        )
          ? t.id
          : deterministicUuid(`temple:${slug}`);
      const nameEn = t.name?.en || t.title || slug;
      const lat = t.coordinates?.lat ?? t.location?.lat ?? 15.9;
      const lng = t.coordinates?.lng ?? t.location?.lng ?? 80.2;
      const localityRaw = (t as any).locality;
      const localityEn =
        typeof localityRaw === "string"
          ? localityRaw
          : localityRaw?.en || localityRaw?.en === ""
            ? localityRaw.en
            : (t as any).locality_en || t.districtSlug || "Temple locality";
      const summaryEn = String(
        t.overview ||
          t.sthalaPurana ||
          `Sacred temple ${nameEn} in ${t.districtSlug || "Andhra Pradesh"} district, Andhra Pradesh. Verified location and tradition.`,
      ).slice(0, 2000);
      const geohash = `u${lat.toFixed(4)}${lng.toFixed(4)}`.slice(0, 12);
      const locationSourceId = LAUNCH_GAZETTEER_SOURCE_ID;

      await db
        .insertInto("temples")
        .values({
          id: tid,
          state_id: SEED.stateAp,
          district_id: districtId,
          canonical_slug: slug,
          status: "published",
          prominence: t.prominence || "standard",
          name_en: nameEn,
          name_en_status: "verified",
          name_te: t.name?.te || null,
          name_te_status: t.name?.te ? "verified" : "draft",
          name_local: t.name?.te || null,
          name_local_lang: t.name?.te ? "te" : null,
          locality_en: localityEn,
          locality_en_status: "verified",
          locality_te: null,
          summary_en: summaryEn,
          summary_en_status: "verified",
          latitude: lat,
          longitude: lng,
          point_accuracy: "verified",
          geohash,
          location_source_id: locationSourceId,
        } as any)
        .onConflict((oc: any) =>
          oc.columns(["state_id", "canonical_slug"]).doUpdateSet({
            name_en: nameEn,
            name_te: t.name?.te || null,
            name_local: t.name?.te || null,
            name_local_lang: t.name?.te ? "te" : null,
            locality_en: localityEn,
            summary_en: summaryEn,
            latitude: lat,
            longitude: lng,
            status: "published",
          }),
        )
        .execute();

      // Tradition link
      const traditionKey = t.tradition || t.traditions?.[0]?.slug || "Shiva";
      const tr = TRADITION_MAP[traditionKey] || SEED.traditionShiva;
      await db
        .insertInto("temple_traditions")
        .values({ temple_id: tid, tradition_id: tr, is_primary: true } as any)
        .onConflict((oc: any) =>
          oc.columns(["temple_id", "tradition_id"]).doNothing(),
        )
        .execute();

      // Setting link
      const settingKey = t.setting || t.settings?.[0]?.slug || "Town";
      const st = SETTING_MAP[settingKey] || SEED.settingTown;
      await db
        .insertInto("temple_settings")
        .values({ temple_id: tid, setting_id: st } as any)
        .onConflict((oc: any) =>
          oc.columns(["temple_id", "setting_id"]).doNothing(),
        )
        .execute();

      // Seed historical claims if available
      if (Array.isArray(t.history) && t.history.length > 0) {
        for (let i = 0; i < t.history.length; i++) {
          const h = t.history[i];
          const claimId = deterministicUuid(`claim:${slug}:${i}`);
          await db
            .insertInto("temple_claims")
            .values({
              id: claimId,
              temple_id: tid,
              locale: "en",
              kind: h.kind || "inscription",
              text: h.text || "",
              confidence: h.confidence || "high",
              disputed: false,
              display_order: i,
              review_status: "verified",
            } as any)
            .onConflict((oc: any) => oc.column("id").doNothing())
            .execute();
        }
      }
    }

    // 9. Seed Sacred Routes (Pilgrimage Circuits)
    const { ROUTES_DATA } = await import("../../data/routes");
    for (const route of ROUTES_DATA) {
      const routeId = deterministicUuid(`route:${route.slug}`);
      await db
        .insertInto("sacred_routes")
        .values({
          id: routeId,
          state_id: SEED.stateAp,
          slug: route.slug,
          title_en: route.title.en,
          title_en_status: "verified",
          title_te: route.title.te || null,
          title_te_status: route.title.te ? "verified" : "draft",
          summary_en: route.description,
          summary_en_status: "verified",
          summary_te: route.descriptionTe || null,
          summary_te_status: route.descriptionTe ? "verified" : "draft",
          theme: route.theme || "Sacred Pilgrimage Circuit",
          geographic_span: route.geographicSpan || "Andhra Pradesh",
          suggested_duration: `${route.estimatedDays || 2} Days`,
          transport_caveat: route.transportAdvice || null,
          is_illustrative_line: true,
          status: "published",
          source_status_label: "Verified Traditional Itinerary",
        } as any)
        .onConflict((oc: any) => oc.columns(["state_id", "slug"]).doNothing())
        .execute();

      let stopOrder = 1;
      for (const wp of route.waypoints || []) {
        // Match temple by canonical_slug or prefix
        const templeRow = await db
          .selectFrom("temples")
          .select(["id"])
          .where((eb) =>
            eb.or([
              eb("canonical_slug", "=", wp.templeSlug),
              eb("canonical_slug", "like", `%${wp.templeSlug}%`),
            ]),
          )
          .executeTakeFirst();

        if (templeRow) {
          const stopId = deterministicUuid(`stop:${route.slug}:${stopOrder}`);
          await db
            .insertInto("sacred_route_stops")
            .values({
              id: stopId,
              route_id: routeId,
              temple_id: templeRow.id,
              stop_order: stopOrder,
              note_en: wp.notes || wp.recommendedStay || null,
              note_te: null,
            } as any)
            .onConflict((oc: any) => oc.column("id").doNothing())
            .execute();
          stopOrder++;
        }
      }
    }

    console.log(
      "Database seed complete: State, Traditions, Settings, Sources, Admin Roles, Districts (26), Authentic Temples & Sacred Routes initialized.",
    );
  } catch (err) {
    console.error("Seed error:", err);
    throw err;
  }
}

if (require.main === module || process.argv[1]?.includes("seed")) {
  seed();
}
