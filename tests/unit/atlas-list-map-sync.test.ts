import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  ALL_INDIA_OVERVIEW_BOUNDS,
  ANDHRA_PRADESH_OVERVIEW_BOUNDS,
  buildMvtHoverFilter,
  buildUnclusteredHoverPaint,
  extractTempleCoords,
  getExploreTempleKey,
  isPointInSafeViewport,
  resolveActiveHoverKey,
  resolveOverviewBounds,
  resolveSelectionCoords,
  type LngLatTuple,
} from "../../src/lib/atlas/map-sync";

const REPO_ROOT = resolve(import.meta.dirname, "../..");

describe("extractTempleCoords & getExploreTempleKey", () => {
  it("extracts [lng, lat] when both coordinates are finite numbers", () => {
    assert.deepEqual(
      extractTempleCoords({ lng: 79.3474, lat: 13.6833 }),
      [79.3474, 13.6833],
    );
  });

  it("returns null on deselection or missing/invalid coordinates", () => {
    assert.equal(extractTempleCoords(null), null);
    assert.equal(extractTempleCoords(undefined), null);
    assert.equal(extractTempleCoords({ lng: null, lat: 13.68 }), null);
    assert.equal(extractTempleCoords({ lng: 79.34, lat: undefined }), null);
    assert.equal(extractTempleCoords({ lng: Number.NaN, lat: 13.68 }), null);
    assert.equal(
      extractTempleCoords({ lng: 79.34, lat: Number.POSITIVE_INFINITY }),
      null,
    );
  });

  it("prefers slug over id to match vector tile canonical_slug keys", () => {
    assert.equal(
      getExploreTempleKey({
        id: "uuid-1",
        slug: "tirumala-venkateswara-temple",
      }),
      "tirumala-venkateswara-temple",
    );
    assert.equal(getExploreTempleKey({ id: "uuid-2", slug: "" }), "uuid-2");
    assert.equal(getExploreTempleKey({ id: "uuid-3", slug: null }), "uuid-3");
  });
});

describe("resolveSelectionCoords & safe viewport framing", () => {
  it("falls back to selectedTempleCoords when no district is active and cache is empty", () => {
    const cache = new Map<string, LngLatTuple>();
    const coords = resolveSelectionCoords(
      "tirumala-venkateswara-temple",
      [],
      cache,
      [79.3474, 13.6833],
    );
    assert.deepEqual(coords, [79.3474, 13.6833]);
  });

  it("supports ?p=<slug> deep-link fallback arriving asynchronously and caching", () => {
    const cache = new Map<string, LngLatTuple>();
    // Initial render before detail resolves: returns null
    assert.equal(
      resolveSelectionCoords(
        "srisailam-bhramaramba-mallikarjuna-temple",
        [],
        cache,
        null,
      ),
      null,
    );

    // Detail resolves with coordinates: returns fallback and caches for future lookups
    const resolved = resolveSelectionCoords(
      "srisailam-bhramaramba-mallikarjuna-temple",
      [],
      cache,
      [78.8686, 16.0736],
    );
    assert.deepEqual(resolved, [78.8686, 16.0736]);
    if (resolved) {
      cache.set("srisailam-bhramaramba-mallikarjuna-temple", resolved);
    }

    // Subsequent lookup hits cache even if fallback is cleared
    assert.deepEqual(
      resolveSelectionCoords(
        "srisailam-bhramaramba-mallikarjuna-temple",
        [],
        cache,
        null,
      ),
      [78.8686, 16.0736],
    );
  });

  it("prefers districtTemples over cache and fallback", () => {
    const cache = new Map<string, LngLatTuple>([
      ["kanaka-durga-temple", [80.1, 16.1]],
    ]);
    const coords = resolveSelectionCoords(
      "kanaka-durga-temple",
      [{ id: "kanaka-durga-temple", lng: 80.6061, lat: 16.5151 }],
      cache,
      [80.0, 16.0],
    );
    assert.deepEqual(coords, [80.6061, 16.5151]);
  });

  it("ignores non-finite fallback coordinates", () => {
    const cache = new Map<string, LngLatTuple>();
    assert.equal(
      resolveSelectionCoords("bad-coords", [], cache, [Number.NaN, 16.5]),
      null,
    );
  });

  it("skips flying when the projected point is already in the middle 60% of the padded viewport", () => {
    const padding = { top: 0, right: 0, bottom: 100, left: 380 };
    // Visible area: x in [380, 1280] (innerW = 900, middle 60% = [560, 1100])
    //               y in [0, 700]    (innerH = 700, middle 60% = [140, 560])
    assert.equal(
      isPointInSafeViewport({ x: 830, y: 350 }, 1280, 800, padding),
      true,
    );
    assert.equal(
      isPointInSafeViewport({ x: 420, y: 350 }, 1280, 800, padding),
      false,
    );
    assert.equal(
      isPointInSafeViewport({ x: 830, y: 650 }, 1280, 800, padding),
      false,
    );
  });
});

describe("hover filter and unclustered pin paint synchronization", () => {
  it("gives canvas pointer hover precedence over list hover and clears cleanly", () => {
    assert.equal(
      resolveActiveHoverKey("pointer-slug", "list-slug"),
      "pointer-slug",
    );
    assert.equal(resolveActiveHoverKey(null, "list-slug"), "list-slug");
    assert.equal(resolveActiveHoverKey(null, null), null);
    assert.equal(resolveActiveHoverKey(null, undefined), null);
  });

  it("builds temples-mvt-hover filter expression for hovered temple slug", () => {
    assert.deepEqual(buildMvtHoverFilter(null), ["boolean", false]);
    assert.deepEqual(buildMvtHoverFilter("srisailam-mallikarjuna"), [
      "==",
      ["to-string", ["coalesce", ["get", "canonical_slug"], ["get", "id"]]],
      "srisailam-mallikarjuna",
    ]);
  });

  it("builds temples-unclustered hover paint expressions and resets when cleared", () => {
    const colors = { selected: "#b83b24", ink: "#1d1c16", inkMuted: "#59413c" };
    const idle = buildUnclusteredHoverPaint(null, colors);
    assert.equal(idle.circleStrokeWidth, 1.5);
    assert.deepEqual(idle.circleRadius, [
      "case",
      ["boolean", ["get", "selected"], false],
      7,
      6,
    ]);

    const hovered = buildUnclusteredHoverPaint("kanaka-durga-temple", colors);
    assert.deepEqual(hovered.circleStrokeWidth, [
      "case",
      [
        "==",
        ["to-string", ["coalesce", ["get", "canonical_slug"], ["get", "id"]]],
        "kanaka-durga-temple",
      ],
      2.5,
      1.5,
    ]);
    assert.deepEqual(hovered.circleRadius, [
      "case",
      ["boolean", ["get", "selected"], false],
      7,
      [
        "==",
        ["to-string", ["coalesce", ["get", "canonical_slug"], ["get", "id"]]],
        "kanaka-durga-temple",
      ],
      9,
      6,
    ]);
  });
});

describe("resolveOverviewBounds for Reset view", () => {
  it("prefers cached overviewBoundsRef when available", () => {
    const cached: [LngLatTuple, LngLatTuple] = [
      [77, 13],
      [84, 19],
    ];
    assert.deepEqual(
      resolveOverviewBounds(cached, "andhra-pradesh", []),
      cached,
    );
  });

  it("falls back to pan-India or Andhra Pradesh bounds when overviewBoundsRef is null", () => {
    assert.deepEqual(
      resolveOverviewBounds(null, "all", []),
      ALL_INDIA_OVERVIEW_BOUNDS,
    );
    assert.deepEqual(
      resolveOverviewBounds(null, "pan-india", []),
      ALL_INDIA_OVERVIEW_BOUNDS,
    );
    assert.deepEqual(
      resolveOverviewBounds(null, undefined, []),
      ALL_INDIA_OVERVIEW_BOUNDS,
    );
    assert.deepEqual(
      resolveOverviewBounds(null, "andhra-pradesh", []),
      ANDHRA_PRADESH_OVERVIEW_BOUNDS,
    );
  });

  it("computes padded bounds from district centroids for other states", () => {
    const bounds = resolveOverviewBounds(null, "tamil-nadu", [
      { centroidLng: 78.0, centroidLat: 10.0 },
      { centroidLng: 80.0, centroidLat: 13.0 },
    ]);
    assert.deepEqual(bounds, [
      [77.4, 9.4],
      [80.6, 13.6],
    ]);
  });

  it("returns null when non-AP state has no district centroids", () => {
    assert.equal(resolveOverviewBounds(null, "kerala", []), null);
  });
});

describe("Atlas component wiring verification", () => {
  it("wires selectedTempleCoords, onSelectedCoords, and onHover in AtlasShell and ExploreSheet", () => {
    const shellSource = readFileSync(
      resolve(REPO_ROOT, "src/components/atlas/atlas-shell.tsx"),
      "utf8",
    );
    const sheetSource = readFileSync(
      resolve(REPO_ROOT, "src/components/atlas/explore-sheet.tsx"),
      "utf8",
    );

    assert.match(shellSource, /selectedTempleCoords=\{selectedTempleCoords\}/);
    assert.match(shellSource, /hoveredTemple=\{hoveredTemple\}/);
    assert.match(shellSource, /onHover=\{setHoveredTemple\}/);
    assert.match(shellSource, /onSelectedCoords=\{handleSelectedCoords\}/);
    assert.match(sheetSource, /onHover\?\.\(getExploreTempleKey\(t\)\)/);
    assert.match(sheetSource, /onSelectedCoords\?\.\(coords\)/);
  });

  it("exposes Reset view with RotateCcw in the live AtlasMap toolbar and refits overview bounds", () => {
    const mapSource = readFileSync(
      resolve(REPO_ROOT, "src/components/atlas/atlas-map.tsx"),
      "utf8",
    );

    assert.match(
      mapSource,
      /import \{ ZoomIn, ZoomOut, RotateCcw \} from "lucide-react"/,
    );
    assert.match(
      mapSource,
      /resolveOverviewBounds\(\s*overviewBoundsRef\.current,\s*stateSlug,\s*districts,?\s*\)/,
    );

    const liveToolbarMatch = mapSource.match(
      /role="group"\s+aria-label="Map controls"/,
    );
    assert.ok(
      liveToolbarMatch?.index !== undefined,
      "live toolbar should exist",
    );
    const liveToolbarStart = liveToolbarMatch.index;
    const liveToolbarSlice = mapSource.slice(
      liveToolbarStart,
      liveToolbarStart + 2000,
    );
    assert.match(liveToolbarSlice, /title="Reset view"/);
    assert.match(liveToolbarSlice, /onClick=\{handleReset\}/);
    assert.match(liveToolbarSlice, /<RotateCcw size=\{18\} \/>/);
  });
});
