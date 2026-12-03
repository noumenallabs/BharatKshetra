import { getDb, SEED, sql, createUuidV7 } from "../index";
import { v5 as uuidv5 } from "uuid";

const SEED_NS = "6ba7b810-9dad-11d1-80b4-00c04fd430c8";
function deterministicUuid(name: string): string {
  return uuidv5(name, SEED_NS);
}

export interface NationalDistrictSeed {
  stateSlug: string;
  slug: string;
  code: string;
  nameEn: string;
  nameTe?: string;
  lat: number;
  lng: number;
}

export const NATIONAL_DISTRICTS: NationalDistrictSeed[] = [
  // Tamil Nadu
  { stateSlug: "tamil-nadu", slug: "thanjavur", code: "TN-TJ", nameEn: "Thanjavur", nameTe: "తంజావూరు", lat: 10.787, lng: 79.1378 },
  { stateSlug: "tamil-nadu", slug: "madurai", code: "TN-MDU", nameEn: "Madurai", nameTe: "మదురై", lat: 9.9252, lng: 78.1198 },
  { stateSlug: "tamil-nadu", slug: "kanchipuram", code: "TN-KC", nameEn: "Kanchipuram", nameTe: "కాంచీపురం", lat: 12.8342, lng: 79.7036 },
  { stateSlug: "tamil-nadu", slug: "tiruchirappalli", code: "TN-TC", nameEn: "Tiruchirappalli", nameTe: "తిరుచిరాపల్లి", lat: 10.7905, lng: 78.7047 },
  { stateSlug: "tamil-nadu", slug: "coimbatore", code: "TN-CBE", nameEn: "Coimbatore", nameTe: "కోయంబత్తూరు", lat: 11.0168, lng: 76.9558 },
  { stateSlug: "tamil-nadu", slug: "ramanathapuram", code: "TN-RA", nameEn: "Ramanathapuram", nameTe: "రామనాథపురం", lat: 9.3639, lng: 78.8395 },

  // Karnataka
  { stateSlug: "karnataka", slug: "hassan", code: "KA-HS", nameEn: "Hassan", nameTe: "హాసన్", lat: 13.0072, lng: 76.0962 },
  { stateSlug: "karnataka", slug: "mysuru", code: "KA-MY", nameEn: "Mysuru", nameTe: "మైసూరు", lat: 12.2958, lng: 76.6394 },
  { stateSlug: "karnataka", slug: "bengaluru-urban", code: "KA-BN", nameEn: "Bengaluru Urban", nameTe: "బెంగళూరు అర్బన్", lat: 12.9716, lng: 77.5946 },
  { stateSlug: "karnataka", slug: "ballari", code: "KA-BL", nameEn: "Ballari (Hampi)", nameTe: "బళ్లారి (హంపి)", lat: 15.1394, lng: 76.9214 },
  { stateSlug: "karnataka", slug: "udupi", code: "KA-UD", nameEn: "Udupi", nameTe: "ఉడుపి", lat: 13.3409, lng: 74.7421 },
  { stateSlug: "karnataka", slug: "uttara-kannada", code: "KA-UK", nameEn: "Uttara Kannada (Gokarna)", nameTe: "ఉత్తర కన్నడ", lat: 14.7937, lng: 74.6869 },

  // Kerala
  { stateSlug: "kerala", slug: "thiruvananthapuram", code: "KL-TV", nameEn: "Thiruvananthapuram", nameTe: "తిరువనంతపురం", lat: 8.5241, lng: 76.9366 },
  { stateSlug: "kerala", slug: "thrissur", code: "KL-TS", nameEn: "Thrissur", nameTe: "త్రిస్సూర్", lat: 10.5276, lng: 76.2144 },
  { stateSlug: "kerala", slug: "pathanamthitta", code: "KL-PT", nameEn: "Pathanamthitta (Sabarimala)", nameTe: "పతనంతిట్ట", lat: 9.2648, lng: 76.787 },

  // Maharashtra
  { stateSlug: "maharashtra", slug: "chhatrapati-sambhajinagar", code: "MH-CS", nameEn: "Chhatrapati Sambhajinagar (Ellora)", nameTe: "ఛత్రపతి సంభాజీనగర్", lat: 19.8762, lng: 75.3433 },
  { stateSlug: "maharashtra", slug: "pune", code: "MH-PU", nameEn: "Pune", nameTe: "పూణే", lat: 18.5204, lng: 73.8567 },
  { stateSlug: "maharashtra", slug: "nashik", code: "MH-NS", nameEn: "Nashik (Trimbak)", nameTe: "నాసిక్", lat: 19.9975, lng: 73.7898 },
  { stateSlug: "maharashtra", slug: "solapur", code: "MH-SO", nameEn: "Solapur (Pandharpur)", nameTe: "షోలాపూర్ (పండరీపురం)", lat: 17.6599, lng: 75.9064 },

  // Gujarat
  { stateSlug: "gujarat", slug: "mehsana", code: "GJ-MA", nameEn: "Mehsana (Modhera)", nameTe: "మెహసానా", lat: 23.588, lng: 72.3693 },
  { stateSlug: "gujarat", slug: "gir-somnath", code: "GJ-GS", nameEn: "Gir Somnath", nameTe: "గిర్ సోమనాథ్", lat: 20.9042, lng: 70.4074 },
  { stateSlug: "gujarat", slug: "devbhumi-dwarka", code: "GJ-DD", nameEn: "Devbhumi Dwarka", nameTe: "దేవభూమి ద్వారక", lat: 22.2442, lng: 68.9685 },

  // Odisha
  { stateSlug: "odisha", slug: "puri", code: "OR-PU", nameEn: "Puri (Konark)", nameTe: "పూరీ", lat: 19.8135, lng: 85.8312 },
  { stateSlug: "odisha", slug: "khordha", code: "OR-KH", nameEn: "Khordha (Bhubaneswar)", nameTe: "ఖోర్ధా", lat: 20.2961, lng: 85.8245 },

  // Uttar Pradesh
  { stateSlug: "uttar-pradesh", slug: "varanasi", code: "UP-VA", nameEn: "Varanasi (Kashi)", nameTe: "వారణాసి (కాశీ)", lat: 25.3176, lng: 82.9739 },
  { stateSlug: "uttar-pradesh", slug: "ayodhya", code: "UP-AY", nameEn: "Ayodhya", nameTe: "అయోధ్య", lat: 26.7922, lng: 82.1998 },
  { stateSlug: "uttar-pradesh", slug: "mathura", code: "UP-MT", nameEn: "Mathura (Vrindavan)", nameTe: "మధుర", lat: 27.4924, lng: 77.6737 },
  { stateSlug: "uttar-pradesh", slug: "prayagraj", code: "UP-PR", nameEn: "Prayagraj", nameTe: "ప్రయాగ్‌రాజ్", lat: 25.4358, lng: 81.8463 },

  // Uttarakhand
  { stateSlug: "uttarakhand", slug: "rudraprayag", code: "UK-RP", nameEn: "Rudraprayag (Kedarnath)", nameTe: "రుద్రప్రయాగ్", lat: 30.2844, lng: 78.9811 },
  { stateSlug: "uttarakhand", slug: "chamoli", code: "UK-CM", nameEn: "Chamoli (Badrinath)", nameTe: "చమోలి", lat: 30.4243, lng: 79.3308 },
  { stateSlug: "uttarakhand", slug: "almora", code: "UK-AL", nameEn: "Almora (Jageshwar)", nameTe: "అల్మోరా", lat: 29.5971, lng: 79.6591 },
  { stateSlug: "uttarakhand", slug: "haridwar", code: "UK-HW", nameEn: "Haridwar", nameTe: "హరిద్వార్", lat: 29.9457, lng: 78.1642 },

  // West Bengal
  { stateSlug: "west-bengal", slug: "howrah", code: "WB-HW", nameEn: "Howrah (Belur Math)", nameTe: "హౌరా", lat: 22.5958, lng: 88.2636 },
  { stateSlug: "west-bengal", slug: "kolkata", code: "WB-KL", nameEn: "Kolkata (Kalighat)", nameTe: "కోల్‌కతా", lat: 22.5726, lng: 88.3639 },

  // Telangana
  { stateSlug: "telangana", slug: "mulugu", code: "TG-ML", nameEn: "Mulugu (Ramappa)", nameTe: "ములుగు", lat: 18.1913, lng: 79.9414 },
  { stateSlug: "telangana", slug: "hyderabad", code: "TG-HY", nameEn: "Hyderabad", nameTe: "హైదరాబాద్", lat: 17.385, lng: 78.4867 },
  { stateSlug: "telangana", slug: "yadadri-bhuvanagiri", code: "TG-YD", nameEn: "Yadadri Bhuvanagiri", nameTe: "యాదాద్రి భువనగిరి", lat: 17.5103, lng: 78.9482 },

  // Delhi
  { stateSlug: "delhi", slug: "east-delhi", code: "DL-ED", nameEn: "East Delhi (Akshardham)", nameTe: "తూర్పు ఢిల్లీ", lat: 28.6276, lng: 77.2784 },
  { stateSlug: "delhi", slug: "new-delhi", code: "DL-ND", nameEn: "New Delhi", nameTe: "న్యూఢిల్లీ", lat: 28.6139, lng: 77.209 },

  // Madhya Pradesh
  { stateSlug: "madhya-pradesh", slug: "chhatarpur", code: "MP-CH", nameEn: "Chhatarpur (Khajuraho)", nameTe: "ఛతర్‌పూర్", lat: 24.9164, lng: 79.5811 },
  { stateSlug: "madhya-pradesh", slug: "ujjain", code: "MP-UJ", nameEn: "Ujjain (Mahakaleshwar)", nameTe: "ఉజ్జయిని", lat: 23.1765, lng: 75.7885 },

  // Jammu & Kashmir
  { stateSlug: "jammu-and-kashmir", slug: "anantnag", code: "JK-AN", nameEn: "Anantnag (Martand)", nameTe: "అనంత్‌నాగ్", lat: 33.7311, lng: 75.1522 },
  { stateSlug: "jammu-and-kashmir", slug: "srinagar", code: "JK-SR", nameEn: "Srinagar (Shankaracharya)", nameTe: "శ్రీనగర్", lat: 34.0837, lng: 74.7973 },
  { stateSlug: "jammu-and-kashmir", slug: "reasi", code: "JK-RS", nameEn: "Reasi (Vaishno Devi)", nameTe: "రియాసి", lat: 33.0818, lng: 74.8322 },

  // Andaman & Nicobar Islands
  { stateSlug: "andaman-and-nicobar-islands", slug: "south-andaman", code: "AN-SA", nameEn: "South Andaman (Port Blair)", nameTe: "దక్షిణ అండమాన్", lat: 11.6234, lng: 92.7265 },
  { stateSlug: "andaman-and-nicobar-islands", slug: "north-and-middle-andaman", code: "AN-NM", nameEn: "North & Middle Andaman", nameTe: "ఉత్తర & మధ్య అండమాన్", lat: 12.9238, lng: 92.9276 },
  { stateSlug: "andaman-and-nicobar-islands", slug: "nicobar", code: "AN-NI", nameEn: "Nicobar", nameTe: "నికోబార్", lat: 9.155, lng: 92.756 },

  // Arunachal Pradesh
  { stateSlug: "arunachal-pradesh", slug: "lohit", code: "AR-LH", nameEn: "Lohit (Parshuram Kund)", nameTe: "లోహిత్", lat: 27.9142, lng: 96.1685 },
  { stateSlug: "arunachal-pradesh", slug: "west-kameng", code: "AR-WK", nameEn: "West Kameng", nameTe: "పశ్చిమ కామెంగ్", lat: 27.2645, lng: 92.4159 },
  { stateSlug: "arunachal-pradesh", slug: "tawang", code: "AR-TW", nameEn: "Tawang", nameTe: "తవాంగ్", lat: 27.5861, lng: 91.8594 },

  // Assam
  { stateSlug: "assam", slug: "kamrup-metropolitan", code: "AS-KM", nameEn: "Kamrup Metropolitan (Guwahati)", nameTe: "కామరూప్ మెట్రోపాలిటన్", lat: 26.1445, lng: 91.7362 },
  { stateSlug: "assam", slug: "sivasagar", code: "AS-SV", nameEn: "Sivasagar (Shiva Doul)", nameTe: "శివసాగర్", lat: 26.9826, lng: 94.6425 },
  { stateSlug: "assam", slug: "majuli", code: "AS-MJ", nameEn: "Majuli", nameTe: "మజులి", lat: 26.9536, lng: 94.2185 },

  // Bihar
  { stateSlug: "bihar", slug: "gaya", code: "BR-GA", nameEn: "Gaya (Vishnupad)", nameTe: "గయ", lat: 24.7914, lng: 85.0002 },
  { stateSlug: "bihar", slug: "patna", code: "BR-PT", nameEn: "Patna (Patan Devi)", nameTe: "పాట్నా", lat: 25.5941, lng: 85.1376 },
  { stateSlug: "bihar", slug: "nalanda", code: "BR-NL", nameEn: "Nalanda (Rajgir)", nameTe: "నలంద", lat: 25.1979, lng: 85.5262 },

  // Chandigarh
  { stateSlug: "chandigarh", slug: "chandigarh", code: "CH-CH", nameEn: "Chandigarh (Chandi Mandir)", nameTe: "చండీగఢ్", lat: 30.7333, lng: 76.7794 },

  // Chhattisgarh
  { stateSlug: "chhattisgarh", slug: "dantewada", code: "CG-DW", nameEn: "Dantewada (Danteshwari)", nameTe: "దంతేవాడ", lat: 18.8951, lng: 81.3504 },
  { stateSlug: "chhattisgarh", slug: "raipur", code: "CG-RP", nameEn: "Raipur (Champaranya)", nameTe: "రాయ్‌పూర్", lat: 21.2514, lng: 81.6296 },
  { stateSlug: "chhattisgarh", slug: "bilaspur", code: "CG-BL", nameEn: "Bilaspur (Ratanpur)", nameTe: "బిలాస్‌పూర్", lat: 22.0797, lng: 82.1409 },

  // Dadra and Nagar Haveli and Daman and Diu
  { stateSlug: "dadra-and-nagar-haveli-and-daman-and-diu", slug: "daman", code: "DD-DA", nameEn: "Daman (Somnath Temple)", nameTe: "దమన్", lat: 20.3974, lng: 72.8328 },
  { stateSlug: "dadra-and-nagar-haveli-and-daman-and-diu", slug: "diu", code: "DD-DI", nameEn: "Diu (Gangeshwar)", nameTe: "దియు", lat: 20.7144, lng: 70.9874 },
  { stateSlug: "dadra-and-nagar-haveli-and-daman-and-diu", slug: "dadra-and-nagar-haveli", code: "DD-DN", nameEn: "Dadra & Nagar Haveli (Silvassa)", nameTe: "దాద్రా & నగర్ హవేలి", lat: 20.2763, lng: 73.0083 },

  // Goa
  { stateSlug: "goa", slug: "north-goa", code: "GA-NG", nameEn: "North Goa (Mangueshi)", nameTe: "ఉత్తర గోవా", lat: 15.4909, lng: 73.8278 },
  { stateSlug: "goa", slug: "south-goa", code: "GA-SG", nameEn: "South Goa (Tambdi Surla)", nameTe: "దక్షిణ గోవా", lat: 15.2736, lng: 74.0543 },

  // Haryana
  { stateSlug: "haryana", slug: "kurukshetra", code: "HR-KU", nameEn: "Kurukshetra (Brahma Sarovar)", nameTe: "కురుక్షేత్ర", lat: 29.9695, lng: 76.8783 },
  { stateSlug: "haryana", slug: "panchkula", code: "HR-PK", nameEn: "Panchkula (Mansadevi)", nameTe: "పంచకుల", lat: 30.6942, lng: 76.8606 },
  { stateSlug: "haryana", slug: "gurugram", code: "HR-GG", nameEn: "Gurugram (Sheetla Mata)", nameTe: "గురుగ్రామ్", lat: 28.4595, lng: 77.0266 },

  // Himachal Pradesh
  { stateSlug: "himachal-pradesh", slug: "kangra", code: "HP-KA", nameEn: "Kangra (Jwalamukhi, Baijnath)", nameTe: "కాంగ్రా", lat: 32.0998, lng: 76.2691 },
  { stateSlug: "himachal-pradesh", slug: "kullu", code: "HP-KU", nameEn: "Kullu (Bijli Mahadev)", nameTe: "కులు", lat: 31.9579, lng: 77.1095 },
  { stateSlug: "himachal-pradesh", slug: "mandi", code: "HP-MA", nameEn: "Mandi (Chhoti Kashi)", nameTe: "మండి", lat: 31.7087, lng: 76.932 },
  { stateSlug: "himachal-pradesh", slug: "shimla", code: "HP-SH", nameEn: "Shimla (Jakhoo)", nameTe: "సిమ్లా", lat: 31.1048, lng: 77.1734 },

  // Jharkhand
  { stateSlug: "jharkhand", slug: "deoghar", code: "JH-DE", nameEn: "Deoghar (Baidyanath Dham)", nameTe: "దేవఘర్", lat: 24.4826, lng: 86.7001 },
  { stateSlug: "jharkhand", slug: "ranchi", code: "JH-RN", nameEn: "Ranchi (Pahari Mandir)", nameTe: "రాంచీ", lat: 23.3441, lng: 85.3096 },
  { stateSlug: "jharkhand", slug: "dumka", code: "JH-DU", nameEn: "Dumka (Basukinath)", nameTe: "దుమ్కా", lat: 24.2687, lng: 87.2486 },

  // Ladakh
  { stateSlug: "ladakh", slug: "leh", code: "LA-LE", nameEn: "Leh", nameTe: "లేహ్", lat: 34.1526, lng: 77.5771 },
  { stateSlug: "ladakh", slug: "kargil", code: "LA-KR", nameEn: "Kargil", nameTe: "కార్గిల్", lat: 34.5539, lng: 76.1349 },

  // Lakshadweep
  { stateSlug: "lakshadweep", slug: "kavaratti", code: "LD-KV", nameEn: "Kavaratti", nameTe: "కవరత్తి", lat: 10.5667, lng: 72.6417 },

  // Manipur
  { stateSlug: "manipur", slug: "imphal-west", code: "MN-IW", nameEn: "Imphal West (Govindajee)", nameTe: "ఇంఫాల్ పశ్చిమ", lat: 24.817, lng: 93.9368 },
  { stateSlug: "manipur", slug: "bishnupur", code: "MN-BI", nameEn: "Bishnupur (Vishnu Temple)", nameTe: "బిష్ణుపూర్", lat: 24.6324, lng: 93.7644 },

  // Meghalaya
  { stateSlug: "meghalaya", slug: "east-khasi-hills", code: "ML-EK", nameEn: "East Khasi Hills (Shillong)", nameTe: "తూర్పు ఖాసీ హిల్స్", lat: 25.5788, lng: 91.8933 },
  { stateSlug: "meghalaya", slug: "south-west-garo-hills", code: "ML-SW", nameEn: "South West Garo Hills", nameTe: "నైరుతి గారో హిల్స్", lat: 25.4833, lng: 89.9667 },

  // Mizoram
  { stateSlug: "mizoram", slug: "aizawl", code: "MZ-AZ", nameEn: "Aizawl", nameTe: "ఐజ్వాల్", lat: 23.7271, lng: 92.7176 },

  // Nagaland
  { stateSlug: "nagaland", slug: "dimapur", code: "NL-DI", nameEn: "Dimapur (Kachari Ruins)", nameTe: "దిమాపూర్", lat: 25.9094, lng: 93.7266 },
  { stateSlug: "nagaland", slug: "kohima", code: "NL-KO", nameEn: "Kohima", nameTe: "కోహిమా", lat: 25.6751, lng: 94.1086 },

  // Puducherry
  { stateSlug: "puducherry", slug: "puducherry", code: "PY-PO", nameEn: "Puducherry (Manakula Vinayagar)", nameTe: "పుదుచ్చేరి", lat: 11.9416, lng: 79.8083 },
  { stateSlug: "puducherry", slug: "karaikal", code: "PY-KA", nameEn: "Karaikal (Ammaiyar)", nameTe: "కారైకల్", lat: 10.9254, lng: 79.838 },

  // Punjab
  { stateSlug: "punjab", slug: "amritsar", code: "PB-AM", nameEn: "Amritsar (Durgiana Mandir)", nameTe: "అమృతసర్", lat: 31.634, lng: 74.8723 },
  { stateSlug: "punjab", slug: "patiala", code: "PB-PA", nameEn: "Patiala (Kali Devi)", nameTe: "పాటియాల", lat: 30.3398, lng: 76.3869 },
  { stateSlug: "punjab", slug: "jalandhar", code: "PB-JA", nameEn: "Jalandhar (Devi Talab)", nameTe: "జలంధర్", lat: 31.326, lng: 75.5762 },

  // Rajasthan
  { stateSlug: "rajasthan", slug: "ajmer", code: "RJ-AJ", nameEn: "Ajmer (Pushkar Brahma Mandir)", nameTe: "అజ్మీర్", lat: 26.4499, lng: 74.6399 },
  { stateSlug: "rajasthan", slug: "udaipur", code: "RJ-UD", nameEn: "Udaipur (Eklingji, Nathdwara)", nameTe: "ఉదయపూర్", lat: 24.5854, lng: 73.7125 },
  { stateSlug: "rajasthan", slug: "jaipur", code: "RJ-JP", nameEn: "Jaipur (Govind Dev Ji)", nameTe: "జైపూర్", lat: 26.9124, lng: 75.7873 },
  { stateSlug: "rajasthan", slug: "sirohi", code: "RJ-SR", nameEn: "Sirohi (Dilwara, Mount Abu)", nameTe: "సిరోహి", lat: 24.8826, lng: 72.8589 },
  { stateSlug: "rajasthan", slug: "chittorgarh", code: "RJ-CT", nameEn: "Chittorgarh (Meera Temple)", nameTe: "చిత్తౌర్‌గఢ్", lat: 24.8887, lng: 74.6269 },

  // Sikkim
  { stateSlug: "sikkim", slug: "namchi", code: "SK-NA", nameEn: "Namchi (Char Dham Solophok)", nameTe: "నామ్చి", lat: 27.1667, lng: 88.35 },
  { stateSlug: "sikkim", slug: "gangtok", code: "SK-GA", nameEn: "Gangtok", nameTe: "గ్యాంగ్‌టక్", lat: 27.3389, lng: 88.6065 },

  // Tripura
  { stateSlug: "tripura", slug: "gomati", code: "TR-GM", nameEn: "Gomati (Tripura Sundari Udaipur)", nameTe: "గోమతి", lat: 23.5337, lng: 91.4883 },
  { stateSlug: "tripura", slug: "west-tripura", code: "TR-WT", nameEn: "West Tripura (Agartala)", nameTe: "పశ్చిమ త్రిపుర", lat: 23.8315, lng: 91.2868 },
];

export async function seedPanIndiaDistricts() {
  const db = getDb();
  console.log("Seeding Pan-India National Districts across Bharat...");

  // Ensure all states are active
  await db.updateTable("states").set({ status: "active" }).execute();

  const stateRows = await db.selectFrom("states").select(["id", "slug"]).execute();
  const stateIdBySlug = new Map<string, string>();
  for (const s of stateRows) {
    stateIdBySlug.set(s.slug, s.id);
  }

  for (let i = 0; i < NATIONAL_DISTRICTS.length; i++) {
    const d = NATIONAL_DISTRICTS[i];
    const stateId = stateIdBySlug.get(d.stateSlug);
    if (!stateId) {
      console.warn(`State slug '${d.stateSlug}' not found in states table`);
      continue;
    }

    const districtId = deterministicUuid(`district:${d.stateSlug}:${d.slug}`);
    const bvId = deterministicUuid(`bv:district:${d.stateSlug}:${d.slug}`);

    // Create boundary version for national district
    await db
      .insertInto("boundary_versions")
      .values({
        id: bvId,
        entity_type: "district",
        entity_id: districtId,
        source: "national-sacred-register",
        license: "internal-draft",
        effective_date: "2026-08-01",
        checksum: "pan-india-" + bvId.slice(-6),
        simplification_level: 0,
      } as any)
      .onConflict((oc: any) => oc.column("id").doNothing())
      .execute();

    // Insert district
    await db
      .insertInto("districts")
      .values({
        id: districtId,
        state_id: stateId,
        code: d.code,
        slug: d.slug,
        name_en: d.nameEn,
        name_en_status: "verified",
        name_te: d.nameTe || null,
        name_te_status: d.nameTe ? "verified" : "draft",
        boundary_version_id: bvId,
        centroid_lat: d.lat,
        centroid_lng: d.lng,
        display_order: i,
        status: "active",
      } as any)
      .onConflict((oc: any) =>
        oc.columns(["state_id", "slug"]).doUpdateSet({
          status: "active",
          centroid_lat: d.lat,
          centroid_lng: d.lng,
          name_en: d.nameEn,
          name_te: d.nameTe || null,
        })
      )
      .execute();
  }

  console.log(`Successfully seeded ${NATIONAL_DISTRICTS.length} national districts across 12 states.`);
}

export async function publishNationalSanctuaries() {
  const db = getDb();
  console.log("Publishing canonical National ASI & Contemporary Kshetras...");

  const { handleImportProcess } = await import("../../ingest/jobs/import-process");

  // Ingest ASI centrally protected monuments
  await handleImportProcess({
    connector: "asi",
    traceId: "national-seed-asi",
  });

  // Ingest Contemporary landmarks
  await handleImportProcess({
    connector: "contemporary-trusts",
    traceId: "national-seed-contemporary",
  });

  // Publish all newly admitted draft temples from ASI and Contemporary Trusts
  const publishedRes = await db
    .updateTable("temples")
    .set({
      status: "published",
      published_at: new Date().toISOString() as any,
      last_reviewed_at: new Date().toISOString() as any,
    })
    .where("status", "=", "draft")
    .executeTakeFirst();

  console.log(`Published ${publishedRes.numUpdatedRows} national monuments and landmarks.`);
}

async function main() {
  await seedPanIndiaDistricts();
  await publishNationalSanctuaries();
  process.exit(0);
}

if (require.main === module) {
  main().catch((e) => {
    console.error(e);
    process.exit(1);
  });
}
