#!/usr/bin/env tsx
/**
 * Targeted retry of the 43 Indian urban centers that hit Overpass rate-limits
 * during Phase 2, running sequentially with polite pacing and mirror alternation
 * so Delhi, Jaipur, Kochi, Thrissur, Coimbatore, Mysuru, Mangaluru, Udupi,
 * Visakhapatnam, Bhubaneswar, Patna, Indore, Bhopal, Nashik, Surat, Chandigarh,
 * etc. are fully captured.
 */
import fs from "node:fs";
import path from "node:path";
import { calculateGeodesicDistanceMeters } from "../src/lib/ingest/entity-matcher";

interface UrbanTempleRecord {
  slug: string;
  name_en: string;
  name_local: string | null;
  state_slug: string;
  district_slug: string;
  locality_en: string;
  presiding_deity: string;
  tradition: string;
  setting: string;
  prominence: "flagship" | "standard" | "local";
  latitude: number;
  longitude: number;
  summary_en: string;
  historical_claim: string;
  evidence_level: "A" | "B" | "C" | "D";
  source_url: string;
  official_url: string | null;
}

const USER_AGENT =
  "BharatKshetra/1.0 (https://bharatakshetras.org; contact@bharatakshetras.org) urban-retry";

const OVERPASS_MIRRORS = [
  "https://overpass.kumi.systems/api/interpreter",
  "https://overpass.openstreetmap.fr/api/interpreter",
  "https://maps.mail.ru/osm/tools/overpass/api/interpreter",
];

const STATE_LANG: Record<string, string> = {
  "andhra-pradesh": "te", "telangana": "te", "tamil-nadu": "ta", "puducherry": "ta",
  "karnataka": "kn", "kerala": "ml", "maharashtra": "mr", "goa": "mr",
  "gujarat": "gu", "west-bengal": "bn", "odisha": "or", "punjab": "pa", "assam": "as",
  "uttar-pradesh": "hi", "uttarakhand": "hi", "bihar": "hi", "jharkhand": "hi",
  "madhya-pradesh": "hi", "chhattisgarh": "hi", "rajasthan": "hi", "haryana": "hi",
  "himachal-pradesh": "hi", "delhi": "hi", "chandigarh": "hi", "jammu-and-kashmir": "hi",
};

const STATE_DISPLAY: Record<string, string> = {
  "andhra-pradesh": "Andhra Pradesh", "assam": "Assam", "bihar": "Bihar",
  "chandigarh": "Chandigarh", "chhattisgarh": "Chhattisgarh", "delhi": "Delhi",
  "goa": "Goa", "gujarat": "Gujarat", "haryana": "Haryana",
  "himachal-pradesh": "Himachal Pradesh", "jammu-and-kashmir": "Jammu and Kashmir",
  "jharkhand": "Jharkhand", "karnataka": "Karnataka", "kerala": "Kerala",
  "madhya-pradesh": "Madhya Pradesh", "maharashtra": "Maharashtra", "odisha": "Odisha",
  "puducherry": "Puducherry", "punjab": "Punjab", "rajasthan": "Rajasthan",
  "tamil-nadu": "Tamil Nadu", "telangana": "Telangana", "uttar-pradesh": "Uttar Pradesh",
  "uttarakhand": "Uttarakhand", "west-bengal": "West Bengal",
};

interface UrbanCenter {
  city: string;
  district_slug: string;
  state_slug: string;
  lat: number;
  lon: number;
  radiusM?: number;
}

const MISSED_CENTERS: UrbanCenter[] = [
  { city: "New Delhi", district_slug: "new-delhi", state_slug: "delhi", lat: 28.6139, lon: 77.209, radiusM: 18000 },
  { city: "Jaipur", district_slug: "jaipur", state_slug: "rajasthan", lat: 26.9124, lon: 75.7873, radiusM: 15000 },
  { city: "Kochi", district_slug: "ernakulam", state_slug: "kerala", lat: 9.96, lon: 76.3, radiusM: 14000 },
  { city: "Thrissur", district_slug: "thrissur", state_slug: "kerala", lat: 10.5276, lon: 76.2144, radiusM: 12000 },
  { city: "Coimbatore", district_slug: "coimbatore", state_slug: "tamil-nadu", lat: 11.0168, lon: 76.9558, radiusM: 14000 },
  { city: "Mysuru", district_slug: "mysuru", state_slug: "karnataka", lat: 12.2958, lon: 76.6394, radiusM: 12000 },
  { city: "Mangaluru", district_slug: "dakshina-kannada", state_slug: "karnataka", lat: 12.9141, lon: 74.856, radiusM: 12000 },
  { city: "Udupi", district_slug: "udupi", state_slug: "karnataka", lat: 13.3409, lon: 74.7421, radiusM: 10000 },
  { city: "Hubballi-Dharwad", district_slug: "dharwad", state_slug: "karnataka", lat: 15.3647, lon: 75.124, radiusM: 12000 },
  { city: "Belagavi", district_slug: "belagavi", state_slug: "karnataka", lat: 15.8497, lon: 74.4977, radiusM: 10000 },
  { city: "Visakhapatnam", district_slug: "visakhapatnam", state_slug: "andhra-pradesh", lat: 17.72, lon: 83.3, radiusM: 14000 },
  { city: "Rajahmundry", district_slug: "east-godavari", state_slug: "andhra-pradesh", lat: 17.0005, lon: 81.804, radiusM: 10000 },
  { city: "Guntur", district_slug: "guntur", state_slug: "andhra-pradesh", lat: 16.3067, lon: 80.4365, radiusM: 10000 },
  { city: "Kurnool", district_slug: "kurnool", state_slug: "andhra-pradesh", lat: 15.8281, lon: 78.0373, radiusM: 10000 },
  { city: "Tiruchirappalli", district_slug: "tiruchirappalli", state_slug: "tamil-nadu", lat: 10.82, lon: 78.69, radiusM: 12000 },
  { city: "Kumbakonam", district_slug: "thanjavur", state_slug: "tamil-nadu", lat: 10.9602, lon: 79.3845, radiusM: 10000 },
  { city: "Thanjavur", district_slug: "thanjavur", state_slug: "tamil-nadu", lat: 10.787, lon: 79.1378, radiusM: 10000 },
  { city: "Tirunelveli", district_slug: "tirunelveli", state_slug: "tamil-nadu", lat: 8.7139, lon: 77.7567, radiusM: 10000 },
  { city: "Salem", district_slug: "salem", state_slug: "tamil-nadu", lat: 11.6643, lon: 78.146, radiusM: 10000 },
  { city: "Puducherry", district_slug: "puducherry", state_slug: "puducherry", lat: 11.9416, lon: 79.8083, radiusM: 10000 },
  { city: "Kollam", district_slug: "kollam", state_slug: "kerala", lat: 8.8932, lon: 76.6141, radiusM: 10000 },
  { city: "Nashik", district_slug: "nashik", state_slug: "maharashtra", lat: 20.0059, lon: 73.7898, radiusM: 12000 },
  { city: "Kolhapur", district_slug: "kolhapur", state_slug: "maharashtra", lat: 16.705, lon: 74.2433, radiusM: 10000 },
  { city: "Panaji-Ponda", district_slug: "north-goa", state_slug: "goa", lat: 15.45, lon: 73.95, radiusM: 16000 },
  { city: "Surat", district_slug: "surat", state_slug: "gujarat", lat: 21.1702, lon: 72.8311, radiusM: 12000 },
  { city: "Rajkot", district_slug: "rajkot", state_slug: "gujarat", lat: 22.3039, lon: 70.8022, radiusM: 10000 },
  { city: "Bhubaneswar", district_slug: "khordha", state_slug: "odisha", lat: 20.25, lon: 85.84, radiusM: 12000 },
  { city: "Cuttack", district_slug: "cuttack", state_slug: "odisha", lat: 20.4625, lon: 85.883, radiusM: 10000 },
  { city: "Patna", district_slug: "patna", state_slug: "bihar", lat: 25.5941, lon: 85.1376, radiusM: 12000 },
  { city: "Indore", district_slug: "indore", state_slug: "madhya-pradesh", lat: 22.7196, lon: 75.8577, radiusM: 12000 },
  { city: "Ujjain", district_slug: "ujjain", state_slug: "madhya-pradesh", lat: 23.1765, lon: 75.7885, radiusM: 10000 },
  { city: "Bhopal", district_slug: "bhopal", state_slug: "madhya-pradesh", lat: 23.2599, lon: 77.4126, radiusM: 12000 },
  { city: "Mathura-Vrindavan", district_slug: "mathura", state_slug: "uttar-pradesh", lat: 27.54, lon: 77.68, radiusM: 14000 },
  { city: "Agra", district_slug: "agra", state_slug: "uttar-pradesh", lat: 27.1767, lon: 78.0081, radiusM: 12000 },
  { city: "Gorakhpur", district_slug: "gorakhpur", state_slug: "uttar-pradesh", lat: 26.7606, lon: 83.3732, radiusM: 10000 },
  { city: "Haridwar", district_slug: "haridwar", state_slug: "uttarakhand", lat: 29.9457, lon: 78.1642, radiusM: 12000 },
  { city: "Rishikesh", district_slug: "dehradun", state_slug: "uttarakhand", lat: 30.1033, lon: 78.2948, radiusM: 10000 },
  { city: "Gurugram", district_slug: "gurugram", state_slug: "haryana", lat: 28.4595, lon: 77.0266, radiusM: 12000 },
  { city: "Chandigarh", district_slug: "chandigarh", state_slug: "chandigarh", lat: 30.7333, lon: 76.7794, radiusM: 10000 },
  { city: "Jalandhar", district_slug: "jalandhar", state_slug: "punjab", lat: 31.326, lon: 75.5762, radiusM: 10000 },
  { city: "Ludhiana", district_slug: "ludhiana", state_slug: "punjab", lat: 30.901, lon: 75.8573, radiusM: 10000 },
  { city: "Shimla", district_slug: "shimla", state_slug: "himachal-pradesh", lat: 31.1048, lon: 77.1734, radiusM: 10000 },
  { city: "Jammu", district_slug: "jammu", state_slug: "jammu-and-kashmir", lat: 32.7266, lon: 74.857, radiusM: 12000 },
];

function slugify(input: string): string {
  return input.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 72);
}
function isWithinIndia(lat: number, lon: number): boolean {
  return Number.isFinite(lat) && Number.isFinite(lon) && lat >= 6.0 && lat <= 37.5 && lon >= 67.5 && lon <= 97.5;
}
function inferTradition(text: string): string {
  const s = text.toLowerCase();
  if (/\bnarasimha|\bnarsingh|\bsimhachalam|\bahobilam/.test(s)) return "narasimha";
  if (/\bhanuman|\banjaney|\bmaruti|\bsankat mochan|\bbajrang/.test(s)) return "hanuman";
  if (/\bganesh|\bganapat|\bvinayak|\bpillayar|\bsiddhivinayak|\bmahaganapathi/.test(s)) return "ganapatya";
  if (/\bmurugan|\bsubrahmany|\bsubramany|\bkartikeya|\bskanda|\bshanmuga|\bandavar|\bvelayudha|\bpalani/.test(s)) return "kaumara";
  if (/\bsurya|\bsun temple|\bnavagraha|\bshani\b/.test(s)) return "saura";
  if (/\brama\b|\bram\b|\bramachandra|\braghunath|\bkodandarama|\bsitaram|\bramaswamy/.test(s) && !/ramalingeswara|rameswar/.test(s)) return "rama";
  if (/\bdevi|\bdurga|\bkali\b|\bkalika|\bamman|\bmata\b|\bbhagavath|\bshakti|\bkamakshi|\bmeenakshi|\bmariamman|\blakshmi|\bsaraswati|\bchandi|\bambika|\bbhavani|\bparvati|\byellamma|\bmahankali|\bchamund|\bannapurna|\bvaishno|\brenuka|\btulja|\bambabai|\bpadmavathi|\bmookambika/.test(s)) return "shakta";
  if (/\bshiva|\bsiva|\bmahadev|\beshwar|\biswar|\blinga|\bnataraj|\bsomeshwar|\bmallikarjun|\bvishwanath|\bneelkanth|\bbhairav|\bkedarnath|\bshankar|\brudra|\bpasupati|\btrimbak|\bomkareshwar|\bkailash|\bkapaleeshwar|\bnandi\b/.test(s)) return "shaiva";
  if (/\bvishnu|\bkrishna|\bvenkates|\bperumal|\bnarayan|\bbalaji|\bjagannath|\branganath|\bpadmanabha|\bswaminarayan|\bvitthal|\bvithoba|\bgovind|\bmadhav|\bkeshav|\bvaraha|\bvamana|\biskcon|\bguruvayur|\bdwarkadhish|\bshrinath|\bradha/.test(s)) return "vaishnava";
  return "smarta";
}
function inferDeity(tradition: string, name: string, explicit?: string): string {
  if (explicit && explicit.trim().length >= 3) return explicit.trim();
  const s = name.toLowerCase();
  if (tradition === "shaiva") return "Shiva";
  if (tradition === "vaishnava") {
    if (s.includes("krishna") || s.includes("radha") || s.includes("iskcon")) return "Krishna";
    if (s.includes("venkates") || s.includes("balaji")) return "Venkateswara (Vishnu)";
    if (s.includes("jagannath")) return "Jagannath (Vishnu)";
    if (s.includes("swaminarayan")) return "Swaminarayan";
    return "Vishnu";
  }
  if (tradition === "shakta") {
    if (s.includes("kali")) return "Kali";
    if (s.includes("durga")) return "Durga";
    if (s.includes("lakshmi")) return "Lakshmi";
    if (s.includes("mariamman")) return "Mariamman";
    return "Devi (Shakti)";
  }
  if (tradition === "hanuman") return "Hanuman";
  if (tradition === "ganapatya") return "Ganesha";
  if (tradition === "rama") return "Rama";
  if (tradition === "narasimha") return "Lakshmi Narasimha";
  if (tradition === "kaumara") return "Murugan (Subrahmanya)";
  if (tradition === "saura") return "Surya";
  return "Hindu Deities";
}
function inferSetting(text: string): string {
  const s = text.toLowerCase();
  if (/\bcave|\bgufa|\bleni|\bgavi\b/.test(s)) return "cave";
  if (/\bhill|\bgiri|\bmalai|\btekri|\bpahad|\bdongar|\bparvat|\bkonda|\bbetta/.test(s)) return "hill";
  if (/\bghat\b|\briver|\bsangam|\bgodavari|\bkrishna river|\bganga|\byamuna|\bkaveri|\bperiyar/.test(s)) return "river";
  if (/\bbeach|\bcoast|\bsea\b/.test(s)) return "coast";
  if (/\bisland|\bdwipa/.test(s)) return "island";
  return "town";
}
function isGoodName(name: string): boolean {
  const t = name.trim();
  if (t.length < 4 || t.length > 120) return false;
  if (/^Q\d+$/.test(t)) return false;
  if (/^(temple|mandir|shrine|kovil|koil|gudi|devalayam|kshetram|hindu temple|shiva temple|hanuman temple|ganesh temple|kali temple|durga temple|ram temple|krishna temple)$/i.test(t)) return false;
  return (t.match(/[A-Za-z]/g) || []).length >= 3;
}

async function queryOverpassCity(c: UrbanCenter, idx: number): Promise<any[]> {
  const radiusM = c.radiusM ?? 12000;
  const dLat = radiusM / 111320;
  const dLon = radiusM / (111320 * Math.cos((c.lat * Math.PI) / 180));
  const s = (c.lat - dLat).toFixed(4);
  const n = (c.lat + dLat).toFixed(4);
  const w = (c.lon - dLon).toFixed(4);
  const e = (c.lon + dLon).toFixed(4);
  const query = `[out:json][timeout:18];(node["amenity"="place_of_worship"]["religion"="hindu"]["name"](${s},${w},${n},${e});way["amenity"="place_of_worship"]["religion"="hindu"]["name"](${s},${w},${n},${e}););out center 500;`;

  for (let attempt = 0; attempt < OVERPASS_MIRRORS.length; attempt++) {
    const mirror = OVERPASS_MIRRORS[(idx + attempt) % OVERPASS_MIRRORS.length];
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 20000);
    try {
      const res = await fetch(mirror, {
        method: "POST",
        body: `data=${encodeURIComponent(query)}`,
        headers: { "Content-Type": "application/x-www-form-urlencoded", "User-Agent": USER_AGENT },
        signal: ctrl.signal,
      });
      clearTimeout(timer);
      if (res.status === 429 || res.status >= 500) {
        await new Promise((r) => setTimeout(r, 1000));
        continue;
      }
      if (!res.ok) continue;
      const json: any = await res.json();
      if (Array.isArray(json?.elements)) return json.elements;
    } catch {
      clearTimeout(timer);
    }
  }
  return [];
}

async function main() {
  const rootDir = process.cwd();
  const passDir = path.resolve(rootDir, "src/lib/db/seeds/pass1-urban");
  const swarmPath = path.resolve(rootDir, "src/lib/db/seeds/swarm-verified-temples.json");

  const existingByState = new Map<string, UrbanTempleRecord[]>();
  const seenKeys = new Set<string>();
  const allPoints: Array<{ lat: number; lng: number }> = [];

  if (fs.existsSync(swarmPath)) {
    for (const r of JSON.parse(fs.readFileSync(swarmPath, "utf8")) as UrbanTempleRecord[]) {
      seenKeys.add(`${r.state_slug}:${r.slug}`);
      allPoints.push({ lat: r.latitude, lng: r.longitude });
    }
  }
  let initialCount = 0;
  for (const file of fs.readdirSync(passDir).filter((f) => f.endsWith(".json"))) {
    const recs: UrbanTempleRecord[] = JSON.parse(fs.readFileSync(path.join(passDir, file), "utf8"));
    existingByState.set(file.replace(/\.json$/, ""), recs);
    for (const r of recs) {
      seenKeys.add(`${r.state_slug}:${r.slug}`);
      allPoints.push({ lat: r.latitude, lng: r.longitude });
      initialCount++;
    }
  }

  function addRecord(rec: UrbanTempleRecord): boolean {
    let slug = rec.slug;
    if (seenKeys.has(`${rec.state_slug}:${slug}`)) slug = `${slug}-${rec.district_slug}`.slice(0, 72);
    if (!slug || !/^[a-z0-9-]+$/.test(slug) || seenKeys.has(`${rec.state_slug}:${slug}`)) return false;
    if (!isWithinIndia(rec.latitude, rec.longitude)) return false;
    for (let i = 0; i < allPoints.length; i++) {
      const p = allPoints[i];
      if (Math.abs(p.lat - rec.latitude) > 0.002 || Math.abs(p.lng - rec.longitude) > 0.002) continue;
      if (calculateGeodesicDistanceMeters(rec.latitude, rec.longitude, p.lat, p.lng) < 150) return false;
    }
    rec.slug = slug;
    seenKeys.add(`${rec.state_slug}:${slug}`);
    allPoints.push({ lat: rec.latitude, lng: rec.longitude });
    const list = existingByState.get(rec.state_slug) ?? [];
    list.push(rec);
    existingByState.set(rec.state_slug, list);
    return true;
  }

  let addedTotal = 0;
  for (let i = 0; i < MISSED_CENTERS.length; i++) {
    const c = MISSED_CENTERS[i];
    const elements = await queryOverpassCity(c, i);
    const lang = STATE_LANG[c.state_slug] || "hi";
    let cityAdded = 0;
    for (const el of elements) {
      const tags = el.tags || {};
      const lat = el.lat ?? el.center?.lat;
      const lon = el.lon ?? el.center?.lon;
      if (!isWithinIndia(lat, lon)) continue;
      const nameEn: string = (tags["name:en"] || tags.name || "").trim();
      if (!isGoodName(nameEn)) continue;
      const localVal: string | null = tags[`name:${lang}`] || (tags.name && tags.name !== nameEn ? tags.name : null);
      const nameLocal = localVal && localVal !== nameEn ? localVal : null;
      const suburb = tags["addr:suburb"] || tags["addr:neighbourhood"] || tags["addr:locality"] || "";
      const localityEn = suburb ? `${suburb}, ${c.city}` : c.city;
      const deityTag = tags.deity || tags["deity:en"] || "";
      const denomTag = tags.denomination || "";
      const tradition = inferTradition(`${nameEn} ${deityTag} ${denomTag}`);
      const presidingDeity = inferDeity(tradition, nameEn, deityTag);
      const setting = inferSetting(`${nameEn} ${suburb}`);
      const wikiTag: string | undefined = tags.wikipedia;
      const wikidataTag: string | undefined = tags.wikidata;
      let sourceUrl = `https://www.openstreetmap.org/${el.type}/${el.id}`;
      if (wikiTag && wikiTag.startsWith("en:")) {
        sourceUrl = `https://en.wikipedia.org/wiki/${encodeURIComponent(wikiTag.slice(3).replace(/ /g, "_"))}`;
      } else if (wikidataTag && /^Q\d+$/.test(wikidataTag)) {
        sourceUrl = `https://www.wikidata.org/wiki/${wikidataTag}`;
      }
      const officialRaw = tags.website || tags["contact:website"] || null;
      const officialUrl = typeof officialRaw === "string" && /^https?:\/\//.test(officialRaw) ? officialRaw : null;

      if (
        addRecord({
          slug: slugify(`${nameEn}-${c.district_slug}`) || slugify(nameEn),
          name_en: nameEn,
          name_local: nameLocal,
          state_slug: c.state_slug,
          district_slug: c.district_slug,
          locality_en: localityEn,
          presiding_deity: presidingDeity,
          tradition,
          setting,
          prominence: wikiTag || wikidataTag ? "standard" : "local",
          latitude: Number(lat.toFixed(6)),
          longitude: Number(lon.toFixed(6)),
          summary_en: `${nameEn} is an urban Hindu temple dedicated to ${presidingDeity} in ${localityEn}, ${STATE_DISPLAY[c.state_slug]}.`,
          historical_claim: `Mapped urban Hindu temple in ${c.city}, ${STATE_DISPLAY[c.state_slug]} verified via OpenStreetMap (${el.type}/${el.id}).`,
          evidence_level: wikiTag ? "B" : "C",
          source_url: sourceUrl,
          official_url: officialUrl,
        })
      ) {
        cityAdded++;
        addedTotal++;
      }
    }
    console.log(`  [retry:${i + 1}/${MISSED_CENTERS.length}] ${c.city} (${c.state_slug}): raw=${elements.length}, added=${cityAdded}`);
    await new Promise((r) => setTimeout(r, 900));
  }

  let grandTotal = 0;
  for (const [stateSlug, recs] of [...existingByState.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
    fs.writeFileSync(path.join(passDir, `${stateSlug}.json`), JSON.stringify(recs, null, 2) + "\n", "utf8");
    grandTotal += recs.length;
  }
  console.log(`\n=== RETRY COMPLETE ===`);
  console.log(`Initial: ${initialCount} | Added: +${addedTotal} | NEW TOTAL: ${grandTotal}`);
}

main().catch((err) => {
  console.error("FATAL:", err);
  process.exit(1);
});
