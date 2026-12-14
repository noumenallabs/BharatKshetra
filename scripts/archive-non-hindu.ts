// Scope triage for the Place registry. Only an authenticated moderator may withdraw a pin.
import { sql, getDb, closeDb } from "../src/lib/db";
import { nonHinduFaith } from "../src/lib/ingest/faith-scope";
import { nonShrineKind } from "../src/lib/ingest/shrine-scope";

async function main() {
  if (process.argv.includes("--apply")) {
    throw new Error(
      "Review candidates in place moderation before withdrawing them. This report is read-only.",
    );
  }
  const { rows } = await sql<{
    id: string;
    slug: string;
    primary_name: string;
    local_name: string | null;
  }>`
    SELECT p.id,p.slug,p.primary_name,n.text AS local_name
    FROM places p LEFT JOIN place_names n ON n.place_id=p.id AND n.locale='te'
    WHERE p.status='active' ORDER BY p.slug`.execute(getDb());
  for (const row of rows) {
    const reason =
      nonHinduFaith(row.primary_name, row.local_name) ??
      nonShrineKind(row.primary_name);
    if (reason) console.log(JSON.stringify({ ...row, reason }));
  }
}
main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(closeDb);
