"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { Navbar } from "./Navbar";
import { Footer } from "./Footer";


export function PublicLayoutWrapper({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isAtlasRoute =
    pathname === "/" ||
    pathname === "/andhra-pradesh" ||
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
