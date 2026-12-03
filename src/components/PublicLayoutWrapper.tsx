"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { Navbar } from "./Navbar";
import { Footer } from "./Footer";


export function PublicLayoutWrapper({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const ALL_STATE_SLUGS = new Set([
    "andaman-and-nicobar-islands", "andhra-pradesh", "arunachal-pradesh", "assam",
    "bihar", "chandigarh", "chhattisgarh", "dadra-and-nagar-haveli-and-daman-and-diu",
    "delhi", "goa", "gujarat", "haryana", "himachal-pradesh", "jammu-and-kashmir",
    "jharkhand", "karnataka", "kerala", "ladakh", "lakshadweep", "madhya-pradesh",
    "maharashtra", "manipur", "meghalaya", "mizoram", "nagaland", "odisha",
    "puducherry", "punjab", "rajasthan", "sikkim", "tamil-nadu", "telangana",
    "tripura", "uttar-pradesh", "uttarakhand", "west-bengal"
  ]);

  const rootSlug = pathname?.split("/")[1] || "";
  const isAtlasRoute =
    pathname === "/" ||
    ALL_STATE_SLUGS.has(rootSlug) ||
    pathname?.startsWith("/andhra-pradesh/districts");
  const isAdmin = pathname?.startsWith("/admin");

  if (isAtlasRoute || isAdmin) {
    return <>{children}</>;
  }

  return (
    <div className="min-h-screen flex flex-col" style={{ backgroundColor: "var(--color-jasmine-canvas)" }}>
      <Navbar />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  );
}
