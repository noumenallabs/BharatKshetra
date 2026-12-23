import fs from "node:fs";
import path from "node:path";
import { allIndiaStateSlugs } from "../src/lib/ingest/india-states";
import { calculateGeodesicDistanceMeters } from "../src/lib/ingest/entity-matcher";

export interface UrbanTempleRecord {
  slug: string;
  name_en: string;
  name_local?: string | null;
  state_slug: string;
  district_slug: string;
  locality_en: string;
  presiding_deity?: string | null;
  tradition?: string | null;
  setting?: string | null;
  prominence: "flagship" | "standard" | "local";
  latitude: number;
  longitude: number;
  summary_en: string;
  historical_claim?: string | null;
  evidence_level: "A" | "B" | "C" | "D";
  source_url: string;
  official_url?: string | null;
}

const VALID_STATES = new Set(allIndiaStateSlugs());
const VALID_EVIDENCE = new Set(["A", "B", "C", "D"]);
const VALID_PROMINENCE = new Set(["flagship", "standard", "local"]);

function isWithinIndia(lat: number, lng: number): boolean {
  return lat >= 6.0 && lat <= 37.5 && lng >= 67.5 && lng <= 97.5;
}

function isValidUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

function main() {
  const passDir = path.resolve(process.cwd(), "src/lib/db/seeds/pass1-urban");
  if (!fs.existsSync(passDir)) {
    console.error(`Directory not found: ${passDir}`);
    process.exit(1);
  }

  const existingSwarmPath = path.resolve(
    process.cwd(),
    "src/lib/db/seeds/swarm-verified-temples.json",
  );
  const baseline: UrbanTempleRecord[] = fs.existsSync(existingSwarmPath)
    ? JSON.parse(fs.readFileSync(existingSwarmPath, "utf8"))
    : [];

  const files = fs
    .readdirSync(passDir)
    .filter((f) => f.endsWith(".json"))
    .sort();

  const seenSlugs = new Map<string, string>();
  const allPoints: Array<{
    key: string;
    name: string;
    lat: number;
    lng: number;
    source: string;
  }> = [];

  for (const b of baseline) {
    const key = `${b.state_slug}:${b.slug}`;
    seenSlugs.set(key, "swarm-verified-temples.json");
    allPoints.push({
      key,
      name: b.name_en,
      lat: b.latitude,
      lng: b.longitude,
      source: "swarm-verified-temples.json",
    });
  }

  let totalRecords = 0;
  const errors: string[] = [];
  const proximityWarnings: string[] = [];
  const countsByState: Record<string, number> = {};

  for (const file of files) {
    const fullPath = path.join(passDir, file);
    let records: UrbanTempleRecord[];
    try {
      records = JSON.parse(fs.readFileSync(fullPath, "utf8"));
    } catch (err) {
      errors.push(`${file}: invalid JSON — ${(err as Error).message}`);
      continue;
    }

    if (!Array.isArray(records)) {
      errors.push(`${file}: root must be a JSON array`);
      continue;
    }

    for (let i = 0; i < records.length; i++) {
      const r = records[i];
      const tag = `${file}[${i}] (${r?.slug ?? "missing-slug"})`;
      totalRecords++;

      if (!r.slug || !/^[a-z0-9-]+$/.test(r.slug)) {
        errors.push(`${tag}: invalid slug`);
      }
      if (!r.name_en || r.name_en.trim().length < 3) {
        errors.push(`${tag}: missing name_en`);
      }
      if (!r.state_slug || !VALID_STATES.has(r.state_slug)) {
        errors.push(`${tag}: invalid state_slug '${r.state_slug}'`);
      }
      if (!r.district_slug || !/^[a-z0-9-]+$/.test(r.district_slug)) {
        errors.push(`${tag}: invalid district_slug '${r.district_slug}'`);
      }
      if (!r.locality_en || r.locality_en.trim().length < 2) {
        errors.push(`${tag}: missing locality_en`);
      }
      if (
        typeof r.latitude !== "number" ||
        typeof r.longitude !== "number" ||
        !isWithinIndia(r.latitude, r.longitude)
      ) {
        errors.push(
          `${tag}: coordinates out of India bounds (${r.latitude}, ${r.longitude})`,
        );
      }
      if (!VALID_EVIDENCE.has(r.evidence_level)) {
        errors.push(`${tag}: invalid evidence_level '${r.evidence_level}'`);
      }
      if (!VALID_PROMINENCE.has(r.prominence)) {
        errors.push(`${tag}: invalid prominence '${r.prominence}'`);
      }
      if (!r.source_url || !isValidUrl(r.source_url)) {
        errors.push(`${tag}: invalid source_url '${r.source_url}'`);
      }
      if (r.official_url && !isValidUrl(r.official_url)) {
        errors.push(`${tag}: invalid official_url '${r.official_url}'`);
      }
      if (!r.summary_en || r.summary_en.trim().length < 20) {
        errors.push(`${tag}: summary_en too short`);
      }
      // History is optional: a pin (name + location) needs none, and an
      // invented one is worse than a blank (docs/data/pipeline.md, rule G1).
      if (r.historical_claim && r.historical_claim.trim().length < 15) {
        errors.push(`${tag}: historical_claim too short`);
      }

      const key = `${r.state_slug}:${r.slug}`;
      if (seenSlugs.has(key)) {
        errors.push(
          `${tag}: duplicate slug '${key}' (already in ${seenSlugs.get(key)})`,
        );
      } else {
        seenSlugs.set(key, file);
      }

      if (typeof r.latitude === "number" && typeof r.longitude === "number") {
        for (const p of allPoints) {
          const dist = calculateGeodesicDistanceMeters(
            r.latitude,
            r.longitude,
            p.lat,
            p.lng,
          );
          if (dist < 150) {
            proximityWarnings.push(
              `${tag} "${r.name_en}" is ${Math.round(dist)}m from ${p.key} "${p.name}" (${p.source})`,
            );
          }
        }
        allPoints.push({
          key,
          name: r.name_en,
          lat: r.latitude,
          lng: r.longitude,
          source: file,
        });
      }

      countsByState[r.state_slug] = (countsByState[r.state_slug] || 0) + 1;
    }
  }

  console.log(
    `Validated ${files.length} shard file(s), ${totalRecords} total records.`,
  );
  console.log("Counts by state:", JSON.stringify(countsByState, null, 2));
  if (proximityWarnings.length > 0) {
    console.log(`\nProximity warnings (<150m): ${proximityWarnings.length}`);
    for (const w of proximityWarnings.slice(0, 25)) console.log(`  WARN: ${w}`);
  }
  if (errors.length > 0) {
    console.error(`\nValidation FAILED with ${errors.length} error(s):`);
    for (const e of errors.slice(0, 50)) console.error(`  ERR: ${e}`);
    process.exit(1);
  }
  console.log("VALIDATION_OK");
}

main();
