#!/usr/bin/env tsx
/**
 * Bulk Urban Hindu Temple Harvester for Bharat Kshetra (Pass 1 Urban).
 *
 * Combines:
 *   1. Wikidata SPARQL + MediaWiki API hydration across all 36 India states/UTs
 *      (fetching verified Hindu temples with coordinates, Wikipedia sitelinks,
 *      regional-script labels, P131 admin locality, P825 deity, P571 inception).
 *   2. OpenStreetMap Overpass API sweep across 75 major Indian urban centers
 *      (fetching named urban Hindu temples with coordinates & metadata).
 *
 * Preserves all existing hand-curated records in src/lib/db/seeds/pass1-urban/,
 * deduplicates against swarm-verified-temples.json + pass1-urban/*.json by both
 * exact (state_slug:slug) and <150m geodesic distance, and writes schema-valid
 * state shards ready for `scripts/validate-seed-pass.ts`.
 */
import fs from "node:fs";
import path from "node:path";
import { indiaStateEntries } from "../src/lib/ingest/india-states";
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
  "BharatKshetra/1.0 (https://bharatakshetras.org; contact@bharatakshetras.org) bulk-urban-harvester";

const OVERPASS_MIRRORS = [
  "https://overpass-api.de/api/interpreter",
  "https://overpass.kumi.systems/api/interpreter",
  "https://maps.mail.ru/osm/tools/overpass/api/interpreter",
  "https://overpass.openstreetmap.fr/api/interpreter",
];

const STATE_LANG: Record<string, string> = {
  "andhra-pradesh": "te",
  "telangana": "te",
  "tamil-nadu": "ta",
  "puducherry": "ta",
  "karnataka": "kn",
  "kerala": "ml",
  "maharashtra": "mr",
  "goa": "mr",
  "gujarat": "gu",
  "dadra-and-nagar-haveli-and-daman-and-diu": "gu",
  "west-bengal": "bn",
  "tripura": "bn",
  "odisha": "or",
  "punjab": "pa",
  "assam": "as",
  "uttar-pradesh": "hi",
  "uttarakhand": "hi",
  "bihar": "hi",
  "jharkhand": "hi",
  "madhya-pradesh": "hi",
  "chhattisgarh": "hi",
  "rajasthan": "hi",
  "haryana": "hi",
  "himachal-pradesh": "hi",
  "delhi": "hi",
  "chandigarh": "hi",
  "jammu-and-kashmir": "hi",
  "ladakh": "hi",
  "sikkim": "hi",
  "manipur": "hi",
  "meghalaya": "hi",
  "arunachal-pradesh": "hi",
  "nagaland": "hi",
  "mizoram": "hi",
  "andaman-and-nicobar-islands": "hi",
  "lakshadweep": "ml",
};

const STATE_DISPLAY: Record<string, string> = {
  "andhra-pradesh": "Andhra Pradesh",
  "arunachal-pradesh": "Arunachal Pradesh",
  "assam": "Assam",
  "bihar": "Bihar",
  "chhattisgarh": "Chhattisgarh",
  "goa": "Goa",
  "gujarat": "Gujarat",
  "haryana": "Haryana",
  "himachal-pradesh": "Himachal Pradesh",
  "jharkhand": "Jharkhand",
  "karnataka": "Karnataka",
  "kerala": "Kerala",
  "madhya-pradesh": "Madhya Pradesh",
  "maharashtra": "Maharashtra",
  "manipur": "Manipur",
  "meghalaya": "Meghalaya",
  "mizoram": "Mizoram",
  "nagaland": "Nagaland",
  "odisha": "Odisha",
  "punjab": "Punjab",
  "rajasthan": "Rajasthan",
  "sikkim": "Sikkim",
  "tamil-nadu": "Tamil Nadu",
  "telangana": "Telangana",
  "tripura": "Tripura",
  "uttar-pradesh": "Uttar Pradesh",
  "uttarakhand": "Uttarakhand",
  "west-bengal": "West Bengal",
  "andaman-and-nicobar-islands": "Andaman and Nicobar Islands",
  "chandigarh": "Chandigarh",
  "dadra-and-nagar-haveli-and-daman-and-diu": "Dadra and Nagar Haveli and Daman and Diu",
  "delhi": "Delhi",
  "jammu-and-kashmir": "Jammu and Kashmir",
  "ladakh": "Ladakh",
  "lakshadweep": "Lakshadweep",
  "puducherry": "Puducherry",
};

interface UrbanCenter {
  city: string;
  district_slug: string;
  state_slug: string;
  lat: number;
  lon: number;
  radiusM?: number;
}

const URBAN_CENTERS: UrbanCenter[] = [
  // Uttar Pradesh & Uttarakhand
  { city: "Varanasi", district_slug: "varanasi", state_slug: "uttar-pradesh", lat: 25.3109, lon: 83.0107, radiusM: 12000 },
  { city: "Ayodhya", district_slug: "ayodhya", state_slug: "uttar-pradesh", lat: 26.7956, lon: 82.1944, radiusM: 10000 },
  { city: "Mathura-Vrindavan", district_slug: "mathura", state_slug: "uttar-pradesh", lat: 27.54, lon: 77.68, radiusM: 14000 },
  { city: "Prayagraj", district_slug: "prayagraj", state_slug: "uttar-pradesh", lat: 25.4358, lon: 81.8463, radiusM: 12000 },
  { city: "Lucknow", district_slug: "lucknow", state_slug: "uttar-pradesh", lat: 26.8467, lon: 80.9462, radiusM: 14000 },
  { city: "Agra", district_slug: "agra", state_slug: "uttar-pradesh", lat: 27.1767, lon: 78.0081, radiusM: 12000 },
  { city: "Kanpur", district_slug: "kanpur-nagar", state_slug: "uttar-pradesh", lat: 26.4499, lon: 80.3319, radiusM: 12000 },
  { city: "Gorakhpur", district_slug: "gorakhpur", state_slug: "uttar-pradesh", lat: 26.7606, lon: 83.3732, radiusM: 10000 },
  { city: "Haridwar", district_slug: "haridwar", state_slug: "uttarakhand", lat: 29.9457, lon: 78.1642, radiusM: 12000 },
  { city: "Rishikesh", district_slug: "dehradun", state_slug: "uttarakhand", lat: 30.1033, lon: 78.2948, radiusM: 10000 },
  { city: "Dehradun", district_slug: "dehradun", state_slug: "uttarakhand", lat: 30.3165, lon: 78.0322, radiusM: 12000 },
  // Delhi NCR & North
  { city: "New Delhi", district_slug: "new-delhi", state_slug: "delhi", lat: 28.6139, lon: 77.209, radiusM: 18000 },
  { city: "Gurugram", district_slug: "gurugram", state_slug: "haryana", lat: 28.4595, lon: 77.0266, radiusM: 12000 },
  { city: "Kurukshetra", district_slug: "kurukshetra", state_slug: "haryana", lat: 29.9695, lon: 76.8783, radiusM: 10000 },
  { city: "Chandigarh", district_slug: "chandigarh", state_slug: "chandigarh", lat: 30.7333, lon: 76.7794, radiusM: 10000 },
  { city: "Amritsar", district_slug: "amritsar", state_slug: "punjab", lat: 31.634, lon: 74.8723, radiusM: 12000 },
  { city: "Jalandhar", district_slug: "jalandhar", state_slug: "punjab", lat: 31.326, lon: 75.5762, radiusM: 10000 },
  { city: "Ludhiana", district_slug: "ludhiana", state_slug: "punjab", lat: 30.901, lon: 75.8573, radiusM: 10000 },
  { city: "Shimla", district_slug: "shimla", state_slug: "himachal-pradesh", lat: 31.1048, lon: 77.1734, radiusM: 10000 },
  { city: "Jammu", district_slug: "jammu", state_slug: "jammu-and-kashmir", lat: 32.7266, lon: 74.857, radiusM: 12000 },
  { city: "Srinagar", district_slug: "srinagar", state_slug: "jammu-and-kashmir", lat: 34.0837, lon: 74.7973, radiusM: 12000 },
  // Tamil Nadu & Puducherry
  { city: "Chennai", district_slug: "chennai", state_slug: "tamil-nadu", lat: 13.06, lon: 80.25, radiusM: 18000 },
  { city: "Kanchipuram", district_slug: "kanchipuram", state_slug: "tamil-nadu", lat: 12.8342, lon: 79.7036, radiusM: 10000 },
  { city: "Madurai", district_slug: "madurai", state_slug: "tamil-nadu", lat: 9.9252, lon: 78.1198, radiusM: 12000 },
  { city: "Tiruchirappalli", district_slug: "tiruchirappalli", state_slug: "tamil-nadu", lat: 10.82, lon: 78.69, radiusM: 12000 },
  { city: "Kumbakonam", district_slug: "thanjavur", state_slug: "tamil-nadu", lat: 10.9602, lon: 79.3845, radiusM: 10000 },
  { city: "Thanjavur", district_slug: "thanjavur", state_slug: "tamil-nadu", lat: 10.787, lon: 79.1378, radiusM: 10000 },
  { city: "Coimbatore", district_slug: "coimbatore", state_slug: "tamil-nadu", lat: 11.0168, lon: 76.9558, radiusM: 14000 },
  { city: "Tirunelveli", district_slug: "tirunelveli", state_slug: "tamil-nadu", lat: 8.7139, lon: 77.7567, radiusM: 10000 },
  { city: "Salem", district_slug: "salem", state_slug: "tamil-nadu", lat: 11.6643, lon: 78.146, radiusM: 10000 },
  { city: "Vellore", district_slug: "vellore", state_slug: "tamil-nadu", lat: 12.9165, lon: 79.1325, radiusM: 10000 },
  { city: "Puducherry", district_slug: "puducherry", state_slug: "puducherry", lat: 11.9416, lon: 79.8083, radiusM: 10000 },
  // Andhra Pradesh & Telangana
  { city: "Hyderabad", district_slug: "hyderabad", state_slug: "telangana", lat: 17.385, lon: 78.4867, radiusM: 18000 },
  { city: "Warangal", district_slug: "hanamkonda", state_slug: "telangana", lat: 17.99, lon: 79.58, radiusM: 12000 },
  { city: "Tirupati", district_slug: "tirupati", state_slug: "andhra-pradesh", lat: 13.6288, lon: 79.4192, radiusM: 12000 },
  { city: "Vijayawada", district_slug: "ntr", state_slug: "andhra-pradesh", lat: 16.5062, lon: 80.648, radiusM: 12000 },
  { city: "Visakhapatnam", district_slug: "visakhapatnam", state_slug: "andhra-pradesh", lat: 17.72, lon: 83.3, radiusM: 14000 },
  { city: "Rajahmundry", district_slug: "east-godavari", state_slug: "andhra-pradesh", lat: 17.0005, lon: 81.804, radiusM: 10000 },
  { city: "Kakinada", district_slug: "kakinada", state_slug: "andhra-pradesh", lat: 16.9891, lon: 82.2475, radiusM: 10000 },
  { city: "Guntur", district_slug: "guntur", state_slug: "andhra-pradesh", lat: 16.3067, lon: 80.4365, radiusM: 10000 },
  { city: "Nellore", district_slug: "sri-potti-sriramulu-nellore", state_slug: "andhra-pradesh", lat: 14.4426, lon: 79.9865, radiusM: 10000 },
  { city: "Kurnool", district_slug: "kurnool", state_slug: "andhra-pradesh", lat: 15.8281, lon: 78.0373, radiusM: 10000 },
  // Karnataka & Kerala
  { city: "Bengaluru", district_slug: "bengaluru-urban", state_slug: "karnataka", lat: 12.9716, lon: 77.5946, radiusM: 18000 },
  { city: "Mysuru", district_slug: "mysuru", state_slug: "karnataka", lat: 12.2958, lon: 76.6394, radiusM: 12000 },
  { city: "Mangaluru", district_slug: "dakshina-kannada", state_slug: "karnataka", lat: 12.9141, lon: 74.856, radiusM: 12000 },
  { city: "Udupi", district_slug: "udupi", state_slug: "karnataka", lat: 13.3409, lon: 74.7421, radiusM: 10000 },
  { city: "Hubballi-Dharwad", district_slug: "dharwad", state_slug: "karnataka", lat: 15.3647, lon: 75.124, radiusM: 12000 },
  { city: "Belagavi", district_slug: "belagavi", state_slug: "karnataka", lat: 15.8497, lon: 74.4977, radiusM: 10000 },
  { city: "Thiruvananthapuram", district_slug: "thiruvananthapuram", state_slug: "kerala", lat: 8.5241, lon: 76.9366, radiusM: 12000 },
  { city: "Kochi", district_slug: "ernakulam", state_slug: "kerala", lat: 9.96, lon: 76.3, radiusM: 14000 },
  { city: "Thrissur", district_slug: "thrissur", state_slug: "kerala", lat: 10.5276, lon: 76.2144, radiusM: 12000 },
  { city: "Kozhikode", district_slug: "kozhikode", state_slug: "kerala", lat: 11.2588, lon: 75.7804, radiusM: 12000 },
  { city: "Kollam", district_slug: "kollam", state_slug: "kerala", lat: 8.8932, lon: 76.6141, radiusM: 10000 },
  { city: "Kottayam", district_slug: "kottayam", state_slug: "kerala", lat: 9.5916, lon: 76.5222, radiusM: 10000 },
  // Maharashtra & Goa
  { city: "Mumbai", district_slug: "mumbai-city", state_slug: "maharashtra", lat: 19.04, lon: 72.85, radiusM: 18000 },
  { city: "Pune", district_slug: "pune", state_slug: "maharashtra", lat: 18.5204, lon: 73.8567, radiusM: 15000 },
  { city: "Nashik", district_slug: "nashik", state_slug: "maharashtra", lat: 20.0059, lon: 73.7898, radiusM: 12000 },
  { city: "Nagpur", district_slug: "nagpur", state_slug: "maharashtra", lat: 21.1458, lon: 79.0882, radiusM: 12000 },
  { city: "Kolhapur", district_slug: "kolhapur", state_slug: "maharashtra", lat: 16.705, lon: 74.2433, radiusM: 10000 },
  { city: "Panaji-Ponda", district_slug: "north-goa", state_slug: "goa", lat: 15.45, lon: 73.95, radiusM: 16000 },
  // Gujarat & Rajasthan
  { city: "Ahmedabad", district_slug: "ahmedabad", state_slug: "gujarat", lat: 23.0225, lon: 72.5714, radiusM: 15000 },
  { city: "Vadodara", district_slug: "vadodara", state_slug: "gujarat", lat: 22.3072, lon: 73.1812, radiusM: 12000 },
  { city: "Surat", district_slug: "surat", state_slug: "gujarat", lat: 21.1702, lon: 72.8311, radiusM: 12000 },
  { city: "Rajkot", district_slug: "rajkot", state_slug: "gujarat", lat: 22.3039, lon: 70.8022, radiusM: 10000 },
  { city: "Jaipur", district_slug: "jaipur", state_slug: "rajasthan", lat: 26.9124, lon: 75.7873, radiusM: 15000 },
  { city: "Jodhpur", district_slug: "jodhpur", state_slug: "rajasthan", lat: 26.28, lon: 73.02, radiusM: 12000 },
  { city: "Udaipur", district_slug: "udaipur", state_slug: "rajasthan", lat: 24.5854, lon: 73.7125, radiusM: 12000 },
  // East & Central & NE
  { city: "Kolkata", district_slug: "kolkata", state_slug: "west-bengal", lat: 22.5726, lon: 88.3639, radiusM: 16000 },
  { city: "Bhubaneswar", district_slug: "khordha", state_slug: "odisha", lat: 20.25, lon: 85.84, radiusM: 12000 },
  { city: "Puri", district_slug: "puri", state_slug: "odisha", lat: 19.8135, lon: 85.8312, radiusM: 10000 },
  { city: "Cuttack", district_slug: "cuttack", state_slug: "odisha", lat: 20.4625, lon: 85.883, radiusM: 10000 },
  { city: "Patna", district_slug: "patna", state_slug: "bihar", lat: 25.5941, lon: 85.1376, radiusM: 12000 },
  { city: "Ranchi", district_slug: "ranchi", state_slug: "jharkhand", lat: 23.3441, lon: 85.3096, radiusM: 12000 },
  { city: "Indore", district_slug: "indore", state_slug: "madhya-pradesh", lat: 22.7196, lon: 75.8577, radiusM: 12000 },
  { city: "Ujjain", district_slug: "ujjain", state_slug: "madhya-pradesh", lat: 23.1765, lon: 75.7885, radiusM: 10000 },
  { city: "Bhopal", district_slug: "bhopal", state_slug: "madhya-pradesh", lat: 23.2599, lon: 77.4126, radiusM: 12000 },
  { city: "Raipur", district_slug: "raipur", state_slug: "chhattisgarh", lat: 21.2514, lon: 81.6296, radiusM: 12000 },
  { city: "Guwahati", district_slug: "kamrup-metropolitan", state_slug: "assam", lat: 26.1445, lon: 91.7362, radiusM: 14000 },
];

function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 72);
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
  if (/\brama\b|\bram\b|\bramachandra|\braghunath|\bkodandarama|\bsitaram|\bramalingeswara|\bramaswamy/.test(s) && !/ramalingeswara|rameswar/.test(s)) return "rama";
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
  if (/\bhill|\bgiri|\bmalai|\btekri|\bpahad|\bdongar|\bparvat|\bkonda|\bbetta|\bparvati/.test(s)) return "hill";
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
  // Require at least 3 ASCII letters so English name_en is readable
  const asciiLetters = (t.match(/[A-Za-z]/g) || []).length;
  return asciiLetters >= 3;
}

async function fetchJsonWithRetry(url: string, init?: RequestInit, retries = 3, timeoutMs = 45000): Promise<any | null> {
  for (let i = 0; i < retries; i++) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const res = await fetch(url, { ...init, signal: ctrl.signal });
      clearTimeout(timer);
      if (res.status === 429 || res.status >= 500) {
        await new Promise((r) => setTimeout(r, 2500 * (i + 1)));
        continue;
      }
      if (!res.ok) return null;
      return await res.json();
    } catch {
      clearTimeout(timer);
      await new Promise((r) => setTimeout(r, 2000 * (i + 1)));
    }
  }
  return null;
}

async function queryWikidataState(stateQid: string): Promise<Array<{ qid: string; lat: number; lon: number }>> {
  const queries = [
    // Direct + 1-hop subclass of Hindu temple (fast & high recall)
    `SELECT DISTINCT ?item ?coord WHERE { { ?item wdt:P31 wd:Q44539 . } UNION { ?item wdt:P31 ?t . ?t wdt:P279 wd:Q44539 . } ?item wdt:P131* wd:${stateQid} . ?item wdt:P625 ?coord . } LIMIT 1500`,
    // Fallback: direct instance-of Hindu temple only
    `SELECT DISTINCT ?item ?coord WHERE { ?item wdt:P31 wd:Q44539 . ?item wdt:P131* wd:${stateQid} . ?item wdt:P625 ?coord . } LIMIT 1500`,
  ];

  for (const q of queries) {
    const url = "https://query.wikidata.org/sparql?query=" + encodeURIComponent(q);
    const json = await fetchJsonWithRetry(
      url,
      { headers: { Accept: "application/sparql-results+json", "User-Agent": USER_AGENT } },
      2,
      50000
    );
    const bindings = json?.results?.bindings;
    if (Array.isArray(bindings)) {
      const seen = new Set<string>();
      const out: Array<{ qid: string; lat: number; lon: number }> = [];
      for (const b of bindings) {
        const qid = String(b.item?.value || "").split("/").pop() || "";
        if (!qid || seen.has(qid)) continue;
        const m = String(b.coord?.value || "").match(/Point\(([^ ]+) ([^ ]+)\)/);
        if (!m) continue;
        const lon = parseFloat(m[1]);
        const lat = parseFloat(m[2]);
        if (!isWithinIndia(lat, lon)) continue;
        seen.add(qid);
        out.push({ qid, lat, lon });
      }
      return out;
    }
  }
  return [];
}

async function hydrateEntities(qids: string[], props = "labels|descriptions|sitelinks|claims"): Promise<Map<string, any>> {
  const map = new Map<string, any>();
  const chunkSize = 50;
  const chunks: string[][] = [];
  for (let i = 0; i < qids.length; i += chunkSize) {
    chunks.push(qids.slice(i, i + chunkSize));
  }
  // Process 4 chunks concurrently
  for (let i = 0; i < chunks.length; i += 4) {
    const batch = chunks.slice(i, i + 4);
    const results = await Promise.all(
      batch.map((chunk) => {
        const url = `https://www.wikidata.org/w/api.php?action=wbgetentities&ids=${chunk.join("|")}&props=${props}&languages=en|hi|ta|te|kn|ml|mr|gu|bn|or|pa|as&format=json`;
        return fetchJsonWithRetry(url, { headers: { "User-Agent": USER_AGENT, Accept: "application/json" } }, 2, 30000);
      })
    );
    for (const data of results) {
      if (data?.entities) {
        for (const [k, v] of Object.entries(data.entities)) {
          map.set(k, v);
        }
      }
    }
  }
  return map;
}

let mirrorIdx = 0;
async function queryOverpassCity(c: UrbanCenter): Promise<any[]> {
  const radius = c.radiusM ?? 12000;
  const query = `[out:json][timeout:30];(node["amenity"="place_of_worship"]["religion"="hindu"]["name"](around:${radius},${c.lat},${c.lon});way["amenity"="place_of_worship"]["religion"="hindu"]["name"](around:${radius},${c.lat},${c.lon}););out center 250;`;

  for (let attempt = 0; attempt < OVERPASS_MIRRORS.length; attempt++) {
    const mirror = OVERPASS_MIRRORS[(mirrorIdx + attempt) % OVERPASS_MIRRORS.length];
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 25000);
    try {
      const res = await fetch(mirror, {
        method: "POST",
        body: `data=${encodeURIComponent(query)}`,
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
          "User-Agent": USER_AGENT,
        },
        signal: ctrl.signal,
      });
      clearTimeout(timer);
      if (!res.ok) continue;
      const json: any = await res.json();
      mirrorIdx = (mirrorIdx + attempt + 1) % OVERPASS_MIRRORS.length;
      return json?.elements || [];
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

  // Load baseline swarm-verified-temples.json
  if (fs.existsSync(swarmPath)) {
    const swarm: UrbanTempleRecord[] = JSON.parse(fs.readFileSync(swarmPath, "utf8"));
    for (const r of swarm) {
      seenKeys.add(`${r.state_slug}:${r.slug}`);
      allPoints.push({ lat: r.latitude, lng: r.longitude });
    }
    console.log(`[init] Loaded ${swarm.length} baseline swarm-verified records.`);
  }

  // Load existing pass1-urban/*.json
  let initialPass1Count = 0;
  for (const file of fs.readdirSync(passDir).filter((f) => f.endsWith(".json"))) {
    const recs: UrbanTempleRecord[] = JSON.parse(fs.readFileSync(path.join(passDir, file), "utf8"));
    const stateSlug = file.replace(/\.json$/, "");
    existingByState.set(stateSlug, recs);
    for (const r of recs) {
      seenKeys.add(`${r.state_slug}:${r.slug}`);
      allPoints.push({ lat: r.latitude, lng: r.longitude });
      initialPass1Count++;
    }
  }
  console.log(`[init] Loaded ${initialPass1Count} existing pass1-urban records across ${existingByState.size} shards.`);

  function canAdd(stateSlug: string, slug: string, lat: number, lon: number): boolean {
    if (!slug || !/^[a-z0-9-]+$/.test(slug)) return false;
    if (seenKeys.has(`${stateSlug}:${slug}`)) return false;
    if (!isWithinIndia(lat, lon)) return false;
    // Fast bounding-box prefilter before Haversine (~0.0015 deg ≈ 165m)
    for (let i = 0; i < allPoints.length; i++) {
      const p = allPoints[i];
      if (Math.abs(p.lat - lat) > 0.002 || Math.abs(p.lng - lon) > 0.002) continue;
      if (calculateGeodesicDistanceMeters(lat, lon, p.lat, p.lng) < 150) return false;
    }
    return true;
  }

  function addRecord(rec: UrbanTempleRecord): boolean {
    let slug = rec.slug;
    if (seenKeys.has(`${rec.state_slug}:${slug}`)) {
      slug = `${slug}-${rec.district_slug}`.slice(0, 72);
    }
    if (!canAdd(rec.state_slug, slug, rec.latitude, rec.longitude)) return false;
    rec.slug = slug;
    seenKeys.add(`${rec.state_slug}:${slug}`);
    allPoints.push({ lat: rec.latitude, lng: rec.longitude });
    const list = existingByState.get(rec.state_slug) ?? [];
    list.push(rec);
    existingByState.set(rec.state_slug, list);
    return true;
  }

  // ── PHASE 1: WIKIDATA BULK HARVEST (ALL 36 STATES/UTs) ────────────────────
  console.log("\n=== PHASE 1: Wikidata SPARQL Bulk Harvest (36 states/UTs) ===");
  let wikidataAdded = 0;
  const states = indiaStateEntries();

  for (const st of states) {
    const rawItems = await queryWikidataState(st.wikidataQid);
    if (rawItems.length === 0) {
      console.log(`  [wikidata] ${st.slug}: 0 raw items`);
      continue;
    }
    const entities = await hydrateEntities(rawItems.map((x) => x.qid));
    // Collect P131 and P825 QIDs to resolve their English labels
    const auxQids = new Set<string>();
    for (const ent of entities.values()) {
      const p131 = ent?.claims?.P131?.[0]?.mainsnak?.datavalue?.value?.id;
      const p825 = ent?.claims?.P825?.[0]?.mainsnak?.datavalue?.value?.id;
      if (p131) auxQids.add(p131);
      if (p825) auxQids.add(p825);
    }
    const auxEntities = auxQids.size > 0 ? await hydrateEntities([...auxQids], "labels") : new Map<string, any>();

    const lang = STATE_LANG[st.slug] || "hi";
    let addedHere = 0;

    for (const item of rawItems) {
      const ent = entities.get(item.qid);
      if (!ent) continue;
      const nameEn: string = ent.labels?.en?.value || "";
      if (!isGoodName(nameEn)) continue;

      const localVal: string | null = ent.labels?.[lang]?.value || null;
      const nameLocal = localVal && localVal !== nameEn ? localVal : null;
      const descEn: string = ent.descriptions?.en?.value || "";
      const enwikiTitle: string | undefined = ent.sitelinks?.enwiki?.title;
      const sourceUrl = enwikiTitle
        ? `https://en.wikipedia.org/wiki/${encodeURIComponent(enwikiTitle.replace(/ /g, "_"))}`
        : `https://www.wikidata.org/wiki/${item.qid}`;

      const officialRaw: string | undefined = ent.claims?.P856?.[0]?.mainsnak?.datavalue?.value;
      const officialUrl =
        typeof officialRaw === "string" && /^https?:\/\//.test(officialRaw) ? officialRaw : null;

      const p131Id = ent.claims?.P131?.[0]?.mainsnak?.datavalue?.value?.id;
      const adminLabel: string =
        (p131Id && auxEntities.get(p131Id)?.labels?.en?.value) || STATE_DISPLAY[st.slug] || st.slug;

      const p825Id = ent.claims?.P825?.[0]?.mainsnak?.datavalue?.value?.id;
      const deityLabel: string | undefined = p825Id ? auxEntities.get(p825Id)?.labels?.en?.value : undefined;

      const p571Time: string | undefined = ent.claims?.P571?.[0]?.mainsnak?.datavalue?.value?.time;
      const p571Prec: number | undefined = ent.claims?.P571?.[0]?.mainsnak?.datavalue?.value?.precision;
      let histClaim = enwikiTitle
        ? `Documented Hindu temple in ${adminLabel}, ${STATE_DISPLAY[st.slug]} with Wikipedia and Wikidata (${item.qid}) records.`
        : `Documented Hindu temple in ${adminLabel}, ${STATE_DISPLAY[st.slug]} catalogued in Wikidata (${item.qid}).`;
      if (typeof p571Time === "string") {
        const ym = p571Time.match(/^\+(\d{1,4})-/);
        if (ym) {
          const yr = parseInt(ym[1], 10);
          if (yr > 0 && yr <= 2026) {
            histClaim =
              p571Prec === 7
                ? `Wikidata records temple inception in the ${Math.floor(yr / 100) + 1}th century CE (${item.qid}).`
                : `Wikidata records temple inception circa ${yr} CE (${item.qid}).`;
          }
        }
      }

      const combinedText = `${nameEn} ${descEn} ${deityLabel || ""}`;
      const tradition = inferTradition(combinedText);
      const presidingDeity = inferDeity(tradition, nameEn, deityLabel);
      const setting = inferSetting(`${nameEn} ${descEn}`);
      const hasHeritage = Array.isArray(ent.claims?.P1435) && ent.claims.P1435.length > 0;
      const sitelinkCount = Object.keys(ent.sitelinks || {}).length;
      const prominence: "flagship" | "standard" | "local" =
        hasHeritage || sitelinkCount >= 12 ? "flagship" : enwikiTitle ? "standard" : "local";
      const evidenceLevel: "A" | "B" | "C" = hasHeritage || enwikiTitle ? "B" : "C";

      let summaryEn = descEn && descEn.length >= 25
        ? `${nameEn} is a ${descEn.charAt(0).toLowerCase() + descEn.slice(1).replace(/\.$/, "")}.`
        : `${nameEn} is a documented Hindu temple dedicated to ${presidingDeity} in ${adminLabel}, ${STATE_DISPLAY[st.slug]}.`;
      if (summaryEn.length > 220) summaryEn = summaryEn.slice(0, 217) + "...";

      const districtSlug = slugify(adminLabel.replace(/\s+district$/i, "")) || st.slug;
      const baseSlug = slugify(`${nameEn}-${districtSlug}`) || slugify(nameEn);

      const ok = addRecord({
        slug: baseSlug,
        name_en: nameEn.trim(),
        name_local: nameLocal,
        state_slug: st.slug,
        district_slug: districtSlug,
        locality_en: adminLabel,
        presiding_deity: presidingDeity,
        tradition,
        setting,
        prominence,
        latitude: Number(item.lat.toFixed(6)),
        longitude: Number(item.lon.toFixed(6)),
        summary_en: summaryEn,
        historical_claim: histClaim,
        evidence_level: evidenceLevel,
        source_url: sourceUrl,
        official_url: officialUrl,
      });
      if (ok) {
        addedHere++;
        wikidataAdded++;
      }
    }
    console.log(`  [wikidata] ${st.slug}: raw=${rawItems.length}, added=${addedHere}`);
  }
  console.log(`[wikidata] TOTAL ADDED: ${wikidataAdded}`);

  // ── PHASE 2: OPENSTREETMAP OVERPASS URBAN SWEEP (78 MAJOR CITIES) ─────────
  console.log(`\n=== PHASE 2: OpenStreetMap Overpass Urban Sweep (${URBAN_CENTERS.length} cities) ===`);
  let osmAdded = 0;

  for (let i = 0; i < URBAN_CENTERS.length; i += 2) {
    const pair = URBAN_CENTERS.slice(i, i + 2);
    const results = await Promise.all(pair.map((c) => queryOverpassCity(c)));
    for (let j = 0; j < pair.length; j++) {
      const c = pair[j];
      const elements = results[j];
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
        const officialUrl =
          typeof officialRaw === "string" && /^https?:\/\//.test(officialRaw) ? officialRaw : null;

        const prominence: "flagship" | "standard" | "local" =
          wikiTag || wikidataTag ? "standard" : "local";
        const evidenceLevel: "B" | "C" = wikiTag ? "B" : "C";

        const summaryEn = `${nameEn} is an urban Hindu temple dedicated to ${presidingDeity} in ${localityEn}, ${STATE_DISPLAY[c.state_slug]}.`;
        const histClaim = `Mapped urban Hindu temple in ${c.city}, ${STATE_DISPLAY[c.state_slug]} verified via OpenStreetMap (${el.type}/${el.id}).`;
        const baseSlug = slugify(`${nameEn}-${c.district_slug}`) || slugify(nameEn);

        const ok = addRecord({
          slug: baseSlug,
          name_en: nameEn,
          name_local: nameLocal,
          state_slug: c.state_slug,
          district_slug: c.district_slug,
          locality_en: localityEn,
          presiding_deity: presidingDeity,
          tradition,
          setting,
          prominence,
          latitude: Number(lat.toFixed(6)),
          longitude: Number(lon.toFixed(6)),
          summary_en: summaryEn,
          historical_claim: histClaim,
          evidence_level: evidenceLevel,
          source_url: sourceUrl,
          official_url: officialUrl,
        });
        if (ok) {
          cityAdded++;
          osmAdded++;
        }
      }
      console.log(`  [osm] ${c.city} (${c.state_slug}): raw=${elements.length}, added=${cityAdded}`);
    }
    // Polite short pause between Overpass batches
    await new Promise((r) => setTimeout(r, 800));
  }
  console.log(`[osm] TOTAL ADDED: ${osmAdded}`);

  // ── PHASE 3: WRITE SHARDS ─────────────────────────────────────────────────
  let grandTotal = 0;
  for (const [stateSlug, recs] of [...existingByState.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
    const outPath = path.join(passDir, `${stateSlug}.json`);
    fs.writeFileSync(outPath, JSON.stringify(recs, null, 2) + "\n", "utf8");
    grandTotal += recs.length;
  }

  console.log(`\n=== HARVEST COMPLETE ===`);
  console.log(`Initial pass1-urban: ${initialPass1Count}`);
  console.log(`Wikidata added:      ${wikidataAdded}`);
  console.log(`OSM urban added:     ${osmAdded}`);
  console.log(`NEW TOTAL pass1:     ${grandTotal} across ${existingByState.size} state/UT shards`);
}

main().catch((err) => {
  console.error("FATAL:", err);
  process.exit(1);
});
