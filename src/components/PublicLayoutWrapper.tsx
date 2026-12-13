"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { Navbar } from "./Navbar";
import { Footer } from "./Footer";


export function PublicLayoutWrapper({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  const isAdmin = pathname?.startsWith("/admin");

  if (isAdmin) {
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
