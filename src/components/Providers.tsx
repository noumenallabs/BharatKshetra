"use client";

import React from "react";
import { LanguageProvider } from "@/context/LanguageContext";
// Canonical single store: bharatkshetra.saved-temple-ids.v1 { v:1, ids, notes, updatedAt }
import { SavedPlacesProvider } from "@/context/SavedPlacesContext";

export function Providers({
  children,
  locale,
}: {
  children: React.ReactNode;
  locale: "en" | "te";
}) {
  return (
    <LanguageProvider initialLanguage={locale}>
      <SavedPlacesProvider>{children}</SavedPlacesProvider>
    </LanguageProvider>
  );
}
