import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { mapPublishedRouteToView } from "../../src/components/circuits/route-view-model";
import { haversineKm } from "../../src/lib/geo/distance";
import type { PublicRouteDetail } from "../../src/lib/services/public-catalog-service";

function buildRouteDetail(
  overrides: Partial<PublicRouteDetail> = {},
): PublicRouteDetail {
  return {
    id: "route-1",
    slug: "pancharama-kshetrams",
    title: {
      en: "Pancharama Kshetrams",
      te: "పంచారామ క్షేత్రాలు",
    },
    summary: {
      en: "Five sacred Shaivite shrines of coastal Andhra Pradesh.",
      te: "ఆంధ్రప్రదేశ్ తీర ప్రాంతంలోని ఐదు పవిత్ర శైవ క్షేత్రాలు.",
    },
    theme: "Shaivite Heritage",
    geographicSpan: "Coastal Andhra",
    suggestedDuration: "2-3 Days",
    transportCaveat: "Well-connected via NH-16.",
    isIllustrativeLine: true,
    stops: [
      {
        id: "stop-1",
        stopOrder: 1,
        templeId: "temple-1",
        templeSlug: "amararama",
        name: {
          primary: "Amararama (Sri Amareswara Swamy)",
          local: "అమరారామం (అమరావతి)",
        },
        location: { latitude: 16.5734, longitude: 80.3578 },
        note: {
          en: "Start with holy bath in the Uttaravahini Krishna River.",
          te: "ఉత్తరవాహిని కృష్ణా నదిలో పుణ్యస్నానంతో ప్రారంభించండి.",
        },
      },
      {
        id: "stop-2",
        stopOrder: 2,
        templeId: "temple-2",
        templeSlug: "somarama",
        name: {
          primary: "Somarama (Sri Someswara Swamy)",
          local: "సోమారామం (భీమవరం)",
        },
        location: { latitude: 16.5449, longitude: 81.5212 },
        note: {
          en: "Consecrated by Chandra in Gunupudi.",
          te: null,
        },
      },
    ],
    ...overrides,
  };
}

describe("mapPublishedRouteToView", () => {
  it("maps { primary, local } stop names to { en, te } and handles null local names", () => {
    const detail = buildRouteDetail({
      stops: [
        {
          id: "stop-1",
          stopOrder: 1,
          templeId: "temple-1",
          templeSlug: "amararama",
          name: {
            primary: "Amararama",
            local: "అమరారామం",
          },
          location: { latitude: 16.5734, longitude: 80.3578 },
          note: { en: "Morning darshan recommended.", te: null },
        },
        {
          id: "stop-2",
          stopOrder: 2,
          templeId: "temple-2",
          templeSlug: "somarama",
          name: {
            primary: "Somarama",
            local: null,
          },
          location: { latitude: 16.5449, longitude: 81.5212 },
          note: { en: null, te: null },
        },
      ],
    });

    const view = mapPublishedRouteToView(detail, "andhra-pradesh");

    assert.deepEqual(view.waypoints[0].templeName, {
      en: "Amararama",
      te: "అమరారామం",
    });
    assert.deepEqual(view.waypoints[1].templeName, {
      en: "Somarama",
      te: "",
    });
  });

  it("keeps stop notes in notes only and leaves recommendedStay undefined", () => {
    const detail = buildRouteDetail({
      stops: [
        {
          id: "stop-1",
          stopOrder: 1,
          templeId: "temple-1",
          templeSlug: "amararama",
          name: { primary: "Amararama", local: null },
          location: { latitude: 16.5734, longitude: 80.3578 },
          note: {
            en: "  Start with holy bath in the Krishna River.  ",
            te: "తెలుగు నోట్",
          },
        },
        {
          id: "stop-2",
          stopOrder: 2,
          templeId: "temple-2",
          templeSlug: "somarama",
          name: { primary: "Somarama", local: null },
          location: { latitude: 16.5449, longitude: 81.5212 },
          note: { en: null, te: "తెలుగు నోట్ మాత్రమే" },
        },
        {
          id: "stop-3",
          stopOrder: 3,
          templeId: "temple-3",
          templeSlug: "ksheerarama",
          name: { primary: "Ksheerarama", local: null },
          location: { latitude: 16.5166, longitude: 81.7336 },
        },
      ],
    });

    const view = mapPublishedRouteToView(detail, "andhra-pradesh");

    assert.equal(
      view.waypoints[0].notes,
      "Start with holy bath in the Krishna River.",
    );
    assert.equal(view.waypoints[0].recommendedStay, undefined);

    assert.equal(view.waypoints[1].notes, "తెలుగు నోట్ మాత్రమే");
    assert.equal(view.waypoints[1].recommendedStay, undefined);

    assert.equal(view.waypoints[2].notes, undefined);
    assert.equal(view.waypoints[2].recommendedStay, undefined);
  });

  it("preserves verbatim suggestedDuration strings and omits estimatedDays", () => {
    const hoursRoute = mapPublishedRouteToView(
      buildRouteDetail({ suggestedDuration: "  4 hours  " }),
      "andhra-pradesh",
    );
    assert.equal(hoursRoute.suggestedDuration, "4 hours");
    assert.equal(hoursRoute.estimatedDays, undefined);

    const rangeRoute = mapPublishedRouteToView(
      buildRouteDetail({ suggestedDuration: "1-2 days" }),
      "andhra-pradesh",
    );
    assert.equal(rangeRoute.suggestedDuration, "1-2 days");
    assert.equal(rangeRoute.estimatedDays, undefined);
  });

  it("omits suggestedDuration and estimatedDays when duration is missing or blank", () => {
    const nullDuration = mapPublishedRouteToView(
      buildRouteDetail({ suggestedDuration: null }),
      "andhra-pradesh",
    );
    assert.equal(nullDuration.suggestedDuration, undefined);
    assert.equal(nullDuration.estimatedDays, undefined);

    const blankDuration = mapPublishedRouteToView(
      buildRouteDetail({ suggestedDuration: "   " }),
      "andhra-pradesh",
    );
    assert.equal(blankDuration.suggestedDuration, undefined);
    assert.equal(blankDuration.estimatedDays, undefined);
  });

  it("sums straight-line haversineKm across consecutive stops with valid coordinates", () => {
    const stopA = { lat: 16.5734, lng: 80.3578 };
    const stopB = { lat: 16.5449, lng: 81.5212 };
    const stopC = { lat: 16.5166, lng: 81.7336 };

    const detail = buildRouteDetail({
      stops: [
        {
          id: "s1",
          stopOrder: 1,
          templeId: "t1",
          templeSlug: "a",
          name: { primary: "A", local: null },
          location: { latitude: stopA.lat, longitude: stopA.lng },
        },
        {
          id: "s2",
          stopOrder: 2,
          templeId: "t2",
          templeSlug: "b",
          name: { primary: "B", local: null },
          location: { latitude: stopB.lat, longitude: stopB.lng },
        },
        {
          id: "s3",
          stopOrder: 3,
          templeId: "t3",
          templeSlug: "c",
          name: { primary: "C", local: null },
          location: { latitude: stopC.lat, longitude: stopC.lng },
        },
      ],
    });

    const view = mapPublishedRouteToView(detail, "andhra-pradesh");
    const expected = Math.round(
      haversineKm(stopA, stopB) + haversineKm(stopB, stopC),
    );
    assert.equal(view.totalDistanceKm, expected);
    assert.ok(
      typeof view.totalDistanceKm === "number" && view.totalDistanceKm > 0,
    );
  });

  it("omits totalDistanceKm when fewer than two stops have valid coordinates", () => {
    const singleStop = mapPublishedRouteToView(
      buildRouteDetail({
        stops: [
          {
            id: "s1",
            stopOrder: 1,
            templeId: "t1",
            templeSlug: "a",
            name: { primary: "A", local: null },
            location: { latitude: 16.5734, longitude: 80.3578 },
          },
        ],
      }),
      "andhra-pradesh",
    );
    assert.equal(singleStop.totalDistanceKm, undefined);

    const noStops = mapPublishedRouteToView(
      buildRouteDetail({ stops: [] }),
      "andhra-pradesh",
    );
    assert.equal(noStops.totalDistanceKm, undefined);

    const invalidCoords = mapPublishedRouteToView(
      buildRouteDetail({
        stops: [
          {
            id: "s1",
            stopOrder: 1,
            templeId: "t1",
            templeSlug: "a",
            name: { primary: "A", local: null },
            location: { latitude: Number.NaN, longitude: 80.3578 },
          },
          {
            id: "s2",
            stopOrder: 2,
            templeId: "t2",
            templeSlug: "b",
            name: { primary: "B", local: null },
            location: { latitude: 16.5449, longitude: 81.5212 },
          },
        ],
      }),
      "andhra-pradesh",
    );
    assert.equal(invalidCoords.waypoints[0].coordinates, undefined);
    assert.equal(invalidCoords.totalDistanceKm, undefined);
  });
});
