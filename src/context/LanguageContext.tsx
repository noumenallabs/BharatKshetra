"use client";

import React, {
  createContext,
  useContext,
  useState,
  useCallback,
  useMemo,
  useEffect,
} from "react";
import { Language } from "@/types";

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  toggleLanguage: () => void;
  t: (key: string, fallback?: string) => string;
  isTelugu: boolean;
}

const DICTIONARY: Record<string, Record<Language, string>> = {
  // Brand & Slogans
  app_name: { en: "Bharat Kshetra", te: "భారత క్షేత్ర" },
  app_tagline: { en: "The Living Temple Atlas", te: "జీవించే ఆలయ పటం" },
  app_descriptor: {
    en: "Explore sacred places through geography, history, living ritual, and practical visit information across Andhra Pradesh and Bharat.",
    te: "ఆంధ్రప్రదేశ్ మరియు భారతదేశ వ్యాప్తంగా భౌగోళికం, రికార్డు చేయబడిన చరిత్ర, జీవించే ఆచారాలు మరియు సందర్శన సమాచారం ద్వారా పవిత్ర క్షేత్రాల అన్వేషణ.",
  },

  // Navigation Links
  nav_atlas: { en: "Atlas", te: "పటం" },
  nav_districts: { en: "26 Districts", te: "26 జిల్లాలు" },
  nav_circuits: { en: "Circuits", te: "యాత్రలు" },
  nav_about: { en: "About", te: "పరిచయం" },
  nav_methodology: { en: "Methodology", te: "పరిశోధనా విధానం" },
  nav_corrections: { en: "Corrections", te: "సవరణలు & చేర్పులు" },
  nav_admin: { en: "Admin", te: "నిర్వాహణ" },
  nav_search_placeholder: { en: "Search temples, deities, districts, routes... (Cmd+K)", te: "ఆలయాలు, దేవతలు, జిల్లాలు, మార్గాలు శోధించండి... (Cmd+K)" },
  nav_saved: { en: "Saved", te: "దాచినవి" },

  // Hero & Metrics
  hero_title_prefix: { en: "Living Atlas of", te: "ఆంధ్రప్రదేశ్" },
  hero_title_suffix: { en: "Sacred Geography", te: "పవిత్ర భౌగోళిక జీవన పటం" },
  stat_districts: { en: "Districts Mapped", te: "అధ్యయనం చేసిన జిల్లాలు" },
  stat_temples: { en: "Deep Sacred Kshetras", te: "పరిశోధించిన పుణ్యక్షేత్రాలు" },
  stat_circuits: { en: "Curated Circuits", te: "సమగ్ర యాత్రా మార్గాలు" },
  stat_epigraphy: { en: "Epigraphical Inscriptions", te: "శిలా శాసనాల సమాహారం" },
  hero_cta_explore: { en: "Explore Interactive Atlas", te: "సమగ్ర పటాన్ని అన్వేషించండి" },
  hero_cta_circuits: { en: "View Curated Circuits", te: "యాత్రా మార్గాలు చూడండి" },

  // Filters & Controls
  filter_title: { en: "Filters & Explorer", te: "వడపోత & అన్వేషణ" },
  filter_all_districts: { en: "All 26 Districts", te: "అన్ని 26 జిల్లాలు" },
  filter_deity: { en: "Deity / Tradition", te: "దేవతా సంప్రదాయం" },
  filter_dynasty: { en: "Dynasty / Era", te: "రాజవంశం / యుగం" },
  filter_architecture: { en: "Architecture Style", te: "శిల్పకళా శైలి" },
  filter_tradition: { en: "Tradition", te: "ఆగమ సంప్రదాయం" },
  filter_setting: { en: "Geographic Setting", te: "భౌగోళిక నేపధ్యం" },
  filter_facility: { en: "Facilities & Access", te: "వసతులు & ప్రవేశ సౌలభ్యం" },
  filter_sort: { en: "Sort By", te: "క్రమబద్ధీకరించు" },
  filter_sort_name: { en: "Name (A-Z)", te: "పేరు ప్రకారం (అ-క్ష)" },
  filter_sort_century: { en: "Antiquity / Century", te: "ప్రాచీనత / శతాబ్దం" },
  filter_sort_district: { en: "District", te: "జిల్లా ప్రకారం" },
  filter_sort_prominence: { en: "Prominence / Flagship", te: "ప్రాముఖ్యత ప్రకారం" },
  filter_clear: { en: "Clear Filters", te: "వడపోతలు తొలగించు" },
  filter_active: { en: "active filters", te: "ఎంచుకున్న వడపోతలు" },
  view_mode_map: { en: "Map View", te: "పటం దృశ్యం" },
  view_mode_grid: { en: "Grid View", te: "గ్రిడ్ దృశ్యం" },
  view_mode_split: { en: "Split View", te: "విభజిత దృశ్యం" },

  // Temple Card & Story Drawer
  temple_explore: { en: "Explore Sthala Purana", te: "స్థల పురాణం & శాసనాలు" },
  temple_bookmark: { en: "Save to Circuit", te: "యాత్రలో చేర్చు" },
  temple_bookmarked: { en: "Saved", te: "సేవ్ చేయబడింది" },
  temple_tab_overview: { en: "Overview", te: "సమగ్ర పరిచయం" },
  temple_tab_sthala: { en: "Sthala Purana", te: "స్థల పురాణం & తీర్థాలు" },
  temple_tab_architecture: { en: "Architecture & Dynasty", te: "శిల్పకళ & చరిత్ర" },
  temple_tab_epigraphy: { en: "Inscriptions & Epigraphy", te: "శిలా శాసనాలు" },
  temple_tab_festivals: { en: "Festivals & Logistics", te: "ఉత్సవాలు & సందర్శన" },
  temple_tab_sources: { en: "Sources & Citations", te: "ఆధారాలు & గ్రంథాలు" },
  temple_suggest_correction: { en: "Suggest a Correction / Add Field Insight", te: "సవరణ సూచించండి / సమాచారం జోడించండి" },
  temple_share: { en: "Share Temple", te: "షేర్ చేయండి" },
  temple_get_directions: { en: "Get Directions", te: "మార్గం చూడండి" },

  // Settings / Settings
  setting_hill: { en: "Hilltop / Mountain", te: "కొండ / పర్వత క్షేత్రం" },
  setting_river: { en: "Riverfront / Delta", te: "నదీ తీర క్షేత్రం" },
  setting_coast: { en: "Coastal / Seashore", te: "సముద్ర తీర క్షేత్రం" },
  setting_town: { en: "Town / Heritage City", te: "పట్టణ / నగర క్షేత్రం" },
  setting_forest: { en: "Forest / Wilderness", te: "అరణ్య క్షేత్రం" },
  setting_cave: { en: "Cave / Rock-cut", te: "గుహాలయ క్షేత్రం" },
  setting_rural: { en: "Rural / Village", te: "గ్రామీణ క్షేత్రం" },

  // Regions
  region_coastal: { en: "Coastal Andhra", te: "కోస్తాంధ్ర" },
  region_rayalaseema: { en: "Rayalaseema", te: "రాయలసీమ" },
  region_uttarandhra: { en: "Uttarandhra", te: "ఉత్తరాంధ్ర" },

  // Saved Places & Itinerary
  saved_title: { en: "My Pilgrimage Itinerary", te: "నా పుణ్యక్షేత్ర యాత్రా ప్రణాళిక" },
  saved_empty: { en: "No saved temples yet. Click 'Save to Circuit' on any temple card or map pin to build your sacred itinerary.", te: "ఇంకా ఏ ఆలయాలు చేర్చబడలేదు. మీ యాత్రా ప్రణాళికను సిద్ధం చేయడానికి ఆలయ కార్డుపై 'యాత్రలో చేర్చు' క్లిక్ చేయండి." },
  saved_total_distance: { en: "Estimated Road Distance", te: "అంచనా ప్రయాణ దూరం" },
  saved_export_print: { en: "Print / PDF View", te: "ప్రింట్ / పిడిఎఫ్" },
  saved_export_json: { en: "Export JSON", te: "డేటా డౌన్‌లోడ్ (JSON)" },
  saved_export_text: { en: "Copy Itinerary Summary", te: "ప్రణాళికను కాపీ చేయండి" },
  saved_clear_all: { en: "Clear All Saved", te: "అన్నీ తొలగించు" },

  // General Actions & Feedback
  btn_back: { en: "Back", te: "వెనుకకు" },
  btn_close: { en: "Close", te: "మూసివేయి" },
  btn_search: { en: "Search", te: "శోధించండి" },
  btn_filter: { en: "Filter", te: "వడపోత" },
  btn_apply: { en: "Apply", te: "వర్తింపజేయి" },
  btn_submit: { en: "Submit", te: "సమర్పించు" },
  badge_verified: { en: "Timings Verified", te: "సమయాలు ధృవీకరించబడ్డాయి" },
  badge_needs_verification: { en: "Timings Need Verification", te: "సమయాల పునఃపరిశీలన అవసరం" },
  evidence_level_a: { en: "Level A: Primary Epigraphical Record", te: "స్థాయి A: ప్రాథమిక శిలా శాసనం" },
  evidence_level_b: { en: "Level B: Scholarly / Gazetteers", te: "స్థాయి B: పరిశోధనా గ్రంథాలు / గెజిటీర్లు" },
  evidence_level_c: { en: "Level C: Sthala Mahatmyam / Tradition", te: "స్థాయి C: స్థల మహత్యం / మౌఖిక సంప్రదాయం" },
};

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<Language>(() => {
    if (typeof window === "undefined") return "en";
    try {
      // Share links carry the reader's language: ?lang=te (spec 12).
      const fromUrl = new URLSearchParams(window.location.search).get("lang");
      if (fromUrl === "en" || fromUrl === "te") return fromUrl as Language;
      const match =
        document.cookie.match(/(^|;\s*)bharatkshetra\.locale=([^;]+)/) ||
        document.cookie.match(/(^|;\s*)dvara\.locale=([^;]+)/);
      if (match && (match[2] === "en" || match[2] === "te")) {
        return match[2] as Language;
      }
      const stored =
        localStorage.getItem("bharatkshetra.locale") ||
        localStorage.getItem("dvara.locale") ||
        localStorage.getItem("dvara_locale");
      if (stored === "en" || stored === "te") return stored as Language;
    } catch {
      // Storage unavailable
    }
    return "en";
  });

  useEffect(() => {
    if (typeof document !== "undefined") {
      document.documentElement.lang = language;
    }
  }, [language]);

  const setLanguage = useCallback((lang: Language) => {
    setLanguageState(lang);
    if (typeof document !== "undefined") {
      document.documentElement.lang = lang;
    }
    try {
      document.cookie = `bharatkshetra.locale=${lang}; max-age=${180 * 24 * 60 * 60}; path=/; SameSite=Lax`;
      localStorage.setItem("bharatkshetra.locale", lang);
    } catch {
      // Ignore
    }
  }, []);

  const toggleLanguage = useCallback(() => {
    setLanguageState((prev) => {
      const next: Language = prev === "en" ? "te" : "en";
      if (typeof document !== "undefined") {
        document.documentElement.lang = next;
      }
      try {
        document.cookie = `bharatkshetra.locale=${next}; max-age=${180 * 24 * 60 * 60}; path=/; SameSite=Lax`;
        localStorage.setItem("bharatkshetra.locale", next);
      } catch {
        // Ignore
      }
      return next;
    });
  }, []);

  const t = useCallback(
    (key: string, fallback?: string): string => {
      const entry = DICTIONARY[key];
      if (entry && entry[language]) {
        return entry[language];
      }
      if (fallback !== undefined) {
        return fallback;
      }
      return key;
    },
    [language]
  );

  const isTelugu = language === "te";

  const value = useMemo(
    () => ({
      language,
      setLanguage,
      toggleLanguage,
      t,
      isTelugu,
    }),
    [language, setLanguage, toggleLanguage, t, isTelugu]
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error("useLanguage must be used within a LanguageProvider");
  }
  return context;
}
