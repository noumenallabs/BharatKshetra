import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  calculateGeodesicDistanceMeters,
  matchEntity,
  hasSubShrineMarker,
  normalizeTempleNameForMatch,
  findCoarseDuplicate,
  buildCoarseDistrictIndex,
  addToCoarseDistrictIndex,
  findCoarseDuplicateInIndex,
  type ExistingEntity,
  type MatchCandidate,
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

  it("findCoarseDuplicateInIndex matches findCoarseDuplicate identically across single-token, two-token, three-plus-token subset, sub-shrine, and equal-distance cases", () => {
    const entities: ExistingEntity[] = [
      { id: "e-single-near", name: "Sri Hanuman Temple", latitude: 16.101, longitude: 80.101, shrineType: "standalone" },
      { id: "e-single-far", name: "Hanuman Mandir", latitude: 16.5, longitude: 80.5, shrineType: "standalone" },
      { id: "e-two-tok", name: "Sai Baba Temple", latitude: 16.2, longitude: 80.2, shrineType: "standalone" },
      { id: "e-three-tok-sup", name: "Palnadu Kotappakonda Trikoteswara Temple", latitude: 16.3, longitude: 80.3, shrineType: "standalone" },
      { id: "e-two-tok-sub", name: "Dwaraka Tirumala Temple", latitude: 16.4, longitude: 80.4, shrineType: "standalone" },
      { id: "e-sub-type", name: "Ranganatha Swamy Temple", latitude: 16.5, longitude: 80.5, shrineType: "sub_shrine" },
      { id: "e-sub-marker", name: "Ranganatha Thayar Sannidhi", latitude: 16.5, longitude: 80.5, shrineType: "standalone" },
      { id: "e-tie-first", name: "Kalahasti Dakshinamurthy Shiva Temple", latitude: 16.6, longitude: 80.6, shrineType: "standalone" },
      { id: "e-tie-second", name: "Kalahasti Dakshinamurthy Shiva Mandir", latitude: 16.6, longitude: 80.6, shrineType: "standalone" },
      { id: "e-dup-tok", name: "Rama Rama Temple", latitude: 16.7, longitude: 80.7, shrineType: "standalone" },
      { id: "e-empty", name: "Sri Temple", latitude: 16.8, longitude: 80.8, shrineType: "standalone" },
    ];

    const index = buildCoarseDistrictIndex(entities);

    const candidates: Array<{ label: string; candidate: MatchCandidate; expectedTier: string | null; expectedId?: string }> = [
      {
        label: "single-token within 2km (review)",
        candidate: { name: "Hanuman Temple", latitude: 16.102, longitude: 80.102 },
        expectedTier: "review",
        expectedId: "e-single-near",
      },
      {
        label: "single-token beyond 2km (null)",
        candidate: { name: "Hanuman Temple", latitude: 16.9, longitude: 81.9 },
        expectedTier: null,
      },
      {
        label: "two-token within 250m (merge)",
        candidate: { name: "Sri Sai Baba Mandir", latitude: 16.2005, longitude: 80.2005 },
        expectedTier: "merge",
        expectedId: "e-two-tok",
      },
      {
        label: "two-token 400m apart (review)",
        candidate: { name: "Shirdi Sai Baba Temple", latitude: 16.203, longitude: 80.203 },
        expectedTier: "review",
        expectedId: "e-two-tok",
      },
      {
        label: "three-plus-token candidate subset of entity within 500m (merge)",
        candidate: { name: "Palnadu Kotappakonda Trikoteswara Swamy Temple", latitude: 16.3025, longitude: 80.3025 },
        expectedTier: "merge",
        expectedId: "e-three-tok-sup",
      },
      {
        label: "three-plus-token candidate matching shorter two-token entity (review at 350m)",
        candidate: { name: "Venkateswara Dwaraka Tirumala Temple", latitude: 16.4025, longitude: 80.4025 },
        expectedTier: "review",
        expectedId: "e-two-tok-sub",
      },
      {
        label: "three-plus-token conflict (>2km)",
        candidate: { name: "Palnadu Kotappakonda Trikoteswara Temple", latitude: 16.35, longitude: 80.35 },
        expectedTier: "conflict",
        expectedId: "e-three-tok-sup",
      },
      {
        label: "candidate with coarse sub-shrine marker (null)",
        candidate: { name: "Palnadu Kotappakonda Trikoteswara Sannidhi", latitude: 16.3, longitude: 80.3 },
        expectedTier: null,
      },
      {
        label: "only matching entities are sub_shrine or marker-flagged (null)",
        candidate: { name: "Ranganatha Temple", latitude: 16.5, longitude: 80.5 },
        expectedTier: null,
      },
      {
        label: "equal-distance tie breaks to earlier entity in input order",
        candidate: { name: "Kalahasti Dakshinamurthy Shiva Alayam", latitude: 16.6, longitude: 80.6 },
        expectedTier: "merge",
        expectedId: "e-tie-first",
      },
      {
        label: "duplicate tokens in candidate and entity",
        candidate: { name: "Sri Rama Rama Temple", latitude: 16.7005, longitude: 80.7005 },
        expectedTier: "merge",
        expectedId: "e-dup-tok",
      },
      {
        label: "empty normalized candidate name",
        candidate: { name: "Sri Mandir", latitude: 16.1, longitude: 80.1 },
        expectedTier: null,
      },
    ];

    for (const tc of candidates) {
      const expected = findCoarseDuplicate(tc.candidate, entities);
      const actual = findCoarseDuplicateInIndex(tc.candidate, index);
      assert.deepEqual(actual, expected, `mismatch for case: ${tc.label}`);
      assert.equal(actual?.tier ?? null, tc.expectedTier, `unexpected tier for case: ${tc.label}`);
      if (tc.expectedId) {
        assert.equal(actual?.matchedEntityId, tc.expectedId, `unexpected matchedEntityId for case: ${tc.label}`);
      }
    }
  });

  it("addToCoarseDistrictIndex makes newly inserted entities visible to subsequent lookups", () => {
    const index = buildCoarseDistrictIndex([]);
    const candidate: MatchCandidate = {
      name: "Ahobilam Lakshmi Narasimha Temple",
      latitude: 15.128,
      longitude: 78.712,
    };
    assert.equal(findCoarseDuplicateInIndex(candidate, index), null);

    // Sub-shrines and marker-flagged entities are ignored on append
    addToCoarseDistrictIndex(index, {
      id: "sub-1",
      name: "Ahobilam Lakshmi Narasimha Temple",
      latitude: 15.128,
      longitude: 78.712,
      shrineType: "sub_shrine",
    });
    assert.equal(findCoarseDuplicateInIndex(candidate, index), null);

    const inserted: ExistingEntity = {
      id: "draft-1",
      name: "Sri Ahobilam Lakshmi Narasimha Swamy Temple",
      latitude: 15.125,
      longitude: 78.712,
      shrineType: "standalone",
    };
    addToCoarseDistrictIndex(index, inserted);

    const actual = findCoarseDuplicateInIndex(candidate, index);
    const expected = findCoarseDuplicate(candidate, [inserted]);
    assert.deepEqual(actual, expected);
    assert.equal(actual?.matchedEntityId, "draft-1");
    assert.equal(actual?.tier, "merge");
  });
});
