import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  buildCircuitKey,
  buildCircuitRouteGeoJson,
  computeCircuitBounds,
  formatStopShortName,
  getCircuitBannerCopy,
  parseCircuitOverlayPayload,
  shouldFitCircuitBounds,
  type AtlasCircuitOverlay,
} from "../../src/lib/atlas/circuit-overlay";
import {
  EMPTY_ATLAS_STATE,
  isHistoryStep,
  parseAtlasState,
  serializeAtlasState,
} from "../../src/lib/atlas/url-state";

const REPO_ROOT = resolve(import.meta.dirname, "../..");

const SAMPLE_ROUTE_PAYLOAD = {
  id: "route-pancharama",
  slug: "pancharama-kshetras",
  title: {
    en: "Pancharama Kshetras",
    te: "పంచారామ క్షేత్రాలు",
  },
  summary: {
    en: "Five sacred Shiva shrines of Andhra Pradesh",
    te: "ఆంధ్రప్రదేశ్‌లోని ఐదు ప్రసిద్ధ శివ క్షేత్రాలు",
  },
  theme: "Shaiva pilgrimage",
  stops: [
    {
      id: "s-2",
      stopOrder: 2,
      templeId: "t-2",
      templeSlug: "bhimeswara-swamy-draksharamam",
      name: {
        primary: "Bhimeswara Swamy Temple, Draksharamam",
        local: "ద్రాక్షారామం",
      },
      location: { latitude: 16.7928, longitude: 82.0631 },
      note: { en: "Second stop", te: null },
    },
    {
      id: "s-1",
      stopOrder: 1,
      templeId: "t-1",
      templeSlug: "amareswara-swamy-amaravati",
      name: { primary: "Amareswara Swamy Temple, Amaravati", local: "అమరావతి" },
      location: { latitude: 16.573, longitude: 80.3575 },
      note: { en: "First stop", te: "మొదటి క్షేత్రం" },
    },
    {
      id: "s-3",
      stopOrder: 3,
      templeId: "t-3",
      templeSlug: "unmapped-stop",
      name: { primary: "Unmapped Shrine", local: null },
      location: { latitude: null, longitude: null },
      note: { en: null, te: null },
    },
  ],
};

describe("parseCircuitOverlayPayload", () => {
  it("normalizes /api/v1/routes/{slug} payload, sorts by stopOrder, and filters unmapped stops", () => {
    const parsed = parseCircuitOverlayPayload(
      SAMPLE_ROUTE_PAYLOAD,
      "fallback-slug",
    );
    assert.ok(parsed);
    assert.equal(parsed.id, "route-pancharama");
    assert.equal(parsed.slug, "pancharama-kshetras");
    assert.equal(parsed.titleEn, "Pancharama Kshetras");
    assert.equal(parsed.titleTe, "పంచారామ క్షేత్రాలు");
    assert.equal(parsed.totalStopCount, 3);
    assert.equal(parsed.stops.length, 2);
    assert.equal(parsed.stops[0].order, 1);
    assert.equal(parsed.stops[0].templeSlug, "amareswara-swamy-amaravati");
    assert.equal(parsed.stops[1].order, 2);
    assert.equal(parsed.stops[1].templeSlug, "bhimeswara-swamy-draksharamam");
  });

  it("handles wrapped { data } payloads, string coordinates, and rejects out-of-range coordinates", () => {
    const parsed = parseCircuitOverlayPayload(
      {
        data: {
          slug: "coastal-shrines",
          title_en: "Coastal Shrines",
          stops: [
            {
              stopOrder: 1,
              templeSlug: "valid-shrine",
              templeNameEn: "Valid Shrine",
              latitude: "15.5",
              longitude: "80.1",
            },
            {
              stopOrder: 2,
              templeSlug: "bad-shrine",
              latitude: 120,
              longitude: 80.1,
            },
          ],
        },
      },
      "coastal-shrines",
    );
    assert.ok(parsed);
    assert.equal(parsed.titleEn, "Coastal Shrines");
    assert.equal(parsed.totalStopCount, 2);
    assert.equal(parsed.stops.length, 1);
    assert.equal(parsed.stops[0].lat, 15.5);
    assert.equal(parsed.stops[0].lng, 80.1);
  });

  it("returns null for non-object payloads", () => {
    assert.equal(parseCircuitOverlayPayload(null, "pancharama"), null);
    assert.equal(parseCircuitOverlayPayload("bad", "pancharama"), null);
  });
});

describe("buildCircuitRouteGeoJson & computeCircuitBounds", () => {
  it("builds a LineString feature for 2+ stops and empty features for < 2 stops", () => {
    assert.deepEqual(buildCircuitRouteGeoJson([]), {
      type: "FeatureCollection",
      features: [],
    });
    assert.deepEqual(buildCircuitRouteGeoJson([{ lng: 80.35, lat: 16.57 }]), {
      type: "FeatureCollection",
      features: [],
    });

    const geojson = buildCircuitRouteGeoJson([
      { lng: 80.3575, lat: 16.573 },
      { lng: 82.0631, lat: 16.7928 },
    ]);
    assert.equal(geojson.features.length, 1);
    assert.equal(geojson.features[0].geometry.type, "LineString");
    assert.deepEqual(geojson.features[0].geometry.coordinates, [
      [80.3575, 16.573],
      [82.0631, 16.7928],
    ]);
  });

  it("computes bounding box across mapped stops and returns null for < 2 stops", () => {
    assert.equal(computeCircuitBounds([]), null);
    assert.equal(computeCircuitBounds([{ lng: 80.35, lat: 16.57 }]), null);
    assert.deepEqual(
      computeCircuitBounds([
        { lng: 80.3575, lat: 16.573 },
        { lng: 82.0631, lat: 16.7928 },
        { lng: 81.5, lat: 16.2 },
      ]),
      [
        [80.3575, 16.2],
        [82.0631, 16.7928],
      ],
    );
  });
});

describe("shouldFitCircuitBounds, buildCircuitKey & formatStopShortName", () => {
  it("skips fitting when an explicit camera param is present or already fitted", () => {
    assert.equal(
      shouldFitCircuitBounds({
        hasExplicitCamera: true,
        stopsCount: 5,
        lastFittedCircuitKey: null,
        nextCircuitKey: "pancharama::1",
      }),
      false,
    );
    assert.equal(
      shouldFitCircuitBounds({
        hasExplicitCamera: false,
        stopsCount: 0,
        lastFittedCircuitKey: null,
        nextCircuitKey: "pancharama::",
      }),
      false,
    );
    assert.equal(
      shouldFitCircuitBounds({
        hasExplicitCamera: false,
        stopsCount: 2,
        lastFittedCircuitKey: "pancharama::1",
        nextCircuitKey: "pancharama::1",
      }),
      false,
    );
    assert.equal(
      shouldFitCircuitBounds({
        hasExplicitCamera: false,
        stopsCount: 2,
        lastFittedCircuitKey: null,
        nextCircuitKey: "pancharama::1",
      }),
      true,
    );
  });

  it("builds a stable circuit key and truncates long stop names", () => {
    assert.equal(buildCircuitKey(null), "");
    const parsed = parseCircuitOverlayPayload(
      SAMPLE_ROUTE_PAYLOAD,
      "pancharama-kshetras",
    ) as AtlasCircuitOverlay;
    assert.match(
      buildCircuitKey(parsed),
      /^pancharama-kshetras::1:amareswara-swamy-amaravati:/,
    );
    assert.equal(formatStopShortName("Amaravati"), "Amaravati");
    assert.equal(
      formatStopShortName("Amareswara Swamy Temple, Amaravati"),
      "Amareswara Swamy Tem…",
    );
  });
});

describe("getCircuitBannerCopy (English & Telugu)", () => {
  const readyCircuit = parseCircuitOverlayPayload(
    SAMPLE_ROUTE_PAYLOAD,
    "pancharama-kshetras",
  ) as AtlasCircuitOverlay;

  it("returns null when idle", () => {
    assert.equal(getCircuitBannerCopy("en", { status: "idle" }, false), null);
  });

  it("returns localized loading copy", () => {
    const en = getCircuitBannerCopy(
      "en",
      { status: "loading", slug: "pancharama-kshetras" },
      false,
    );
    const te = getCircuitBannerCopy(
      "te",
      { status: "loading", slug: "pancharama-kshetras" },
      false,
    );
    assert.equal(en?.title, "Loading circuit…");
    assert.equal(te?.title, "యాత్రా పథాన్ని లోడ్ చేస్తోంది…");
    assert.equal(en?.showCircuitLink, false);
  });

  it("returns localized ready copy for partial, full, zero-mapped, and no-WebGL states", () => {
    const partialEn = getCircuitBannerCopy(
      "en",
      { status: "ready", slug: readyCircuit.slug, circuit: readyCircuit },
      false,
    );
    assert.equal(partialEn?.title, "Pancharama Kshetras");
    assert.equal(partialEn?.subtitle, "2 of 3 stops mapped");
    assert.equal(partialEn?.notice, null);
    assert.equal(partialEn?.showCircuitLink, true);

    const partialTe = getCircuitBannerCopy(
      "te",
      { status: "ready", slug: readyCircuit.slug, circuit: readyCircuit },
      false,
    );
    assert.equal(partialTe?.title, "పంచారామ క్షేత్రాలు");
    assert.equal(partialTe?.subtitle, "3 లో 2 క్షేత్రాలు మ్యాప్ చేయబడ్డాయి");

    const fullEn = getCircuitBannerCopy(
      "en",
      {
        status: "ready",
        slug: readyCircuit.slug,
        circuit: { ...readyCircuit, totalStopCount: 2 },
      },
      false,
    );
    assert.equal(fullEn?.subtitle, "2 mapped stops");

    const unmappedEn = getCircuitBannerCopy(
      "en",
      {
        status: "ready",
        slug: readyCircuit.slug,
        circuit: { ...readyCircuit, stops: [], totalStopCount: 3 },
      },
      false,
    );
    assert.equal(unmappedEn?.subtitle, "0 of 3 stops mapped");
    assert.match(unmappedEn?.notice ?? "", /coordinates/i);

    const fallbackEn = getCircuitBannerCopy(
      "en",
      { status: "ready", slug: readyCircuit.slug, circuit: readyCircuit },
      true,
    );
    assert.match(fallbackEn?.notice ?? "", /WebGL/i);
  });

  it("returns localized error copy for not-found and network failures", () => {
    const notFoundEn = getCircuitBannerCopy(
      "en",
      {
        status: "error",
        slug: "unknown-slug",
        errorKind: "not-found",
        message: "Not found",
      },
      false,
    );
    assert.equal(notFoundEn?.title, "Circuit not found");
    assert.equal(notFoundEn?.showRetry, false);
    assert.equal(notFoundEn?.showCircuitLink, false);
    assert.match(notFoundEn?.notice ?? "", /unknown-slug/);

    const networkTe = getCircuitBannerCopy(
      "te",
      {
        status: "error",
        slug: "pancharama-kshetras",
        errorKind: "network",
        message: "HTTP 500",
      },
      false,
    );
    assert.equal(networkTe?.title, "యాత్రా పథాన్ని లోడ్ చేయలేకపోయింది");
    assert.equal(networkTe?.showRetry, true);
    assert.equal(networkTe?.showCircuitLink, true);
  });
});

describe("Atlas URL history transitions for circuit param", () => {
  it("treats opening, switching, and dismissing a circuit as browser history steps", () => {
    const none = { ...EMPTY_ATLAS_STATE };
    const withCircuit = { ...EMPTY_ATLAS_STATE, circuit: "pancharama" };
    const otherCircuit = { ...EMPTY_ATLAS_STATE, circuit: "divya-desams" };

    assert.equal(isHistoryStep(none, withCircuit), true);
    assert.equal(isHistoryStep(withCircuit, otherCircuit), true);
    assert.equal(isHistoryStep(withCircuit, none), true);

    const serialized = serializeAtlasState({
      ...withCircuit,
      place: "amareswara-swamy-amaravati",
    });
    assert.equal(serialized, "p=amareswara-swamy-amaravati&c=pancharama");

    const cleared = serializeAtlasState({
      ...parseAtlasState(new URLSearchParams(serialized)),
      circuit: null,
    });
    assert.equal(cleared, "p=amareswara-swamy-amaravati");
  });
});

describe("AtlasShell and AtlasMap circuit overlay wiring", () => {
  it("wires activeCircuitSlug, AbortController route fetch, URL sync, and CircuitBanner in AtlasShell", () => {
    const shellSource = readFileSync(
      resolve(REPO_ROOT, "src/components/atlas/atlas-shell.tsx"),
      "utf8",
    );
    assert.match(shellSource, /initialUrlState\.circuit/);
    assert.match(shellSource, /setActiveCircuitSlug\(state\.circuit\)/);
    assert.match(
      shellSource,
      /\/api\/v1\/routes\/\$\{encodeURIComponent\(activeCircuitSlug\)\}/,
    );
    assert.match(shellSource, /new AbortController\(\)/);
    assert.match(shellSource, /circuit:\s*activeCircuitSlug/);
    assert.match(shellSource, /<CircuitBanner/);
    assert.match(shellSource, /activeCircuit=\{/);
  });

  it("wires route GeoJSON layer, numbered stop markers, bounds fitting, and cleanup in AtlasMap", () => {
    const mapSource = readFileSync(
      resolve(REPO_ROOT, "src/components/atlas/atlas-map.tsx"),
      "utf8",
    );
    assert.match(mapSource, /activeCircuit\?:\s*AtlasCircuitOverlay \| null/);
    assert.match(mapSource, /atlas-circuit-route-line/);
    assert.match(mapSource, /data-circuit-stop-marker/);
    assert.match(mapSource, /onTempleSelectRef\.current\(stop\.templeSlug\)/);
    assert.match(mapSource, /shouldFitCircuitBounds/);
    assert.match(
      mapSource,
      /fitCircuitCamera\(map, activeCircuit, motionMs\(400\)\)/,
    );
  });
});
