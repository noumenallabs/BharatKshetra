import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import { POST } from "@/app/api/v1/corrections/route";
import { closeDb, getDb, sql } from "@/lib/db";

const url = process.env.DATABASE_URL && new URL(process.env.DATABASE_URL);
const local = url && ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);

test(
  "a public correction adds one queue entry and preserves the active pin",
  { skip: !local },
  async () => {
    const db = getDb();
    const id = randomUUID();
    const previous = process.env.TRUSTED_CLIENT_IP_HEADER;
    process.env.TRUSTED_CLIENT_IP_HEADER = "x-test-ingress";
    const ip = "2001:db8:" + id.slice(0, 4) + "::1";
    try {
      await sql`INSERT INTO places (id,slug,primary_name,geom,state_slug,source_name,source_url,source_license)
      VALUES (${id},${id},'Test location',ST_SetSRID(ST_Point(79,16),4326),'andhra-pradesh',
        'Local fixture','https://example.org/location','test')`.execute(db);
      const response = await POST(
        new Request("http://localhost/api/v1/corrections", {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-test-ingress": ip },
          body: JSON.stringify({
            templeId: id,
            templeName: "Test location",
            submittedBy: "Fixture",
            email: "fixture@example.org",
            category: "coordinates",
            consentGiven: true,
            proposedChanges: "Please review the location against the survey.",
          }),
        }),
      );
      assert.equal(response.status, 202);
      const report = await response.json();
      const result =
        await sql`SELECT p.status AS status, c.status AS queue, pp.primary_name AS name
      FROM places p JOIN public_places pp ON pp.id=p.id
      JOIN correction_submissions c ON c.place_id=p.id
      WHERE p.id=${id} AND c.id=${report.id}`.execute(db);
      assert.deepEqual(result.rows, [
        { status: "active", queue: "new", name: "Test location" },
      ]);
    } finally {
      if (previous === undefined) delete process.env.TRUSTED_CLIENT_IP_HEADER;
      else process.env.TRUSTED_CLIENT_IP_HEADER = previous;
      await sql`DELETE FROM correction_submissions WHERE place_id=${id}`.execute(
        db,
      );
      await sql`DELETE FROM rate_limit_buckets WHERE bucket_key=${"corrections:" + ip}`.execute(
        db,
      );
      await sql`UPDATE places SET status='withdrawn' WHERE id=${id}`.execute(
        db,
      );
      await sql`DELETE FROM places WHERE id=${id}`.execute(db);
      await closeDb();
    }
  },
);
