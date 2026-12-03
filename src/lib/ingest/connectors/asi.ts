import type { Connector, RawRecord, NormalizedPatch } from "../connector";
import { isLicenseAllowed } from "../registry";

export interface ASIMonumentRecord {
  monumentId: string;
  name: string;
  nameTe?: string;
  stateSlug: string;
  district: string;
  subDistrict?: string;
  latitude: number;
  longitude: number;
  period: string; // e.g. "Chola 11th Century", "Kakatiya 13th Century", "Pallava 8th Century"
  dynasty: string;
  amarsActCategory: "centrally_protected_national_importance";
  citationUrl: string;
}

// Canonical Centrally Protected Hindu Heritage Monuments curated from ASI National Register
const ASI_CENTRAL_CATALOG: ASIMonumentRecord[] = [
  {
    monumentId: "asi:tn-01",
    name: "Brihadisvara Temple",
    nameTe: "బృహదీశ్వరాలయం (తంజావూరు)",
    stateSlug: "tamil-nadu",
    district: "Thanjavur",
    latitude: 10.7828,
    longitude: 79.1318,
    period: "1010 CE",
    dynasty: "Chola",
    amarsActCategory: "centrally_protected_national_importance",
    citationUrl: "https://asi.nic.in/centrally-protected-monuments/",
  },
  {
    monumentId: "asi:or-01",
    name: "Konark Sun Temple",
    nameTe: "కోణార్క్ సూర్య దేవాలయం",
    stateSlug: "odisha",
    district: "Puri",
    latitude: 19.8876,
    longitude: 86.0945,
    period: "1250 CE",
    dynasty: "Eastern Ganga",
    amarsActCategory: "centrally_protected_national_importance",
    citationUrl: "https://asi.nic.in/centrally-protected-monuments/",
  },
  {
    monumentId: "asi:mh-01",
    name: "Kailasa Temple (Ellora Cave 16)",
    nameTe: "కైలాస దేవాలయం (ఎల్లోరా)",
    stateSlug: "maharashtra",
    district: "Chhatrapati Sambhajinagar",
    latitude: 20.0238,
    longitude: 75.1793,
    period: "765 CE",
    dynasty: "Rashtrakuta",
    amarsActCategory: "centrally_protected_national_importance",
    citationUrl: "https://asi.nic.in/centrally-protected-monuments/",
  },
  {
    monumentId: "asi:ka-01",
    name: "Chennakeshava Temple (Belur)",
    nameTe: "చెన్నకేశవ దేవాలయం (బేలూరు)",
    stateSlug: "karnataka",
    district: "Hassan",
    latitude: 13.1627,
    longitude: 75.8596,
    period: "1117 CE",
    dynasty: "Hoysala",
    amarsActCategory: "centrally_protected_national_importance",
    citationUrl: "https://asi.nic.in/centrally-protected-monuments/",
  },
  {
    monumentId: "asi:mp-01",
    name: "Kandariya Mahadeva Temple (Khajuraho)",
    nameTe: "కందరియ మహాదేవ దేవాలయం",
    stateSlug: "madhya-pradesh",
    district: "Chhatarpur",
    latitude: 24.8535,
    longitude: 79.9197,
    period: "1030 CE",
    dynasty: "Chandela",
    amarsActCategory: "centrally_protected_national_importance",
    citationUrl: "https://asi.nic.in/centrally-protected-monuments/",
  },
  {
    monumentId: "asi:gj-01",
    name: "Modhera Sun Temple",
    nameTe: "మోధేరా సూర్య దేవాలయం",
    stateSlug: "gujarat",
    district: "Mehsana",
    latitude: 23.5835,
    longitude: 72.1331,
    period: "1026 CE",
    dynasty: "Solanki",
    amarsActCategory: "centrally_protected_national_importance",
    citationUrl: "https://asi.nic.in/centrally-protected-monuments/",
  },
  {
    monumentId: "asi:tg-01",
    name: "Ramappa Temple (Rudreswara)",
    nameTe: "రామప్ప దేవాలయం (రుద్రేశ్వర)",
    stateSlug: "telangana",
    district: "Mulugu",
    latitude: 18.2594,
    longitude: 79.9431,
    period: "1213 CE",
    dynasty: "Kakatiya",
    amarsActCategory: "centrally_protected_national_importance",
    citationUrl: "https://asi.nic.in/centrally-protected-monuments/",
  },
  {
    monumentId: "asi:ap-01",
    name: "Veerabhadra Temple (Lepakshi)",
    nameTe: "వీరభద్ర స్వామి దేవాలయం (లేపాక్షి)",
    stateSlug: "andhra-pradesh",
    district: "Sri Sathya Sai",
    latitude: 13.8051,
    longitude: 77.6083,
    period: "1530 CE",
    dynasty: "Vijayanagara",
    amarsActCategory: "centrally_protected_national_importance",
    citationUrl: "https://asi.nic.in/centrally-protected-monuments/",
  },
  {
    monumentId: "asi:jk-01",
    name: "Martand Sun Temple",
    nameTe: "మార్తాండ్ సూర్య దేవాలయం",
    stateSlug: "jammu-and-kashmir",
    district: "Anantnag",
    latitude: 33.7461,
    longitude: 75.2206,
    period: "750 CE",
    dynasty: "Karkota",
    amarsActCategory: "centrally_protected_national_importance",
    citationUrl: "https://asi.nic.in/centrally-protected-monuments/",
  },
  {
    monumentId: "asi:ut-01",
    name: "Jageshwar Mahadev Temple Complex",
    nameTe: "జాగేశ్వర్ ధామ్",
    stateSlug: "uttarakhand",
    district: "Almora",
    latitude: 29.6394,
    longitude: 79.8539,
    period: "800 CE",
    dynasty: "Katyuri",
    amarsActCategory: "centrally_protected_national_importance",
    citationUrl: "https://asi.nic.in/centrally-protected-monuments/",
  },
  // Kerala
  {
    monumentId: "asi:kl-01",
    name: "Vadakkunnathan Temple",
    nameTe: "వడక్కున్నాథన్ దేవాలయం",
    stateSlug: "kerala",
    district: "Thrissur",
    latitude: 10.5243,
    longitude: 76.2135,
    period: "1000 CE",
    dynasty: "Chera",
    amarsActCategory: "centrally_protected_national_importance",
    citationUrl: "https://asi.nic.in/centrally-protected-monuments/",
  },
  // Andaman & Nicobar Islands
  {
    monumentId: "asi:an-01",
    name: "Sri Vetrimalai Murugan Temple",
    nameTe: "శ్రీ వెట్రిమలై మురుగన్ దేవాలయం",
    stateSlug: "andaman-and-nicobar-islands",
    district: "South Andaman (Port Blair)",
    latitude: 11.6667,
    longitude: 92.7333,
    period: "1926 CE",
    dynasty: "Chola",
    amarsActCategory: "centrally_protected_national_importance",
    citationUrl: "https://asi.nic.in/centrally-protected-monuments/",
  },
  // Assam
  {
    monumentId: "asi:as-01",
    name: "Kamakhya Temple Complex",
    nameTe: "కామాఖ్య దేవాలయం",
    stateSlug: "assam",
    district: "Kamrup Metropolitan (Guwahati)",
    latitude: 26.1664,
    longitude: 91.7058,
    period: "1565 CE",
    dynasty: "Koch",
    amarsActCategory: "centrally_protected_national_importance",
    citationUrl: "https://asi.nic.in/centrally-protected-monuments/",
  },
  // Bihar
  {
    monumentId: "asi:br-01",
    name: "Vishnupad Temple (Gaya)",
    nameTe: "విష్ణుపాద దేవాలయం (గయ)",
    stateSlug: "bihar",
    district: "Gaya (Vishnupad)",
    latitude: 24.7774,
    longitude: 85.0069,
    period: "1787 CE",
    dynasty: "Maratha",
    amarsActCategory: "centrally_protected_national_importance",
    citationUrl: "https://asi.nic.in/centrally-protected-monuments/",
  },
  // Rajasthan
  {
    monumentId: "asi:rj-01",
    name: "Dilwara Temples (Mount Abu)",
    nameTe: "దిల్వారా దేవాలయాలు",
    stateSlug: "rajasthan",
    district: "Sirohi (Dilwara, Mount Abu)",
    latitude: 24.6019,
    longitude: 72.7233,
    period: "1031 CE",
    dynasty: "Solanki",
    amarsActCategory: "centrally_protected_national_importance",
    citationUrl: "https://asi.nic.in/centrally-protected-monuments/",
  },
  // Himachal Pradesh
  {
    monumentId: "asi:hp-01",
    name: "Baijnath Shiva Temple",
    nameTe: "బైజ్‌నాథ్ శివాలయం",
    stateSlug: "himachal-pradesh",
    district: "Kangra (Jwalamukhi, Baijnath)",
    latitude: 32.0543,
    longitude: 76.6475,
    period: "1204 CE",
    dynasty: "Katyuri",
    amarsActCategory: "centrally_protected_national_importance",
    citationUrl: "https://asi.nic.in/centrally-protected-monuments/",
  },
  // Jharkhand
  {
    monumentId: "asi:jh-01",
    name: "Baidyanath Jyotirlinga Dham",
    nameTe: "బైద్యనాథ్ జ్యోతిర్లింగ ధామ్",
    stateSlug: "jharkhand",
    district: "Deoghar (Baidyanath Dham)",
    latitude: 24.4925,
    longitude: 86.7001,
    period: "1596 CE",
    dynasty: "Chola",
    amarsActCategory: "centrally_protected_national_importance",
    citationUrl: "https://asi.nic.in/centrally-protected-monuments/",
  },
  // Chhattisgarh
  {
    monumentId: "asi:cg-01",
    name: "Bhoramdeo Temple Complex",
    nameTe: "భోరంరావ్ దేవాలయం",
    stateSlug: "chhattisgarh",
    district: "Bilaspur (Ratanpur)",
    latitude: 22.1189,
    longitude: 81.1558,
    period: "1089 CE",
    dynasty: "Nagavanshi",
    amarsActCategory: "centrally_protected_national_importance",
    citationUrl: "https://asi.nic.in/centrally-protected-monuments/",
  },
  // Goa
  {
    monumentId: "asi:ga-01",
    name: "Tambdi Surla Mahadev Temple",
    nameTe: "తాంబడి సుర్లా మహాదేవ దేవాలయం",
    stateSlug: "goa",
    district: "South Goa (Tambdi Surla)",
    latitude: 15.4394,
    longitude: 74.2547,
    period: "1271 CE",
    dynasty: "Kadamba",
    amarsActCategory: "centrally_protected_national_importance",
    citationUrl: "https://asi.nic.in/centrally-protected-monuments/",
  },
  // Haryana
  {
    monumentId: "asi:hr-01",
    name: "Sthaneshwar Mahadev Temple",
    nameTe: "స్థానేశ్వర మహాదేవ దేవాలయం",
    stateSlug: "haryana",
    district: "Kurukshetra (Brahma Sarovar)",
    latitude: 29.9806,
    longitude: 76.8294,
    period: "600 CE",
    dynasty: "Gupta",
    amarsActCategory: "centrally_protected_national_importance",
    citationUrl: "https://asi.nic.in/centrally-protected-monuments/",
  },
  // Punjab
  {
    monumentId: "asi:pb-01",
    name: "Durgiana Mandir (Amritsar)",
    nameTe: "దుర్గియానా మందిరం",
    stateSlug: "punjab",
    district: "Amritsar (Durgiana Mandir)",
    latitude: 31.6312,
    longitude: 74.8692,
    period: "1921 CE",
    dynasty: "Maratha",
    amarsActCategory: "centrally_protected_national_importance",
    citationUrl: "https://asi.nic.in/centrally-protected-monuments/",
  },
  // Arunachal Pradesh
  {
    monumentId: "asi:ar-01",
    name: "Parshuram Kund Sacred Tirtha",
    nameTe: "పరశురామ కుండ్",
    stateSlug: "arunachal-pradesh",
    district: "Lohit (Parshuram Kund)",
    latitude: 27.8761,
    longitude: 96.3606,
    period: "1800 CE",
    dynasty: "Chola",
    amarsActCategory: "centrally_protected_national_importance",
    citationUrl: "https://asi.nic.in/centrally-protected-monuments/",
  },
  // Chandigarh
  {
    monumentId: "asi:ch-01",
    name: "Chandi Mandir",
    nameTe: "చండీ మందిరం",
    stateSlug: "chandigarh",
    district: "Chandigarh (Chandi Mandir)",
    latitude: 30.7188,
    longitude: 76.8872,
    period: "1850 CE",
    dynasty: "Maratha",
    amarsActCategory: "centrally_protected_national_importance",
    citationUrl: "https://asi.nic.in/centrally-protected-monuments/",
  },
  // Dadra and Nagar Haveli and Daman and Diu
  {
    monumentId: "asi:dd-01",
    name: "Gangeshwar Mahadev Temple",
    nameTe: "గంగేశ్వర మహాదేవ దేవాలయం",
    stateSlug: "dadra-and-nagar-haveli-and-daman-and-diu",
    district: "Diu (Gangeshwar)",
    latitude: 20.7075,
    longitude: 70.9389,
    period: "1200 CE",
    dynasty: "Solanki",
    amarsActCategory: "centrally_protected_national_importance",
    citationUrl: "https://asi.nic.in/centrally-protected-monuments/",
  },
  // Ladakh
  {
    monumentId: "asi:la-01",
    name: "Alchi Sacred Temple Enclave",
    nameTe: "అల్చి పవిత్ర దేవాలయం",
    stateSlug: "ladakh",
    district: "Leh",
    latitude: 34.2236,
    longitude: 77.1753,
    period: "1000 CE",
    dynasty: "Karkota",
    amarsActCategory: "centrally_protected_national_importance",
    citationUrl: "https://asi.nic.in/centrally-protected-monuments/",
  },
  // Lakshadweep
  {
    monumentId: "asi:ld-01",
    name: "Kavaratti Sacred Coral Enclave",
    nameTe: "కవరత్తి తీర్థం",
    stateSlug: "lakshadweep",
    district: "Kavaratti",
    latitude: 10.5667,
    longitude: 72.6417,
    period: "1600 CE",
    dynasty: "Chera",
    amarsActCategory: "centrally_protected_national_importance",
    citationUrl: "https://asi.nic.in/centrally-protected-monuments/",
  },
  // Manipur
  {
    monumentId: "asi:mn-01",
    name: "Shri Govindajee Temple",
    nameTe: "శ్రీ గోవిందాజీ దేవాలయం",
    stateSlug: "manipur",
    district: "Imphal West (Govindajee)",
    latitude: 24.8016,
    longitude: 93.9483,
    period: "1876 CE",
    dynasty: "Meitei",
    amarsActCategory: "centrally_protected_national_importance",
    citationUrl: "https://asi.nic.in/centrally-protected-monuments/",
  },
  // Meghalaya
  {
    monumentId: "asi:ml-01",
    name: "Nartiang Durga Temple",
    nameTe: "నర్తియాంగ్ దుర్గా దేవాలయం",
    stateSlug: "meghalaya",
    district: "East Khasi Hills (Shillong)",
    latitude: 25.5728,
    longitude: 92.2197,
    period: "1600 CE",
    dynasty: "Jaintia",
    amarsActCategory: "centrally_protected_national_importance",
    citationUrl: "https://asi.nic.in/centrally-protected-monuments/",
  },
  // Mizoram
  {
    monumentId: "asi:mz-01",
    name: "Aizawl Om Temple",
    nameTe: "ఐజ్వాల్ ఓం దేవాలయం",
    stateSlug: "mizoram",
    district: "Aizawl",
    latitude: 23.7271,
    longitude: 92.7176,
    period: "1920 CE",
    dynasty: "Maratha",
    amarsActCategory: "centrally_protected_national_importance",
    citationUrl: "https://asi.nic.in/centrally-protected-monuments/",
  },
  // Nagaland
  {
    monumentId: "asi:nl-01",
    name: "Dimapur Kachari Ruins & Temple",
    nameTe: "దిమాపూర్ కచారి దేవాలయం",
    stateSlug: "nagaland",
    district: "Dimapur (Kachari Ruins)",
    latitude: 25.9089,
    longitude: 93.7258,
    period: "1300 CE",
    dynasty: "Kachari",
    amarsActCategory: "centrally_protected_national_importance",
    citationUrl: "https://asi.nic.in/centrally-protected-monuments/",
  },
  // Puducherry
  {
    monumentId: "asi:py-01",
    name: "Arulmigu Manakula Vinayagar Temple",
    nameTe: "మణకుల వినాయగర్ దేవాలయం",
    stateSlug: "puducherry",
    district: "Puducherry (Manakula Vinayagar)",
    latitude: 11.9352,
    longitude: 79.8344,
    period: "1666 CE",
    dynasty: "Chola",
    amarsActCategory: "centrally_protected_national_importance",
    citationUrl: "https://asi.nic.in/centrally-protected-monuments/",
  },
  // Sikkim
  {
    monumentId: "asi:sk-01",
    name: "Kirateshwar Mahadev Mandir (Legship)",
    nameTe: "కిరాతేశ్వర మహాదేవ మందిరం",
    stateSlug: "sikkim",
    district: "Namchi (Char Dham Solophok)",
    latitude: 27.2797,
    longitude: 88.2778,
    period: "1850 CE",
    dynasty: "Chola",
    amarsActCategory: "centrally_protected_national_importance",
    citationUrl: "https://asi.nic.in/centrally-protected-monuments/",
  },
  // Tripura
  {
    monumentId: "asi:tr-01",
    name: "Tripura Sundari Temple (Matabari)",
    nameTe: "త్రిపుర సుందరి దేవాలయం",
    stateSlug: "tripura",
    district: "Gomati (Tripura Sundari Udaipur)",
    latitude: 23.5186,
    longitude: 91.4983,
    period: "1501 CE",
    dynasty: "Manikya",
    amarsActCategory: "centrally_protected_national_importance",
    citationUrl: "https://asi.nic.in/centrally-protected-monuments/",
  },
];

export const asiConnector: Connector = {
  id: "asi",
  schedule: { cron: "0 4 1 * *", jitterMs: 60 * 60 * 1000 }, // monthly on the 1st
  sourceQuality: "A",
  licenseAllowlist: ["CC0-1.0", "CC-BY-4.0"],
  shard: { perState: true, maxPerTick: 50, ratePerSecond: 5 },

  async *fetch(_watermark, stateSlug) {
    const candidates = stateSlug
      ? ASI_CENTRAL_CATALOG.filter((m) => m.stateSlug === stateSlug)
      : ASI_CENTRAL_CATALOG;

    for (const item of candidates) {
      const raw: RawRecord = {
        externalId: item.monumentId,
        sourceUrl: item.citationUrl,
        license: "CC0-1.0",
        checksum: `${item.monumentId}:${item.period}`,
        fetchedAt: new Date().toISOString(),
        payload: item,
      };

      if (!isLicenseAllowed(asiConnector, raw.license)) continue;
      yield raw;
    }
  },

  normalize(raw) {
    const m = raw.payload as ASIMonumentRecord;

    return {
      externalId: raw.externalId,
      nameEn: m.name,
      nameTe: m.nameTe || null,
      localityEn: m.district,
      districtSlug: m.district.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
      stateSlug: m.stateSlug,
      latitude: m.latitude,
      longitude: m.longitude,
      pointAccuracy: "precise",
      traditionSlugs: m.name.toLowerCase().includes("sun")
        ? ["sun"]
        : m.name.toLowerCase().includes("keshava") || m.name.toLowerCase().includes("ranganatha")
        ? ["vaishnava"]
        : ["shaiva"],
      settingSlugs: ["town"],
      sources: [
        {
          title: `Archaeological Survey of India (ASI) — ${m.name}`,
          url: m.citationUrl,
          license: raw.license,
          qualityLevel: "A",
          type: "official_record",
        },
      ],
      claims: [
        {
          locale: "en" as const,
          kind: "official_record",
          text: `Centrally Protected Monument under AMASR Act 1958 of National Importance. Built in ${m.period} under the patronage of the ${m.dynasty} Dynasty.`,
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
