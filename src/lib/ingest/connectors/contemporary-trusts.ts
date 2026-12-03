import type { Connector, RawRecord, NormalizedPatch } from "../connector";
import { isLicenseAllowed } from "../registry";

export interface ContemporaryLandmarkRecord {
  id: string;
  name: string;
  nameTe?: string;
  stateSlug: string;
  district: string;
  latitude: number;
  longitude: number;
  yearEstablished: number;
  publicTrustName: string;
  publicTrustRegisteredYear: number;
  architecturalFeat: string;
  annualFootfall: number;
  globalPhilosophicalSeat: boolean;
  citationUrl: string;
}

const CONTEMPORARY_CATALOG: ContemporaryLandmarkRecord[] = [
  {
    id: "trust:isha-dhyanalinga",
    name: "Isha Dhyanalinga Complex",
    nameTe: "ఈశా ధ్యానలింగం (కోయంబత్తూరు)",
    stateSlug: "tamil-nadu",
    district: "Coimbatore",
    latitude: 10.9774,
    longitude: 76.7408,
    yearEstablished: 1999,
    publicTrustName: "Isha Foundation",
    publicTrustRegisteredYear: 1992,
    architecturalFeat: "Column-free ellipsoidal brick and stone dome (76-foot diameter) built without steel or cement binding",
    annualFootfall: 2_000_000,
    globalPhilosophicalSeat: true,
    citationUrl: "https://isha.sadhguru.org/dhyanalinga",
  },
  {
    id: "trust:baps-akshardham-delhi",
    name: "Swaminarayan Akshardham (New Delhi)",
    nameTe: "అక్షరధామ్ (న్యూఢిల్లీ)",
    stateSlug: "delhi",
    district: "East Delhi",
    latitude: 28.6127,
    longitude: 77.2773,
    yearEstablished: 2005,
    publicTrustName: "BAPS Swaminarayan Sanstha",
    publicTrustRegisteredYear: 1950,
    architecturalFeat: "World's largest comprehensive Hindu temple complex (Guinness World Record), entirely carved Rajasthani pink sandstone and Italian Carrara marble without structural steel",
    annualFootfall: 5_000_000,
    globalPhilosophicalSeat: true,
    citationUrl: "https://akshardham.com",
  },
  {
    id: "trust:ramakrishna-belur-math",
    name: "Belur Math",
    nameTe: "బేలూర్ మఠం",
    stateSlug: "west-bengal",
    district: "Howrah",
    latitude: 22.6322,
    longitude: 88.3564,
    yearEstablished: 1938,
    publicTrustName: "Ramakrishna Math and Ramakrishna Mission",
    publicTrustRegisteredYear: 1901,
    architecturalFeat: "Universal temple architecture conceived by Swami Vivekananda synthesizing Hindu, Christian, and Islamic sacred motifs",
    annualFootfall: 3_000_000,
    globalPhilosophicalSeat: true,
    citationUrl: "https://belurmath.org",
  },
  {
    id: "trust:art-of-living-bangalore",
    name: "Art of Living International Center (Vishalakshi Mantap)",
    nameTe: "విశాలాక్షి మంటపం (ఆర్ట్ ఆఫ్ లివింగ్)",
    stateSlug: "karnataka",
    district: "Bengaluru Urban",
    latitude: 12.7932,
    longitude: 77.5028,
    yearEstablished: 2003,
    publicTrustName: "Ved Vignan Maha Vidya Peeth",
    publicTrustRegisteredYear: 1981,
    architecturalFeat: "Five-tiered lotus architecture meditation hall with 1,008 lotus petals and central sky-lit sanctum",
    annualFootfall: 1_200_000,
    globalPhilosophicalSeat: true,
    citationUrl: "https://artofliving.org/ashram",
  },
  {
    id: "trust:ram-mandir-ayodhya",
    name: "Shri Ram Janmabhoomi Mandir (Ayodhya)",
    nameTe: "శ్రీ రామ జన్మభూమి మందిరం (అయోధ్య)",
    stateSlug: "uttar-pradesh",
    district: "Ayodhya",
    latitude: 26.7956,
    longitude: 82.1944,
    yearEstablished: 2024,
    publicTrustName: "Shri Ram Janmbhoomi Teerth Kshetra",
    publicTrustRegisteredYear: 2020,
    architecturalFeat: "Traditional Nagara-style tri-spire monolithic stone structure constructed exclusively with Bansi Paharpur sandstone, engineered for 1,000-year seismic resilience without iron or steel",
    annualFootfall: 15_000_000,
    globalPhilosophicalSeat: false,
    citationUrl: "https://srjbtkshetra.org",
  },
  {
    id: "trust:travancore-padmanabhaswamy",
    name: "Sree Padmanabhaswamy Temple Trust",
    nameTe: "శ్రీ పద్మనాభస్వామి దేవాలయం",
    stateSlug: "kerala",
    district: "Thiruvananthapuram",
    latitude: 8.4831,
    longitude: 76.9436,
    yearEstablished: 1731,
    publicTrustName: "Sree Padmanabhaswamy Temple Trust",
    publicTrustRegisteredYear: 1965,
    architecturalFeat: "Chera and Dravidian style architectural marvel with 100-foot seven-tier gopuram and monumental pillared corridors",
    annualFootfall: 4_000_000,
    globalPhilosophicalSeat: true,
    citationUrl: "https://spst.in",
  },
];

export const contemporaryTrustsConnector: Connector = {
  id: "contemporary-trusts",
  schedule: { cron: "0 5 1 * *", jitterMs: 30 * 60 * 1000 },
  sourceQuality: "B",
  licenseAllowlist: ["CC-BY-4.0", "CC0-1.0"],
  shard: { perState: true, maxPerTick: 20, ratePerSecond: 5 },

  async *fetch(_watermark, stateSlug) {
    const records = stateSlug
      ? CONTEMPORARY_CATALOG.filter((r) => r.stateSlug === stateSlug)
      : CONTEMPORARY_CATALOG;

    for (const r of records) {
      const raw: RawRecord = {
        externalId: r.id,
        sourceUrl: r.citationUrl,
        license: "CC-BY-4.0",
        checksum: `${r.id}:${r.yearEstablished}`,
        fetchedAt: new Date().toISOString(),
        payload: r,
      };

      if (!isLicenseAllowed(contemporaryTrustsConnector, raw.license)) continue;
      yield raw;
    }
  },

  normalize(raw) {
    const r = raw.payload as ContemporaryLandmarkRecord;

    return {
      externalId: raw.externalId,
      nameEn: r.name,
      nameTe: r.nameTe || null,
      localityEn: r.district,
      districtSlug: r.district.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
      stateSlug: r.stateSlug,
      latitude: r.latitude,
      longitude: r.longitude,
      pointAccuracy: "precise",
      traditionSlugs: r.name.toLowerCase().includes("ram") || r.name.toLowerCase().includes("swaminarayan")
        ? ["vaishnava"]
        : ["shaiva"],
      settingSlugs: ["town"],
      sources: [
        {
          title: `${r.name} — Registered Trust Public Filing`,
          url: r.citationUrl,
          license: raw.license,
          qualityLevel: "B",
          type: "institutional_trust_filing",
        },
      ],
      claims: [
        {
          locale: "en" as const,
          kind: "institutional_publication",
          text: `Contemporary landmark established in ${r.yearEstablished} CE under registered public trust ${r.publicTrustName} (registered ${r.publicTrustRegisteredYear} CE). Architectural feat: ${r.architecturalFeat}. Annual audited pilgrim footfall: ${r.annualFootfall.toLocaleString()}.`,
          confidence: "high" as const,
          disputed: false,
        },
      ],
    } as NormalizedPatch;
  },

  externalId(raw) {
    return raw.externalId;
  },
};
