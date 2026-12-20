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
});
