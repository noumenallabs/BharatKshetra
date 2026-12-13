import { test } from "node:test";
import assert from "node:assert/strict";
import { getDb, closeDb } from "../../src/lib/db";
import { sql } from "kysely";
import { verificationService } from "../../src/lib/verification/service";

test("verification findings stay cited, draft-only and idempotent", async () => {
  const db=getDb();
  const id=crypto.randomUUID();
  try {
    await sql`INSERT INTO places(id,slug,primary_name,geom,state_slug,source_name,source_url,source_license)
      VALUES (${id},${id},'Fixture',ST_SetSRID(ST_MakePoint(78,16),4326),'andhra-pradesh','Test','https://example.invalid','test')`.execute(db);
    const finding={templeId:id,kind:"citation",text:"Example for review",sourceUrl:"https://example.invalid/citation"};
    const report=await verificationService.applyFindings("fixture",[finding,finding,{...finding,kind:"contradiction"},{...finding,sourceUrl:undefined}]);
    assert.equal(report.applied,2);
    assert.equal(report.rejected.length,1);
    const suggestions=await sql<{status:string}>`SELECT status FROM suggested_claims WHERE place_id=${id}`.execute(db);
    assert.deepEqual(suggestions.rows,[{status:"draft"},{status:"draft"}]);
    const published=await sql`SELECT 1 FROM public_dossiers WHERE place_id=${id}`.execute(db);
    assert.equal(published.rows.length,0);
  } finally {
    await sql`DELETE FROM suggested_claims WHERE place_id=${id}`.execute(db);
    await sql`UPDATE places SET status='withdrawn' WHERE id=${id}`.execute(db);
    await sql`DELETE FROM places WHERE id=${id}`.execute(db);
    await closeDb();
  }
});
