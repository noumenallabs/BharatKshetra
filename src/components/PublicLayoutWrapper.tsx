"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { Footer } from "./Footer";
import { SiteHeader, SiteTabs, SiteTabsSpacer } from "./site/site-header";
import { isAtlasPath } from "./site/atlas-paths";

// One header on every page (spec 4.3). Atlas pages draw their own, with the map controls wired in.
export function PublicLayoutWrapper({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname() || "/";
  const isAdmin = pathname.startsWith("/admin");

  if (isAdmin) {
    return <>{children}</>;
  }

  if (isAtlasPath(pathname)) {
    return (
      <main
        id="main"
        tabIndex={-1}
        className="outline-none flex-1 flex flex-col"
      >
        {children}
      </main>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-canvas">
      <SiteHeader />
      <main
        id="main"
        tabIndex={-1}
        className="outline-none flex-1 flex flex-col"
      >
        {children}
      </main>
      <Footer />
      <SiteTabsSpacer />
      <SiteTabs />
    </div>
  );
}
