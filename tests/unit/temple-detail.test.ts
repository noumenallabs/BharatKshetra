import { describe, it } from "node:test";
import assert from "node:assert";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  formatFacilityStatus,
  formatMediaLicense,
  formatVerifiedDate,
  mapPublishedToDetail,
  normalizeTempleFacilities,
  normalizeTempleFestivals,
  normalizeTempleMedia,
  normalizeTempleRelatedRoutes,
  normalizeTempleVisit,
} from "@/lib/domain/temple-detail";
import { CanonicalTempleView } from "@/components/temple/temple-view";
import { SavedPlacesProvider } from "@/context/SavedPlacesContext";

function buildPublishedFixture(overrides: Record<string, any> = {}) {
  return {
    id: "11111111-1111-1111-1111-111111111111",
    slug: "simhachalam-varaha-lakshmi-narasimha-temple",
    locale: "en",
    evidenceTier: "governed",
    name: {
      primary: "Sri Varaha Lakshmi Narasimha Temple",
      local: "శ్రీ వరాహ లక్ష్మీ నరసింహ స్వామి దేవాలయం",
    },
    state: {
      slug: "andhra-pradesh",
      name: "Andhra Pradesh",
    },
    district: {
      slug: "visakhapatnam",
      name: "Visakhapatnam",
      localName: "విశాఖపట్నం",
    },
    locality: {
      en: "Simhachalam",
      te: "సింహాచలం",
    },
    location: {
      latitude: 17.7664,
      longitude: 83.2506,
      accuracy: "precise",
    },
    traditions: [{ slug: "vaishnava", name: "Vaishnava", primary: true }],
    settings: [{ slug: "hill", name: "Hill", icon: "mountain" }],
    overview: {
      summary: "Hilltop Narasimha kshetram in the Eastern Ghats.",
    },
    claims: [
      {
        kind: "inscription",
        periodLabel: "11th century CE",
        text: "Kulottunga Chola inscription records royal endowments.",
        confidence: "high",
      },
    ],
    specialities: [
      { id: "sp-1", text: "Chandanotsavam annual sandalwood darshan" },
    ],
    schedule: {
      timezone: "Asia/Kolkata",
      weekly: [
        {
          dayOfWeek: 1,
          opensAt: "06:30:00",
          closesAt: "12:30:00",
          label: "darshan",
        },
        {
          dayOfWeek: 1,
          opensAt: "15:30:00",
          closesAt: "20:30:00",
          label: "darshan",
        },
        { dayOfWeek: 2, opensAt: "06:30", closesAt: "12:30", label: "darshan" },
        { dayOfWeek: 2, opensAt: "15:30", closesAt: "20:30", label: "darshan" },
        { dayOfWeek: 1, opensAt: "10:00", closesAt: "17:00", label: "office" },
      ],
      exceptions: [],
      notes: "Extended hours during Akshaya Tritiya.",
      verificationStatus: "verified",
      verifiedAt: "2026-11-14T06:00:00.000Z",
      expiresAt: "2027-02-12T06:00:00.000Z",
    },
    facilities: [
      {
        id: "fac-1",
        slug: "step_free_approach",
        name: "Step-free approach",
        status: "available",
        note: "Step-free approach available at main prakara entrance",
      },
      {
        id: "fac-2",
        slug: "wheelchair_assistance",
        name: "Wheelchair assistance",
        status: "limited",
        note: "Available on request at eastern gate",
      },
    ],
    festivals: [
      {
        id: "fest-1",
        name: "Chandanotsavam",
        description: "Annual removal of sandalwood paste coating.",
        annualDate: "Apr–May",
        lunarDate: "Akshaya Tritiya",
      },
    ],
    media: [
      {
        id: "media-2",
        url: "https://example.org/pillars.jpg",
        width: 1200,
        height: 800,
        alt: "Carved granite pillars inside Kalyana Mandapam",
        caption: "Kalyana Mandapam colonnade",
        isPrimary: false,
        license: "cc_by_sa",
      },
      {
        id: "media-1",
        url: "https://example.org/gopuram.jpg",
        width: 1600,
        height: 1000,
        alt: "Eastern gopuram of Simhachalam temple",
        caption: "Eastern gopuram and mandapam",
        isPrimary: true,
        license: "owned",
      },
    ],
    relatedRoutes: [
      {
        id: "route-1",
        slug: "pancha-narasimha-kshetrams",
        title: "Pancha Narasimha Kshetrams",
        stopOrder: 2,
      },
    ],
    ...overrides,
  };
}

describe("temple-detail normalization", () => {
  it("parses camelCase schedule.weekly into morning and evening darshan timings", () => {
    const detail = mapPublishedToDetail(buildPublishedFixture());
    assert.strictEqual(detail.visit.morning, "06:30 – 12:30 IST");
    assert.strictEqual(detail.visit.evening, "15:30 – 20:30 IST");
    assert.strictEqual(detail.visit.scheduleStatus, "verified");
    assert.strictEqual(detail.visit.scheduleNotice, "Verified 14 Nov 2026");
    assert.strictEqual(
      detail.visit.notes,
      "Extended hours during Akshaya Tritiya.",
    );
    assert.strictEqual(
      detail.visit.accessibility,
      "Step-free approach available at main prakara entrance",
    );
  });

  it("preserves timings and emits local-confirmation reminder when verificationStatus is stale", () => {
    const fixture = buildPublishedFixture({
      schedule: {
        ...buildPublishedFixture().schedule,
        verificationStatus: "stale",
        verifiedAt: "2026-08-05T06:00:00.000Z",
      },
    });
    const detail = mapPublishedToDetail(fixture);
    assert.strictEqual(detail.visit.morning, "06:30 – 12:30 IST");
    assert.strictEqual(detail.visit.evening, "15:30 – 20:30 IST");
    assert.strictEqual(detail.visit.scheduleStatus, "stale");
    assert.match(detail.visit.scheduleNotice ?? "", /5 Aug 2026/);
    assert.match(detail.visit.scheduleNotice ?? "", /confirm locally/i);
  });

  it("enforces honesty rule for community_attributed records and unknown schedules", () => {
    const communityDetail = mapPublishedToDetail(
      buildPublishedFixture({ evidenceTier: "community_attributed" }),
    );
    assert.strictEqual(communityDetail.visit.morning, undefined);
    assert.strictEqual(communityDetail.visit.evening, undefined);
    assert.strictEqual(communityDetail.visit.scheduleStatus, "unknown");
    assert.strictEqual(communityDetail.visit.scheduleNotice, undefined);

    const unknownDetail = mapPublishedToDetail(
      buildPublishedFixture({
        schedule: {
          weekly: [
            {
              dayOfWeek: 1,
              opensAt: "06:00",
              closesAt: "12:00",
              label: "darshan",
            },
          ],
          verificationStatus: "unknown",
          verifiedAt: null,
        },
      }),
    );
    assert.strictEqual(unknownDetail.visit.morning, undefined);
    assert.strictEqual(unknownDetail.visit.evening, undefined);
    assert.strictEqual(unknownDetail.visit.scheduleStatus, "unknown");

    const missingDetail = mapPublishedToDetail(
      buildPublishedFixture({ schedule: null }),
    );
    assert.strictEqual(missingDetail.visit.morning, undefined);
    assert.strictEqual(missingDetail.visit.evening, undefined);
    assert.strictEqual(missingDetail.visit.scheduleStatus, "unknown");
  });

  it("preserves Telugu localized strings without overwriting with English fallbacks", () => {
    const teFixture = buildPublishedFixture({
      locale: "te",
      schedule: {
        ...buildPublishedFixture().schedule,
        notes: "అక్షయ తృతీయ రోజున అదనపు దర్శన సమయాలు.",
        verificationStatus: "stale",
      },
      facilities: [
        {
          id: "fac-te-1",
          slug: "step_free_approach",
          name: "మెట్లలేని మార్గం",
          status: "available",
          note: "ప్రధాన ద్వారం వద్ద అందుబాటులో ఉంది",
        },
      ],
      media: [
        {
          id: "media-te-1",
          url: "https://example.org/te.jpg",
          alt: "సింహాచలం తూర్పు గోపురం",
          caption: "తూర్పు గోపురం దృశ్యం",
          isPrimary: true,
          license: "owned",
        },
      ],
      relatedRoutes: [
        {
          id: "route-te-1",
          slug: "pancha-narasimha-kshetrams",
          title: "పంచ నరసింహ క్షేత్రాలు",
          stopOrder: 1,
        },
      ],
    });

    const detail = mapPublishedToDetail(teFixture, "te");
    assert.strictEqual(
      detail.visit.notes,
      "అక్షయ తృతీయ రోజున అదనపు దర్శన సమయాలు.",
    );
    assert.match(
      detail.visit.scheduleNotice ?? "",
      /స్థానికంగా నిర్ధారించుకోండి/,
    );
    assert.strictEqual(detail.facilities[0].name, "మెట్లలేని మార్గం");
    assert.strictEqual(
      detail.facilities[0].note,
      "ప్రధాన ద్వారం వద్ద అందుబాటులో ఉంది",
    );
    assert.strictEqual(
      formatFacilityStatus("available", "te"),
      "అందుబాటులో ఉంది",
    );
    assert.strictEqual(detail.media[0].alt, "సింహాచలం తూర్పు గోపురం");
    assert.strictEqual(detail.media[0].caption, "తూర్పు గోపురం దృశ్యం");
    assert.strictEqual(detail.relatedRoutes[0].title, "పంచ నరసింహ క్షేత్రాలు");
  });

  it("maps facilities to localized objects rather than raw slugs", () => {
    const facilities = normalizeTempleFacilities([
      {
        id: "f1",
        slug: "step_free_approach",
        name: "Step-free approach",
        status: "available",
        note: "Ramp at eastern entrance",
      },
      {
        id: "f2",
        slug: "footwear_counter",
        status: "limited",
      },
    ]);

    assert.strictEqual(facilities.length, 2);
    assert.strictEqual(facilities[0].name, "Step-free approach");
    assert.strictEqual(facilities[0].status, "available");
    assert.strictEqual(facilities[0].note, "Ramp at eastern entrance");
    assert.strictEqual(facilities[1].name, "Footwear counter");
    assert.strictEqual(facilities[1].status, "limited");
  });

  it("passes through media (primary first), festivals, and relatedRoutes without dropping fields", () => {
    const detail = mapPublishedToDetail(buildPublishedFixture());

    assert.strictEqual(detail.media.length, 2);
    assert.strictEqual(detail.media[0].id, "media-1");
    assert.strictEqual(detail.media[0].isPrimary, true);
    assert.strictEqual(detail.media[0].caption, "Eastern gopuram and mandapam");
    assert.strictEqual(detail.media[0].license, "owned");

    assert.strictEqual(detail.festivals.length, 1);
    assert.strictEqual(detail.festivals[0].name, "Chandanotsavam");
    assert.strictEqual(detail.festivals[0].lunarDate, "Akshaya Tritiya");
    assert.strictEqual(detail.festivals[0].annualDate, "Apr–May");

    assert.strictEqual(detail.relatedRoutes.length, 1);
    assert.strictEqual(
      detail.relatedRoutes[0].slug,
      "pancha-narasimha-kshetrams",
    );
    assert.strictEqual(detail.relatedRoutes[0].stopOrder, 2);

    assert.strictEqual(formatMediaLicense("cc_by_sa"), "CC BY-SA");
    assert.strictEqual(formatVerifiedDate("not-a-date"), null);
  });

  it("shares identical visit normalization via normalizeTempleVisit", () => {
    const fixture = buildPublishedFixture();
    const facilities = normalizeTempleFacilities(fixture.facilities);
    const visit = normalizeTempleVisit(fixture, facilities, "en");
    assert.strictEqual(visit.morning, "06:30 – 12:30 IST");
    assert.strictEqual(visit.evening, "15:30 – 20:30 IST");
    assert.strictEqual(visit.scheduleNotice, "Verified 14 Nov 2026");

    assert.strictEqual(normalizeTempleMedia([], "Fallback").length, 0);
    assert.strictEqual(normalizeTempleFestivals([]).length, 0);
    assert.strictEqual(normalizeTempleRelatedRoutes([]).length, 0);
  });
});

describe("CanonicalTempleView SSR output", () => {
  it("renders gallery, structured visit hours, localized facility badges, festivals, and circuits", () => {
    const detail = mapPublishedToDetail(buildPublishedFixture());
    const html = renderToStaticMarkup(
      React.createElement(
        SavedPlacesProvider,
        null,
        React.createElement(CanonicalTempleView, {
          temple: detail,
          stateSlug: "andhra-pradesh",
        }),
      ),
    );

    assert.match(html, /06:30 – 12:30 IST/);
    assert.match(html, /15:30 – 20:30 IST/);
    assert.match(html, /Verified 14 Nov 2026/);
    assert.match(html, /Step-free approach/);
    assert.doesNotMatch(html, /step_free_approach/);
    assert.match(html, /Wheelchair assistance/);
    assert.match(html, /Limited/);
    assert.match(html, /Eastern gopuram and mandapam/);
    assert.match(html, /View all 2 photos/);
    assert.match(html, /Chandanotsavam/);
    assert.match(html, /Akshaya Tritiya · Apr–May/);
    assert.match(html, /Related pilgrimage circuits/);
    assert.match(html, /\/andhra-pradesh\/routes\/pancha-narasimha-kshetrams/);
    assert.match(html, /Stop 2/);
  });

  it("omits gallery, festivals, and circuits cleanly when empty", () => {
    const detail = mapPublishedToDetail(
      buildPublishedFixture({
        media: [],
        festivals: [],
        relatedRoutes: [],
      }),
    );
    const html = renderToStaticMarkup(
      React.createElement(
        SavedPlacesProvider,
        null,
        React.createElement(CanonicalTempleView, {
          temple: detail,
          stateSlug: "andhra-pradesh",
        }),
      ),
    );

    assert.doesNotMatch(html, /tp-gallery/);
    assert.doesNotMatch(html, /id="tp-festivals"/);
    assert.doesNotMatch(html, /id="tp-circuits"/);
  });

  it("renders missing core visit facts as Not yet verified instead of omitting them", () => {
    const detail = mapPublishedToDetail(
      buildPublishedFixture({
        schedule: { verificationStatus: "unknown", weekly: [] },
        facilities: [],
        visitInfo: {},
      }),
    );
    const html = renderToStaticMarkup(
      React.createElement(
        SavedPlacesProvider,
        null,
        React.createElement(CanonicalTempleView, {
          temple: detail,
          stateSlug: "andhra-pradesh",
        }),
      ),
    );

    for (const label of [
      "Morning hours",
      "Evening hours",
      "Best window",
      "Etiquette",
      "Accessibility",
      "Getting there",
    ]) {
      assert.match(html, new RegExp(`<dt>${label}</dt>`));
    }
    assert.match(html, /Not yet verified/);
  });

  it("hydrates claim citations, dispute notes, and deduplicated bibliography (#29)", () => {
    const detail = mapPublishedToDetail(
      buildPublishedFixture({
        claims: [
          {
            id: "claim-1",
            kind: "inscription",
            periodLabel: "11th century CE",
            text: "Kulottunga Chola inscription records royal endowments.",
            confidence: "high",
            disputed: true,
            disputeNote: "Scholars debate exact regnal year.",
            sources: [
              {
                id: "src-1",
                title: "South Indian Inscriptions Vol. VI",
                author: "ASI",
                url: "https://example.org/sii-6",
              },
            ],
          },
          {
            id: "claim-2",
            kind: "scholarly_interpretation",
            text: "Architectural style reflects Kalinga and Chola synthesis.",
            confidence: "medium",
            sources: [
              {
                id: "src-1",
                title: "South Indian Inscriptions Vol. VI",
                author: "ASI",
                url: "https://example.org/sii-6",
              },
            ],
          },
        ],
      }),
    );

    assert.strictEqual(detail.sourceStatus, "Based on 1 cited source");
    assert.strictEqual(detail.history[0].disputed, true);
    assert.strictEqual(
      detail.history[0].disputeNote,
      "Scholars debate exact regnal year.",
    );
    assert.strictEqual(detail.history[0].sources?.length, 1);

    const html = renderToStaticMarkup(
      React.createElement(
        SavedPlacesProvider,
        null,
        React.createElement(CanonicalTempleView, {
          temple: detail,
          stateSlug: "andhra-pradesh",
        }),
      ),
    );
    assert.match(html, /Disputed note/);
    assert.match(html, /Scholars debate exact regnal year\./);
    assert.match(html, /South Indian Inscriptions Vol\. VI/);
    assert.match(html, /View source/);
  });

  it("marks verified schedules stale when older than 90 days and selects primary tradition (#33)", () => {
    const detail = mapPublishedToDetail(
      buildPublishedFixture({
        traditions: [
          { slug: "shakta", name: "Shakta", primary: false },
          { slug: "vaishnava", name: "Vaishnava", primary: true },
        ],
        schedule: {
          ...buildPublishedFixture().schedule,
          verificationStatus: "verified",
          verifiedAt: "2026-01-01T00:00:00.000Z",
        },
      }),
      { now: new Date("2026-06-01T00:00:00.000Z") },
    );

    assert.strictEqual(detail.deity, "Vaishnava");
    assert.strictEqual(detail.visit.scheduleStatus, "stale");
    assert.match(detail.visit.scheduleNotice ?? "", /confirm locally/i);
  });

  it("renders non-Telugu local-script subtitles with dynamic BCP-47 lang attributes", () => {
    const cases: Array<[string, string, string, string]> = [
      ["maharashtra", "Siddhivinayak Temple", "श्री सिद्धिविनायक मंदिर", "mr"],
      ["tamil-nadu", "Meenakshi Amman Temple", "மீனாட்சி அம்மன் கோவில்", "ta"],
      ["kerala", "Padmanabhaswamy Temple", "ശ്രീ പത്മനാഭസ്വാമി ക്ഷേത്രം", "ml"],
      [
        "karnataka",
        "Chamundeshwari Temple",
        "ಶ್ರೀ ಚಾಮುಂಡೇಶ್ವರಿ ದೇವಸ್ಥಾನ",
        "kn",
      ],
      ["west-bengal", "Kalighat Temple", "কালীঘাট মন্দির", "bn"],
    ];

    for (const [stateSlug, primary, local, localLang] of cases) {
      const detail = mapPublishedToDetail(
        buildPublishedFixture({
          state: { slug: stateSlug, name: stateSlug },
          name: { primary, local, localLang },
        }),
      );
      assert.strictEqual(detail.nameTe, local);
      assert.strictEqual(detail.nameLocalLang, localLang);

      const html = renderToStaticMarkup(
        React.createElement(
          SavedPlacesProvider,
          null,
          React.createElement(CanonicalTempleView, {
            temple: detail,
            stateSlug,
          }),
        ),
      );
      assert.match(html, new RegExp(`lang="${localLang}"`));
      assert.doesNotMatch(
        html,
        new RegExp(`lang="te"[^>]*>${local}`),
        `non-Telugu subtitle must not carry hardcoded lang="te" (${localLang})`,
      );
    }
  });
});
