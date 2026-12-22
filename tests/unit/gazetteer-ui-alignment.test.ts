import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  buildPopulatedVisitRows,
  cleanVisitValue,
} from "../../src/components/temple/visit-rows";

const ROOT = resolve(process.cwd());

function readSource(relPath: string): string {
  return readFileSync(resolve(ROOT, relPath), "utf8");
}

describe("buildPopulatedVisitRows", () => {
  it("returns an empty list when visit info is missing or all six fields are blank", () => {
    assert.deepEqual(buildPopulatedVisitRows(undefined), []);
    assert.deepEqual(buildPopulatedVisitRows(null), []);
    assert.deepEqual(
      buildPopulatedVisitRows({
        morning: "",
        evening: "   ",
        bestWindow: undefined,
        etiquette: "",
        accessibility: " ",
        transport: "",
      }),
      [],
    );
  });

  it("returns only populated rows in canonical order with trimmed values", () => {
    assert.deepEqual(
      buildPopulatedVisitRows({
        morning: " 6:00 AM – 12:00 PM ",
        evening: "   ",
        transport: "Kakinada Town railway station",
      }),
      [
        { label: "Morning hours", value: "6:00 AM – 12:00 PM" },
        { label: "Getting there", value: "Kakinada Town railway station" },
      ],
    );
  });

  it("returns all six rows when every field is populated", () => {
    const rows = buildPopulatedVisitRows({
      morning: "6:00 AM – 12:30 PM",
      evening: "4:00 PM – 8:30 PM",
      bestWindow: "Kartika Masam",
      etiquette: "Traditional attire",
      accessibility: "Step-free ramp at main entrance",
      transport: "5 km from bus stand",
    });
    assert.equal(rows.length, 6);
    assert.equal(cleanVisitValue("  ok  "), "ok");
    assert.equal(cleanVisitValue(null), null);
  });
});

describe("Gazetteer spec alignment across public UI components", () => {
  it("styles .directions with ink fill and paper text and renders an unverified banner fallback", () => {
    const css = readSource("src/components/temple/temple-view.module.css");
    const tsx = readSource("src/components/temple/temple-view.tsx");
    assert.match(
      css,
      /\.directions\s*\{[^}]*background:\s*var\(--color-text-primary\)/,
    );
    assert.match(css, /\.directions\s*\{[^}]*color:\s*var\(--color-canvas\)/);
    assert.doesNotMatch(
      css,
      /\.directions\s*\{[^}]*background:\s*var\(--color-accent\)/,
    );
    assert.match(
      css,
      /\.unverified\s*\{[^}]*var\(--color-status-unverified-wash\)/,
    );
    assert.match(tsx, /className=\{styles\.unverified\}/);
  });

  it("omits duplicate '| Bharat Kshetra' suffix in circuits page metadata", () => {
    const src = readSource("src/app/circuits/page.tsx");
    assert.match(
      src,
      /title:\s*"Sacred circuits and pilgrimage routes"/,
      "circuits title should not repeat site suffix",
    );
    assert.doesNotMatch(
      src,
      /title:\s*"[^"]*\|\s*Bharat Kshetra/,
      "root layout template already appends | Bharat Kshetra",
    );
  });

  it("removes internal admin instructions, raw fetchError output, and 'illustrative' copy from TempleDrawer", () => {
    const src = readSource("src/components/atlas/temple-drawer.tsx");
    assert.doesNotMatch(src, /Admin → Temples/);
    assert.doesNotMatch(src, /<small[^>]*>\{fetchError\}<\/small>/);
    assert.doesNotMatch(src, /These statements are illustrative/i);
    assert.match(
      src,
      /separate official record, scholarly interpretation, and oral tradition/i,
    );
  });

  it("uses shortened mobile-friendly placeholders while keeping descriptive omnibox aria-label", () => {
    const omnibox = readSource("src/components/site/omnibox.tsx");
    assert.match(omnibox, /"Search temples or towns"/);
    assert.match(
      omnibox,
      /"Search temples, towns, circuits and states"/,
      "omnibox aria-label should remain descriptive",
    );

    const search = readSource("src/app/search/page.tsx");
    assert.match(search, /t\("search_placeholder"\)/);
    const dictionary = readSource("src/lib/i18n/dictionary.ts");
    assert.match(dictionary, /"Search temples, deities, or circuits"/);

    const corrections = readSource("src/app/corrections/page.tsx");
    assert.match(corrections, /placeholder="Search temple name"/);
    assert.match(corrections, /placeholder="Book, inscription, or source URL"/);
  });

  it("applies display font to /about and /corrections H1 headings", () => {
    const about = readSource("src/app/about/page.tsx");
    assert.match(about, /font-display|fontFamily:\s*"var\(--font-display\)"/);
    assert.doesNotMatch(
      about,
      /fontFamily:\s*language === "te" \? "var\(--font-telugu\)" : "var\(--font-sans\)"/,
    );

    const corrections = readSource("src/app/corrections/page.tsx");
    assert.match(
      corrections,
      /font-display|fontFamily:\s*"var\(--font-display\)"/,
    );
    assert.doesNotMatch(
      corrections,
      /fontFamily:\s*language === "te" \? "var\(--font-telugu\)" : "var\(--font-sans\)"/,
    );
  });

  it("omits autoFocus and suppresses idle zero-result count on /search while keeping role='status' mounted", () => {
    const search = readSource("src/app/search/page.tsx");
    assert.doesNotMatch(
      search,
      /\bautoFocus\b/,
      "/search input should not set autoFocus on load",
    );
    assert.match(search, /role="status"/);
    assert.match(
      search,
      /query\.trim\(\)\s*===\s*""\s*&&\s*selectedType\s*===\s*"all"\s*&&\s*selectedSetting\s*===\s*"all"\s*&&\s*!isLoading/,
      "idle empty guard should hide zero-result count when query and filters are default",
    );
  });

  it("uses 1px hairline border on .mapDock, conditional .summary divider, and muted decorative Atlas icons", () => {
    const css = readSource("src/components/atlas/atlas-overlays.module.css");
    const dock = readSource("src/components/atlas/map-dock.tsx");

    assert.match(
      css,
      /\.mapDock\s*\{[^}]*border-top:\s*1px solid var\(--color-border\);/,
    );
    assert.doesNotMatch(
      css,
      /\.mapDock\s*\{[^}]*border-top:\s*2px solid var\(--color-text-primary\);/,
    );
    assert.doesNotMatch(
      css,
      /\.summary\s*\{[^}]*border-right:/,
      ".summary should not render an unconditional right divider",
    );
    assert.match(
      css,
      /\.summaryWithDivider\s*\{[^}]*border-right:\s*1px solid var\(--color-border\);/,
    );
    assert.match(
      dock,
      /showChoropleth\s*\?\s*` \$\{styles\.summaryWithDivider\}`/,
    );

    assert.match(
      css,
      /\.summaryItem svg\s*\{[^}]*color:\s*var\(--color-text-muted\);/,
    );
    assert.match(
      css,
      /\.legend small svg\s*\{[^}]*color:\s*var\(--color-text-muted\);/,
    );
    assert.match(
      css,
      /\.legendHollowPin\s*\{[^}]*border:\s*1\.5px solid var\(--color-text-muted\);/,
    );
    assert.match(
      css,
      /\.routeBand h2 svg\s*\{[^}]*color:\s*var\(--color-text-muted\);/,
    );
    assert.match(
      css,
      /\.routesEmptyLink\s*\{[^}]*color:\s*var\(--color-text-primary\);/,
    );
  });

  it("styles the active header language toggle with ink fill and paper text without kumkum underline", () => {
    const css = readSource("src/components/site/site.module.css");
    const activeRule = css.match(
      /\.langOption\[aria-pressed="true"\]\s*\{[^}]*\}/,
    );
    assert.ok(activeRule, 'expected .langOption[aria-pressed="true"] rule');
    assert.match(activeRule[0], /background:\s*var\(--bk-ink\);/);
    assert.match(activeRule[0], /color:\s*var\(--bk-paper\);/);
    assert.doesNotMatch(activeRule[0], /var\(--bk-kumkum\)/);
  });

  it("frames Circuits error and empty states with InlineFeedbackBanner, router.refresh(), and atlas links", () => {
    const circuits = readSource("src/components/circuits/circuits-list.tsx");
    const dict = readSource("src/lib/i18n/dictionary.ts");

    assert.match(circuits, /InlineFeedbackBanner/);
    assert.match(circuits, /variant="error"/);
    assert.match(circuits, /router\.refresh\(\)/);
    assert.match(circuits, /href="\/"/);
    assert.match(
      circuits,
      /border-border\s+bg-surface|bg-surface\s+border\s+border-border/,
    );
    assert.doesNotMatch(circuits, /<p role="alert" className="mt-8">/);

    assert.match(dict, /circuits_try_again:/);
    assert.match(dict, /circuits_back_to_atlas:/);
    assert.match(dict, /circuits_empty_guidance:/);
  });
});
