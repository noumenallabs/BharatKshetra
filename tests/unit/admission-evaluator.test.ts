import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { evaluateAdmission } from "../../src/lib/ingest/admission-evaluator";

describe("Bharat Kshetra Dual-Pillar Admission Evaluator Tests", () => {
  it("admits 11th-century Chola inscription temple under Track A as ancient", () => {
    const candidate = {
      name: "Brihadisvara Temple (Thanjavur)",
      estimatedCentury: 11,
      dynasty: "Chola",
      protectionStatus: "asi_national" as const,
      inscriptions: [
        {
          text: "Rajaraja Chola I inscription on vimana base",
          era: "regnal" as const,
          dynasty: "Chola",
          astronomicalCalibratedRange: [1010, 1010] as [number, number],
        },
      ],
      traditionalCircuits: ["276_paadal_petra_sthalams"],
    };

    const result = evaluateAdmission(candidate);

    assert.equal(result.admitted, true);
    assert.equal(result.track, "heritage_track_a");
    assert.equal(result.status, "admitted");
    assert.equal(result.eraCategory, "ancient");
    assert.equal(result.confidence, 1.0);
    assert.equal(result.matchedCriteria.inscriptionsVerified, true);
    assert.equal(result.matchedCriteria.statutoryProtection, true);
    assert.equal(result.matchedCriteria.dynasticPatronage, true);
    assert.equal(result.matchedCriteria.classicalCircuit, true);
  });

  it("admits contemporary landmark (Isha Dhyanalinga) under Track B", () => {
    const candidate = {
      name: "Isha Dhyanalinga Complex",
      yearEstablished: 1999,
      isContemporaryLandmark: true,
      publicTrustRegisteredYear: 1992, // > 20 years trust
      architecturalFeats: [
        "76-foot free-standing ellipsoidal column-free brick and stone dome with no steel or concrete binding",
        "High-density consecrated paravani mercury lingam",
      ],
      annualFootfall: 1_200_000, // > 500,000 / yr
      globalPhilosophicalSeat: true,
    };

    const result = evaluateAdmission(candidate);

    assert.equal(result.admitted, true);
    assert.equal(result.track, "contemporary_track_b");
    assert.equal(result.status, "admitted");
    assert.equal(result.eraCategory, "contemporary_landmark");
    assert.ok(result.confidence >= 0.95);
    assert.equal(result.matchedCriteria.architecturalFeat, true);
    assert.equal(result.matchedCriteria.highFootfall, true);
    assert.equal(result.matchedCriteria.globalPhilosophySeat, true);
    assert.ok(result.matchedCriteria.registeredTrustAgeYears! >= 20);
  });

  it("rejects 1985 residential street temple failing both Track A and Track B", () => {
    const candidate = {
      name: "Sri Vinayaka Colony Street Mandir",
      yearEstablished: 1985, // Built 1985 (not <= 1926)
      protectionStatus: "unprotected" as const,
      inscriptions: [],
      architecturalFeats: [],
      annualFootfall: 5_000, // Local footfall, far below 500k
      globalPhilosophicalSeat: false,
      publicTrustRegisteredYear: 2018, // Only 8 years old (< 20 yr)
    };

    const result = evaluateAdmission(candidate);

    assert.equal(result.admitted, false);
    assert.equal(result.track, null);
    assert.equal(result.status, "rejected_below_threshold");
    assert.equal(result.eraCategory, null);
    assert.ok(result.reasons.some((r) => r.includes("fails Track A")));
    assert.ok(result.reasons.some((r) => r.includes("fails Track B")));
  });

  it("admits Saka era inscription (Saka 954 = 1032 CE) under Track A", () => {
    const candidate = {
      name: "Someswara Temple",
      inscriptions: [
        {
          text: "Kalyani Chalukya grant",
          era: "saka" as const,
          year: 954, // 954 + 78 = 1032 CE
          dynasty: "Chalukya",
        },
      ],
    };

    const result = evaluateAdmission(candidate);

    assert.equal(result.admitted, true);
    assert.equal(result.track, "heritage_track_a");
    assert.equal(result.eraCategory, "ancient");
  });
});
