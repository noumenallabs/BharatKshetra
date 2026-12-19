import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  EVIDENCE_LANES,
  TempleFetchError,
  fetchTempleRecord,
  formatFacilityLabel,
  formatFacilitySlugFallback,
  getEvidenceLane,
  getEvidenceLaneLabel,
  getHistoryProvenanceCopy,
  getTempleDrawerErrorCopy,
  mapFacilitiesToLabels,
} from "../../src/lib/domain/public-display";
import { mapPublishedToDetail } from "../../src/lib/domain/temple-detail";
import { Footer } from "../../src/components/Footer";
import { LanguageProvider } from "../../src/context/LanguageContext";

describe("facility display mappers", () => {
  it("prefers localized name from temple-repository shape over raw slug", () => {
    const repoFacilities = [
      {
        id: "fac-1",
        slug: "step_free_approach",
        name: "Step-free approach",
        status: "available",
        note: null,
      },
      {
        id: "fac-2",
        slug: "drinking_water",
        name: "Drinking water",
        status: "available",
        note: null,
      },
    ];

    assert.deepEqual(mapFacilitiesToLabels(repoFacilities, "en"), [
      "Step-free approach",
      "Drinking water",
    ]);
  });

  it("preserves Telugu localized facility names when returned by repository", () => {
    const repoFacilitiesTe = [
      {
        id: "fac-1",
        slug: "step_free_approach",
        name: "మెట్లు లేని దారి",
        status: "available",
        note: null,
      },
      {
        id: "fac-2",
        slug: "annadanam",
        name: "అన్నదానం",
        status: "available",
        note: null,
      },
    ];

    assert.deepEqual(mapFacilitiesToLabels(repoFacilitiesTe, "te"), [
      "మెట్లు లేని దారి",
      "అన్నదానం",
    ]);
  });

  it("falls back to name_en/name_te and readable slug formatting when name is missing", () => {
    assert.equal(
      formatFacilityLabel(
        { slug: "footwear_counter", name_en: "Footwear counter" },
        "en",
      ),
      "Footwear counter",
    );
    assert.equal(
      formatFacilityLabel(
        { slug: "footwear_counter", name_te: "పాదరక్షల కౌంటర్" },
        "te",
      ),
      "పాదరక్షల కౌంటర్",
    );
    assert.equal(
      formatFacilityLabel({ slug: "step_free_approach", name: "" }, "en"),
      "Step-free approach",
    );
    assert.equal(
      formatFacilityLabel({ slug: "step_free_approach", name: null }, "te"),
      "మెట్లు లేని దారి",
    );
    assert.equal(
      formatFacilityLabel({ slug: "drinking_water" }, "en"),
      "Drinking water",
    );
    assert.equal(
      formatFacilityLabel({ slug: "cloak-room" }, "en"),
      "Cloak room",
    );
    assert.equal(formatFacilitySlugFallback("   "), "");
    assert.equal(formatFacilitySlugFallback("___"), "");
  });

  it("handles string inputs, deduplication, and invalid entries safely", () => {
    assert.equal(
      formatFacilityLabel("step_free_approach", "en"),
      "Step-free approach",
    );
    assert.equal(formatFacilityLabel("Drinking water", "en"), "Drinking water");
    assert.equal(formatFacilityLabel("   ", "en"), "");
    assert.equal(formatFacilityLabel(null, "en"), "");
    assert.equal(formatFacilityLabel({}, "en"), "");

    assert.deepEqual(mapFacilitiesToLabels(null), []);
    assert.deepEqual(
      mapFacilitiesToLabels([
        { slug: "step_free_approach", name: "Step-free approach" },
        { slug: "step_free_approach" },
        null,
        { slug: "cloakroom", name: "Cloakroom" },
      ]),
      ["Step-free approach", "Cloakroom"],
    );
  });
});

describe("mapPublishedToDetail facility mapping", () => {
  it("maps features from localized names and falls back cleanly when names are missing", () => {
    const detail = mapPublishedToDetail({
      id: "t-1",
      slug: "srisailam-mallikarjuna",
      name: {
        primary: "Sri Bhramaramba Mallikarjuna Swamy Temple",
        local: "శ్రీ భ్రమరాంబ మల్లికార్జున స్వామి దేవాలయం",
      },
      district: { name: "Nandyal", slug: "nandyal", localName: "నంద్యాల" },
      location: {
        latitude: 16.0736,
        longitude: 78.8687,
        addressLine: "Srisailam, AP",
      },
      overview: {
        summary: "Historic hilltop shrine.",
        summaryTe: "చారిత్రక ఆలయం.",
      },
      specialities: [
        { text: "Jyotirlinga and Shakti Peetha confluence" },
        "Nallamala forest hill sanctum",
      ],
      facilities: [
        {
          slug: "step_free_approach",
          name: "Step-free approach",
          status: "available",
        },
        { slug: "drinking_water", name: null, status: "available" },
        {
          slug: "footwear_counter",
          name: "Footwear counter",
          status: "available",
        },
      ],
      claims: [
        {
          kind: "inscription",
          periodLabel: "14th c. CE",
          text: "Reddy dynasty pillar inscription recording sanctum grants",
          confidence: "high",
        },
      ],
      schedule: {
        verification_status: "verified",
        verified_at: "2026-01-15T00:00:00Z",
        notes_en: "5:00 AM – 10:00 PM",
        best_window: "Early morning",
        etiquette: "Traditional attire",
      },
      evidenceTier: "governed",
    });

    assert.deepEqual(detail.features, [
      "Step-free approach",
      "Drinking water",
      "Footwear counter",
    ]);
    assert.ok(!detail.features.includes("step_free_approach"));
    assert.equal(
      detail.visit.accessibility,
      "Step-free approach available at main prakara entrance.",
    );
    assert.equal(detail.visit.notes, "5:00 AM – 10:00 PM");
    assert.equal(detail.history.length, 1);
    assert.match(detail.sourceStatus, /Based on 1 documented record/);
  });

  it("handles stale schedules, community_attributed, and source_attributed tiers", () => {
    const staleDetail = mapPublishedToDetail({
      id: "t-2",
      canonical_slug: "stale-temple",
      name_en: "Stale Schedule Temple",
      schedule: {
        verification_status: "stale",
        verified_at: "2025-01-01T00:00:00Z",
      },
      claims: [{ text: "Citation text" }],
      evidenceTier: "source_attributed",
    });
    assert.equal(staleDetail.visit.scheduleStatus, "stale");
    assert.match(staleDetail.visit.scheduleNotice ?? "", /Last verified/);
    assert.match(staleDetail.sourceStatus, /editorial review ongoing/);

    const communityDetail = mapPublishedToDetail({
      id: "t-3",
      slug: "community-temple",
      evidenceTier: "community_attributed",
      facilities: [{ slug: "drinking_water" }],
    });
    assert.equal(communityDetail.visit.morning, undefined);
    assert.match(communityDetail.sourceStatus, /Community-submitted location/);
    assert.deepEqual(communityDetail.features, ["Drinking water"]);
  });
});

describe("shared evidence lanes and provenance copy", () => {
  it("maps claim kinds to shared English and Telugu lane labels", () => {
    assert.equal(EVIDENCE_LANES.length, 3);
    assert.equal(
      getEvidenceLaneLabel("official_record", "en"),
      "Inscription & official record",
    );
    assert.equal(
      getEvidenceLaneLabel("inscription", "en"),
      "Inscription & official record",
    );
    assert.equal(
      getEvidenceLaneLabel("scholarly_interpretation", "en"),
      "Scholarly interpretation",
    );
    assert.equal(
      getEvidenceLaneLabel("oral_tradition", "en"),
      "Oral tradition",
    );

    assert.equal(
      getEvidenceLaneLabel("official_record", "te"),
      "శాసనం & అధికారిక రికార్డు",
    );
    assert.equal(
      getEvidenceLaneLabel("scholarly_interpretation", "te"),
      "విద్వాంసుల వివరణ",
    );
    assert.equal(
      getEvidenceLaneLabel("oral_tradition", "te"),
      "మౌఖిక సంప్రదాయం",
    );

    assert.equal(getEvidenceLane("unknown_kind").key, "inscription");
    assert.equal(
      getEvidenceLane("scholarly_interpretation").glyph,
      "scholarship",
    );
    assert.equal(getEvidenceLane("oral_tradition").glyph, "tradition");
  });

  it("provides accurate provenance copy without the word illustrative", () => {
    const en = getHistoryProvenanceCopy("en");
    const te = getHistoryProvenanceCopy("te");
    assert.doesNotMatch(en, /illustrative/i);
    assert.match(en, /separate lanes/i);
    assert.ok(te.length > 0);
  });
});

describe("TempleDrawer fetcher and error recovery copy", () => {
  it("throws typed TempleFetchError without exposing raw response text", async () => {
    const mock404Fetch = (async () =>
      new Response('{"error":"internal stack trace"}', {
        status: 404,
      })) as unknown as typeof fetch;

    await assert.rejects(
      () => fetchTempleRecord("/api/v1/temples/missing", mock404Fetch),
      (err: unknown) => {
        assert.ok(err instanceof TempleFetchError);
        assert.equal(err.status, 404);
        assert.doesNotMatch(err.message, /stack trace/);
        return true;
      },
    );

    const mock200Fetch = (async () =>
      new Response(JSON.stringify({ id: "t-1" }), {
        status: 200,
      })) as unknown as typeof fetch;
    const payload = await fetchTempleRecord(
      "/api/v1/temples/t-1",
      mock200Fetch,
    );
    assert.deepEqual(payload, { id: "t-1" });
  });

  it("returns localized visitor recovery copy on 404 and 500 without admin text", () => {
    const notFoundEn = getTempleDrawerErrorCopy(
      new TempleFetchError(404),
      "en",
    );
    assert.doesNotMatch(notFoundEn.body, /Admin|Temples workflow|HTTP/i);
    assert.equal(notFoundEn.retryLabel, "Try again");
    assert.equal(notFoundEn.closeLabel, "Close");

    const notFoundTe = getTempleDrawerErrorCopy(
      new TempleFetchError(404),
      "te",
    );
    assert.doesNotMatch(notFoundTe.body, /Admin|HTTP/i);
    assert.ok(notFoundTe.retryLabel.length > 0);

    const serverErrEn = getTempleDrawerErrorCopy(
      new TempleFetchError(500),
      "en",
    );
    assert.doesNotMatch(serverErrEn.body, /500|HTTP|Admin/i);
    assert.equal(serverErrEn.retryLabel, "Try again");

    const serverErrTe = getTempleDrawerErrorCopy(
      new Error("Network failure"),
      "te",
    );
    assert.doesNotMatch(serverErrTe.body, /Network failure/);
    assert.ok(serverErrTe.title.length > 0);
  });
});

describe("Footer markup", () => {
  it("renders neutral pan-India coverage copy with /methodology link and omits Level A claim", () => {
    const html = renderToStaticMarkup(
      createElement(LanguageProvider, null, createElement(Footer)),
    );
    assert.doesNotMatch(html, /Level A/i);
    assert.match(html, /36 states and union territories/);
    assert.match(html, /href="\/methodology"/);
    assert.match(html, />Methodology<\/a>/);
  });
});
