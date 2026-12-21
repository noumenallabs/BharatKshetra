import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const ROOT = resolve(import.meta.dirname, "../..");

function read(relPath: string): string {
  return readFileSync(resolve(ROOT, relPath), "utf8");
}

describe("print stylesheet and itinerary chrome hiding", () => {
  it("defines @page, @media print, white paper background, dark ink, and .print-avoid-break in globals.css", () => {
    const css = read("src/app/globals.css");
    assert.match(css, /@page\s*\{[^}]*margin:/);
    assert.match(css, /@media\s+print\s*\{/);
    assert.match(
      css,
      /@media\s+print\s*\{[\s\S]*background:\s*#ffffff\s*!important;/,
    );
    assert.match(
      css,
      /@media\s+print\s*\{[\s\S]*color:\s*#1a1a1a\s*!important;/,
    );
    assert.match(css, /\.print-avoid-break\s*\{[^}]*break-inside:\s*avoid;/);
  });

  it("hides shared site chrome in print across SiteHeader, SiteTabs, SiteTabsSpacer, and Footer", () => {
    const siteHeader = read("src/components/site/site-header.tsx");
    assert.match(siteHeader, /<header[\s\S]*?print:hidden/);
    assert.match(
      siteHeader,
      /export function SiteTabs[\s\S]*?<nav[\s\S]*?print:hidden/,
    );
    assert.match(
      siteHeader,
      /export function SiteTabsSpacer[\s\S]*?print:hidden/,
    );

    const siteCss = read("src/components/site/site.module.css");
    assert.match(
      siteCss,
      /@media\s+print\s*\{[\s\S]*\.header,\s*\.tabs,\s*\.tabsSpacer\s*\{[^}]*display:\s*none\s*!important;/,
    );

    const footer = read("src/components/Footer.tsx");
    assert.match(footer, /<footer[^>]*print:hidden/);
  });

  it("hides interactive controls and WebGL map and protects waypoint cards in route-view.tsx", () => {
    const routeView = read("src/components/circuits/route-view.tsx");

    // Sub-navigation bar hidden in print
    assert.match(
      routeView,
      /Sub-navigation bar[\s\S]*?<div[\s\S]*?print:hidden/,
    );
    // Hero action buttons hidden in print
    assert.match(routeView, /Action Buttons[\s\S]*?<div[^>]*print:hidden/);
    // WebGL CircuitRouteMap wrapped in a print:hidden container
    assert.match(
      routeView,
      /<div\s+className="print:hidden">\s*<CircuitRouteMap/,
    );
    // Waypoint cards avoid page breaks and flatten shadows in print
    assert.match(
      routeView,
      /<article[\s\S]*?break-inside-avoid[\s\S]*?print:shadow-none/,
    );
    // Waypoint action links hidden in print
    assert.match(routeView, /Waypoint Actions[\s\S]*?<div[\s\S]*?print:hidden/);
  });

  it("protects stop cards, hides note inputs and footer links, and renders conditional print notes in saved/page.tsx", () => {
    const savedPage = read("src/app/saved/page.tsx");

    // Stop cards avoid page breaks
    assert.match(
      savedPage,
      /<article[\s\S]*?data-testid="itinerary-stop-card"[\s\S]*?break-inside-avoid/,
    );
    // Inline note input wrapper hidden in print
    assert.match(
      savedPage,
      /Inline Cream Note Input[\s\S]*?<div[\s\S]*?print:hidden/,
    );
    // Conditional plain-text note rendered only when non-empty
    assert.match(
      savedPage,
      /noteValue\.trim\(\)\.length\s*>\s*0[\s\S]*?<p[\s\S]*?hidden[\s\S]*?print:block/,
    );
    // Per-card footer links hidden in print
    assert.match(savedPage, /Footer Links[\s\S]*?<div[\s\S]*?print:hidden/);
  });
});
