import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const ROOT = resolve(import.meta.dirname, "../..");

function read(relPath: string): string {
  return readFileSync(resolve(ROOT, relPath), "utf8");
}

describe("centralized kumkum focus ring and 44px touch target tokens", () => {
  it("defines shared focus ring and touch target tokens and utilities in globals.css", () => {
    const css = read("src/app/globals.css");
    assert.match(css, /--color-focus:\s*var\(--bk-kumkum\);/);
    assert.match(css, /--focus-ring-width:\s*2px;/);
    assert.match(css, /--focus-ring-offset:\s*3px;/);
    assert.match(css, /--touch-target-min:\s*44px;/);
    assert.match(
      css,
      /:focus-visible[\s\S]*outline:\s*var\(--focus-ring-width\)\s+solid\s+var\(--color-focus\);/,
    );
    assert.match(
      css,
      /:focus-visible[\s\S]*outline-offset:\s*var\(--focus-ring-offset\);/,
    );
    assert.match(css, /\.bk-focus-ring:focus-visible/);
    assert.match(css, /\.bk-target\s*\{/);
    assert.match(css, /\.bk-icon-button\s*\{/);
    assert.match(css, /\.bk-field\s*\{/);
  });

  it("does not strip outlines on public forms or map pins", () => {
    const corrections = read("src/app/corrections/page.tsx");
    assert.doesNotMatch(corrections, /\bfocus:outline-none\b/);
    assert.doesNotMatch(corrections, /\boutline-none\b/);

    const notFound = read("src/app/not-found.tsx");
    assert.doesNotMatch(notFound, /\boutline-none\b/);

    const atlasLayout = read("src/components/atlas/atlas-layout.module.css");
    const pinBlock = atlasLayout.match(/\.dvara-temple-pin\)\s*\{[^}]*\}/);
    assert.ok(
      pinBlock,
      "expected .dvara-temple-pin rule in atlas-layout.module.css",
    );
    assert.doesNotMatch(pinBlock[0], /outline:\s*(none|0)/);
  });

  it("removes competing ink :focus-visible overrides in public stylesheets", () => {
    const files = [
      "src/components/atlas/atlas-layout.module.css",
      "src/components/atlas/atlas-overlays.module.css",
      "src/components/atlas/atlas-sheets.module.css",
      "src/components/atlas/explore-sheet.module.css",
      "src/components/atlas/temple-drawer.module.css",
      "src/components/site/site.module.css",
      "src/components/atlas/map-controls.module.css",
      "src/components/temple/temple-view.module.css",
    ];
    for (const file of files) {
      const content = read(file);
      assert.doesNotMatch(
        content,
        /:focus-visible[^{]*\{[^}]*outline:[^;]*var\(--(color-)?bk-ink\)/,
        `unexpected ink :focus-visible override in ${file}`,
      );
    }
  });

  it("uses the 44px minimum target token across sheets, header, filters, and map tools", () => {
    const savedSheet = read("src/components/atlas/saved-sheet.tsx");
    assert.match(savedSheet, /bk-icon-button/);

    const siteCss = read("src/components/site/site.module.css");
    assert.match(
      siteCss,
      /\.langOption\s*\{[^}]*min-width:\s*var\(--touch-target-min\);/,
    );
    assert.match(
      siteCss,
      /\.langOption\s*\{[^}]*min-height:\s*var\(--touch-target-min\);/,
    );
    assert.match(
      siteCss,
      /\.clearButton\s*\{[^}]*width:\s*var\(--touch-target-min\);/,
    );
    assert.match(
      siteCss,
      /\.token\s*\{[^}]*min-height:\s*var\(--touch-target-min\);/,
    );
    assert.match(
      siteCss,
      /\.clearAll\s*\{[^}]*min-height:\s*var\(--touch-target-min\);/,
    );

    const atlasSheetsCss = read("src/components/atlas/atlas-sheets.module.css");
    assert.match(
      atlasSheetsCss,
      /\.filtersSheetClose\s*\{[^}]*width:\s*var\(--touch-target-min\);/,
    );
    assert.match(
      atlasSheetsCss,
      /\.check\s*\{[^}]*min-height:\s*var\(--touch-target-min\);/,
    );
    assert.match(
      atlasSheetsCss,
      /\.filtersStateRow\s*\{[^}]*min-height:\s*var\(--touch-target-min\);/,
    );

    const atlasOverlaysCss = read(
      "src/components/atlas/atlas-overlays.module.css",
    );
    assert.match(
      atlasOverlaysCss,
      /\.mapTool\s*\{[^}]*width:\s*var\(--touch-target-min\);/,
    );
  });

  it("defines Gazetteer motion duration/easing tokens and enforces reduced-motion guards in globals.css", () => {
    const css = read("src/app/globals.css");

    // Gazetteer §3.6 motion tokens
    assert.match(css, /--duration-fast:\s*150ms;/);
    assert.match(css, /--duration-sheet:\s*250ms;/);
    assert.match(
      css,
      /--ease-atlas:\s*cubic-bezier\(0\.16,\s*1,\s*0\.3,\s*1\);/,
    );

    // Retired unused --ease-* tokens must not remain
    assert.doesNotMatch(css, /--ease-sanctum-out\b/);
    assert.doesNotMatch(css, /--ease-sanctum-in\b/);
    assert.doesNotMatch(css, /--ease-consecration\b/);
    assert.doesNotMatch(css, /--ease-blossom\b/);

    // Global reduced-motion rule clamps iteration count to 1
    assert.match(
      css,
      /@media\s*\(prefers-reduced-motion:\s*reduce\)\s*\{[\s\S]*?animation-iteration-count:\s*1\s*!important;/,
    );

    // .saved-skeleton-shimmer stops animating and renders static parchment under reduced motion
    assert.match(
      css,
      /@media\s*\(prefers-reduced-motion:\s*reduce\)\s*\{[\s\S]*?\.saved-skeleton-shimmer\s*\{[^}]*animation:\s*none;[^}]*background:\s*var\(--bk-paper-sunk\);/,
    );
  });
});
