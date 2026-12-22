import { describe, it, before, after } from "node:test";
import assert from "node:assert";
import { getDb, closeDb } from "@/lib/db";
import type { Filters } from "@/lib/domain/schemas";
import { geographyRepository } from "@/lib/repositories/geography-repository";
import { templeRepository } from "@/lib/repositories/temple-repository";
import { publicCatalogService } from "@/lib/services/public-catalog-service";

/**
 * Repository + public-catalog read paths against the seeded dev database.
 * Strictly read-only (SELECT only) — safe to run alongside `pnpm dev`.
 * Skips gracefully when no database is reachable (CI without services).
 */
describe("Repository read paths (seeded DB)", () => {
  let dbAvailable = false;
  let stateId = "";

  before(async () => {
    try {
      const db = getDb();
      await db
        .selectFrom("states")
        .select("id")
        .where("slug", "=", "andhra-pradesh")
        .executeTakeFirstOrThrow();
      dbAvailable = true;
    } catch {
      dbAvailable = false;
    }
  });

  function needDb(t: { skip?: (reason?: string) => void }): boolean {
    if (!dbAvailable) {
      t.skip?.("DB not available");
      return true;
    }
    return false;
  }

  it("getStateBySlug resolves by slug, code, and UUID", async (t) => {
    if (needDb(t)) return;
    const bySlug = await geographyRepository.getStateBySlug("andhra-pradesh");
    assert.ok(bySlug);
    stateId = (bySlug as { id: string }).id;
    const byCode = await geographyRepository.getStateBySlug("AP");
    assert.strictEqual((byCode as { id: string }).id, stateId);
    const byUuid = await geographyRepository.getStateBySlug(stateId);
    assert.strictEqual((byUuid as { id: string }).id, stateId);
    const missing = await geographyRepository.getStateBySlug("atlantis");
    assert.strictEqual(missing, null);
  });

  it("listDistricts returns 26 seeded districts with flat rows", async (t) => {
    if (needDb(t)) return;
    if (!stateId) {
      const s = (await geographyRepository.getStateBySlug("andhra-pradesh")) as { id: string };
      stateId = s.id;
    }
    const rows = await geographyRepository.listDistricts(stateId);
    assert.strictEqual(rows.length, 26);
    const nandyal = rows.find((r) => r.slug === "nandyal");
    assert.ok(nandyal);
    assert.strictEqual(nandyal.nameEn, "Nandyal");
    assert.ok(nandyal.templeCount >= 0);
  });

  it("getDistrictBySlug guards non-UUID input (no uuid syntax error)", async (t) => {
    if (needDb(t)) return;
    if (!stateId) {
      const s = (await geographyRepository.getStateBySlug("andhra-pradesh")) as { id: string };
      stateId = s.id;
    }
    const d = await geographyRepository.getDistrictBySlug(stateId, "nandyal");
    assert.ok(d);
    assert.strictEqual((d as { slug: string }).slug, "nandyal");
    const missing = await geographyRepository.getDistrictBySlug(stateId, "not-a-district");
    assert.strictEqual(missing, null);
  });

  it("listPublishedTemples filters by district slug without uuid error", async (t) => {
    if (needDb(t)) return;
    if (!stateId) {
      const s = (await geographyRepository.getStateBySlug("andhra-pradesh")) as { id: string };
      stateId = s.id;
    }
    const res = await templeRepository.listPublishedTemples(stateId, {
      districtSlug: "nandyal",
      limit: 5,
    });
    assert.ok(Array.isArray(res.items));
    assert.ok(res.items.length > 0);
    assert.ok(res.total >= res.items.length);
  });

  it("publicCatalogService.getTemple resolves slugs incl. synthetic (UUID-guard regression)", async (t) => {
    if (needDb(t)) return;
    const real = await publicCatalogService.getTemple(
      "andhra-pradesh",
      "srisailam-bhramaramba-mallikarjuna-temple",
      "en"
    );
    assert.ok(real, "real slug resolves");
    // Regression: synth slugs previously threw `invalid input syntax for type uuid`
    const synth = await publicCatalogService.getTemple(
      "andhra-pradesh",
      "synth-temple-10-ntr",
      "en"
    );
    assert.ok(synth === null || typeof synth === "object", "synth slug fails closed, never throws");
    const missing = await publicCatalogService.getTemple(
      "andhra-pradesh",
      "does-not-exist-xyz",
      "en"
    );
    assert.strictEqual(missing, null);
  });

  it("templeRepository sort orders, search, and locale projection", async (t) => {
    if (needDb(t)) return;
    if (!stateId) {
      const s = (await geographyRepository.getStateBySlug("andhra-pradesh")) as { id: string };
      stateId = s.id;
    }
    for (const sort of ["name", "prominence", "district"] as const) {
      const r = await templeRepository.listPublishedTemples(stateId, { sort, limit: 3 });
      assert.ok(Array.isArray(r.items));
    }
    const searched = await templeRepository.listPublishedTemples(stateId, {
      search: "Srisailam",
      limit: 5,
    });
    assert.ok(searched.items.length > 0);
    const te = await templeRepository.getPublishedTempleBySlug(
      stateId,
      "srisailam-bhramaramba-mallikarjuna-temple",
      "te"
    );
    assert.ok(te, "te locale resolves");
  });

  it("listDistricts and listPublishedTemples share tradition, setting, and facility filter parity", async (t) => {
    if (needDb(t)) return;
    if (!stateId) {
      const s = (await geographyRepository.getStateBySlug("andhra-pradesh")) as { id: string };
      stateId = s.id;
    }

    const filterCases: Filters[] = [
      { tradition: ["shiva"], setting: [], facility: [] },
      { tradition: [], setting: ["hill"], facility: [] },
      { tradition: [], setting: [], facility: ["annadanam"] },
      { tradition: ["shiva"], setting: ["hill"], facility: ["annadanam"] },
    ];

    for (const filters of filterCases) {
      const [districts, temples] = await Promise.all([
        geographyRepository.listDistricts(stateId, filters),
        templeRepository.listPublishedTemples(stateId, {
          ...filters,
          limit: 100,
        }),
      ]);

      assert.ok(Array.isArray(districts));
      assert.ok(Array.isArray(temples.items));

      const districtTotal = districts.reduce((sum, d) => sum + d.templeCount, 0);
      assert.strictEqual(
        districtTotal,
        temples.total,
        `district templeCount sum should match listPublishedTemples total for ${JSON.stringify(filters)}`
      );

      const matchedDistrictSlugs = new Set(
        districts.filter((d) => d.hasMatch).map((d) => d.slug)
      );
      for (const temple of temples.items) {
        const districtSlug = (temple as { districtSlug?: string }).districtSlug;
        if (districtSlug) {
          assert.ok(
            matchedDistrictSlugs.has(districtSlug),
            `district ${districtSlug} returned by listPublishedTemples should be marked hasMatch in listDistricts`
          );
        }
      }
    }
  });

  it("geography boundary GeoJSON + service listRoutes/getSavedTemples read paths", async (t) => {
    if (needDb(t)) return;
    if (!stateId) {
      const s = (await geographyRepository.getStateBySlug("andhra-pradesh")) as { id: string };
      stateId = s.id;
    }
    const gj = await geographyRepository.getDistrictBoundaryGeoJson(stateId, "nandyal");
    assert.ok(gj === null || typeof gj === "object", "boundary fails closed, never throws");
    const routes = await publicCatalogService.listRoutes("andhra-pradesh");
    assert.ok(Array.isArray(routes));
    const first = await templeRepository.listPublishedTemples(stateId, { limit: 2 });
    const ids = first.items.map((t) => (t as { id: string }).id);
    const saved = await publicCatalogService.getSavedTemples(ids);
    assert.strictEqual(saved.length, ids.length);
    const savedEmpty = await publicCatalogService.getSavedTemples([]);
    assert.deepStrictEqual(savedEmpty, []);
  });

  it("publicCatalogService.getTemple accepts UUID input", async (t) => {
    if (needDb(t)) return;
    const first = await templeRepository.listPublishedTemples(stateId || "00000000-0000-0000-0000-000000000000", {
      limit: 1,
    });
    if (first.items.length === 0) return;
    const id = (first.items[0] as { id: string }).id;
    const byId = await publicCatalogService.getTemple("andhra-pradesh", id, "en");
    assert.ok(byId, "UUID lookup resolves");
  });

  after(async () => {
    await closeDb();
  });
});
