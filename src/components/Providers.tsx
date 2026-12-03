"use client";

import React from "react";
import { LanguageProvider } from "@/context/LanguageContext";
// Canonical single store: bharatkshetra.saved-temple-ids.v1 { v:1, ids, notes, updatedAt }
import { SavedPlacesProvider } from "@/context/SavedPlacesContext";
import { FilterProvider } from "@/context/FilterContext";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <LanguageProvider>
      <SavedPlacesProvider>
        <FilterProvider>{children}</FilterProvider>
      </SavedPlacesProvider>
    </LanguageProvider>
  );
}
