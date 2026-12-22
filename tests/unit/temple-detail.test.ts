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
import { TempleGallery } from "@/components/temple/temple-gallery";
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

  it("preserves weeklyWindows, expiresAt, exceptions, and timezone on verified visits and omits them for community_attributed", () => {
    const detail = mapPublishedToDetail(
      buildPublishedFixture({
        schedule: {
          ...buildPublishedFixture().schedule,
          exceptions: [
            {
              startsAt: "2026-11-20T06:00:00+05:30",
              endsAt: "2026-11-20T12:00:00+05:30",
              status: "closed",
            },
          ],
        },
      }),
      { now: new Date("2026-11-15T06:00:00.000Z") },
    );

    assert.strictEqual(detail.visit.timezone, "Asia/Kolkata");
    assert.strictEqual(detail.visit.expiresAt, "2027-02-12T06:00:00.000Z");
    assert.strictEqual(detail.visit.weeklyWindows?.length, 5);
    assert.strictEqual(detail.visit.exceptions?.length, 1);
    assert.strictEqual(detail.visit.exceptions?.[0].status, "closed");

    const community = mapPublishedToDetail(
      buildPublishedFixture({ evidenceTier: "community_attributed" }),
      { now: new Date("2026-11-15T06:00:00.000Z") },
    );
    assert.strictEqual(community.visit.scheduleStatus, "unknown");
    assert.strictEqual(community.visit.weeklyWindows, undefined);
    assert.strictEqual(community.visit.expiresAt, null);
    assert.deepStrictEqual(community.visit.exceptions, []);
  });

  it("localizes CLAIM_KIND_LABELS, sourceStatus, and fallbacks in Telugu", () => {
    const governedDetail = mapPublishedToDetail(
      buildPublishedFixture({
        locale: "te",
        claims: [
          { kind: "inscription", text: "శాసన ఆధారం", confidence: "high" },
          {
            kind: "official_record",
            text: "అధికారిక ఆధారం",
            confidence: "medium",
          },
          {
            kind: "scholarly_interpretation",
            text: "విద్వాంసుల అభిప్రాయం",
            confidence: "medium",
          },
          { kind: "oral_tradition", text: "స్థల పురాణం", confidence: "low" },
          { kind: "custom_unknown", text: "ఇతర ఆధారం", confidence: "low" },
        ],
      }),
      "te",
    );

    assert.strictEqual(governedDetail.history[0].label, "శాసనం");
    assert.strictEqual(governedDetail.history[1].label, "అధికారిక రికార్డు");
    assert.strictEqual(governedDetail.history[2].label, "విద్వాంసుల వివరణ");
    assert.strictEqual(governedDetail.history[3].label, "మౌఖిక సంప్రదాయం");
    assert.strictEqual(governedDetail.history[4].label, "చారిత్రక రికార్డు");
    assert.strictEqual(
      governedDetail.sourceStatus,
      "నమోదైన 5 చారిత్రక రికార్డులు ఆధారంగా",
    );

    const communityDetail = mapPublishedToDetail(
      buildPublishedFixture({
        locale: "te",
        evidenceTier: "community_attributed",
      }),
      "te",
    );
    assert.strictEqual(
      communityDetail.sourceStatus,
      "సంఘం సూచించిన స్థానం — ఇంకా సంపాదకీయ సమీక్ష జరగలేదు",
    );

    const sourceAttributedDetail = mapPublishedToDetail(
      buildPublishedFixture({
        locale: "te",
        evidenceTier: "source_attributed",
        claims: [
          {
            kind: "inscription",
            text: "శాసనం",
            confidence: "high",
            sources: [{ id: "s1", title: "SII Vol. IV" }],
          },
        ],
      }),
      "te",
    );
    assert.strictEqual(
      sourceAttributedDetail.sourceStatus,
      "పేర్కొన్న 1 ఆధారం ఆధారంగా — సంపాదకీయ సమీక్ష కొనసాగుతోంది",
    );

    const minimalFallback = mapPublishedToDetail(
      { id: "min-1", slug: "min-temple", locale: "te", claims: [] },
      "te",
    );
    assert.strictEqual(minimalFallback.name, "తెలియని ఆలయం");
    assert.strictEqual(minimalFallback.districtName, "భారతదేశం");
    assert.strictEqual(minimalFallback.deity, "హిందూ పుణ్యక్షేత్రం");
    assert.strictEqual(
      minimalFallback.sourceStatus,
      "చారిత్రక ఆధారాల సంకలనం కొనసాగుతోంది",
    );
  });

  it("renders Telugu SSR markup with lang=te, localized headings, evidence lanes, visit labels, facilities, and gallery", () => {
    const teFixture = buildPublishedFixture({
      locale: "te",
      name: {
        primary: "శ్రీ వరాహ లక్ష్మీ నరసింహ స్వామి దేవాలయం",
        local: "శ్రీ వరాహ లక్ష్మీ నరసింహ స్వామి దేవాలయం",
      },
      overview: {
        summary: "తూర్పు కనుమలలో ఉన్న ప్రసిద్ధ కొండ నరసింహ క్షేత్రం.",
      },
      claims: [
        {
          id: "claim-te-1",
          kind: "inscription",
          periodLabel: "11వ శతాబ్దం",
          text: "కులోత్తుంగ చోళ శాసనం దేవాలయ దానాలు పేర్కొంటుంది.",
          confidence: "high",
          disputed: true,
          disputeNote: "కాలక్రమంపై విద్వాంసుల మధ్య భిన్నాభిప్రాయాలు ఉన్నాయి.",
          sources: [
            {
              id: "src-te-1",
              title: "South Indian Inscriptions Vol. VI",
              author: "ASI",
              url: "https://example.org/sii-6",
            },
          ],
        },
      ],
      facilities: [
        {
          id: "fac-te-1",
          slug: "step_free_approach",
          name: "మెట్లు లేని దారి",
          status: "available",
        },
        {
          id: "fac-te-2",
          slug: "wheelchair_assistance",
          name: "వీల్‌చైర్ సహాయం",
          status: "limited",
        },
      ],
    });

    const detail = mapPublishedToDetail(teFixture, "te");
    const html = renderToStaticMarkup(
      React.createElement(
        SavedPlacesProvider,
        null,
        React.createElement(CanonicalTempleView, {
          temple: detail,
          stateSlug: "andhra-pradesh",
          locale: "te",
        }),
      ),
    );

    assert.match(html, /lang="te"/);
    assert.match(html, />పటం<\/a>/);
    assert.match(html, />ఆంధ్రప్రదేశ్<\/a>/);
    assert.match(html, /విశాఖపట్నం జిల్లా/);
    assert.match(html, /మార్గం చూడండి/);
    assert.match(html, /సంక్షిప్త వివరాలు/);
    assert.match(html, /సమగ్ర పరిచయం/);
    assert.match(html, /ఆధారాలు/);
    assert.match(html, /శాసనం &amp; అధికారిక రికార్డు/);
    assert.match(html, /వివాదాస్పద గమనిక/);
    assert.match(html, /ఆధారం:/);
    assert.match(html, /అధిక విశ్వసనీయత/);
    assert.match(html, /సందర్శన వివరాలు/);
    assert.match(html, /ఉదయం దర్శన వేళలు/);
    assert.match(html, /సాయంత్రం దర్శన వేళలు/);
    assert.match(html, /అందుబాటులో ఉంది/);
    assert.match(html, /పరిమితంగా ఉంది/);
    assert.match(html, /ఉత్సవాలు/);
    assert.match(html, /సంబంధిత యాత్రా పథాలు/);
    assert.match(html, /మజిలీ 2/);
    assert.match(html, /మూలాలు/);
    assert.match(html, /ఆధారం చూడండి/);
    assert.match(html, /సవరణ సూచించండి/);
    assert.match(html, /విశాఖపట్నం జిల్లాలో మరిన్ని ఆలయాలు/);
    assert.match(html, /మొత్తం 2 ఫోటోలు చూడండి/);

    // Ensure Telugu primary name is not duplicated as a secondary native subtitle
    const nameOccurrences = html.match(
      /శ్రీ వరాహ లక్ష్మీ నరసింహ స్వామి దేవాలయం/g,
    );
    assert.ok(nameOccurrences && nameOccurrences.length >= 1);
    assert.doesNotMatch(html, /<p class="[^"]*native[^"]*">/);
  });

  it("localizes TempleGallery single-photo and multi-photo controls", () => {
    const singleTe = renderToStaticMarkup(
      React.createElement(TempleGallery, {
        templeName: "సింహాచలం",
        locale: "te",
        media: [
          {
            id: "m1",
            url: "https://example.org/one.jpg",
            alt: "తూర్పు గోపురం",
            caption: "తూర్పు గోపురం",
            license: "cc_by_sa",
          },
        ],
      }),
    );
    assert.match(singleTe, /lang="te"/);
    assert.match(singleTe, /ఫోటో చూడండి/);
    assert.match(singleTe, /సింహాచలం ఫోటో గ్యాలరీ/);

    const singleEn = renderToStaticMarkup(
      React.createElement(TempleGallery, {
        templeName: "Simhachalam",
        locale: "en",
        media: [
          {
            id: "m1",
            url: "https://example.org/one.jpg",
            alt: "Eastern gopuram",
            caption: "Eastern gopuram",
            license: "cc_by_sa",
          },
        ],
      }),
    );
    assert.match(singleEn, /View photo/);
    assert.match(singleEn, /Photographic survey of Simhachalam/);
  });

  it("renders non-Telugu local-script subtitles with dynamic BCP-47 lang attributes in en and te locales", () => {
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

      for (const locale of ["en", "te"] as const) {
        const html = renderToStaticMarkup(
          React.createElement(
            SavedPlacesProvider,
            null,
            React.createElement(CanonicalTempleView, {
              temple: detail,
              stateSlug,
              locale,
            }),
          ),
        );
        assert.match(html, new RegExp(`lang="${localLang}"`));
        assert.doesNotMatch(
          html,
          new RegExp(`lang="te"[^>]*>${local}`),
          `non-Telugu subtitle must not carry hardcoded lang="te" (${localLang}, locale=${locale})`,
        );
      }
    }
  });

  it("preserves English name and overview alongside Telugu fields and shows English-only prose notes when Telugu prose is missing", () => {
    const published = buildPublishedFixture({
      name: {
        primary: "శ్రీ వరాహ లక్ష్మీ నరసింహ స్వామి దేవాలయం",
        en: "Sri Varaha Lakshmi Narasimha Swamy Temple",
        local: "శ్రీ వరాహ లక్ష్మీ నరసింహ స్వామి దేవాలయం",
      },
      overview: {
        summary: "Hilltop Vaishnava shrine near Visakhapatnam.",
        summaryEn: "Hilltop Vaishnava shrine near Visakhapatnam.",
        summaryTe: null,
      },
      visitInfo: {
        bestTimeToVisit: "Early morning before 08:00 IST.",
      },
    });

    const detail = mapPublishedToDetail(published, "te");
    assert.strictEqual(
      detail.name,
      "Sri Varaha Lakshmi Narasimha Swamy Temple",
    );
    assert.strictEqual(
      detail.nameTe,
      "శ్రీ వరాహ లక్ష్మీ నరసింహ స్వామి దేవాలయం",
    );
    assert.strictEqual(detail.overviewTe, null);

    const html = renderToStaticMarkup(
      React.createElement(
        SavedPlacesProvider,
        null,
        React.createElement(CanonicalTempleView, {
          temple: detail,
          stateSlug: "andhra-pradesh",
          locale: "te",
        }),
      ),
    );

    assert.match(
      html,
      /ఈ ఆలయ సమగ్ర పరిచయం ప్రస్తుతం ఆంగ్లంలో మాత్రమే అందుబాటులో ఉంది\./,
    );
    assert.match(html, /సందర్శన సూచనలు ప్రస్తుతం ఆంగ్లంలో నమోదు చేయబడ్డాయి\./);
    assert.match(html, /Sri Varaha Lakshmi Narasimha Swamy Temple/);
  });
});
