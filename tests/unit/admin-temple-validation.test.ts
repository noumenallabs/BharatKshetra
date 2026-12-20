import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  adminTempleCreateSchema,
  adminTempleUpdateSchema,
  formatZodFieldErrors,
} from "../../src/lib/validations";
import {
  CORRECTION_CATEGORIES,
  buildCorrectionEditorHref,
  getCorrectionEditorTab,
  isAutoAppliedCorrectionCategory,
  parseTempleEditorTab,
} from "../../src/lib/corrections-helpers";

describe("adminTempleCreateSchema & adminTempleUpdateSchema", () => {
  it("accepts a complete 6-tab temple creation payload", () => {
    const result = adminTempleCreateSchema.safeParse({
      slug: "sri-kalahasti-test",
      name: { en: "Sri Kalahasteeswara Temple", te: "శ్రీ కాళహస్తీశ్వర ఆలయం" },
      locality: { en: "Srikalahasti", te: "శ్రీకాళహస్తి" },
      primaryDeity: "Shiva (Vayu Linga)",
      deityTe: "శివుడు",
      complexType: "Pancha Bhoota Sthalam",
      tradition: "Shaiva",
      dynasty: "Chola / Vijayanagara",
      architectureStyle: "Dravidian Style",
      century: "11th–16th Century CE",
      centuryCe: 1100,
      districtSlug: "tirupati",
      stateSlug: "andhra-pradesh",
      setting: "River",
      settingIcon: "waves",
      coordinates: { lat: 13.7498, lng: 79.6984 },
      sthalaPurana: "Sacred Vayu Linga shrine on the banks of the Swarnamukhi.",
      sthalaPuranaTe: "స్వర్ణముఖి నది ఒడ్డున వెలసిన వాయు లింగ క్షేత్రం.",
      sthalaVriksha: "Bilva",
      sacredTirtha: "Swarnamukhi River",
      overview: "Major Shaiva pilgrimage center in Rayalaseema.",
      architecturalHighlights: ["120-foot Rajagopuram", "100-pillar Mandapa"],
      epigraphicalRecords: [
        {
          inscriptionId: "SII-XVII-324",
          ruler: "Krishnadevaraya",
          year: "1516 CE",
          centuryCe: 1516,
          language: "Telugu",
          summary: "Records construction of the hundred-pillared mandapa.",
          sourceReference: "South Indian Inscriptions Vol. XVII",
        },
      ],
      logistics: {
        dressCode: "Traditional attire required.",
        timings: "06:00 AM – 09:00 PM",
        morning: "06:00 AM – 01:00 PM",
        evening: "03:00 PM – 09:00 PM",
        nearestRail: "Srikalahasti Railway Station (3 km)",
        nearestAirport: "Tirupati Airport (25 km)",
        accommodationAvailable: true,
        annadanamAvailable: true,
        stepFreeApproach: true,
        photographyPolicy: "No photography inside the sanctum.",
      },
      sources: ["ASI Epigraphia Indica Vol. IX"],
      status: "draft",
      prominence: "flagship",
      tags: ["Pancha Bhoota", "Shaiva"],
    });

    assert.equal(result.success, true);
  });

  it("rejects missing English name and invalid coordinates with fieldErrors", () => {
    const result = adminTempleCreateSchema.safeParse({
      name: { en: "   " },
      districtSlug: "tirupati",
      coordinates: { lat: 120, lng: -200 },
    });

    assert.equal(result.success, false);
    if (!result.success) {
      const errors = formatZodFieldErrors(result.error);
      assert.ok(errors.nameEn || errors["name.en"]);
      assert.ok(errors["coordinates.lat"]);
      assert.ok(errors["coordinates.lng"]);
    }
  });

  it("rejects invalid slug format and unrecognized top-level keys via strict()", () => {
    const result = adminTempleUpdateSchema.safeParse({
      slug: "INVALID SLUG!!",
      unknownField: "should-be-rejected",
    });

    assert.equal(result.success, false);
    if (!result.success) {
      const errors = formatZodFieldErrors(result.error);
      assert.ok(errors.slug);
      assert.ok(errors.unknownField);
    }
  });

  it("rejects unrecognized nested keys inside logistics and epigraphicalRecords", () => {
    const result = adminTempleUpdateSchema.safeParse({
      logistics: {
        dressCode: "Traditional",
        bogusKey: true,
      },
      epigraphicalRecords: [
        {
          inscriptionId: "INS-1",
          ruler: "Chola",
          year: "1100 CE",
          language: "Tamil",
          summary: "Grant of village.",
          extraUnsupportedField: 42,
        },
      ],
    });

    assert.equal(result.success, false);
    if (!result.success) {
      const errors = formatZodFieldErrors(result.error);
      assert.ok(errors["logistics.bogusKey"]);
      assert.ok(errors["epigraphicalRecords.0.extraUnsupportedField"]);
    }
  });

  it("allows partial update with correctionId UUID and rejects non-UUID correctionId", () => {
    const ok = adminTempleUpdateSchema.safeParse({
      status: "review",
      correctionId: "0199e0d2-1234-7000-8000-000000000001",
    });
    assert.equal(ok.success, true);

    const bad = adminTempleUpdateSchema.safeParse({
      correctionId: "not-a-uuid",
    });
    assert.equal(bad.success, false);
    if (!bad.success) {
      const errors = formatZodFieldErrors(bad.error);
      assert.ok(errors.correctionId);
    }
  });
});

describe("Community correction handoff helpers", () => {
  it("maps every correction category to its corresponding TempleEditorForm tab", () => {
    assert.equal(getCorrectionEditorTab("sthala_purana"), "purana");
    assert.equal(getCorrectionEditorTab("epigraphy"), "epigraphy");
    assert.equal(getCorrectionEditorTab("architecture"), "architecture");
    assert.equal(getCorrectionEditorTab("logistics"), "logistics");
    assert.equal(getCorrectionEditorTab("coordinates"), "media");
    assert.equal(getCorrectionEditorTab("other"), "general");
    assert.equal(getCorrectionEditorTab("unknown_value"), "general");
  });

  it("only auto-applies sthala_purana and requires editor handoff for all other categories", () => {
    assert.equal(isAutoAppliedCorrectionCategory("sthala_purana"), true);
    for (const cat of CORRECTION_CATEGORIES) {
      if (cat !== "sthala_purana") {
        assert.equal(
          isAutoAppliedCorrectionCategory(cat),
          false,
          `Category '${cat}' should require editor handoff`,
        );
      }
    }
  });

  it("builds valid admin editor handoff URLs and parses tab query params safely", () => {
    const href = buildCorrectionEditorHref({
      templeId: "amaravati-amaralingeswara",
      category: "epigraphy",
      correctionId: "corr-123",
    });
    assert.equal(
      href,
      "/admin/temples/amaravati-amaralingeswara?tab=epigraphy&correctionId=corr-123",
    );

    assert.equal(parseTempleEditorTab("epigraphy"), "epigraphy");
    assert.equal(parseTempleEditorTab("media"), "media");
    assert.equal(parseTempleEditorTab("invalid-tab"), "general");
    assert.equal(parseTempleEditorTab(null), "general");
  });
});
