import { getDb, closeDb, SEED, sql } from "./index";
import districts from "../../../scripts/fixtures/ap-districts.json";
import { createHash } from "node:crypto";
import { v5 as uuidv5 } from "uuid";
import type { Kysely } from "kysely";
import type { DB } from "./index";

const SEED_NS = "6ba7b810-9dad-11d1-80b4-00c04fd430c8";
function deterministicUuid(name: string): string {
  return uuidv5(name, SEED_NS);
}

export async function seed(dbOverride?: Kysely<DB>) {
  if (!dbOverride && !process.env.DATABASE_URL)
    throw new Error("DATABASE_URL is required");
  await (dbOverride ?? getDb()).transaction().execute(async (db) => {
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
    // A state identifier does not imply that a state polygon is available.
    for (const state of indiaStates) {
      await db
        .insertInto("states")
        .values({
          id: state.id,
          country_code: "IN",
          code: state.code,
          slug: state.slug,
          name_en: state.nameEn,
          name_en_status: "draft",
          name_te: state.nameTe ?? null,
          name_te_status: "draft",
          boundary_version_id: state.bvId,
          status: state.id === SEED.stateAp ? "active" : "draft",
        })
        .onConflict((oc) => oc.column("slug").doNothing())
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

    const state = await db
      .selectFrom("states")
      .select("id")
      .where("slug", "=", "andhra-pradesh")
      .executeTakeFirstOrThrow();
    for (const [order, district] of districts.entries()) {
      const { slug, name, code, geometry } = district;
      const id = deterministicUuid(`district:${slug}`);
      const boundaryId = deterministicUuid(`bv:district:${slug}`);
      const json = JSON.stringify(geometry);
      const polygon = sql`ST_Multi(ST_CollectionExtract(ST_MakeValid(ST_SetSRID(ST_GeomFromGeoJSON(${json}::text), 4326)), 3))`;
      await db
        .insertInto("boundary_versions")
        .values({
          id: boundaryId,
          entity_type: "district",
          entity_id: id,
          source: "ap-districts.json",
          license: "internal-draft",
          effective_date: "2026-08-01",
          checksum: createHash("sha256").update(json).digest("hex"),
          simplification_level: 0,
          geometry: polygon,
          simplified_geometry: polygon,
        })
        .onConflict((oc) => oc.column("id").doNothing())
        .execute();
      await sql`INSERT INTO districts (id, state_id, code, slug, name_en, name_te,
        boundary_version_id, centroid_lat, centroid_lng, display_order, status, geometry, simplified_geometry)
        SELECT ${id}, ${state.id}, ${code}, ${slug}, ${name.en}, ${name.te},
          id, ST_Y(ST_PointOnSurface(geometry)), ST_X(ST_PointOnSurface(geometry)),
          ${order}, 'active', geometry, simplified_geometry
        FROM boundary_versions WHERE id = ${boundaryId}
        ON CONFLICT (state_id, slug) DO NOTHING`.execute(db);
    }
  });
}

if (require.main === module || process.argv[1]?.endsWith("/db/seed.ts")) {
  seed()
    .catch((error) => {
      console.error("Seed failed", error);
      process.exitCode = 1;
    })
    .finally(closeDb);
}
