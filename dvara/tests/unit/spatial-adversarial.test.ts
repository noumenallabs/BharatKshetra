import { describe, it } from "node:test";
import assert from "node:assert";
import {
  parseBBox,
  validateCoordinates,
  stPoint,
  stMakeEnvelope,
  stBBoxIntersects,
  stDWithinMeters,
  stDistanceMeters,
  stContainsPoint,
  stAsGeoJSON,
  stExtent,
} from "@/lib/db/spatial";
import { Kysely, PostgresDialect } from "kysely";
import { Pool } from "pg";

describe("Adversarial Spatial & Coordinate Stress Tests", () => {
  describe("validateCoordinates() stress testing", () => {
    it("handles exact 4-quadrant boundary coordinates", () => {
      assert.strictEqual(validateCoordinates(180, 90), true);
      assert.strictEqual(validateCoordinates(-180, 90), true);
      assert.strictEqual(validateCoordinates(180, -90), true);
      assert.strictEqual(validateCoordinates(-180, -90), true);
      assert.strictEqual(validateCoordinates(0, 0), true);
      assert.strictEqual(validateCoordinates(-0, -0), true);
    });

    it("rejects floating-point epsilon out-of-bound values", () => {
      assert.strictEqual(validateCoordinates(180.0000000000001, 0), false);
      assert.strictEqual(validateCoordinates(-180.0000000000001, 0), false);
      assert.strictEqual(validateCoordinates(0, 90.0000000000001), false);
      assert.strictEqual(validateCoordinates(0, -90.0000000000001), false);
      assert.strictEqual(validateCoordinates(180.00001, 45.0), false);
      assert.strictEqual(validateCoordinates(-180.00001, 45.0), false);
      assert.strictEqual(validateCoordinates(80.0, 90.00001), false);
      assert.strictEqual(validateCoordinates(80.0, -90.00001), false);
    });

    it("rejects non-finite values (Infinity, -Infinity, NaN)", () => {
      assert.strictEqual(validateCoordinates(Infinity, 15), false);
      assert.strictEqual(validateCoordinates(-Infinity, 15), false);
      assert.strictEqual(validateCoordinates(80, Infinity), false);
      assert.strictEqual(validateCoordinates(80, -Infinity), false);
      assert.strictEqual(validateCoordinates(NaN, 15), false);
      assert.strictEqual(validateCoordinates(80, NaN), false);
      assert.strictEqual(validateCoordinates(NaN, NaN), false);
      assert.strictEqual(validateCoordinates(Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY), false);
    });

    it("rejects type coercion attempts and invalid types", () => {
      // @ts-expect-error - testing adversarial inputs
      assert.strictEqual(validateCoordinates("80.12", 16.30), false);
      // @ts-expect-error - testing adversarial inputs
      assert.strictEqual(validateCoordinates(80.12, "16.30"), false);
      // @ts-expect-error - testing adversarial inputs
      assert.strictEqual(validateCoordinates(null, null), false);
      // @ts-expect-error - testing adversarial inputs
      assert.strictEqual(validateCoordinates(undefined, undefined), false);
      // @ts-expect-error - testing adversarial inputs
      assert.strictEqual(validateCoordinates({}, {}), false);
      // @ts-expect-error - testing adversarial inputs
      assert.strictEqual(validateCoordinates([], []), false);
      // @ts-expect-error - testing adversarial inputs
      assert.strictEqual(validateCoordinates(true, false), false);
    });
  });

  describe("parseBBox() adversarial stress testing", () => {
    it("parses valid high-precision decimal bounding boxes", () => {
      const bbox = parseBBox("76.751234,12.625678,84.789101,19.912345");
      assert.ok(bbox);
      assert.strictEqual(bbox.minLng, 76.751234);
      assert.strictEqual(bbox.minLat, 12.625678);
      assert.strictEqual(bbox.maxLng, 84.789101);
      assert.strictEqual(bbox.maxLat, 19.912345);
    });

    it("parses valid negative coordinate bounding boxes (Global WGS84)", () => {
      const bbox = parseBBox("-120.5,-30.2,-100.1,-10.8");
      assert.ok(bbox);
      assert.strictEqual(bbox.minLng, -120.5);
      assert.strictEqual(bbox.minLat, -30.2);
      assert.strictEqual(bbox.maxLng, -100.1);
      assert.strictEqual(bbox.maxLat, -10.8);
    });

    it("parses zero-area bounding box (single point envelope)", () => {
      const bbox = parseBBox("80.123,16.456,80.123,16.456");
      assert.ok(bbox);
      assert.strictEqual(bbox.minLng, 80.123);
      assert.strictEqual(bbox.minLat, 16.456);
      assert.strictEqual(bbox.maxLng, 80.123);
      assert.strictEqual(bbox.maxLat, 16.456);
    });

    it("handles whitespace padding gracefully", () => {
      const bbox = parseBBox("  76.75 ,  12.62 , 84.78 ,  19.91  ");
      assert.ok(bbox);
      assert.strictEqual(bbox.minLng, 76.75);
      assert.strictEqual(bbox.minLat, 12.62);
      assert.strictEqual(bbox.maxLng, 84.78);
      assert.strictEqual(bbox.maxLat, 19.91);
    });

    it("handles scientific/exponential notation if valid", () => {
      const bbox = parseBBox("7.675e1,1.262e1,8.478e1,1.991e1");
      assert.ok(bbox);
      assert.strictEqual(bbox.minLng, 76.75);
      assert.strictEqual(bbox.minLat, 12.62);
      assert.strictEqual(bbox.maxLng, 84.78);
      assert.strictEqual(bbox.maxLat, 19.91);
    });

    it("rejects inverted bounding box coordinates", () => {
      // minLng > maxLng
      assert.strictEqual(parseBBox("85.0,12.0,80.0,19.0"), null);
      // minLat > maxLat
      assert.strictEqual(parseBBox("76.0,20.0,84.0,15.0"), null);
      // both inverted
      assert.strictEqual(parseBBox("85.0,20.0,80.0,15.0"), null);
    });

    it("rejects out-of-range coordinates inside BBox", () => {
      assert.strictEqual(parseBBox("-181.0,12.0,84.0,19.0"), null);
      assert.strictEqual(parseBBox("76.0,-95.0,84.0,19.0"), null);
      assert.strictEqual(parseBBox("76.0,12.0,185.0,19.0"), null);
      assert.strictEqual(parseBBox("76.0,12.0,84.0,95.0"), null);
    });

    it("rejects wrong component counts", () => {
      assert.strictEqual(parseBBox(""), null);
      assert.strictEqual(parseBBox("76.75"), null);
      assert.strictEqual(parseBBox("76.75,12.62"), null);
      assert.strictEqual(parseBBox("76.75,12.62,84.78"), null);
      assert.strictEqual(parseBBox("76.75,12.62,84.78,19.91,100.0"), null);
      assert.strictEqual(parseBBox("76.75,12.62,84.78,19.91,100,200"), null);
      assert.strictEqual(parseBBox(",,,,"), null);
    });

    it("rejects non-string and falsy types", () => {
      assert.strictEqual(parseBBox(null), null);
      assert.strictEqual(parseBBox(undefined), null);
      // @ts-expect-error - adversarial type check
      assert.strictEqual(parseBBox(12345), null);
      // @ts-expect-error - adversarial type check
      assert.strictEqual(parseBBox({}), null);
      // @ts-expect-error - adversarial type check
      assert.strictEqual(parseBBox(["76.75", "12.62", "84.78", "19.91"]), null);
    });

    it("rejects NaN, Infinity, and unparseable strings", () => {
      assert.strictEqual(parseBBox("NaN,12.62,84.78,19.91"), null);
      assert.strictEqual(parseBBox("Infinity,12.62,84.78,19.91"), null);
      assert.strictEqual(parseBBox("-Infinity,12.62,84.78,19.91"), null);
      assert.strictEqual(parseBBox("undefined,12.62,84.78,19.91"), null);
      assert.strictEqual(parseBBox("null,12.62,84.78,19.91"), null);
      assert.strictEqual(parseBBox("foo,bar,baz,qux"), null);
    });

    it("rejects SQL injection attempts in bbox string", () => {
      assert.strictEqual(parseBBox("' OR 1=1 --,12.62,84.78,19.91"), null);
      assert.strictEqual(parseBBox("76.75,; DROP TABLE temples; --,84.78,19.91"), null);
      assert.strictEqual(parseBBox("76.75,12.62,UNION SELECT * FROM users,19.91"), null);
    });
  });

  describe("PostGIS RawBuilder Query Generators", () => {
    const db = new Kysely<any>({
      dialect: new PostgresDialect({ pool: new Pool() }),
    });

    it("stPoint generates parameterized ST_SetSRID(ST_MakePoint)", () => {
      const q = stPoint(80.123456, 16.54321);
      const compiled = q.compile(db);

      assert.ok(compiled.sql.includes("ST_SetSRID"));
      assert.ok(compiled.sql.includes("ST_MakePoint"));
      assert.ok(compiled.sql.includes("4326"));
      assert.deepStrictEqual(compiled.parameters, [80.123456, 16.54321]);
    });

    it("stMakeEnvelope generates parameterized ST_MakeEnvelope in WGS84", () => {
      const q = stMakeEnvelope(76.75, 12.62, 84.78, 19.91);
      const compiled = q.compile(db);

      assert.ok(compiled.sql.includes("ST_MakeEnvelope"));
      assert.ok(compiled.sql.includes("4326"));
      assert.deepStrictEqual(compiled.parameters, [76.75, 12.62, 84.78, 19.91]);
    });

    it("stBBoxIntersects generates spatial index operator (&&)", () => {
      const q = stBBoxIntersects("temples.location", 76.75, 12.62, 84.78, 19.91);
      const compiled = q.compile(db);

      assert.ok(compiled.sql.includes("&&"));
      assert.ok(compiled.sql.includes("ST_MakeEnvelope"));
      assert.ok(compiled.sql.includes('"temples"."location"'));
      assert.deepStrictEqual(compiled.parameters, [76.75, 12.62, 84.78, 19.91]);
    });

    it("stDWithinMeters generates geodesic ST_DWithin with geography casting", () => {
      const q = stDWithinMeters("temples.location", 80.5, 16.5, 50000);
      const compiled = q.compile(db);

      assert.ok(compiled.sql.includes("ST_DWithin"));
      assert.ok(compiled.sql.includes("::geography"));
      assert.ok(compiled.sql.includes("ST_MakePoint"));
      assert.deepStrictEqual(compiled.parameters, [80.5, 16.5, 50000]);
    });

    it("stDistanceMeters generates geodesic ST_Distance in meters", () => {
      const q = stDistanceMeters("temples.location", 80.5, 16.5);
      const compiled = q.compile(db);

      assert.ok(compiled.sql.includes("ST_Distance"));
      assert.ok(compiled.sql.includes("::geography"));
      assert.deepStrictEqual(compiled.parameters, [80.5, 16.5]);
    });

    it("stContainsPoint generates ST_Contains with polygon column ref", () => {
      const q = stContainsPoint("districts.geometry", 80.5, 16.5);
      const compiled = q.compile(db);

      assert.ok(compiled.sql.includes("ST_Contains"));
      assert.ok(compiled.sql.includes('"districts"."geometry"'));
      assert.deepStrictEqual(compiled.parameters, [80.5, 16.5]);
    });

    it("stAsGeoJSON generates ST_AsGeoJSON with column reference", () => {
      const q = stAsGeoJSON("districts.geometry");
      const compiled = q.compile(db);

      assert.ok(compiled.sql.includes("ST_AsGeoJSON"));
      assert.ok(compiled.sql.includes('"districts"."geometry"'));
    });

    it("stExtent generates ST_Extent with column reference", () => {
      const q = stExtent("districts.geometry");
      const compiled = q.compile(db);

      assert.ok(compiled.sql.includes("ST_Extent"));
      assert.ok(compiled.sql.includes('"districts"."geometry"'));
    });
  });
});
