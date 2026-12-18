import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { mapPublishedRouteToView } from "../../src/components/circuits/route-view-model";

describe("mapPublishedRouteToView", () => {
  it("computes positive rounded totalDistanceKm and avoids duplicating stop notes in recommendedStay", () => {
    const detail = {
      id: "route-1",
      slug: "pancharama-kshetras",
      title: { en: "Pancharama Kshetras", te: "పంచారామ క్షేత్రాలు" },
      summary: { en: "Five ancient Shaiva shrines.", te: null },
      theme: "Shaiva Pilgrimage",
      geographicSpan: "Coastal Andhra",
      suggestedDuration: "3 Days",
      transportCaveat: "Connected via NH-16.",
      isIllustrativeLine: true,
      stops: [
        {
          id: "s1",
          stopOrder: 1,
          templeId: "t1",
          templeSlug: "amaravati-amareswara",
          name: { primary: "Amararama", local: "అమరారామం" },
          location: { latitude: 16.5833, longitude: 80.3667 },
          note: { en: "Start with holy bath in the Krishna River.", te: null },
        },
        {
          id: "s2",
          stopOrder: 2,
          templeId: "t2",
          templeSlug: "bhimavaram-somarama",
          name: { primary: "Somarama", local: "సోమారామం" },
          location: { latitude: 16.5417, longitude: 81.525 },
          note: { en: "Witness the color-changing crystal lingam.", te: null },
        },
        {
          id: "s3",
          stopOrder: 3,
          templeId: "t3",
          templeSlug: "samarlakota-kumararama",
          name: { primary: "Kumararama", local: "కుమారారామం" },
          location: { latitude: 17.05, longitude: 82.1667 },
          note: { en: "Two-story sanctum housing a 14-foot linga.", te: null },
        },
      ],
    };

    const view = mapPublishedRouteToView(detail, "andhra-pradesh");

    assert.ok(
      view.totalDistanceKm > 150,
      `expected >150 km, got ${view.totalDistanceKm}`,
    );
    assert.equal(view.totalDistanceKm, Math.round(view.totalDistanceKm));
    assert.equal(view.estimatedDays, 3);
    assert.equal(view.waypoints.length, 3);

    assert.equal(view.waypoints[0].templeName.en, "Amararama");
    assert.equal(view.waypoints[0].templeName.te, "అమరారామం");
    assert.equal(view.waypoints[0].recommendedStay, "");
    assert.equal(
      view.waypoints[0].notes,
      "Start with holy bath in the Krishna River.",
    );
    assert.notEqual(view.waypoints[0].recommendedStay, view.waypoints[0].notes);
  });

  it("returns 0 totalDistanceKm when fewer than two stops are geocoded and preserves explicit timing", () => {
    const detail = {
      id: "route-2",
      slug: "single-geocoded",
      title: { en: "Test Circuit", te: null },
      summary: { en: "Summary", te: null },
      theme: "Heritage",
      geographicSpan: "Andhra Pradesh",
      suggestedDuration: null,
      transportCaveat: null,
      isIllustrativeLine: true,
      stops: [
        {
          id: "s1",
          stopOrder: 1,
          templeId: "t1",
          templeSlug: "temple-a",
          name: { primary: "Temple A", local: null },
          location: { latitude: 16.5, longitude: 80.5 },
          note: { en: "Description A", te: null },
          recommendedStay: "Half Day",
        },
        {
          id: "s2",
          stopOrder: 2,
          templeId: "t2",
          templeSlug: "temple-b",
          name: { primary: "Temple B", local: null },
          location: {
            latitude: null as unknown as number,
            longitude: null as unknown as number,
          },
          note: { en: null, te: "తెలుగు గమనిక" },
        },
      ],
    };

    const view = mapPublishedRouteToView(detail as any, "andhra-pradesh");
    assert.equal(view.totalDistanceKm, 0);
    assert.equal(view.waypoints[0].recommendedStay, "Half Day");
    assert.equal(view.waypoints[0].notes, "Description A");
    assert.equal(view.waypoints[1].coordinates, undefined);
    assert.equal(view.waypoints[1].recommendedStay, "");
    assert.equal(view.waypoints[1].notes, "తెలుగు గమనిక");
  });
});
