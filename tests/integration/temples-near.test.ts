import { getDb, sql, closeDb } from "../../src/lib/db";
import { before, after, describe, it } from "node:test";
import assert from "node:assert";
import { GET_temples } from "../../src/lib/api/public-handlers";

const SRISAILAM = "16.074,78.8683";

// Needs a migrated, seeded database (DATABASE_URL). Run with `pnpm test:integration`.

const url = process.env.DATABASE_URL && new URL(process.env.DATABASE_URL);
const local =
  url &&
  ["localhost", "127.0.0.1"].includes(url.hostname) &&
  url.pathname.endsWith("_test");
describe(
  "GET /api/v1/temples proximity search: ordering and pagination (database)",
  { skip: !local },
  () => {
    const prefix = "near-" + crypto.randomUUID();
    before(async () => {
      await sql`INSERT INTO places(slug,primary_name,geom,state_slug,source_name,source_url,source_license)
      SELECT ${prefix}::text||i,'Nearby fixture',ST_SetSRID(ST_Point(78.8683,16.074+i*0.001),4326),
      'andhra-pradesh','Fixture','https://example.org/test','CC0' FROM generate_series(0,7) i`.execute(
        getDb(),
      );
    });
    after(async () => {
      await sql`UPDATE places SET status='withdrawn' WHERE slug LIKE ${prefix + "%"}`.execute(
        getDb(),
      );
      await sql`DELETE FROM places WHERE slug LIKE ${prefix + "%"}`.execute(
        getDb(),
      );
      await closeDb();
    });
    it("orders by distance ascending and adds distanceKm to each item when near is given", async () => {
      const req = new Request(
        `http://localhost:3000/api/v1/temples?near=${SRISAILAM}&limit=5`,
        {
          headers: { "x-request-id": "req-near-order-1" },
        },
      );
      const res = await GET_temples(req);
      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.headers.get("x-request-id"), "req-near-order-1");

      const json = await res.json();
      assert.ok(json.items.length > 0, "expected seeded temples");
      let prev = -Infinity;
      for (const item of json.items) {
        assert.strictEqual(
          typeof item.distanceKm,
          "number",
          "distanceKm must be a number",
        );
        assert.ok(item.distanceKm >= prev, "distances must be non-decreasing");
        // 2-decimal rounding
        assert.strictEqual(
          Math.round(item.distanceKm * 100) / 100,
          item.distanceKm,
        );
        prev = item.distanceKm;
      }
      // The nearest fixture is at the query coordinates.
      assert.ok(
        json.items[0].distanceKm < 5,
        `nearest should be within 5 km, got ${json.items[0].distanceKm}`,
      );
    });

    it("omits distanceKm when near is not given", async () => {
      const req = new Request("http://localhost:3000/api/v1/temples?limit=3", {
        headers: { "x-request-id": "req-near-absent-1" },
      });
      const res = await GET_temples(req);
      assert.strictEqual(res.status, 200);
      const json = await res.json();
      for (const item of json.items) {
        assert.strictEqual("distanceKm" in item, false);
      }
    });

    it("paginates distance ordering with a keyset cursor without repeats", async () => {
      const first = await (
        await GET_temples(
          new Request(
            `http://localhost:3000/api/v1/temples?near=${SRISAILAM}&limit=3`,
          ),
        )
      ).json();
      assert.strictEqual(first.hasMore, true);
      assert.ok(first.nextCursor, "distance pages must carry a cursor");
      const second = await (
        await GET_temples(
          new Request(
            `http://localhost:3000/api/v1/temples?near=${SRISAILAM}&limit=3&cursor=${encodeURIComponent(first.nextCursor)}`,
          ),
        )
      ).json();
      const firstIds = new Set(first.items.map((i: { id: string }) => i.id));
      for (const item of second.items) {
        assert.ok(
          !firstIds.has(item.id),
          "second page must not repeat first-page items",
        );
        assert.ok(
          item.distanceKm >= first.items[first.items.length - 1].distanceKm,
        );
      }
    });

    it("returns 400 for a malformed cursor under sort=distance", async () => {
      const bogus = Buffer.from(
        JSON.stringify({ name: "x", id: "y" }),
      ).toString("base64");
      const res = await GET_temples(
        new Request(
          `http://localhost:3000/api/v1/temples?near=${SRISAILAM}&cursor=${encodeURIComponent(bogus)}`,
        ),
      );
      assert.strictEqual(res.status, 400);
      const json = await res.json();
      assert.strictEqual(json.error.code, "VALIDATION_ERROR");
    });
  },
);
