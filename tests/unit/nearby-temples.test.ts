import { describe, it } from "node:test";
import assert from "node:assert";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  buildExploreNearbyMapHref,
  buildNearbyTemplesApiUrl,
  DEFAULT_NEARBY_LIMIT,
  normalizeNearbyTemplesResponse,
  type NearbyTemple,
} from "@/lib/domain/nearby-temples";
import { templeRepository } from "@/lib/repositories/temple-repository";
import { CanonicalTempleView } from "@/components/temple/temple-view";
import type { TempleDetail } from "@/lib/domain/temple-detail";
import { SavedPlacesProvider } from "@/context/SavedPlacesContext";

function buildTempleDetailFixture(
  overrides: Partial<TempleDetail> = {},
): TempleDetail {
  return {
    id: "11111111-1111-1111-1111-111111111111",
    slug: "kanaka-durga-temple",
    name: "Kanaka Durga Temple",
    nameTe: "కనక దుర్గ ఆలయం",
    locality: "Indrakeeladri",
    stateSlug: "andhra-pradesh",
    stateName: "Andhra Pradesh",
    districtName: "NTR",
    districtSlug: "ntr",
    districtNameTe: "ఎన్టీఆర్",
    deity: "Shakta",
    setting: "Hill",
    settingIcon: "mountain",
    lat: 16.5151,
    lng: 80.6061,
    overview: "Hilltop Shakta kshetram overlooking the Krishna River.",
    specialities: [],
    features: [],
    facilities: [],
    media: [],
    festivals: [],
    relatedRoutes: [],
    history: [],
    visit: {},
    sourceStatus: "Editorially reviewed",
    evidenceTier: "governed",
    ...overrides,
  };
}

const SAMPLE_NEARBY: NearbyTemple[] = [
  {
    id: "22222222-2222-2222-2222-222222222222",
    slug: "undavalli-caves-shrine",
    stateSlug: "andhra-pradesh",
    name: "Undavalli Caves Shrine",
    nameTe: null,
    tradition: "Vaishnava",
    districtName: "Guntur",
    districtSlug: "guntur",
    districtNameTe: "గుంటూరు",
    canonicalUrl: "/andhra-pradesh/temples/undavalli-caves-shrine",
    distanceKm: 4.2,
    lat: 16.4969,
    lng: 80.5819,
  },
  {
    id: "33333333-3333-3333-3333-333333333333",
    slug: "mangalagiri-panakala-narasimha",
    stateSlug: "andhra-pradesh",
    name: "Mangalagiri Panakala Narasimha",
    nameTe: null,
    tradition: "Vaishnava",
    districtName: "Guntur",
    districtSlug: "guntur",
    districtNameTe: "గుంటూరు",
    canonicalUrl: "/andhra-pradesh/temples/mangalagiri-panakala-narasimha",
    distanceKm: 0.35,
    lat: 16.4307,
    lng: 80.5682,
  },
  {
    id: "44444444-4444-4444-4444-444444444444",
    slug: "amaravati-amareswara-temple",
    stateSlug: "andhra-pradesh",
    name: "Amaravati Amareswara Temple",
    nameTe: null,
    tradition: null,
    districtName: "Palnadu",
    districtSlug: "palnadu",
    districtNameTe: null,
    canonicalUrl: "/andhra-pradesh/temples/amaravati-amareswara-temple",
    distanceKm: 34.4,
    lat: 16.5742,
    lng: 80.358,
  },
];

describe("nearby-temples domain helpers", () => {
  it("builds an atlas map URL centered on the temple coordinates", () => {
    const href = buildExploreNearbyMapHref(16.5151, 80.6061);
    assert.strictEqual(href, "/?@16.5151,80.6061,10z");
  });

  it("builds the SWR API URL with near, sort=distance, limit=7, and locale", () => {
    const url = buildNearbyTemplesApiUrl(16.5151, 80.6061, "en");
    assert.strictEqual(
      url,
      "/api/v1/temples?near=16.5151%2C80.6061&sort=distance&limit=7&locale=en",
    );
    const urlTe = buildNearbyTemplesApiUrl(16.5151, 80.6061, "te", 7);
    assert.ok(urlTe.includes("locale=te"));
    assert.ok(urlTe.includes("sort=distance"));
  });

  it("normalizes GET /api/v1/temples envelope, excludes active temple, and caps results", () => {
    const raw = {
      data: {
        items: [
          {
            id: "active-id",
            slug: "kanaka-durga-temple",
            name: { primary: "Kanaka Durga Temple", local: null },
            district: { name: "NTR", slug: "ntr", localName: null },
            tradition: "Shakta",
            distanceKm: 0,
            location: { latitude: 16.5151, longitude: 80.6061 },
            canonicalUrl: "/andhra-pradesh/temples/kanaka-durga-temple",
          },
          {
            id: "n1",
            slug: "undavalli-caves-shrine",
            name: { primary: "Undavalli Caves Shrine", local: "ఉండవల్లి" },
            district: { name: "Guntur", slug: "guntur", localName: "గుంటూరు" },
            tradition: "Vaishnava",
            distanceKm: 4.2,
            location: { latitude: 16.4969, longitude: 80.5819 },
            canonicalUrl: "/andhra-pradesh/temples/undavalli-caves-shrine",
          },
          {
            id: "n2",
            slug: "unknown-tradition-shrine",
            name: { primary: "Cross-State Shrine", local: null },
            district: { name: "Khammam", slug: "khammam", localName: null },
            tradition: "Unknown",
            distanceKm: 18.7,
            location: { latitude: 17.1, longitude: 80.2 },
            canonicalUrl: "/telangana/temples/unknown-tradition-shrine",
          },
          {
            id: "n3",
            slug: "bad-distance-shrine",
            name: { primary: "Bad Distance" },
            district: { name: "Guntur", slug: "guntur" },
            distanceKm: -5,
          },
          {
            id: "n4",
            slug: "missing-distance-shrine",
            name: { primary: "Missing Distance" },
            district: { name: "Guntur", slug: "guntur" },
          },
        ],
      },
    };

    const normalized = normalizeNearbyTemplesResponse(
      raw,
      { id: "active-id", slug: "kanaka-durga-temple" },
      DEFAULT_NEARBY_LIMIT,
    );

    assert.strictEqual(normalized.length, 2);
    assert.strictEqual(normalized[0].slug, "undavalli-caves-shrine");
    assert.strictEqual(normalized[0].tradition, "Vaishnava");
    assert.strictEqual(normalized[0].distanceKm, 4.2);
    assert.strictEqual(normalized[0].stateSlug, "andhra-pradesh");

    assert.strictEqual(normalized[1].slug, "unknown-tradition-shrine");
    assert.strictEqual(normalized[1].tradition, null);
    assert.strictEqual(normalized[1].stateSlug, "telangana");
  });

  it("caps normalized results to maxCount and handles malformed inputs", () => {
    assert.deepStrictEqual(normalizeNearbyTemplesResponse(null, {}), []);
    assert.deepStrictEqual(normalizeNearbyTemplesResponse("bad", {}), []);

    const items = Array.from({ length: 10 }, (_, idx) => ({
      id: `id-${idx}`,
      slug: `temple-${idx}`,
      name: { primary: `Temple ${idx}` },
      district: { name: "NTR", slug: "ntr" },
      tradition: "Shaiva",
      distanceKm: idx + 1,
      canonicalUrl: `/andhra-pradesh/temples/temple-${idx}`,
    }));

    const capped = normalizeNearbyTemplesResponse(
      { items },
      { slug: "TEMPLE-0" },
      6,
    );
    assert.strictEqual(capped.length, 6);
    assert.strictEqual(capped[0].slug, "temple-1");
    assert.strictEqual(capped[5].slug, "temple-6");
  });
});

describe("TempleRepository.listNearbyTemples guardrails", () => {
  it("returns an empty array for invalid coordinates without querying the database", async () => {
    const outOfRange = await templeRepository.listNearbyTemples({
      excludeTempleId: "11111111-1111-1111-1111-111111111111",
      lat: 120,
      lng: 80.6,
    });
    assert.deepStrictEqual(outOfRange, []);

    const nanCoords = await templeRepository.listNearbyTemples({
      excludeTempleId: "kanaka-durga-temple",
      lat: Number.NaN,
      lng: 80.6,
    });
    assert.deepStrictEqual(nanCoords, []);
  });
});

describe("CanonicalTempleView Nearby temples section", () => {
  it("renders nearby temple cards, straight-line distance badges, quick-save buttons, map link, and multi-pin locator", () => {
    const temple = buildTempleDetailFixture();
    const html = renderToStaticMarkup(
      React.createElement(
        SavedPlacesProvider,
        null,
        React.createElement(CanonicalTempleView, {
          temple,
          stateSlug: "andhra-pradesh",
          nearbyTemples: SAMPLE_NEARBY,
        }),
      ),
    );

    assert.ok(html.includes("Nearby temples"));
    assert.ok(html.includes("Straight-line distances"));
    assert.ok(html.includes("Explore nearby on map"));
    assert.ok(html.includes("/?@16.5151,80.6061,10z"));
    assert.ok(html.includes("Undavalli Caves Shrine"));
    assert.ok(html.includes("4.2 km"));
    assert.ok(html.includes("350 m"));
    assert.ok(html.includes("34 km"));
    assert.ok(html.includes("/andhra-pradesh/temples/undavalli-caves-shrine"));
    assert.ok(html.includes("Save Undavalli Caves Shrine"));
    assert.ok(html.includes("w-11 h-11"));
    assert.ok(html.includes('aria-pressed="false"'));
    assert.ok(html.includes("and 3 nearby temples"));
    assert.ok(
      html.includes(
        'role="group" aria-label="Location of Kanaka Durga Temple and 3 nearby temples"',
      ),
    );
    assert.ok(!html.toLowerCase().includes("drive time"));
  });

  it("renders a brief empty state with a district link when no nearby temples are within range", () => {
    const temple = buildTempleDetailFixture();
    const html = renderToStaticMarkup(
      React.createElement(
        SavedPlacesProvider,
        null,
        React.createElement(CanonicalTempleView, {
          temple,
          stateSlug: "andhra-pradesh",
          nearbyTemples: [],
        }),
      ),
    );

    assert.ok(html.includes("Nearby temples"));
    assert.ok(html.includes("No other published temples were found"));
    assert.ok(html.includes("/andhra-pradesh/districts/ntr"));
    assert.ok(html.includes("More temples in NTR"));
    assert.ok(
      html.includes('role="img" aria-label="Location of Kanaka Durga Temple"'),
    );
  });

  it("omits the Nearby temples section cleanly when coordinates are missing", () => {
    const temple = buildTempleDetailFixture({ lat: null, lng: null });
    const html = renderToStaticMarkup(
      React.createElement(
        SavedPlacesProvider,
        null,
        React.createElement(CanonicalTempleView, {
          temple,
          stateSlug: "andhra-pradesh",
          nearbyTemples: SAMPLE_NEARBY,
        }),
      ),
    );

    assert.ok(!html.includes('id="tp-nearby"'));
    assert.ok(!html.includes("Explore nearby on map"));
    assert.ok(!html.includes("4.2 km"));
  });

  it("localizes Nearby temples heading, metadata, action links, locator aria, and empty state in Telugu", () => {
    const temple = buildTempleDetailFixture();
    const nearbyWithTe: NearbyTemple[] = [
      {
        ...SAMPLE_NEARBY[0],
        nameTe: "ఉండవల్లి గుహల ఆలయం",
      },
      ...SAMPLE_NEARBY.slice(1),
    ];

    const html = renderToStaticMarkup(
      React.createElement(
        SavedPlacesProvider,
        null,
        React.createElement(CanonicalTempleView, {
          temple,
          stateSlug: "andhra-pradesh",
          locale: "te",
          nearbyTemples: nearbyWithTe,
        }),
      ),
    );

    assert.ok(html.includes("సమీప ఆలయాలు"));
    assert.ok(html.includes("నేరుగా దూరాలు"));
    assert.ok(html.includes("పటంలో సమీప ఆలయాలు చూడండి"));
    assert.ok(html.includes("ఉండవల్లి గుహల ఆలయం"));
    assert.ok(html.includes("గుంటూరు"));
    assert.ok(html.includes("వివరాలు చూడండి"));
    assert.ok(html.includes('aria-label="కనక దుర్గ ఆలయం స్థానం"'));
    assert.ok(!html.includes("Explore nearby on map"));
    assert.ok(!html.includes("Straight-line distances"));

    const emptyHtml = renderToStaticMarkup(
      React.createElement(
        SavedPlacesProvider,
        null,
        React.createElement(CanonicalTempleView, {
          temple,
          stateSlug: "andhra-pradesh",
          locale: "te",
          nearbyTemples: [],
        }),
      ),
    );

    assert.ok(emptyHtml.includes("సమీప ఆలయాలు"));
    assert.ok(
      emptyHtml.includes(
        "ఈ ప్రాంతానికి 150 కి.మీ. పరిధిలో ఇతర ప్రచురించబడిన ఆలయాలు ఇంకా కనుగొనబడలేదు.",
      ),
    );
    assert.ok(!emptyHtml.includes("No other published temples were found"));
  });
});
