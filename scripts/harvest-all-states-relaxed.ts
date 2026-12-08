#!/usr/bin/env tsx
/**
 * Pan-India 36-State Relaxed-Tag Overpass Harvester
 * Queries ~175 tier-1/tier-2/tier-3 urban centers across all 36 Indian states & UTs
 * using relaxed amenity=place_of_worship (excluding non-Hindu religion tags) paired
 * with strict Hindu-temple inclusion & non-Hindu exclusion filters to capture urban
 * temples where religion=hindu was omitted on OpenStreetMap.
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
  "BharatKshetra/1.0 (https://bharatakshetras.org; contact@bharatakshetras.org) pan-india-relaxed";

const LANE_MIRRORS: [string[], string[]] = [
  [
    "https://overpass.kumi.systems/api/interpreter",
    "https://maps.mail.ru/osm/tools/overpass/api/interpreter",
    "https://overpass.openstreetmap.fr/api/interpreter",
  ],
  [
    "https://overpass.openstreetmap.fr/api/interpreter",
    "https://maps.mail.ru/osm/tools/overpass/api/interpreter",
    "https://overpass.kumi.systems/api/interpreter",
  ],
];

const STATE_LANG: Record<string, string> = {
  "andhra-pradesh": "te",
  "telangana": "te",
  "tamil-nadu": "ta",
  "puducherry": "ta",
  "karnataka": "kn",
  "kerala": "ml",
  "lakshadweep": "ml",
  "maharashtra": "mr",
  "goa": "mr",
  "gujarat": "gu",
  "dadra-and-nagar-haveli-and-daman-and-diu": "gu",
  "west-bengal": "bn",
  "tripura": "bn",
  "odisha": "or",
  "punjab": "pa",
  "assam": "as",
  "manipur": "mni",
  "sikkim": "ne",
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
  "meghalaya": "en",
  "arunachal-pradesh": "hi",
  "nagaland": "en",
  "mizoram": "en",
  "andaman-and-nicobar-islands": "hi",
};

const STATE_DISPLAY: Record<string, string> = {
  "andaman-and-nicobar-islands": "Andaman and Nicobar Islands",
  "andhra-pradesh": "Andhra Pradesh",
  "arunachal-pradesh": "Arunachal Pradesh",
  "assam": "Assam",
  "bihar": "Bihar",
  "chandigarh": "Chandigarh",
  "chhattisgarh": "Chhattisgarh",
  "dadra-and-nagar-haveli-and-daman-and-diu": "Dadra and Nagar Haveli and Daman and Diu",
  "delhi": "Delhi",
  "goa": "Goa",
  "gujarat": "Gujarat",
  "haryana": "Haryana",
  "himachal-pradesh": "Himachal Pradesh",
  "jammu-and-kashmir": "Jammu and Kashmir",
  "jharkhand": "Jharkhand",
  "karnataka": "Karnataka",
  "kerala": "Kerala",
  "ladakh": "Ladakh",
  "lakshadweep": "Lakshadweep",
  "madhya-pradesh": "Madhya Pradesh",
  "maharashtra": "Maharashtra",
  "manipur": "Manipur",
  "meghalaya": "Meghalaya",
  "mizoram": "Mizoram",
  "nagaland": "Nagaland",
  "odisha": "Odisha",
  "puducherry": "Puducherry",
  "punjab": "Punjab",
  "rajasthan": "Rajasthan",
  "sikkim": "Sikkim",
  "tamil-nadu": "Tamil Nadu",
  "telangana": "Telangana",
  "tripura": "Tripura",
  "uttar-pradesh": "Uttar Pradesh",
  "uttarakhand": "Uttarakhand",
  "west-bengal": "West Bengal",
};

interface UrbanCenter {
  city: string;
  district_slug: string;
  state_slug: string;
  lat: number;
  lon: number;
  radiusM?: number;
}

const ALL_URBAN_CENTERS: UrbanCenter[] = [
  // Andhra Pradesh (18)
  { city: "Visakhapatnam", district_slug: "visakhapatnam", state_slug: "andhra-pradesh", lat: 17.72, lon: 83.3, radiusM: 15000 },
  { city: "Vijayawada", district_slug: "ntr", state_slug: "andhra-pradesh", lat: 16.5062, lon: 80.648, radiusM: 13000 },
  { city: "Guntur", district_slug: "guntur", state_slug: "andhra-pradesh", lat: 16.3067, lon: 80.4365, radiusM: 12000 },
  { city: "Tirupati", district_slug: "tirupati", state_slug: "andhra-pradesh", lat: 13.6288, lon: 79.4192, radiusM: 13000 },
  { city: "Kakinada", district_slug: "kakinada", state_slug: "andhra-pradesh", lat: 16.9891, lon: 82.2475, radiusM: 11000 },
  { city: "Rajahmundry", district_slug: "east-godavari", state_slug: "andhra-pradesh", lat: 17.0005, lon: 81.804, radiusM: 11000 },
  { city: "Nellore", district_slug: "nellore", state_slug: "andhra-pradesh", lat: 14.4426, lon: 79.9865, radiusM: 11000 },
  { city: "Kurnool", district_slug: "kurnool", state_slug: "andhra-pradesh", lat: 15.8281, lon: 78.0373, radiusM: 11000 },
  { city: "Kadapa", district_slug: "ysr", state_slug: "andhra-pradesh", lat: 14.4673, lon: 78.8242, radiusM: 10000 },
  { city: "Anantapur", district_slug: "anantapur", state_slug: "andhra-pradesh", lat: 14.6819, lon: 77.6006, radiusM: 10000 },
  { city: "Eluru", district_slug: "eluru", state_slug: "andhra-pradesh", lat: 16.7107, lon: 81.0952, radiusM: 10000 },
  { city: "Ongole", district_slug: "prakasam", state_slug: "andhra-pradesh", lat: 15.5057, lon: 80.0499, radiusM: 10000 },
  { city: "Vizianagaram", district_slug: "vizianagaram", state_slug: "andhra-pradesh", lat: 18.1067, lon: 83.3956, radiusM: 10000 },
  { city: "Srikakulam", district_slug: "srikakulam", state_slug: "andhra-pradesh", lat: 18.2949, lon: 83.8938, radiusM: 10000 },
  { city: "Chittoor", district_slug: "chittoor", state_slug: "andhra-pradesh", lat: 13.2172, lon: 79.1003, radiusM: 10000 },
  { city: "Tenali", district_slug: "guntur", state_slug: "andhra-pradesh", lat: 16.2428, lon: 80.64, radiusM: 9000 },
  { city: "Machilipatnam", district_slug: "krishna", state_slug: "andhra-pradesh", lat: 16.1875, lon: 81.1389, radiusM: 9000 },
  { city: "Bhimavaram", district_slug: "west-godavari", state_slug: "andhra-pradesh", lat: 16.5449, lon: 81.5212, radiusM: 9000 },

  // Telangana (8)
  { city: "Hyderabad", district_slug: "hyderabad", state_slug: "telangana", lat: 17.385, lon: 78.4867, radiusM: 16000 },
  { city: "Secunderabad", district_slug: "hyderabad", state_slug: "telangana", lat: 17.4399, lon: 78.4983, radiusM: 12000 },
  { city: "Warangal", district_slug: "warangal", state_slug: "telangana", lat: 17.9689, lon: 79.5941, radiusM: 12000 },
  { city: "Nizamabad", district_slug: "nizamabad", state_slug: "telangana", lat: 18.6725, lon: 78.0941, radiusM: 10000 },
  { city: "Karimnagar", district_slug: "karimnagar", state_slug: "telangana", lat: 18.4386, lon: 79.1288, radiusM: 10000 },
  { city: "Khammam", district_slug: "khammam", state_slug: "telangana", lat: 17.2473, lon: 80.1514, radiusM: 10000 },
  { city: "Nalgonda", district_slug: "nalgonda", state_slug: "telangana", lat: 17.0575, lon: 79.2684, radiusM: 9000 },
  { city: "Mahabubnagar", district_slug: "mahabubnagar", state_slug: "telangana", lat: 16.7488, lon: 78.0035, radiusM: 9000 },

  // Karnataka (12)
  { city: "Bengaluru", district_slug: "bengaluru-urban", state_slug: "karnataka", lat: 12.9716, lon: 77.5946, radiusM: 16000 },
  { city: "Mysuru", district_slug: "mysuru", state_slug: "karnataka", lat: 12.2958, lon: 76.6394, radiusM: 12000 },
  { city: "Mangaluru", district_slug: "dakshina-kannada", state_slug: "karnataka", lat: 12.9141, lon: 74.856, radiusM: 12000 },
  { city: "Hubballi-Dharwad", district_slug: "dharwad", state_slug: "karnataka", lat: 15.3647, lon: 75.124, radiusM: 12000 },
  { city: "Belagavi", district_slug: "belagavi", state_slug: "karnataka", lat: 15.8497, lon: 74.4977, radiusM: 11000 },
  { city: "Kalaburagi", district_slug: "kalaburagi", state_slug: "karnataka", lat: 17.3297, lon: 76.8343, radiusM: 11000 },
  { city: "Davanagere", district_slug: "davanagere", state_slug: "karnataka", lat: 14.4644, lon: 75.9218, radiusM: 10000 },
  { city: "Ballari", district_slug: "ballari", state_slug: "karnataka", lat: 15.1394, lon: 76.9214, radiusM: 10000 },
  { city: "Shivamogga", district_slug: "shivamogga", state_slug: "karnataka", lat: 13.9299, lon: 75.5681, radiusM: 10000 },
  { city: "Tumakuru", district_slug: "tumakuru", state_slug: "karnataka", lat: 13.3379, lon: 77.1173, radiusM: 10000 },
  { city: "Udupi", district_slug: "udupi", state_slug: "karnataka", lat: 13.3409, lon: 74.7421, radiusM: 10000 },
  { city: "Vijayapura", district_slug: "vijayapura", state_slug: "karnataka", lat: 16.8302, lon: 75.71, radiusM: 10000 },

  // Tamil Nadu (12)
  { city: "Chennai", district_slug: "chennai", state_slug: "tamil-nadu", lat: 13.0827, lon: 80.2707, radiusM: 15000 },
  { city: "Coimbatore", district_slug: "coimbatore", state_slug: "tamil-nadu", lat: 11.0168, lon: 76.9558, radiusM: 13000 },
  { city: "Madurai", district_slug: "madurai", state_slug: "tamil-nadu", lat: 9.9252, lon: 78.1198, radiusM: 12000 },
  { city: "Tiruchirappalli", district_slug: "tiruchirappalli", state_slug: "tamil-nadu", lat: 10.7905, lon: 78.7047, radiusM: 12000 },
  { city: "Salem", district_slug: "salem", state_slug: "tamil-nadu", lat: 11.6643, lon: 78.146, radiusM: 11000 },
  { city: "Tirunelveli", district_slug: "tirunelveli", state_slug: "tamil-nadu", lat: 8.7139, lon: 77.7567, radiusM: 11000 },
  { city: "Erode", district_slug: "erode", state_slug: "tamil-nadu", lat: 11.341, lon: 77.7172, radiusM: 10000 },
  { city: "Vellore", district_slug: "vellore", state_slug: "tamil-nadu", lat: 12.9165, lon: 79.1325, radiusM: 10000 },
  { city: "Thanjavur", district_slug: "thanjavur", state_slug: "tamil-nadu", lat: 10.787, lon: 79.1378, radiusM: 10000 },
  { city: "Kanchipuram", district_slug: "kanchipuram", state_slug: "tamil-nadu", lat: 12.8342, lon: 79.7036, radiusM: 10000 },
  { city: "Kumbakonam", district_slug: "thanjavur", state_slug: "tamil-nadu", lat: 10.9602, lon: 79.3845, radiusM: 10000 },
  { city: "Thoothukudi", district_slug: "thoothukudi", state_slug: "tamil-nadu", lat: 8.7642, lon: 78.1348, radiusM: 10000 },

  // Kerala (7)
  { city: "Thiruvananthapuram", district_slug: "thiruvananthapuram", state_slug: "kerala", lat: 8.5241, lon: 76.9366, radiusM: 12000 },
  { city: "Kochi", district_slug: "ernakulam", state_slug: "kerala", lat: 9.9312, lon: 76.2673, radiusM: 12000 },
  { city: "Kozhikode", district_slug: "kozhikode", state_slug: "kerala", lat: 11.2588, lon: 75.7804, radiusM: 11000 },
  { city: "Thrissur", district_slug: "thrissur", state_slug: "kerala", lat: 10.5276, lon: 76.2144, radiusM: 11000 },
  { city: "Kollam", district_slug: "kollam", state_slug: "kerala", lat: 8.8932, lon: 76.6141, radiusM: 10000 },
  { city: "Kannur", district_slug: "kannur", state_slug: "kerala", lat: 11.8745, lon: 75.3704, radiusM: 10000 },
  { city: "Palakkad", district_slug: "palakkad", state_slug: "kerala", lat: 10.7867, lon: 76.6548, radiusM: 10000 },

  // Maharashtra (12)
  { city: "Mumbai", district_slug: "mumbai", state_slug: "maharashtra", lat: 19.076, lon: 72.8777, radiusM: 15000 },
  { city: "Pune", district_slug: "pune", state_slug: "maharashtra", lat: 18.5204, lon: 73.8567, radiusM: 14000 },
  { city: "Nagpur", district_slug: "nagpur", state_slug: "maharashtra", lat: 21.1458, lon: 79.0882, radiusM: 13000 },
  { city: "Nashik", district_slug: "nashik", state_slug: "maharashtra", lat: 19.9975, lon: 73.7898, radiusM: 12000 },
  { city: "Chhatrapati Sambhajinagar", district_slug: "chhatrapati-sambhajinagar", state_slug: "maharashtra", lat: 19.8762, lon: 75.3433, radiusM: 11000 },
  { city: "Solapur", district_slug: "solapur", state_slug: "maharashtra", lat: 17.6599, lon: 75.9064, radiusM: 11000 },
  { city: "Kolhapur", district_slug: "kolhapur", state_slug: "maharashtra", lat: 16.705, lon: 74.2433, radiusM: 11000 },
  { city: "Amravati", district_slug: "amravati", state_slug: "maharashtra", lat: 20.9374, lon: 77.7796, radiusM: 10000 },
  { city: "Thane", district_slug: "thane", state_slug: "maharashtra", lat: 19.2183, lon: 72.9781, radiusM: 11000 },
  { city: "Sangli", district_slug: "sangli", state_slug: "maharashtra", lat: 16.8524, lon: 74.5815, radiusM: 10000 },
  { city: "Satara", district_slug: "satara", state_slug: "maharashtra", lat: 17.6805, lon: 74.0183, radiusM: 10000 },
  { city: "Jalgaon", district_slug: "jalgaon", state_slug: "maharashtra", lat: 21.0077, lon: 75.5626, radiusM: 10000 },

  // Gujarat (9)
  { city: "Ahmedabad", district_slug: "ahmedabad", state_slug: "gujarat", lat: 23.0225, lon: 72.5714, radiusM: 15000 },
  { city: "Surat", district_slug: "surat", state_slug: "gujarat", lat: 21.1702, lon: 72.8311, radiusM: 13000 },
  { city: "Vadodara", district_slug: "vadodara", state_slug: "gujarat", lat: 22.3072, lon: 73.1812, radiusM: 12000 },
  { city: "Rajkot", district_slug: "rajkot", state_slug: "gujarat", lat: 22.3039, lon: 70.8022, radiusM: 11000 },
  { city: "Bhavnagar", district_slug: "bhavnagar", state_slug: "gujarat", lat: 21.7645, lon: 72.1519, radiusM: 10000 },
  { city: "Jamnagar", district_slug: "jamnagar", state_slug: "gujarat", lat: 22.4707, lon: 70.0577, radiusM: 10000 },
  { city: "Junagadh", district_slug: "junagadh", state_slug: "gujarat", lat: 21.5222, lon: 70.4579, radiusM: 10000 },
  { city: "Gandhinagar", district_slug: "gandhinagar", state_slug: "gujarat", lat: 23.2156, lon: 72.6369, radiusM: 10000 },
  { city: "Dwarka", district_slug: "devbhoomi-dwarka", state_slug: "gujarat", lat: 22.2442, lon: 68.9685, radiusM: 10000 },

  // Rajasthan (9)
  { city: "Jaipur", district_slug: "jaipur", state_slug: "rajasthan", lat: 26.9124, lon: 75.7873, radiusM: 15000 },
  { city: "Jodhpur", district_slug: "jodhpur", state_slug: "rajasthan", lat: 26.2389, lon: 73.0243, radiusM: 12000 },
  { city: "Udaipur", district_slug: "udaipur", state_slug: "rajasthan", lat: 24.5854, lon: 73.7125, radiusM: 12000 },
  { city: "Kota", district_slug: "kota", state_slug: "rajasthan", lat: 25.2138, lon: 75.8648, radiusM: 11000 },
  { city: "Bikaner", district_slug: "bikaner", state_slug: "rajasthan", lat: 28.0229, lon: 73.3119, radiusM: 11000 },
  { city: "Ajmer", district_slug: "ajmer", state_slug: "rajasthan", lat: 26.4499, lon: 74.6399, radiusM: 11000 },
  { city: "Alwar", district_slug: "alwar", state_slug: "rajasthan", lat: 27.553, lon: 76.6346, radiusM: 10000 },
  { city: "Bhilwara", district_slug: "bhilwara", state_slug: "rajasthan", lat: 25.3407, lon: 74.6313, radiusM: 10000 },
  { city: "Sikar", district_slug: "sikar", state_slug: "rajasthan", lat: 27.6094, lon: 75.1399, radiusM: 10000 },

  // Uttar Pradesh (12)
  { city: "Varanasi", district_slug: "varanasi", state_slug: "uttar-pradesh", lat: 25.3176, lon: 82.9739, radiusM: 13000 },
  { city: "Lucknow", district_slug: "lucknow", state_slug: "uttar-pradesh", lat: 26.8467, lon: 80.9462, radiusM: 14000 },
  { city: "Kanpur", district_slug: "kanpur-nagar", state_slug: "uttar-pradesh", lat: 26.4499, lon: 80.3319, radiusM: 13000 },
  { city: "Prayagraj", district_slug: "prayagraj", state_slug: "uttar-pradesh", lat: 25.4358, lon: 81.8463, radiusM: 13000 },
  { city: "Agra", district_slug: "agra", state_slug: "uttar-pradesh", lat: 27.1767, lon: 78.0081, radiusM: 12000 },
  { city: "Mathura-Vrindavan", district_slug: "mathura", state_slug: "uttar-pradesh", lat: 27.54, lon: 77.68, radiusM: 13000 },
  { city: "Ayodhya", district_slug: "ayodhya", state_slug: "uttar-pradesh", lat: 26.7922, lon: 82.1998, radiusM: 11000 },
  { city: "Gorakhpur", district_slug: "gorakhpur", state_slug: "uttar-pradesh", lat: 26.7606, lon: 83.3732, radiusM: 11000 },
  { city: "Meerut", district_slug: "meerut", state_slug: "uttar-pradesh", lat: 28.9845, lon: 77.7064, radiusM: 11000 },
  { city: "Bareilly", district_slug: "bareilly", state_slug: "uttar-pradesh", lat: 28.367, lon: 79.4304, radiusM: 10000 },
  { city: "Jhansi", district_slug: "jhansi", state_slug: "uttar-pradesh", lat: 25.4484, lon: 78.5685, radiusM: 10000 },
  { city: "Noida-Ghaziabad", district_slug: "gautam-buddha-nagar", state_slug: "uttar-pradesh", lat: 28.61, lon: 77.38, radiusM: 13000 },

  // Madhya Pradesh (8)
  { city: "Indore", district_slug: "indore", state_slug: "madhya-pradesh", lat: 22.7196, lon: 75.8577, radiusM: 13000 },
  { city: "Bhopal", district_slug: "bhopal", state_slug: "madhya-pradesh", lat: 23.2599, lon: 77.4126, radiusM: 13000 },
  { city: "Ujjain", district_slug: "ujjain", state_slug: "madhya-pradesh", lat: 23.1765, lon: 75.7885, radiusM: 11000 },
  { city: "Gwalior", district_slug: "gwalior", state_slug: "madhya-pradesh", lat: 26.2183, lon: 78.1828, radiusM: 11000 },
  { city: "Jabalpur", district_slug: "jabalpur", state_slug: "madhya-pradesh", lat: 23.1815, lon: 79.9864, radiusM: 11000 },
  { city: "Rewa", district_slug: "rewa", state_slug: "madhya-pradesh", lat: 24.5362, lon: 81.3037, radiusM: 10000 },
  { city: "Sagar", district_slug: "sagar", state_slug: "madhya-pradesh", lat: 23.8388, lon: 78.7378, radiusM: 10000 },
  { city: "Satna", district_slug: "satna", state_slug: "madhya-pradesh", lat: 24.6005, lon: 80.8322, radiusM: 10000 },

  // Bihar (7)
  { city: "Patna", district_slug: "patna", state_slug: "bihar", lat: 25.5941, lon: 85.1376, radiusM: 13000 },
  { city: "Gaya", district_slug: "gaya", state_slug: "bihar", lat: 24.7914, lon: 85.0002, radiusM: 11000 },
  { city: "Bhagalpur", district_slug: "bhagalpur", state_slug: "bihar", lat: 25.2425, lon: 86.9842, radiusM: 10000 },
  { city: "Muzaffarpur", district_slug: "muzaffarpur", state_slug: "bihar", lat: 26.1209, lon: 85.3647, radiusM: 10000 },
  { city: "Darbhanga", district_slug: "darbhanga", state_slug: "bihar", lat: 26.1542, lon: 85.8918, radiusM: 10000 },
  { city: "Purnia", district_slug: "purnia", state_slug: "bihar", lat: 25.7771, lon: 87.4753, radiusM: 9000 },
  { city: "Begusarai", district_slug: "begusarai", state_slug: "bihar", lat: 25.4182, lon: 86.1272, radiusM: 9000 },

  // West Bengal (7)
  { city: "Kolkata", district_slug: "kolkata", state_slug: "west-bengal", lat: 22.5726, lon: 88.3639, radiusM: 14000 },
  { city: "Howrah", district_slug: "howrah", state_slug: "west-bengal", lat: 22.5958, lon: 88.2636, radiusM: 11000 },
  { city: "Siliguri", district_slug: "darjeeling", state_slug: "west-bengal", lat: 26.7271, lon: 88.3953, radiusM: 11000 },
  { city: "Asansol", district_slug: "paschim-bardhaman", state_slug: "west-bengal", lat: 23.6739, lon: 86.9524, radiusM: 11000 },
  { city: "Durgapur", district_slug: "paschim-bardhaman", state_slug: "west-bengal", lat: 23.5204, lon: 87.3119, radiusM: 10000 },
  { city: "Bardhaman", district_slug: "purba-bardhaman", state_slug: "west-bengal", lat: 23.2324, lon: 87.8615, radiusM: 10000 },
  { city: "Nabadwip-Mayapur", district_slug: "nadia", state_slug: "west-bengal", lat: 23.41, lon: 88.38, radiusM: 10000 },

  // Odisha (7)
  { city: "Bhubaneswar", district_slug: "khordha", state_slug: "odisha", lat: 20.2961, lon: 85.8245, radiusM: 13000 },
  { city: "Cuttack", district_slug: "cuttack", state_slug: "odisha", lat: 20.4625, lon: 85.883, radiusM: 11000 },
  { city: "Puri", district_slug: "puri", state_slug: "odisha", lat: 19.8135, lon: 85.8312, radiusM: 10000 },
  { city: "Sambalpur", district_slug: "sambalpur", state_slug: "odisha", lat: 21.4669, lon: 83.9812, radiusM: 10000 },
  { city: "Rourkela", district_slug: "sundargarh", state_slug: "odisha", lat: 22.2604, lon: 84.8536, radiusM: 10000 },
  { city: "Berhampur", district_slug: "ganjam", state_slug: "odisha", lat: 19.315, lon: 84.7941, radiusM: 10000 },
  { city: "Balasore", district_slug: "balasore", state_slug: "odisha", lat: 21.4934, lon: 86.9135, radiusM: 10000 },

  // Jharkhand (5)
  { city: "Ranchi", district_slug: "ranchi", state_slug: "jharkhand", lat: 23.3441, lon: 85.3096, radiusM: 12000 },
  { city: "Jamshedpur", district_slug: "east-singhbhum", state_slug: "jharkhand", lat: 22.8046, lon: 86.2029, radiusM: 11000 },
  { city: "Dhanbad", district_slug: "dhanbad", state_slug: "jharkhand", lat: 23.7957, lon: 86.4304, radiusM: 10000 },
  { city: "Deoghar", district_slug: "deoghar", state_slug: "jharkhand", lat: 24.4852, lon: 86.6948, radiusM: 10000 },
  { city: "Bokaro", district_slug: "bokaro", state_slug: "jharkhand", lat: 23.6693, lon: 86.1511, radiusM: 10000 },

  // Chhattisgarh (5)
  { city: "Raipur", district_slug: "raipur", state_slug: "chhattisgarh", lat: 21.2514, lon: 81.6296, radiusM: 12000 },
  { city: "Bilaspur", district_slug: "bilaspur", state_slug: "chhattisgarh", lat: 22.0797, lon: 82.1391, radiusM: 10000 },
  { city: "Durg-Bhilai", district_slug: "durg", state_slug: "chhattisgarh", lat: 21.1938, lon: 81.3509, radiusM: 12000 },
  { city: "Jagdalpur", district_slug: "bastar", state_slug: "chhattisgarh", lat: 19.0748, lon: 82.0086, radiusM: 10000 },
  { city: "Rajnandgaon", district_slug: "rajnandgaon", state_slug: "chhattisgarh", lat: 21.0974, lon: 81.0309, radiusM: 9000 },

  // Delhi, Haryana, Punjab, Chandigarh (12)
  { city: "New Delhi", district_slug: "new-delhi", state_slug: "delhi", lat: 28.6139, lon: 77.209, radiusM: 16000 },
  { city: "Gurugram", district_slug: "gurugram", state_slug: "haryana", lat: 28.4595, lon: 77.0266, radiusM: 12000 },
  { city: "Faridabad", district_slug: "faridabad", state_slug: "haryana", lat: 28.4089, lon: 77.3178, radiusM: 11000 },
  { city: "Kurukshetra", district_slug: "kurukshetra", state_slug: "haryana", lat: 29.9695, lon: 76.8783, radiusM: 11000 },
  { city: "Rohtak", district_slug: "rohtak", state_slug: "haryana", lat: 28.8955, lon: 76.6066, radiusM: 10000 },
  { city: "Hisar", district_slug: "hisar", state_slug: "haryana", lat: 29.1492, lon: 75.7217, radiusM: 10000 },
  { city: "Panchkula", district_slug: "panchkula", state_slug: "haryana", lat: 30.6942, lon: 76.8606, radiusM: 10000 },
  { city: "Chandigarh", district_slug: "chandigarh", state_slug: "chandigarh", lat: 30.7333, lon: 76.7794, radiusM: 11000 },
  { city: "Amritsar", district_slug: "amritsar", state_slug: "punjab", lat: 31.634, lon: 74.8723, radiusM: 11000 },
  { city: "Ludhiana", district_slug: "ludhiana", state_slug: "punjab", lat: 30.901, lon: 75.8573, radiusM: 11000 },
  { city: "Jalandhar", district_slug: "jalandhar", state_slug: "punjab", lat: 31.326, lon: 75.5762, radiusM: 11000 },
  { city: "Patiala", district_slug: "patiala", state_slug: "punjab", lat: 30.3398, lon: 76.3869, radiusM: 10000 },

  // Uttarakhand, Himachal Pradesh, J&K, Ladakh (12)
  { city: "Haridwar", district_slug: "haridwar", state_slug: "uttarakhand", lat: 29.9457, lon: 78.1642, radiusM: 12000 },
  { city: "Rishikesh", district_slug: "dehradun", state_slug: "uttarakhand", lat: 30.1033, lon: 78.2948, radiusM: 10000 },
  { city: "Dehradun", district_slug: "dehradun", state_slug: "uttarakhand", lat: 30.3165, lon: 78.0322, radiusM: 12000 },
  { city: "Nainital-Haldwani", district_slug: "nainital", state_slug: "uttarakhand", lat: 29.3, lon: 79.48, radiusM: 14000 },
  { city: "Almora", district_slug: "almora", state_slug: "uttarakhand", lat: 29.5971, lon: 79.6591, radiusM: 10000 },
  { city: "Shimla", district_slug: "shimla", state_slug: "himachal-pradesh", lat: 31.1048, lon: 77.1734, radiusM: 11000 },
  { city: "Mandi", district_slug: "mandi", state_slug: "himachal-pradesh", lat: 31.7084, lon: 76.9319, radiusM: 10000 },
  { city: "Kangra-Dharamshala", district_slug: "kangra", state_slug: "himachal-pradesh", lat: 32.16, lon: 76.3, radiusM: 13000 },
  { city: "Kullu-Manali", district_slug: "kullu", state_slug: "himachal-pradesh", lat: 32.1, lon: 77.15, radiusM: 14000 },
  { city: "Jammu", district_slug: "jammu", state_slug: "jammu-and-kashmir", lat: 32.7266, lon: 74.857, radiusM: 12000 },
  { city: "Srinagar", district_slug: "srinagar", state_slug: "jammu-and-kashmir", lat: 34.0837, lon: 74.7973, radiusM: 12000 },
  { city: "Leh", district_slug: "leh", state_slug: "ladakh", lat: 34.1526, lon: 77.5771, radiusM: 12000 },

  // Northeast States (12)
  { city: "Guwahati", district_slug: "kamrup-metropolitan", state_slug: "assam", lat: 26.1445, lon: 91.7362, radiusM: 14000 },
  { city: "Silchar", district_slug: "cachar", state_slug: "assam", lat: 24.8333, lon: 92.7789, radiusM: 10000 },
  { city: "Dibrugarh", district_slug: "dibrugarh", state_slug: "assam", lat: 27.4728, lon: 94.912, radiusM: 10000 },
  { city: "Jorhat", district_slug: "jorhat", state_slug: "assam", lat: 26.7509, lon: 94.2037, radiusM: 10000 },
  { city: "Tezpur", district_slug: "sonitpur", state_slug: "assam", lat: 26.6528, lon: 92.7926, radiusM: 10000 },
  { city: "Agartala", district_slug: "west-tripura", state_slug: "tripura", lat: 23.8315, lon: 91.2868, radiusM: 12000 },
  { city: "Imphal", district_slug: "imphal-west", state_slug: "manipur", lat: 24.817, lon: 93.9368, radiusM: 12000 },
  { city: "Gangtok", district_slug: "gangtok", state_slug: "sikkim", lat: 27.3389, lon: 88.6065, radiusM: 11000 },
  { city: "Shillong", district_slug: "east-khasi-hills", state_slug: "meghalaya", lat: 25.5788, lon: 91.8933, radiusM: 11000 },
  { city: "Itanagar", district_slug: "papum-pare", state_slug: "arunachal-pradesh", lat: 27.0844, lon: 93.6053, radiusM: 11000 },
  { city: "Dimapur", district_slug: "dimapur", state_slug: "nagaland", lat: 25.9091, lon: 93.7266, radiusM: 11000 },
  { city: "Aizawl", district_slug: "aizawl", state_slug: "mizoram", lat: 23.7271, lon: 92.7176, radiusM: 11000 },

  // Goa & Remaining UTs (9)
  { city: "Panaji-Ponda", district_slug: "north-goa", state_slug: "goa", lat: 15.45, lon: 73.92, radiusM: 15000 },
  { city: "Margao", district_slug: "south-goa", state_slug: "goa", lat: 15.2832, lon: 73.9862, radiusM: 11000 },
  { city: "Puducherry", district_slug: "puducherry", state_slug: "puducherry", lat: 11.9416, lon: 79.8083, radiusM: 11000 },
  { city: "Karaikal", district_slug: "karaikal", state_slug: "puducherry", lat: 10.9254, lon: 79.838, radiusM: 9000 },
  { city: "Silvassa", district_slug: "dadra-and-nagar-haveli", state_slug: "dadra-and-nagar-haveli-and-daman-and-diu", lat: 20.2738, lon: 73.0196, radiusM: 10000 },
  { city: "Daman", district_slug: "daman", state_slug: "dadra-and-nagar-haveli-and-daman-and-diu", lat: 20.3974, lon: 72.8328, radiusM: 9000 },
  { city: "Diu", district_slug: "diu", state_slug: "dadra-and-nagar-haveli-and-daman-and-diu", lat: 20.7144, lon: 70.9874, radiusM: 9000 },
  { city: "Port Blair", district_slug: "south-andaman", state_slug: "andaman-and-nicobar-islands", lat: 11.6234, lon: 92.7265, radiusM: 12000 },
  { city: "Kavaratti", district_slug: "lakshadweep", state_slug: "lakshadweep", lat: 10.5669, lon: 72.642, radiusM: 10000 },
];

const NON_HINDU_EXCLUDE_RE =
  /\b(mosque|masjid|dargah|idgah|eidgah|imambara|jama\b|jamia\b|sunni|shia|ahmadiyya|madrasa|madarsa|khanqah|mazar|church|chapel|cathedral|basilica|parish|baptist|methodist|pentecost|catholic|christian|jesus|christ\b|gurudwara|gurdwara|sahib\b|buddha|buddhist|vihara|stupa|monastery|gompa|pagoda|jain|derasar|basadi|tirthankar|mahavir|parshvanath|adinath|synagogue|agiary|fire temple|bahai|cemetery|graveyard|tomb\b|our lady|st\.?\s|saint\s|mar thoma|csi\b|cni\b|bethel|ebenezer|zion\b|calvary|hebron|jehovah|adventist|lutheran|presbyterian|evangelical|assembly of god|full gospel|salvation army|don bosco|velankanni|lourdes|fatima|xavier)\b/i;

const HINDU_INCLUDE_RE =
  /\b(temple|mandir|mandira|kovil|koil|gudi|devalayam|devalaya|alayam|aalayam|kshetram|kshetra|devasthan|dewasthan|devasthanam|thakurbari|namghar|shiva|siva|vishnu|krishna|rama\b|ram\b|hanuman|anjaney|ganesh|ganapat|vinayak|pillayar|murugan|subrahmany|subramany|devi\b|durga|kali\b|kalika|lakshmi|laxmi|saraswati|amman|ammavari|mata\b|bhagavath|narasimha|narsingh|venkates|balaji|ranganath|perumal|swamy|swami|eshwar|iswar|mahadev|bhairav|ayyappa|sai\s?baba|swaminarayan|iskcon|radha|vitthal|vithoba|jagannath|chandi|bhavani|parvati|yellamma|chamund|mariamman|dattatreya|dattatraya|matha|mutt\b|shakti|shani\b|surya\b|navagraha|brahma\b|skanda|kartikeya|nandi\b|linga|siddhivinayak|annapurna|kamakshi|meenakshi|padmavathi|mookambika|renuka|tulja|ambabai|ambika|panchamukhi|kodandarama|raghunath|ramalingeswara|rameswar|someshwar|mallikarjun|vishwanath|neelkanth|kedarnath|shankar|rudra|trimbak|omkareshwar|kapaleeshwar|narayan|govind|madhav|keshav|varaha|vamana|guruvayur|dwarkadhish|shrinath)\b/i;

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
  if (/\brama\b|\bram\b|\bramachandra|\braghunath|\bkodandarama|\bsitaram|\bramaswamy/.test(s) && !/ramalingeswara|rameswar/.test(s)) return "rama";
  if (/\bdevi|\bdurga|\bkali\b|\bkalika|\bamman|\bmata\b|\bbhagavath|\bshakti|\bkamakshi|\bmeenakshi|\bmariamman|\blakshmi|\blaxmi|\bsaraswati|\bchandi|\bambika|\bbhavani|\bparvati|\byellamma|\bmahankali|\bchamund|\bannapurna|\bvaishno|\brenuka|\btulja|\bambabai|\bpadmavathi|\bmookambika/.test(s)) return "shakta";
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
    if (s.includes("lakshmi") || s.includes("laxmi")) return "Lakshmi";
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

function isHinduCandidate(tags: Record<string, any>, nameEn: string): boolean {
  const rel = String(tags.religion || "").toLowerCase().trim();
  if (rel && rel !== "hindu") return false;
  if (NON_HINDU_EXCLUDE_RE.test(nameEn)) return false;
  if (rel === "hindu") return true;
  const combined = `${nameEn} ${tags.deity || ""} ${tags["deity:en"] || ""} ${tags.denomination || ""}`;
  return HINDU_INCLUDE_RE.test(combined);
}

async function queryOverpassRelaxed(c: UrbanCenter, lane: 0 | 1): Promise<any[]> {
  const radiusM = c.radiusM ?? 11000;
  const dLat = radiusM / 111320;
  const dLon = radiusM / (111320 * Math.cos((c.lat * Math.PI) / 180));
  const s = (c.lat - dLat).toFixed(4);
  const n = (c.lat + dLat).toFixed(4);
  const w = (c.lon - dLon).toFixed(4);
  const e = (c.lon + dLon).toFixed(4);

  const query = `[out:json][timeout:18];(node["amenity"="place_of_worship"]["religion"!~"^(muslim|christian|sikh|buddhist|jain|jewish|bahai|zoroastrian|parsi)$"]["name"](${s},${w},${n},${e});way["amenity"="place_of_worship"]["religion"!~"^(muslim|christian|sikh|buddhist|jain|jewish|bahai|zoroastrian|parsi)$"]["name"](${s},${w},${n},${e}););out center 500;`;

  const mirrors = LANE_MIRRORS[lane];
  for (let attempt = 0; attempt < mirrors.length; attempt++) {
    const mirror = mirrors[attempt];
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 20000);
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
      if (res.status === 429 || res.status >= 500) {
        await new Promise((r) => setTimeout(r, 900));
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

  function flushShards() {
    for (const [stateSlug, recs] of [...existingByState.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
      fs.writeFileSync(path.join(passDir, `${stateSlug}.json`), JSON.stringify(recs, null, 2) + "\n", "utf8");
    }
  }

  let nextIdx = 0;
  let completed = 0;
  let addedTotal = 0;
  const addedByState = new Map<string, number>();

  async function runLane(lane: 0 | 1) {
    while (true) {
      const idx = nextIdx++;
      if (idx >= ALL_URBAN_CENTERS.length) break;
      const c = ALL_URBAN_CENTERS[idx];
      const elements = await queryOverpassRelaxed(c, lane);
      const lang = STATE_LANG[c.state_slug] || "hi";
      let cityAdded = 0;

      for (const el of elements) {
        const tags = el.tags || {};
        const lat = el.lat ?? el.center?.lat;
        const lon = el.lon ?? el.center?.lon;
        if (!isWithinIndia(lat, lon)) continue;
        const nameEn: string = (tags["name:en"] || tags.name || "").trim();
        if (!isGoodName(nameEn)) continue;
        if (!isHinduCandidate(tags, nameEn)) continue;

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
          addedByState.set(c.state_slug, (addedByState.get(c.state_slug) ?? 0) + 1);
        }
      }

      completed++;
      if (cityAdded > 0 || completed % 15 === 0) {
        console.log(`  [lane:${lane} ${completed}/${ALL_URBAN_CENTERS.length}] ${c.city} (${c.state_slug}): raw=${elements.length}, +${cityAdded}`);
      }
      if (completed % 35 === 0) {
        flushShards();
        console.log(`  --- Checkpoint flushed at ${completed}/${ALL_URBAN_CENTERS.length} (+${addedTotal} so far) ---`);
      }
      await new Promise((r) => setTimeout(r, 550));
    }
  }

  console.log(`Starting Pan-India Relaxed-Tag Overpass Sweep across ${ALL_URBAN_CENTERS.length} cities (36 states/UTs)...`);
  await Promise.all([runLane(0), runLane(1)]);
  flushShards();

  let grandTotal = 0;
  for (const recs of existingByState.values()) grandTotal += recs.length;

  console.log(`\n=== PAN-INDIA RELAXED SWEEP COMPLETE ===`);
  console.log(`Initial: ${initialCount} | Added: +${addedTotal} | NEW TOTAL: ${grandTotal}`);
  console.log(`Top state gains:`);
  for (const [st, cnt] of [...addedByState.entries()].sort((a, b) => b[1] - a[1]).slice(0, 15)) {
    console.log(`  ${st}: +${cnt} (total ${existingByState.get(st)?.length ?? 0})`);
  }
}

main().catch((err) => {
  console.error("FATAL:", err);
  process.exit(1);
});
