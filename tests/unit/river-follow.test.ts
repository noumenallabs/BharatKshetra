import { describe, it } from "node:test";
import assert from "node:assert";
import {
  buildRiverTemplesGeoJson,
  computeRiverBounds,
  groupRiverStretches,
  parseRiverFollowPayload,
  riverSummaryLine,
} from "../../src/lib/atlas/river-follow";

const payload = {
  river: {
    slug: "godavari",
    nameEn: "Godavari",
    nameLocal: ["గోదావరి", "गोदावरी"],
    sourceLabel: "Trimbak",
    mouthLabel: "Bay of Bengal",
    mouthKind: "sea",
    lengthKm: 1330,
    corridorKm: 6,
    geometry: {
      type: "LineString",
      coordinates: [
        [73.53, 19.93],
        [82.3, 16.7],
      ],
    },
  },
  count: 3,
  items: [
    {
      id: "a",
      slug: "trimbakeshwar",
      name: { primary: "Trimbakeshwar" },
      district: { slug: "nashik", name: "Nashik" },
      location: { latitude: 19.93, longitude: 73.53, pointAccuracy: "precise" },
      prominence: "flagship",
      alongKm: 0,
    },
    {
      id: "b",
      slug: "kalaram",
      name: { primary: "Kalaram" },
      district: { slug: "nashik", name: "Nashik" },
      location: { latitude: 20.0, longitude: 73.79 },
      prominence: "standard",
      alongKm: 30,
    },
    {
      id: "c",
      slug: "bhadrachalam",
      name: { primary: "Bhadrachalam" },
      district: { slug: "bhadradri", name: "Bhadradri" },
      location: { latitude: 17.67, longitude: 80.89 },
      prominence: "flagship",
      alongKm: 1000,
    },
    { id: "no-location", slug: "x", name: { primary: "X" } },
  ],
};

describe("follow a river", () => {
  it("parses the river and its temples in order, dropping temples without a point", () => {
    const follow = parseRiverFollowPayload(payload);
    assert.ok(follow);
    assert.equal(follow.river.nameEn, "Godavari");
    assert.equal(follow.river.mouthKind, "sea");
    assert.deepEqual(
      follow.temples.map((t) => t.slug),
      ["trimbakeshwar", "kalaram", "bhadrachalam"],
    );
    assert.equal(follow.temples[1].pointAccuracy, "approximate");
    assert.equal(parseRiverFollowPayload({ items: [] }), null);
  });

  it("groups consecutive temples into district stretches", () => {
    const follow = parseRiverFollowPayload(payload)!;
    assert.deepEqual(groupRiverStretches(follow.temples), [
      { districtSlug: "nashik", start: 0, count: 2 },
      { districtSlug: "bhadradri", start: 2, count: 1 },
    ]);
  });

  it("says how many temples, how close, and which way", () => {
    const follow = parseRiverFollowPayload(payload)!;
    assert.equal(
      riverSummaryLine(follow),
      "3 temples within 6 km of the river, in order from the source at Trimbak to the Bay of Bengal.",
    );
    const yamuna = parseRiverFollowPayload({
      ...payload,
      river: {
        ...payload.river,
        nameEn: "Yamuna",
        sourceLabel: "Yamunotri",
        mouthLabel: "Ganga at Prayagraj",
        mouthKind: "confluence",
      },
      items: payload.items.slice(0, 1),
    })!;
    assert.equal(
      riverSummaryLine(yamuna),
      "1 temple within 6 km of the river, in order from the source at Yamunotri to where it meets the Ganga.",
    );
  });

  it("gives the map tile-shaped points without a district, and the river's bounds", () => {
    const follow = parseRiverFollowPayload(payload)!;
    const geo = buildRiverTemplesGeoJson(follow.temples);
    assert.equal(geo.features.length, 3);
    assert.deepEqual(geo.features[0].properties, {
      canonical_slug: "trimbakeshwar",
      name_en: "Trimbakeshwar",
      prominence: "flagship",
      point_accuracy: "precise",
    });
    assert.deepEqual(computeRiverBounds(follow.river.coordinates), [
      [73.53, 16.7],
      [82.3, 19.93],
    ]);
    assert.equal(computeRiverBounds([]), null);
  });
});
