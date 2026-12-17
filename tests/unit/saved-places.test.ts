import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  type SavedState,
  isUuid,
  dedupePreserveOrder,
  migrateSavedStateToSlugs,
  extractCanonicalSlug,
  mapApiTempleToSavedTemple,
  calculateDistanceBetweenPoints,
  computeTotalDistanceKm,
  buildItineraryJson,
  buildItineraryMarkdown,
} from "../../src/lib/saved-places";

describe("saved-places canonical slug helpers", () => {
  describe("isUuid", () => {
    it("detects standard v4 UUIDs case-insensitively", () => {
      assert.equal(isUuid("550e8400-e29b-41d4-a716-446655440000"), true);
      assert.equal(isUuid("  550E8400-E29B-41D4-A716-446655440000  "), true);
    });

    it("rejects canonical temple slugs and malformed strings", () => {
      assert.equal(isUuid("sri-venkateswara-tirumala"), false);
      assert.equal(isUuid("550e8400-e29b-41d4-a716"), false);
      assert.equal(isUuid(""), false);
    });
  });

  describe("dedupePreserveOrder", () => {
    it("removes duplicate and blank entries while preserving first-seen order", () => {
      assert.deepEqual(
        dedupePreserveOrder([
          "tirumala",
          "srisailam",
          "tirumala",
          " ",
          "kanaka-durga",
          "srisailam",
        ]),
        ["tirumala", "srisailam", "kanaka-durga"],
      );
    });
  });

  describe("migrateSavedStateToSlugs", () => {
    const uuidA = "11111111-1111-4111-8111-111111111111";
    const uuidB = "22222222-2222-4222-8222-222222222222";

    it("replaces legacy UUIDs with canonical slugs, deduplicates, and remaps notes", () => {
      const prev: SavedState = {
        v: 1,
        ids: [uuidA, "srisailam", uuidB, "tirumala"],
        notes: {
          [uuidA]: "Early morning darshan",
          [uuidB]: "Visit river ghat",
        },
        updatedAt: "2026-01-01T00:00:00.000Z",
      };

      const { next, changed } = migrateSavedStateToSlugs(
        prev,
        { [uuidA]: "tirumala", [uuidB]: "srisailam" },
        "2026-12-16T00:00:00.000Z",
      );

      assert.equal(changed, true);
      assert.deepEqual(next.ids, ["tirumala", "srisailam"]);
      assert.deepEqual(next.notes, {
        tirumala: "Early morning darshan",
        srisailam: "Visit river ghat",
      });
      assert.equal(next.updatedAt, "2026-12-16T00:00:00.000Z");
    });

    it("preserves existing non-empty canonical slug notes when both UUID and slug notes exist", () => {
      const prev: SavedState = {
        v: 1,
        ids: [uuidA, "tirumala"],
        notes: {
          [uuidA]: "Older UUID note",
          tirumala: "Newer slug note",
        },
        updatedAt: "2026-01-01T00:00:00.000Z",
      };

      const { next, changed } = migrateSavedStateToSlugs(
        prev,
        { [uuidA]: "tirumala" },
        "2026-12-16T00:00:00.000Z",
      );

      assert.equal(changed, true);
      assert.deepEqual(next.ids, ["tirumala"]);
      assert.deepEqual(next.notes, { tirumala: "Newer slug note" });
    });

    it("returns unchanged when no UUID mappings apply", () => {
      const prev: SavedState = {
        v: 1,
        ids: ["tirumala", "srisailam"],
        notes: { tirumala: "Book suprabhatam" },
        updatedAt: "2026-01-01T00:00:00.000Z",
      };

      const { next, changed } = migrateSavedStateToSlugs(prev, {});
      assert.equal(changed, false);
      assert.equal(next, prev);
    });
  });

  describe("extractCanonicalSlug & mapApiTempleToSavedTemple", () => {
    it("extracts slug or canonical_slug", () => {
      assert.equal(
        extractCanonicalSlug({ slug: "brihadeeswarar" }),
        "brihadeeswarar",
      );
      assert.equal(
        extractCanonicalSlug({ canonical_slug: "meenakshi-amman" }),
        "meenakshi-amman",
      );
      assert.equal(extractCanonicalSlug({}), undefined);
    });

    it("returns null when slug is missing", () => {
      assert.equal(
        mapApiTempleToSavedTemple({
          id: "11111111-1111-4111-8111-111111111111",
        }),
        null,
      );
    });

    it("leaves missing fields unset without injecting Andhra Pradesh defaults", () => {
      const mapped = mapApiTempleToSavedTemple({
        id: "11111111-1111-4111-8111-111111111111",
        slug: "brihadeeswarar-thanjavur",
        name: { primary: "Brihadeeswarar Temple" },
      });

      assert.ok(mapped);
      assert.equal(mapped.slug, "brihadeeswarar-thanjavur");
      assert.equal(mapped.name.en, "Brihadeeswarar Temple");
      assert.equal(mapped.name.te, "");
      assert.equal(mapped.districtName, undefined);
      assert.equal(mapped.districtSlug, undefined);
      assert.equal(mapped.stateSlug, undefined);
      assert.equal(mapped.dynasty, undefined);
      assert.equal(mapped.architectureStyle, undefined);
      assert.equal(mapped.century, undefined);
      assert.equal(mapped.centuryCe, undefined);
      assert.equal(mapped.coordinates, undefined);
      assert.equal(mapped.logistics.timings, undefined);
      assert.equal(mapped.logistics.dressCode, undefined);
      assert.equal(mapped.logistics.nearestRail, undefined);
      assert.equal(mapped.logistics.nearestAirport, undefined);
    });

    it("maps verified temple fields, settings icons, and visit schedules accurately", () => {
      const mapped = mapApiTempleToSavedTemple({
        id: "22222222-2222-4222-8222-222222222222",
        slug: "srisailam-mallikarjuna",
        name: {
          primary: "Sri Bhramaramba Mallikarjuna Swamy",
          local: "శ్రీశైలం",
        },
        district: { name: "Nandyal", slug: "nandyal", localName: "నంద్యాల" },
        state: { slug: "andhra-pradesh" },
        locality: { en: "Srisailam", te: "శ్రీశైలం" },
        location: { latitude: 16.074, longitude: 78.868 },
        traditions: [{ name: "Shaivism", name_te: "శైవం" }],
        settings: [{ name: "Hill" }],
        dynasty: "Satavahana",
        architectureStyle: "Dravidian",
        century: "2nd Century CE",
        centuryCe: 200,
        overview: { summary: "One of the twelve Jyotirlingas." },
        visit: {
          morning: "4:30 AM - 3:30 PM",
          evening: "6:00 PM - 10:00 PM",
          etiquette: "Modest attire",
        },
        logistics: {
          nearestRail: "Markapur Road",
          nearestAirport: "Hyderabad",
          accommodationAvailable: true,
        },
        prominence: "flagship",
        thumbnail: { url: "https://example.org/srisailam.jpg", alt: "Gopuram" },
      });

      assert.ok(mapped);
      assert.equal(mapped.settingIcon, "mountain");
      assert.deepEqual(mapped.coordinates, { lat: 16.074, lng: 78.868 });
      assert.equal(mapped.dynasty, "Satavahana");
      assert.equal(
        mapped.logistics.timings,
        "4:30 AM - 3:30 PM / 6:00 PM - 10:00 PM",
      );
      assert.equal(mapped.logistics.dressCode, "Modest attire");
      assert.equal(mapped.logistics.nearestRail, "Markapur Road");
      assert.equal(mapped.logistics.nearestAirport, "Hyderabad");
      assert.equal(mapped.prominence, "flagship");
      assert.equal(mapped.images.length, 1);
    });

    it("detects river and forest setting icons", () => {
      const river = mapApiTempleToSavedTemple({
        slug: "river-shrine",
        settings: ["River"],
      });
      const forest = mapApiTempleToSavedTemple({
        slug: "forest-shrine",
        settings: ["Forest"],
      });
      assert.equal(river?.settingIcon, "waves");
      assert.equal(forest?.settingIcon, "trees");
    });
  });

  describe("distance & itinerary exports", () => {
    it("skips temples without verified coordinates when computing distance", () => {
      const t1 = mapApiTempleToSavedTemple({
        slug: "stop-1",
        name: { primary: "Stop 1" },
        location: { latitude: 13.6833, longitude: 79.3472 },
      })!;
      const tNoCoords = mapApiTempleToSavedTemple({
        slug: "stop-no-coords",
        name: { primary: "Unplaced Shrine" },
      })!;
      const t2 = mapApiTempleToSavedTemple({
        slug: "stop-2",
        name: { primary: "Stop 2" },
        location: { latitude: 16.074, longitude: 78.868 },
      })!;

      assert.equal(computeTotalDistanceKm([t1, tNoCoords]), 0);
      const expected = Math.round(
        calculateDistanceBetweenPoints(13.6833, 79.3472, 16.074, 78.868) * 1.25,
      );
      assert.equal(computeTotalDistanceKm([t1, tNoCoords, t2]), expected);
    });

    it("omits missing fields in JSON and Markdown exports and reads notes by canonical slug", () => {
      const sparse = mapApiTempleToSavedTemple({
        id: "uuid-sparse",
        slug: "brihadeeswarar-thanjavur",
        name: { primary: "Brihadeeswarar Temple" },
      })!;

      const rich = mapApiTempleToSavedTemple({
        id: "uuid-rich",
        slug: "srisailam-mallikarjuna",
        name: { primary: "Srisailam", local: "శ్రీశైలం" },
        district: { name: "Nandyal" },
        locality: { en: "Srisailam" },
        location: { latitude: 16.074, longitude: 78.868 },
        traditions: [{ name: "Shaivism" }],
        dynasty: "Satavahana",
        century: "2nd Century CE",
        logistics: {
          timings: "4:30 AM - 10:00 PM",
          dressCode: "Traditional",
          nearestRail: "Markapur Road",
          nearestAirport: "Hyderabad",
        },
      })!;

      const notes = {
        "brihadeeswarar-thanjavur": "Check Chola inscriptions",
        "uuid-sparse": "Should not be read by UUID",
      };

      const json = buildItineraryJson(
        [sparse, rich],
        0,
        notes,
        "2026-12-16T00:00:00.000Z",
      );
      assert.equal(json.waypoints.length, 2);

      const wpSparse = json.waypoints[0];
      assert.deepEqual(wpSparse, {
        stop: 1,
        slug: "brihadeeswarar-thanjavur",
        name: "Brihadeeswarar Temple",
        notes: "Check Chola inscriptions",
      });
      assert.equal("timings" in wpSparse, false);
      assert.equal("dressCode" in wpSparse, false);
      assert.equal("nearestAirport" in wpSparse, false);
      assert.equal("dynasty" in wpSparse, false);
      assert.equal("coordinates" in wpSparse, false);

      const wpRich = json.waypoints[1];
      assert.equal(wpRich.slug, "srisailam-mallikarjuna");
      assert.equal(wpRich.dynasty, "Satavahana");
      assert.equal(wpRich.timings, "4:30 AM - 10:00 PM");
      assert.equal(wpRich.nearestAirport, "Hyderabad");

      const md = buildItineraryMarkdown(
        [sparse, rich],
        120,
        notes,
        "16 December 2026",
      );
      assert.ok(!md.includes("Historical Andhra"));
      assert.ok(!md.includes("Vijayawada Airport"));
      assert.ok(!md.includes("6:00 AM - 8:30 PM"));
      assert.ok(!md.includes("Andhra Pradesh"));
      assert.ok(md.includes("### 1. Brihadeeswarar Temple\n"));
      assert.ok(md.includes("- **Pilgrim Notes**: Check Chola inscriptions\n"));
      assert.ok(md.includes("### 2. Srisailam (శ్రీశైలం)\n"));
      assert.ok(md.includes("- **Dynasty**: Satavahana\n"));
      assert.ok(md.includes("- **Visiting Hours**: 4:30 AM - 10:00 PM\n"));
      assert.ok(md.includes("- **Nearest Airport**: Hyderabad\n"));
    });
  });
});
