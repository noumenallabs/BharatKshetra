import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  MAX_GOOGLE_MAPS_WAYPOINTS,
  MAX_STOPS_PER_LEG,
  buildMultiStopDirectionsLegs,
  buildSingleStopDirectionsUrl,
  formatGoogleMapsStop,
} from "../../src/lib/geo/google-maps";

describe("formatGoogleMapsStop", () => {
  it("formats valid coordinates as lat,lng", () => {
    assert.equal(
      formatGoogleMapsStop({ lat: 16.5833, lng: 80.3667, query: "Amaravati" }),
      "16.5833,80.3667",
    );
  });

  it("falls back to URL-encoded query when coordinates are absent or invalid", () => {
    assert.equal(
      formatGoogleMapsStop({
        lat: null,
        lng: null,
        query: "Sri Amareswara Swamy, Guntur",
      }),
      "Sri%20Amareswara%20Swamy%2C%20Guntur",
    );
    assert.equal(
      formatGoogleMapsStop({
        lat: Number.NaN,
        lng: 80.3,
        query: "Draksharamam",
      }),
      "Draksharamam",
    );
    assert.equal(
      formatGoogleMapsStop({ lat: 95, lng: 80.3, query: "Out of range lat" }),
      "Out%20of%20range%20lat",
    );
  });

  it("returns null when neither valid coordinates nor a non-empty query are provided", () => {
    assert.equal(formatGoogleMapsStop({}), null);
    assert.equal(
      formatGoogleMapsStop({ lat: null, lng: undefined, query: "   " }),
      null,
    );
  });
});

describe("buildSingleStopDirectionsUrl", () => {
  it("builds a /maps/dir/?api=1&destination= link from coordinates", () => {
    assert.equal(
      buildSingleStopDirectionsUrl({ lat: 16.5833, lng: 80.3667 }),
      "https://www.google.com/maps/dir/?api=1&destination=16.5833,80.3667",
    );
  });

  it("builds a /maps/dir/?api=1&destination= link from encoded temple name and district fallback", () => {
    assert.equal(
      buildSingleStopDirectionsUrl({ query: "Somarama Bhimavaram" }),
      "https://www.google.com/maps/dir/?api=1&destination=Somarama%20Bhimavaram",
    );
  });

  it("returns null when stop is unusable", () => {
    assert.equal(
      buildSingleStopDirectionsUrl({ lat: null, lng: null, query: "" }),
      null,
    );
  });
});

describe("buildMultiStopDirectionsLegs", () => {
  const makeStops = (count: number) =>
    Array.from({ length: count }, (_, i) => ({
      lat: 16 + i * 0.1,
      lng: 80 + i * 0.1,
      stopNumber: i + 1,
    }));

  it("returns an empty list when fewer than two usable stops exist", () => {
    assert.deepEqual(buildMultiStopDirectionsLegs([]), []);
    assert.deepEqual(
      buildMultiStopDirectionsLegs([{ lat: 16.5, lng: 80.3 }]),
      [],
    );
    assert.deepEqual(
      buildMultiStopDirectionsLegs([
        { lat: 16.5, lng: 80.3 },
        { lat: null, lng: null, query: " " },
      ]),
      [],
    );
  });

  it("builds a direct origin-to-destination URL without waypoints for 2 stops", () => {
    const legs = buildMultiStopDirectionsLegs([
      { lat: 16.5833, lng: 80.3667 },
      { lat: 17.05, lng: 82.1667 },
    ]);
    assert.equal(legs.length, 1);
    assert.equal(legs[0].legNumber, 1);
    assert.equal(legs[0].startStopNumber, 1);
    assert.equal(legs[0].endStopNumber, 2);
    assert.equal(legs[0].waypointCount, 0);
    assert.equal(
      legs[0].url,
      "https://www.google.com/maps/dir/?api=1&origin=16.5833,80.3667&destination=17.05,82.1667",
    );
  });

  it("builds a single leg with pipe-separated waypoints for 2 to 11 stops", () => {
    const legs5 = buildMultiStopDirectionsLegs(makeStops(5));
    assert.equal(legs5.length, 1);
    assert.equal(legs5[0].waypointCount, 3);
    const parsed5 = new URL(legs5[0].url);
    assert.equal(parsed5.pathname, "/maps/dir/");
    assert.equal(parsed5.searchParams.get("api"), "1");
    assert.equal(parsed5.searchParams.get("origin"), "16,80");
    assert.equal(parsed5.searchParams.get("destination"), "16.4,80.4");
    assert.equal(parsed5.searchParams.get("waypoints")?.split("|").length, 3);

    const legs11 = buildMultiStopDirectionsLegs(makeStops(MAX_STOPS_PER_LEG));
    assert.equal(legs11.length, 1);
    assert.equal(legs11[0].stopCount, 11);
    assert.equal(legs11[0].waypointCount, MAX_GOOGLE_MAPS_WAYPOINTS);
  });

  it("splits routes with more than 11 stops into overlapping legs with at most 9 waypoints each", () => {
    const legs16 = buildMultiStopDirectionsLegs(makeStops(16));
    assert.equal(legs16.length, 2);
    assert.equal(legs16[0].startStopNumber, 1);
    assert.equal(legs16[0].endStopNumber, 11);
    assert.equal(legs16[0].waypointCount, 9);
    assert.equal(legs16[1].startStopNumber, 11);
    assert.equal(legs16[1].endStopNumber, 16);
    assert.equal(legs16[1].waypointCount, 4);

    // Leg 1 destination matches Leg 2 origin (overlapping handoff)
    const leg1Dest = new URL(legs16[0].url).searchParams.get("destination");
    const leg2Origin = new URL(legs16[1].url).searchParams.get("origin");
    assert.equal(leg1Dest, leg2Origin);

    const legs22 = buildMultiStopDirectionsLegs(makeStops(22));
    assert.equal(legs22.length, 3);
    assert.equal(legs22[0].endStopNumber, 11);
    assert.equal(legs22[1].startStopNumber, 11);
    assert.equal(legs22[1].endStopNumber, 21);
    assert.equal(legs22[2].startStopNumber, 21);
    assert.equal(legs22[2].endStopNumber, 22);
    assert.equal(legs22[2].waypointCount, 0);
    for (const leg of legs22) {
      assert.ok(leg.waypointCount <= MAX_GOOGLE_MAPS_WAYPOINTS);
    }
  });

  it("omits unusable stops while preserving original stop numbers and query fallbacks", () => {
    const legs = buildMultiStopDirectionsLegs([
      { lat: 16.5833, lng: 80.3667, stopNumber: 1 },
      { lat: null, lng: null, query: "", stopNumber: 2 },
      { lat: null, lng: null, query: "Palakollu Temple", stopNumber: 3 },
      { lat: 17.05, lng: 82.1667, stopNumber: 4 },
    ]);
    assert.equal(legs.length, 1);
    assert.equal(legs[0].startStopNumber, 1);
    assert.equal(legs[0].endStopNumber, 4);
    assert.equal(legs[0].waypointCount, 1);
    assert.equal(
      legs[0].url,
      "https://www.google.com/maps/dir/?api=1&origin=16.5833,80.3667&destination=17.05,82.1667&waypoints=Palakollu%20Temple",
    );
  });
});
