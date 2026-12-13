import { randomUUID } from "node:crypto";
import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import { getDb, closeDb, sql } from "@/lib/db";
import { closePublicDb } from "@/lib/db/public";
import { geographyRepository } from "@/lib/repositories/geography-repository";
import { browsePlaces } from "@/lib/repositories/public-place";
import { publicCatalogService } from "@/lib/services/public-catalog-service";

const url = process.env.DATABASE_URL && new URL(process.env.DATABASE_URL);
const localTestDb =
  url &&
  ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname) &&
  url.pathname.endsWith("_test") &&
  !url.search &&
  process.env.NODE_ENV !== "production";

describe(
  "Repository read paths",
  { skip: localTestDb ? false : "Requires a local *_test database" },
  () => {
    const state = "andhra-pradesh";
    const prefix = "repository-" + randomUUID();
    const first = randomUUID();
    const second = randomUUID();
    const withdrawn = randomUUID();
    const ids = [first, second, withdrawn];
    let stateId: string;

    before(async () => {
      const db = getDb();
      const row = await db
        .selectFrom("states")
        .select("id")
        .where("slug", "=", state)
        .executeTakeFirstOrThrow();
      stateId = row.id;
      // Only reference geography comes from the seed. The trigger projects active
      // places into the restricted reader's connection, excluding withdrawn rows.
      await sql`
      INSERT INTO places(id, slug, primary_name, geom, state_slug, district_slug,
        source_name, source_url, source_license, status)
      SELECT id, slug, name, ST_SetSRID(ST_Point(78, 15), 4326), ${state}, district,
        'Repository fixture', 'https://example.org/fixture', 'Test data', status
      FROM (VALUES
        (${first}::uuid, ${prefix + "-a"}, ${prefix + " Alpha"}, 'nandyal', 'active'),
        (${second}::uuid, ${prefix + "-b"}, ${prefix + " Beta"}, 'chittoor', 'active'),
        (${withdrawn}::uuid, ${prefix + "-c"}, ${prefix + " Gamma"}, 'nandyal', 'withdrawn')
      ) AS fixture(id,slug,name,district,status)
    `.execute(db);
    });

    after(async () => {
      const db = getDb();
      try {
        await sql`UPDATE places SET status='withdrawn' WHERE id = ANY(${ids}::uuid[])`.execute(
          db,
        );
        await sql`DELETE FROM places WHERE id = ANY(${ids}::uuid[])`.execute(
          db,
        );
      } finally {
        await Promise.all([closePublicDb(), closeDb()]);
      }
    });

    it("getStateBySlug resolves by slug, code, and UUID", async () => {
      for (const key of [state, "AP", stateId]) {
        const row = await geographyRepository.getStateBySlug(key);
        assert.equal(row?.id, stateId);
      }
      assert.equal(await geographyRepository.getStateBySlug("atlantis"), null);
    });

    it("listDistricts returns 26 seeded districts with flat rows", async () => {
      const rows = await geographyRepository.listDistricts(stateId);
      assert.equal(rows.length, 26);
      const nandyal = rows.find((r) => r.slug === "nandyal");
      assert.ok(nandyal);
      assert.equal(nandyal.nameEn, "Nandyal");
      assert.ok(nandyal.templeCount >= 0);
    });

    it("getDistrictBySlug guards non-UUID input", async () => {
      const district = await geographyRepository.getDistrictBySlug(
        stateId,
        "nandyal",
      );
      assert.equal(district?.slug, "nandyal");
      assert.equal(
        await geographyRepository.getDistrictBySlug(stateId, "not-a-district"),
        null,
      );
    });

    it("filters active places by district slug", async () => {
      const result = await browsePlaces({
        stateSlug: state,
        districtSlug: "nandyal",
        search: prefix,
      });
      assert.deepEqual(
        result.items.map((place) => place.id),
        [first],
      );
      assert.equal(result.items[0].attribution.name, "Repository fixture");
      assert.equal(result.items[0].hasDossier, false);
    });

    it("resolves active slugs and excludes withdrawn and unknown slugs", async () => {
      const place = await publicCatalogService.getTemple(
        state,
        prefix + "-a",
        "en",
      );
      assert.equal(place?.id, first);
      assert.deepEqual(place?.claims, []);
      for (const slug of [
        prefix + "-c",
        "synth-temple-10-ntr",
        prefix + "-missing",
      ]) {
        assert.equal(
          await publicCatalogService.getTemple(state, slug, "en"),
          null,
        );
      }
    });

    it("sorts and searches public places and falls back to the primary name in Telugu", async () => {
      const filters = { stateSlug: state, search: prefix.toUpperCase() };
      const names = await browsePlaces({ ...filters, sort: "name" });
      assert.deepEqual(
        names.items.map((place) => place.id),
        [first, second],
      );
      const districts = await browsePlaces({ ...filters, sort: "district" });
      assert.deepEqual(
        districts.items.map((place) => place.id),
        [second, first],
      );
      const te = await publicCatalogService.getTemple(
        state,
        prefix + "-a",
        "te",
      );
      assert.equal(te?.name.primary, prefix + " Alpha");
    });

    it("reads geography, routes and saved places without returning withdrawn pins", async () => {
      const gj = await geographyRepository.getDistrictBoundaryGeoJson(
        stateId,
        "nandyal",
      );
      assert.ok(gj === null || typeof gj === "object");
      assert.ok(Array.isArray(await publicCatalogService.listRoutes(state)));
      const saved = await publicCatalogService.getSavedTemples(ids);
      assert.deepEqual(
        saved.map((place) => place.id),
        [first, second],
      );
      assert.deepEqual(await publicCatalogService.getSavedTemples([]), []);
    });

    it("accepts UUID input within the requested state", async () => {
      const place = await publicCatalogService.getTemple(state, first, "en");
      assert.equal(place?.slug, prefix + "-a");
      assert.equal(
        await publicCatalogService.getTemple("telangana", first, "en"),
        null,
      );
    });
  },
);
