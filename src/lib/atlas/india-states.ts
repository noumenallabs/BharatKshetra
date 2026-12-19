export interface StateOption {
  slug: string;
  en: string;
  te?: string;
}

export const ALL_INDIA_NAME_TE = "అఖిల భారత";

// Fallback 36 states & UTs — wired to /api/v1/states when available; AP is live pilot
export const FALLBACK_INDIA_STATES: StateOption[] = [
  { slug: "all", en: "All India", te: ALL_INDIA_NAME_TE },
  { slug: "andhra-pradesh", en: "Andhra Pradesh", te: "ఆంధ్ర ప్రదేశ్" },
  { slug: "arunachal-pradesh", en: "Arunachal Pradesh" },
  { slug: "assam", en: "Assam" },
  { slug: "bihar", en: "Bihar" },
  { slug: "chhattisgarh", en: "Chhattisgarh" },
  { slug: "goa", en: "Goa" },
  { slug: "gujarat", en: "Gujarat" },
  { slug: "haryana", en: "Haryana" },
  { slug: "himachal-pradesh", en: "Himachal Pradesh" },
  { slug: "jharkhand", en: "Jharkhand" },
  { slug: "karnataka", en: "Karnataka", te: "కర్ణాటక" },
  { slug: "kerala", en: "Kerala" },
  { slug: "madhya-pradesh", en: "Madhya Pradesh" },
  { slug: "maharashtra", en: "Maharashtra" },
  { slug: "manipur", en: "Manipur" },
  { slug: "meghalaya", en: "Meghalaya" },
  { slug: "mizoram", en: "Mizoram" },
  { slug: "nagaland", en: "Nagaland" },
  { slug: "odisha", en: "Odisha", te: "ఒడిశా" },
  { slug: "punjab", en: "Punjab" },
  { slug: "rajasthan", en: "Rajasthan" },
  { slug: "sikkim", en: "Sikkim" },
  { slug: "tamil-nadu", en: "Tamil Nadu", te: "తమిళనాడు" },
  { slug: "telangana", en: "Telangana", te: "తెలంగాణ" },
  { slug: "tripura", en: "Tripura" },
  { slug: "uttar-pradesh", en: "Uttar Pradesh" },
  { slug: "uttarakhand", en: "Uttarakhand" },
  { slug: "west-bengal", en: "West Bengal" },
  { slug: "andaman-and-nicobar-islands", en: "Andaman & Nicobar Islands" },
  { slug: "chandigarh", en: "Chandigarh" },
  {
    slug: "dadra-and-nagar-haveli-and-daman-and-diu",
    en: "Dadra & Nagar Haveli & Daman & Diu",
  },
  { slug: "delhi", en: "Delhi" },
  { slug: "jammu-and-kashmir", en: "Jammu & Kashmir", te: "జమ్మూ & కాశ్మీర్" },
  { slug: "ladakh", en: "Ladakh" },
  { slug: "lakshadweep", en: "Lakshadweep" },
  { slug: "puducherry", en: "Puducherry" },
];
