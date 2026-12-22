"use client";

import React, {
  createContext,
  useContext,
  useState,
  useCallback,
  useMemo,
  useEffect,
} from "react";
import { useRouter } from "next/navigation";
import { Language } from "@/types";
import {
  DICTIONARY,
  translate,
  type TranslationKey,
} from "@/lib/i18n/dictionary";

export { DICTIONARY, type TranslationKey };

function useOptionalRouter() {
  try {
    return useRouter();
  } catch {
    return null;
  }
}

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  toggleLanguage: () => void;
  t: (key: TranslationKey | (string & {}), fallback?: string) => string;
  isTelugu: boolean;
}

const LanguageContext = createContext<LanguageContextType | undefined>(
  undefined,
);

function readInitialClientLanguage(): Language {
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
}

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const router = useOptionalRouter();
  const [language, setLanguageState] = useState<Language>(
    readInitialClientLanguage,
  );

  useEffect(() => {
    if (typeof document !== "undefined") {
      document.documentElement.lang = language;
    }
  }, [language]);

  const setLanguage = useCallback(
    (lang: Language) => {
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
      if (router) {
        try {
          if (typeof window !== "undefined" && window.location?.search) {
            const url = new URL(window.location.href);
            const currentParam = url.searchParams.get("lang");
            if (currentParam && currentParam !== lang) {
              url.searchParams.set("lang", lang);
              router.replace(`${url.pathname}${url.search}${url.hash}`, {
                scroll: false,
              });
              return;
            }
          }
        } catch {
          // Fall back to router.refresh()
        }
        router.refresh();
      }
    },
    [router],
  );

  const toggleLanguage = useCallback(() => {
    setLanguage(language === "en" ? "te" : "en");
  }, [language, setLanguage]);

  const t = useCallback(
    (key: TranslationKey | (string & {}), fallback?: string): string => {
      return translate(key, language, fallback);
    },
    [language],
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
    [language, setLanguage, toggleLanguage, t, isTelugu],
  );

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}

const DEFAULT_LANGUAGE_CONTEXT: LanguageContextType = {
  language: "en",
  setLanguage: () => {},
  toggleLanguage: () => {},
  t: (key, fallback) => translate(key, "en", fallback),
  isTelugu: false,
};

export function useOptionalLanguage(): LanguageContextType {
  return useContext(LanguageContext) ?? DEFAULT_LANGUAGE_CONTEXT;
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error("useLanguage must be used within a LanguageProvider");
  }
  return context;
}
