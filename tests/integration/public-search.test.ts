import { after, describe, it } from "node:test";
import assert from "node:assert";
import { closeDb, getPool } from "../../src/lib/db";
import { publicCatalogService } from "../../src/lib/services/public-catalog-service";
import { GET_search } from "../../src/lib/api/public-handlers";

// Needs a migrated, seeded database (DATABASE_URL). Run with `pnpm test:integration`.

describe("PublicCatalogService.search() indexed trigram & parallel queries (database)", () => {
  after(() => closeDb());

  it("installs immutable_unaccent() and the v015 GIN trigram indexes", async () => {
    const pool = getPool();
    const fnRes = await pool.query(
      `SELECT provolatile
         FROM pg_proc p
         JOIN pg_namespace n ON n.oid = p.pronamespace
        WHERE n.nspname = 'public' AND p.proname = 'immutable_unaccent'`,
    );
    assert.strictEqual(fnRes.rowCount, 1);
    assert.strictEqual(
      fnRes.rows[0].provolatile,
      "i",
      "immutable_unaccent must be IMMUTABLE",
    );

    const idxRes = await pool.query(
      `SELECT indexname
         FROM pg_indexes
        WHERE schemaname = 'public'
          AND indexname = ANY($1::text[])`,
      [
        [
          "idx_temples_name_unaccent_trgm",
          "idx_temples_locality_unaccent_trgm",
          "idx_temples_name_te_trgm",
          "idx_temple_names_text_unaccent_trgm",
        ],
      ],
    );
    assert.strictEqual(
      idxRes.rowCount,
      4,
      "all four v015 GIN trigram indexes must exist",
    );
  });

  it("matches diacritic queries identically to ASCII queries", async () => {
    const ascii = await publicCatalogService.search("srisailam", "en");
    const diacritic = await publicCatalogService.search("śrīśailam", "en");

    assert.ok(ascii.results.length > 0, "expected seeded Srisailam matches");
    assert.deepStrictEqual(
      diacritic.results.map((r) => ({
        id: r.id,
        kind: r.kind,
        slug: r.slug,
        rankScore: r.rankScore,
      })),
      ascii.results.map((r) => ({
        id: r.id,
        kind: r.kind,
        slug: r.slug,
        rankScore: r.rankScore,
      })),
    );
  });

  it("matches alternate names in temple_names (including diacritics) and ignores unpublished temples", async () => {
    const pool = getPool();
    const pubRes = await pool.query(
      `SELECT t.id, t.canonical_slug AS slug
         FROM temples t
         JOIN public_places pp ON pp.id = t.id
        WHERE t.status = 'published'
        ORDER BY t.canonical_slug
        LIMIT 1`,
    );
    const temple = pubRes.rows[0] as { id: string; slug: string };
    assert.ok(temple, "expected a published temple");

    const altInsert = await pool.query(
      `INSERT INTO temple_names (id, temple_id, locale, kind, text, display_order)
       VALUES (gen_random_uuid(), $1, 'en', 'alternate', 'Kṣetra Zyxel Alias', 0)
       RETURNING id`,
      [temple.id],
    );
    const altId = altInsert.rows[0].id as string;

    try {
      const matched = await publicCatalogService.search("ksetra zyxel", "en");
      assert.ok(
        matched.results.some((r) => r.kind === "temple" && r.id === temple.id),
        "expected published temple to match via unaccented temple_names alias",
      );

      // Fuzzy trigram match on alternate name (> 0.25 similarity)
      const fuzzy = await publicCatalogService.search(
        "ksetra zyxel aliass",
        "en",
      );
      assert.ok(
        fuzzy.results.some((r) => r.kind === "temple" && r.id === temple.id),
        "expected published temple to match via fuzzy trigram on temple_names",
      );
    } finally {
      await pool.query("DELETE FROM temple_names WHERE id = $1", [altId]);
    }
  });

  it("scopes results when stateSlug is provided and omits state entities", async () => {
    const scoped = await publicCatalogService.search("kalahasti", "en", {
      stateSlug: "andhra-pradesh",
    });
    assert.ok(scoped.results.length > 0, "expected matches in Andhra Pradesh");
    for (const item of scoped.results) {
      assert.notStrictEqual(
        item.kind,
        "state",
        "state-scoped search must not return state items",
      );
      assert.strictEqual(item.stateSlug, "andhra-pradesh");
    }

    const unknownState = await publicCatalogService.search("tirupati", "en", {
      stateSlug: "nonexistent-state-slug",
    });
    assert.deepStrictEqual(unknownState, {
      query: "tirupati",
      results: [],
      nextCursor: null,
    });
  });

  it("supports 1-character and 2-character queries that produce no ILIKE trigrams", async () => {
    const oneChar = await publicCatalogService.search("s", "en", { limit: 10 });
    assert.ok(
      oneChar.results.length > 0,
      "1-character query should return matches",
    );
    assert.ok(oneChar.results.length <= 10);

    const twoChar = await publicCatalogService.search("ti", "en", {
      limit: 10,
    });
    assert.ok(
      twoChar.results.length > 0,
      "2-character query should return matches",
    );
    assert.ok(
      twoChar.results.some((r) => r.slug.includes("tirupati")),
      "2-character query 'ti' should match Tirupati",
    );
  });

  it("preserves GET /api/v1/search HTTP contract and locale fallback", async () => {
    const res = await GET_search(
      new Request(
        "http://localhost:3000/api/v1/search?q=tirupati&locale=te&limit=5",
        {
          headers: { "x-request-id": "req-search-parity-1" },
        },
      ),
    );
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.headers.get("x-request-id"), "req-search-parity-1");
    const json = await res.json();
    assert.strictEqual(json.query, "tirupati");
    assert.strictEqual(json.nextCursor, null);
    assert.ok(Array.isArray(json.results) && json.results.length > 0);
    assert.ok(json.results.length <= 5);
  });

  it("keeps SET LOCAL pg_trgm.similarity_threshold scoped to the transaction without leaking to pooled connections", async () => {
    await publicCatalogService.search("tirupati", "en");

    const pool = getPool();
    const checks = await Promise.all(
      Array.from({ length: 5 }, () =>
        pool.query<{ threshold: number }>("SELECT show_limit() AS threshold"),
      ),
    );
    for (const check of checks) {
      assert.ok(
        Math.abs(Number(check.rows[0].threshold) - 0.3) < 1e-6,
        `pooled connections must retain default pg_trgm.similarity_threshold = 0.3, got ${check.rows[0].threshold}`,
      );
    }
  });

  it("filters temples by tradition and state with and without q", async () => {
    const traditionOnly = await publicCatalogService.search("", "en", {
      tradition: "shiva",
      limit: 10,
    });
    assert.ok(
      traditionOnly.results.length > 0,
      "expected Shaiva temples for tradition-only search",
    );
    for (const item of traditionOnly.results) {
      assert.strictEqual(item.kind, "temple");
    }

    const traditionWithQuery = await publicCatalogService.search(
      "srisailam",
      "en",
      {
        tradition: "shiva",
        stateSlug: "andhra-pradesh",
        limit: 10,
      },
    );
    assert.ok(
      traditionWithQuery.results.length > 0,
      "expected Shaiva Srisailam matches in Andhra Pradesh",
    );
    for (const item of traditionWithQuery.results) {
      assert.strictEqual(item.kind, "temple");
      assert.strictEqual(item.stateSlug, "andhra-pradesh");
    }

    const stateOnly = await publicCatalogService.search("", "en", {
      stateSlug: "andhra-pradesh",
      limit: 10,
    });
    assert.ok(
      stateOnly.results.length > 0,
      "expected temples for state-only search without q",
    );
    for (const item of stateOnly.results) {
      assert.strictEqual(item.kind, "temple");
      assert.strictEqual(item.stateSlug, "andhra-pradesh");
    }

    const nonTempleWithTradition = await publicCatalogService.search("", "en", {
      type: "district",
      tradition: "shiva",
    });
    assert.deepStrictEqual(nonTempleWithTradition, {
      query: "",
      results: [],
      nextCursor: null,
    });

    const res = await GET_search(
      new Request(
        "http://localhost:3000/api/v1/search?tradition=shiva&state=andhra-pradesh&limit=5",
        { headers: { "x-request-id": "req-search-tradition-state-1" } },
      ),
    );
    assert.strictEqual(res.status, 200);
    const json = await res.json();
    assert.ok(Array.isArray(json.results) && json.results.length > 0);
    assert.ok(json.results.length <= 5);
  });

  it("installs idx_temples_name_local_trgm and matches native-script queries across Devanagari, Tamil, Malayalam, Kannada, and Bengali (v019)", async () => {
    const pool = getPool();
    const idxRes = await pool.query(
      `SELECT indexname FROM pg_indexes
        WHERE schemaname = 'public' AND indexname = 'idx_temples_name_local_trgm'`,
    );
    assert.strictEqual(
      idxRes.rowCount,
      1,
      "idx_temples_name_local_trgm must exist",
    );

    const pubRes = await pool.query(
      `SELECT t.id, t.name_local, t.name_local_lang
         FROM temples t
         JOIN public_places pp ON pp.id = t.id
        WHERE t.status = 'published'
        ORDER BY t.canonical_slug
        LIMIT 1`,
    );
    const temple = pubRes.rows[0] as {
      id: string;
      name_local: string | null;
      name_local_lang: string | null;
    };
    assert.ok(temple, "expected a published temple");

    const scriptCases: Array<[string, string]> = [
      ["श्री काशी विश्वनाथ", "hi"],
      ["மீனாட்சி அம்மன்", "ta"],
      ["ശ്രീ പത്മനാഭസ്വാമി", "ml"],
      ["ಶ್ರೀ ಚಾಮುಂಡೇಶ್ವರಿ", "kn"],
      ["কালীঘাট মন্দির", "bn"],
    ];

    try {
      for (const [localName, localLang] of scriptCases) {
        await pool.query(
          "UPDATE temples SET name_local = $2, name_local_lang = $3 WHERE id = $1",
          [temple.id, localName, localLang],
        );
        const res = await publicCatalogService.search(localName, "en");
        const hit = res.results.find(
          (r) => r.kind === "temple" && r.id === temple.id,
        );
        assert.ok(
          hit,
          `expected published temple to match native-script query "${localName}" (${localLang})`,
        );
        assert.strictEqual(hit.titleLocal, localName);
        assert.strictEqual(hit.titleLocalLang, localLang);
      }
    } finally {
      await pool.query(
        "UPDATE temples SET name_local = $2, name_local_lang = $3 WHERE id = $1",
        [temple.id, temple.name_local, temple.name_local_lang],
      );
    }
  });
});
