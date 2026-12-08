"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { Navbar } from "./Navbar";
import { Footer } from "./Footer";


const ALL_STATE_SLUGS = new Set([
  "andaman-and-nicobar-islands", "andhra-pradesh", "arunachal-pradesh", "assam",
  "bihar", "chandigarh", "chhattisgarh", "dadra-and-nagar-haveli-and-daman-and-diu",
  "delhi", "goa", "gujarat", "haryana", "himachal-pradesh", "jammu-and-kashmir",
  "jharkhand", "karnataka", "kerala", "ladakh", "lakshadweep", "madhya-pradesh",
  "maharashtra", "manipur", "meghalaya", "mizoram", "nagaland", "odisha",
  "puducherry", "punjab", "rajasthan", "sikkim", "tamil-nadu", "telangana",
  "tripura", "uttar-pradesh", "uttarakhand", "west-bengal"
]);

export function PublicLayoutWrapper({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  const segments = (pathname || "/").split("/").filter(Boolean);
  const rootSlug = segments[0] || "";
  const isStateRoot = segments.length === 1 && ALL_STATE_SLUGS.has(rootSlug);
  const isStateDistrictAtlas =
    segments.length === 3 &&
    ALL_STATE_SLUGS.has(rootSlug) &&
    segments[1] === "districts";
  const isAtlasRoute =
    pathname === "/" ||
    isStateRoot ||
    isStateDistrictAtlas;
  const isAdmin = pathname?.startsWith("/admin");

  if (isAtlasRoute || isAdmin) {
    return (
      <main id="main" tabIndex={-1} className="outline-none flex-1 flex flex-col">
        {children}
      </main>
    );
  }

  return (
    <div className="min-h-screen flex flex-col" style={{ backgroundColor: "var(--color-jasmine-canvas)" }}>
      <Navbar />
      <main id="main" tabIndex={-1} className="outline-none flex-1 flex flex-col">
        {children}
      </main>
      <Footer />
    </div>
  );
}
