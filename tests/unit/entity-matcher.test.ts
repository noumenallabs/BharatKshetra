import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  calculateGeodesicDistanceMeters,
  matchEntity,
  hasSubShrineMarker,
  normalizeTempleNameForMatch,
  findCoarseDuplicate,
} from "../../src/lib/ingest/entity-matcher";

describe("Bharat Kshetra Hierarchical Spatial-Phonetic Entity Matcher Tests", () => {
  it("calculates geodesic distances accurately on WGS84 ellipsoid", () => {
    // Distance between Srirangam Main Sanctum (10.8624, 78.6901) and Ranganayaki Thayar Sannidhi (10.8631, 78.6908)
    const dist = calculateGeodesicDistanceMeters(10.8624, 78.6901, 10.8631, 78.6908);
    // Should be around ~100m
    assert.ok(dist >= 80 && dist <= 130, `Distance should be ~100m, got ${dist}m`);
  });

  it("links Srirangam Ranganayaki Thayar Sannidhi as sub_shrine rather than merging into Ranganathaswamy Temple", () => {
    const rootTemple = {
      id: "srirangam-ranganatha-root-uuid",
      name: "Sri Ranganathaswamy Temple",
      latitude: 10.8624,
      longitude: 78.6901,
      primaryDeity: "Ranganatha Swamy",
      shrineType: "complex_root" as const,
    };

    const candidateSubShrine = {
      name: "Srirangam Ranganayaki Thayar Sannidhi",
      latitude: 10.8631,
      longitude: 78.6908,
      primaryDeity: "Ranganayaki Thayar",
    };

    const result = matchEntity(candidateSubShrine, [rootTemple]);

    assert.equal(result.action, "link_sub_shrine", "Must link as sub_shrine, NOT merge_cluster");
    assert.equal(result.shrineType, "sub_shrine");
    assert.equal(result.parentTempleId, rootTemple.id);
    assert.ok(result.distanceMeters < 250);
    assert.ok(result.reasons.some((r) => r.includes("linking as sub_shrine rather than merging")));
  });

  it("merges phonetic duplicates within 250m into the entity cluster", () => {
    const existing = {
      id: "kalahasti-root-uuid",
      name: "Sri Kalahasteeswara Swamy Temple",
      latitude: 13.7498,
      longitude: 79.7037,
      primaryDeity: "Shiva",
      shrineType: "standalone" as const,
    };

    const candidateDuplicate = {
      name: "శ్రీ కాళహస్తీశ్వర దేవస్థానం", // Telugu script variant at same location
      latitude: 13.7499,
      longitude: 79.7038, // ~15 meters away
    };

    const result = matchEntity(candidateDuplicate, [existing]);

    assert.equal(result.action, "merge_cluster");
    assert.equal(result.matchedEntityId, existing.id);
    assert.ok(result.distanceMeters < 50);
    assert.ok(result.reasons.some((r) => r.includes("merging into entity cluster")));
  });

  it("creates a new entity when beyond spatial threshold (>250m)", () => {
    const existing = {
      id: "temple-a-uuid",
      name: "Sri Venugopala Swamy Temple",
      latitude: 16.5062,
      longitude: 80.648,
      shrineType: "standalone" as const,
    };

    const distantCandidate = {
      name: "Sri Venugopala Swamy Temple",
      latitude: 16.515, // ~1 km away
      longitude: 80.648,
    };

    const result = matchEntity(distantCandidate, [existing]);

    assert.equal(result.action, "create_new_entity");
    assert.ok(result.distanceMeters > 250);
  });

  it("identifies sub-shrine markers correctly", () => {
    assert.equal(hasSubShrineMarker("Sri Padmavathi Ammavari Sannidhi"), true);
    assert.equal(hasSubShrineMarker("Chenchu Lakshmi Thayar Temple"), true);
    assert.equal(hasSubShrineMarker("Venkateswara Swamy Main Temple"), false);
  });

  it("strips generic tokens when normalizing names", () => {
    assert.deepEqual(normalizeTempleNameForMatch("Sri Hanuman Temple"), ["hanuman"]);
    assert.deepEqual(normalizeTempleNameForMatch("Kotappakonda Sri Trikoteswara Swami Temple"), ["kotappakonda", "trikoteswara"]);
    assert.deepEqual(normalizeTempleNameForMatch("Temple"), []);
  });

  it("coarse tier merges name-identical multi-token pairs within 500m", () => {
    const existing: any = { id: "e1", name: "Palnadu Kotappakonda Trikoteswara Temple", latitude: 16.1465, longitude: 80.0355, shrineType: "standalone" };
    const res = findCoarseDuplicate(
      { name: "Kotappakonda Trikoteswara Temple", latitude: 16.147, longitude: 80.036 },
      [existing]
    );
    assert.ok(res, "expected a coarse match");
    assert.equal(res!.tier, "merge");
    assert.ok(res!.distanceMeters < 500);
  });

  it("coarse tier flags far-apart name twins as conflict, never merge", () => {
    const existing: any = { id: "e1", name: "Venkateswara Temple, Dwaraka Tirumala", latitude: 16.8507, longitude: 81.2152, shrineType: "standalone" };
    const res = findCoarseDuplicate(
      { name: "Venkateswara Temple Dwaraka Tirumala", latitude: 16.95, longitude: 81.2667 },
      [existing]
    );
    assert.ok(res, "expected a coarse candidate");
    assert.equal(res!.tier, "conflict");
    assert.ok(res!.distanceMeters > 2000);
  });

  it("coarse tier never auto-merges single-token generic names, even close", () => {
    const existing: any = { id: "e1", name: "Ramalayam", latitude: 16.1, longitude: 80.1, shrineType: "standalone" };
    const res = findCoarseDuplicate(
      { name: "Sri Ramalayam", latitude: 16.102, longitude: 80.102 },
      [existing]
    );
    assert.ok(res, "expected a coarse candidate");
    assert.notEqual(res!.tier, "merge", "neighboring villages can share a generic name");
    assert.equal(res!.tier, "review");
  });

  it("coarse tier ignores far-apart single-token generic names", () => {
    const existing: any = { id: "e1", name: "Hanuman Temple", latitude: 16.1, longitude: 80.1, shrineType: "standalone" };
    const res = findCoarseDuplicate(
      { name: "Hanuman Mandir", latitude: 16.9, longitude: 81.9 },
      [existing]
    );
    assert.equal(res, null);
  });

  it("coarse tier caps two-token pairs beyond 250m at review", () => {
    const existing: any = { id: "e1", name: "Sai Baba Temple", latitude: 16.1, longitude: 80.1, shrineType: "standalone" };
    const far = findCoarseDuplicate(
      { name: "Shiridi Sai Baba Temple", latitude: 16.104, longitude: 80.104 },
      [existing]
    );
    assert.ok(far);
    assert.equal(far!.tier, "review", "common two-token pairings recur per neighborhood");
    const near = findCoarseDuplicate(
      { name: "Shiridi Sai Baba Temple", latitude: 16.1005, longitude: 80.1005 },
      [existing]
    );
    assert.ok(near);
    assert.equal(near!.tier, "merge");
  });

  it("coarse tier skips sub-shrines and empty names", () => {
    const sub: any = { id: "e1", name: "Trikoteswara Temple", latitude: 16.1, longitude: 80.1, shrineType: "sub_shrine" };
    assert.equal(findCoarseDuplicate({ name: "Trikoteswara Temple", latitude: 16.1, longitude: 80.1 }, [sub]), null);
    assert.equal(findCoarseDuplicate({ name: "Temple", latitude: 16.1, longitude: 80.1 }, [sub]), null);
  });
});
