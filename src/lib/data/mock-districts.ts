export interface DistrictWithCount {
  id: string;
  code: string;
  slug: string;
  nameEn: string;
  nameTe: string | null;
  centroidLat: number;
  centroidLng: number;
  displayOrder: number;
  templeCount: number;
  hasMatch: boolean;
  stateSlug?: string | null;
}

export const MOCK_DISTRICTS: DistrictWithCount[] = [
  { id: "srk", code: "SRK", slug: "srikakulam", nameEn: "Srikakulam", nameTe: "శ్రీకాకుళం", centroidLat: 18.2969, centroidLng: 83.8967, displayOrder: 0, templeCount: 1, hasMatch: true },
  { id: "vzm", code: "VZM", slug: "vizianagaram", nameEn: "Vizianagaram", nameTe: "విజయనగరం", centroidLat: 18.1067, centroidLng: 83.3956, displayOrder: 1, templeCount: 2, hasMatch: true },
  { id: "psp", code: "PSP", slug: "parvathipuram-manyam", nameEn: "Parvathipuram Manyam", nameTe: "పార్వతీపురం మన్యం", centroidLat: 18.7842, centroidLng: 83.4257, displayOrder: 2, templeCount: 0, hasMatch: true },
  { id: "asr", code: "ASR", slug: "alluri-sitarama-raju", nameEn: "Alluri Sitarama Raju", nameTe: "అల్లూరి సీతారామరాజు", centroidLat: 17.7377, centroidLng: 82.0340, displayOrder: 3, templeCount: 0, hasMatch: true },
  { id: "vsk", code: "VSK", slug: "visakhapatnam", nameEn: "Visakhapatnam", nameTe: "విశాఖపట్నం", centroidLat: 17.6868, centroidLng: 83.2185, displayOrder: 4, templeCount: 5, hasMatch: true },
  { id: "akp", code: "AKP", slug: "anakapalli", nameEn: "Anakapalli", nameTe: "అనకాపల్లి", centroidLat: 17.6913, centroidLng: 83.0039, displayOrder: 5, templeCount: 1, hasMatch: true },
  { id: "kkd", code: "KKD", slug: "kakinada", nameEn: "Kakinada", nameTe: "కాకినాడ", centroidLat: 16.9891, centroidLng: 82.2475, displayOrder: 6, templeCount: 3, hasMatch: true },
  { id: "eg", code: "EG", slug: "east-godavari", nameEn: "East Godavari", nameTe: "తూర్పు గోదావరి", centroidLat: 16.8073, centroidLng: 81.8537, displayOrder: 7, templeCount: 2, hasMatch: true },
  { id: "kon", code: "KON", slug: "konaseema", nameEn: "Konaseema", nameTe: "కోనసీమ", centroidLat: 16.5784, centroidLng: 82.0075, displayOrder: 8, templeCount: 3, hasMatch: true },
  { id: "elr", code: "ELR", slug: "eluru", nameEn: "Eluru", nameTe: "ఏలూరు", centroidLat: 16.7107, centroidLng: 81.0952, displayOrder: 9, templeCount: 2, hasMatch: true },
  { id: "wg", code: "WG", slug: "west-godavari", nameEn: "West Godavari", nameTe: "పశ్చిమ గోదావరి", centroidLat: 16.5784, centroidLng: 81.3687, displayOrder: 10, templeCount: 1, hasMatch: true },
  { id: "ntr", code: "NTR", slug: "ntr", nameEn: "NTR", nameTe: "ఎన్టీఆర్", centroidLat: 16.5667, centroidLng: 80.6167, displayOrder: 11, templeCount: 3, hasMatch: true },
  { id: "krs", code: "KRS", slug: "krishna", nameEn: "Krishna", nameTe: "కృష్ణా", centroidLat: 16.1167, centroidLng: 81.0333, displayOrder: 12, templeCount: 2, hasMatch: true },
  { id: "plr", code: "PLR", slug: "palnadu", nameEn: "Palnadu", nameTe: "పల్నాడు", centroidLat: 16.3500, centroidLng: 79.9333, displayOrder: 13, templeCount: 1, hasMatch: true },
  { id: "gnt", code: "GNT", slug: "guntur", nameEn: "Guntur", nameTe: "గుంటూరు", centroidLat: 16.3007, centroidLng: 80.4639, displayOrder: 14, templeCount: 3, hasMatch: true },
  { id: "bpt", code: "BPT", slug: "bapatla", nameEn: "Bapatla", nameTe: "బాపట్ల", centroidLat: 15.9044, centroidLng: 80.4676, displayOrder: 15, templeCount: 1, hasMatch: true },
  { id: "pkm", code: "PKM", slug: "prakasam", nameEn: "Prakasam", nameTe: "ప్రకాశం", centroidLat: 15.5000, centroidLng: 79.5000, displayOrder: 16, templeCount: 2, hasMatch: true },
  { id: "nlr", code: "NLR", slug: "nellore", nameEn: "Nellore", nameTe: "నెల్లూరు", centroidLat: 14.4426, centroidLng: 79.9865, displayOrder: 17, templeCount: 2, hasMatch: true },
  { id: "tpt", code: "TPT", slug: "tirupati", nameEn: "Tirupati", nameTe: "తిరుపతి", centroidLat: 13.6288, centroidLng: 79.4200, displayOrder: 18, templeCount: 10, hasMatch: true },
  { id: "ctr", code: "CTR", slug: "chittoor", nameEn: "Chittoor", nameTe: "చిత్తూరు", centroidLat: 13.2171, centroidLng: 79.0373, displayOrder: 19, templeCount: 4, hasMatch: true },
  { id: "ann", code: "ANN", slug: "annamayya", nameEn: "Annamayya", nameTe: "అన్నమయ్య", centroidLat: 13.9750, centroidLng: 78.7500, displayOrder: 20, templeCount: 2, hasMatch: true },
  { id: "ysr", code: "YSR", slug: "ysr-kadapa", nameEn: "YSR Kadapa", nameTe: "వైఎస్ఆర్ కడప", centroidLat: 14.4674, centroidLng: 78.8242, displayOrder: 21, templeCount: 3, hasMatch: true },
  { id: "ndl", code: "NDL", slug: "nandyal", nameEn: "Nandyal", nameTe: "నంద్యాల", centroidLat: 15.4875, centroidLng: 78.4800, displayOrder: 22, templeCount: 2, hasMatch: true },
  { id: "knl", code: "KNL", slug: "kurnool", nameEn: "Kurnool", nameTe: "కర్నూలు", centroidLat: 15.8222, centroidLng: 78.0350, displayOrder: 23, templeCount: 4, hasMatch: true },
  { id: "atp", code: "ATP", slug: "anantapur", nameEn: "Anantapur", nameTe: "అనంతపురం", centroidLat: 14.6819, centroidLng: 77.6000, displayOrder: 24, templeCount: 3, hasMatch: true },
  { id: "ssn", code: "SSN", slug: "sri-sathya-sai", nameEn: "Sri Sathya Sai", nameTe: "శ్రీ సత్యసాయి", centroidLat: 14.0500, centroidLng: 77.7500, displayOrder: 25, templeCount: 2, hasMatch: true },
];

export function getMockTempleTotal() {
  return MOCK_DISTRICTS.reduce((sum, d) => sum + d.templeCount, 0);
}