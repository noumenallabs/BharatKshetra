import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  directionsUrl,
  formatDistance,
  haversineKm,
  totalPathDistanceKm,
} from "../../src/lib/geo/distance";

describe("haversineKm", () => {
  it("returns zero for identical points", () => {
    assert.equal(
      haversineKm({ lat: 17.385, lng: 78.4867 }, { lat: 17.385, lng: 78.4867 }),
      0,
    );
  });

  it("matches a known Hyderabad to Vijayawada straight-line distance (about 250 km)", () => {
    const d = haversineKm(
      { lat: 17.385, lng: 78.4867 },
      { lat: 16.5062, lng: 80.648 },
    );
    assert.ok(d > 245 && d < 255, `expected ~250 km, got ${d}`);
  });

  it("is symmetric", () => {
    const a = { lat: 13.0827, lng: 80.2707 };
    const b = { lat: 11.0168, lng: 76.9558 };
    assert.ok(Math.abs(haversineKm(a, b) - haversineKm(b, a)) < 1e-9);
  });
});

describe("formatDistance", () => {
  it("shows metres below one kilometre, rounded to 10 m", () => {
    assert.equal(formatDistance(0.35), "350 m");
    assert.equal(formatDistance(0.004), "0 m");
    assert.equal(formatDistance(0.123), "120 m");
  });

  it("shows one decimal below ten kilometres", () => {
    assert.equal(formatDistance(4.2), "4.2 km");
    assert.equal(formatDistance(1), "1.0 km");
  });

  it("shows whole kilometres from ten up to a thousand", () => {
    assert.equal(formatDistance(38), "38 km");
    assert.equal(formatDistance(38.4), "38 km");
    assert.equal(formatDistance(999.6), "1,000 km");
  });

  it("uses Indian digit grouping at and above a thousand kilometres", () => {
    assert.equal(formatDistance(1240), "1,240 km");
    assert.equal(formatDistance(12400), "12,400 km");
    assert.equal(formatDistance(124000), "1,24,000 km");
  });

  it("returns an empty string for invalid input", () => {
    assert.equal(formatDistance(Number.NaN), "");
    assert.equal(formatDistance(-1), "");
  });
});

describe("directionsUrl", () => {
  it("builds a Google Maps destination link from coordinates", () => {
    assert.equal(
      directionsUrl({ lat: 17.1, lng: 78.25, label: "Temple" }),
      "https://www.google.com/maps/dir/?api=1&destination=17.1,78.25",
    );
  });
});

describe("totalPathDistanceKm", () => {
  it("returns 0 when fewer than two valid points are provided", () => {
    assert.equal(totalPathDistanceKm([]), 0);
    assert.equal(totalPathDistanceKm([{ lat: 16.5, lng: 80.5 }]), 0);
    assert.equal(
      totalPathDistanceKm([null, undefined, { lat: 16.5, lng: 80.5 }]),
      0,
    );
  });

  it("sums sequential leg distances while skipping ungeocoded entries", () => {
    const a = { lat: 16.5833, lng: 80.3667 };
    const b = { lat: 16.5417, lng: 81.525 };
    const c = { lat: 17.05, lng: 82.1667 };
    const expected = haversineKm(a, b) + haversineKm(b, c);
    const actual = totalPathDistanceKm([a, null, b, undefined, c]);
    assert.ok(Math.abs(actual - expected) < 1e-9);
  });
});
