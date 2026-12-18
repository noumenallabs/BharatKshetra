import { describe, it } from "node:test";
import assert from "node:assert/strict";
import type { PublishedTempleProfile } from "@/lib/repositories/temple-repository";
import { mapPublishedToDetail } from "@/lib/domain/temple-detail";

const FIXED_NOW = new Date("2026-04-15T12:00:00Z");
const RECENT_VERIFIED_AT = "2026-03-15T10:00:00Z"; // 31 days before FIXED_NOW
const OLD_VERIFIED_AT = "2025-11-01T10:00:00Z"; // > 90 days before FIXED_NOW

function buildPublishedFixture(
  overrides: Partial<PublishedTempleProfile> = {},
): PublishedTempleProfile {
  return {
    id: "0199e0d2-0000-7000-8000-000000000001",
    slug: "sri-venkateswara-swamy-temple",
    revisionId: "rev-1",
    locale: "en",
    evidenceTier: "governed",
    name: {
      primary: "Sri Venkateswara Swamy Temple",
      local: "శ్రీ వేంకటేశ్వర స్వామి దేవాలయం",
      alternates: [],
    },
    state: {
      id: "state-ap",
      slug: "andhra-pradesh",
      name: "Andhra Pradesh",
    },
    district: {
      id: "dist-tirupati",
      slug: "tirupati",
      name: "Tirupati",
      localName: "తిరుపతి",
    },
    locality: {
      en: "Tirumala",
      te: "తిరుమల",
    },
    location: {
      latitude: 13.6833,
      longitude: 79.3472,
      accuracy: "entrance_verified",
    },
    traditions: [
      {
        id: "trad-vishnu",
        slug: "vishnu",
        name: "Vishnu",
        primary: true,
      },
    ],
    settings: [
      {
        id: "set-hill",
        slug: "hill",
        name: "Hill",
        icon: "mountain",
      },
    ],
    overview: {
      summary:
        "Perched atop the seventh peak of the Venkatadri range in the Eastern Ghats.",
      status: "reviewed",
    },
    claims: [
      {
        id: "claim-1",
        kind: "inscription",
        periodStart: 966,
        periodEnd: 1565,
        periodLabel: "10th–16th century CE",
        text: "Epigraphical inscriptions span Pallava, Chola, Pandya, and Vijayanagara patronage.",
        confidence: "high",
        disputed: false,
        disputeNote: null,
        sources: [],
      },
    ],
    specialities: [{ id: "spec-1", text: "Ananda Nilayam Vimana" }],
    practices: [],
    schedule: {
      timezone: "Asia/Kolkata",
      weekly: [
        { dayOfWeek: 0, opensAt: "06:00", closesAt: "12:30", label: "morning" },
        { dayOfWeek: 1, opensAt: "06:00", closesAt: "12:30", label: "morning" },
        { dayOfWeek: 0, opensAt: "16:00", closesAt: "20:30", label: "evening" },
        { dayOfWeek: 1, opensAt: "16:00", closesAt: "20:30", label: "evening" },
      ],
      exceptions: [],
      notes: "Confirm festival-day changes locally.",
      verificationStatus: "verified",
      verifiedAt: RECENT_VERIFIED_AT,
      expiresAt: "2026-06-13T10:00:00Z",
    },
    visit: {
      bestWindow: "Early morning suprabhatam or weekday afternoons",
      etiquette:
        "Traditional attire recommended; footwear left at outer mandapa",
      photographyPolicy: "restricted",
      dressGuidance: null,
      accessibilityNote: null,
      transportNote: "Tirumala Hills, Tirupati, Andhra Pradesh",
      nearestRail: null,
      nearestAirport: null,
      officialPhone: null,
      officialWebsite: null,
    },
    facilities: [
      {
        id: "fac-1",
        slug: "step_free_approach",
        name: "Step-free approach",
        status: "available",
        note: null,
      },
    ],
    festivals: [],
    media: [],
    sourceStatus: {
      status: "reviewed",
      lastReviewedAt: RECENT_VERIFIED_AT,
      reviewNote: null,
    },
    relatedRoutes: [],
    publishedAt: RECENT_VERIFIED_AT,
    updatedAt: RECENT_VERIFIED_AT,
    ...overrides,
  };
}

describe("mapPublishedToDetail — evidence tiers", () => {
  it("preserves governed tier and verified epigraphical source status", () => {
    const detail = mapPublishedToDetail(
      buildPublishedFixture({ evidenceTier: "governed" }),
      { now: FIXED_NOW },
    );
    assert.equal(detail.evidenceTier, "governed");
    assert.match(detail.sourceStatus, /Documented — 1 verified/);
  });

  it("preserves source_attributed tier without defaulting to governed", () => {
    const detail = mapPublishedToDetail(
      buildPublishedFixture({ evidenceTier: "source_attributed" }),
      { now: FIXED_NOW },
    );
    assert.equal(detail.evidenceTier, "source_attributed");
    assert.match(
      detail.sourceStatus,
      /Source-attributed — 1 machine-collected citation\(s\), verification ongoing/,
    );
  });

  it("preserves community_attributed tier and suppresses darshan timings even when schedule exists", () => {
    const detail = mapPublishedToDetail(
      buildPublishedFixture({ evidenceTier: "community_attributed" }),
      { now: FIXED_NOW },
    );
    assert.equal(detail.evidenceTier, "community_attributed");
    assert.match(detail.sourceStatus, /Community-sourced record/);
    assert.equal(detail.visit.morning, undefined);
    assert.equal(detail.visit.evening, undefined);
    assert.equal(detail.visit.bestWindow, undefined);
    assert.equal(detail.visit.etiquette, undefined);
    assert.equal(detail.visit.scheduleStatus, "unknown");
    assert.equal(detail.visit.verifiedAt, undefined);
    assert.equal(
      detail.visit.accessibility,
      "Step-free approach available at main prakara entrance.",
    );
  });
});

describe("mapPublishedToDetail — schedule verification states", () => {
  it("formats verified camelCase weekly windows into deduplicated morning and evening hours", () => {
    const detail = mapPublishedToDetail(buildPublishedFixture(), {
      now: FIXED_NOW,
    });
    assert.equal(detail.visit.scheduleStatus, "verified");
    assert.equal(detail.visit.verifiedAt, RECENT_VERIFIED_AT);
    assert.equal(detail.visit.morning, "6:00 AM – 12:30 PM");
    assert.equal(detail.visit.evening, "4:00 PM – 8:30 PM");
    assert.equal(
      detail.visit.scheduleNotes,
      "Confirm festival-day changes locally.",
    );
    assert.equal(
      detail.visit.bestWindow,
      "Early morning suprabhatam or weekday afternoons",
    );
    assert.equal(
      detail.visit.etiquette,
      "Traditional attire recommended; footwear left at outer mandapa",
    );
    assert.equal(
      detail.visit.transport,
      "Tirumala Hills, Tirupati, Andhra Pradesh",
    );
  });

  it("classifies general weekly windows by start hour and handles noon/midnight/12h strings", () => {
    const fixture = buildPublishedFixture({
      schedule: {
        timezone: "Asia/Kolkata",
        weekly: [
          {
            dayOfWeek: 0,
            opensAt: "00:00:00",
            closesAt: "12:00:00",
            label: "general",
          },
          {
            dayOfWeek: 0,
            opensAt: "5:30 PM",
            closesAt: "9:00 PM",
            label: "general",
          },
        ],
        exceptions: [],
        notes: null,
        verificationStatus: "verified",
        verifiedAt: RECENT_VERIFIED_AT,
        expiresAt: null,
      },
    });
    const detail = mapPublishedToDetail(fixture, { now: FIXED_NOW });
    assert.equal(detail.visit.morning, "12:00 AM – 12:00 PM");
    assert.equal(detail.visit.evening, "5:30 PM – 9:00 PM");
  });

  it("falls back to schedule.notes when verified weekly windows are absent", () => {
    const fixture = buildPublishedFixture({
      schedule: {
        timezone: "Asia/Kolkata",
        weekly: [],
        exceptions: [],
        notes: "Open daily 6:30 AM to 1:00 PM and 4:30 PM to 8:00 PM.",
        verificationStatus: "verified",
        verifiedAt: RECENT_VERIFIED_AT,
        expiresAt: null,
      },
    });
    const detail = mapPublishedToDetail(fixture, { now: FIXED_NOW });
    assert.equal(detail.visit.scheduleStatus, "verified");
    assert.equal(
      detail.visit.morning,
      "Open daily 6:30 AM to 1:00 PM and 4:30 PM to 8:00 PM.",
    );
    assert.equal(detail.visit.evening, undefined);
    assert.equal(detail.visit.scheduleNotes, undefined);
  });

  it("marks explicitly stale schedules as stale while preserving formatted hours", () => {
    const fixture = buildPublishedFixture({
      schedule: {
        timezone: "Asia/Kolkata",
        weekly: [
          {
            dayOfWeek: 0,
            opensAt: "06:00",
            closesAt: "12:00",
            label: "morning",
          },
          {
            dayOfWeek: 0,
            opensAt: "16:30",
            closesAt: "20:00",
            label: "evening",
          },
        ],
        exceptions: [],
        notes: "Festival days vary.",
        verificationStatus: "stale",
        verifiedAt: OLD_VERIFIED_AT,
        expiresAt: null,
      },
    });
    const detail = mapPublishedToDetail(fixture, { now: FIXED_NOW });
    assert.equal(detail.visit.scheduleStatus, "stale");
    assert.equal(detail.visit.verifiedAt, OLD_VERIFIED_AT);
    assert.equal(detail.visit.morning, "6:00 AM – 12:00 PM");
    assert.equal(detail.visit.evening, "4:30 PM – 8:00 PM");
  });

  it("downgrades verified schedules older than 90 days to stale", () => {
    const fixture = buildPublishedFixture({
      schedule: {
        timezone: "Asia/Kolkata",
        weekly: [
          {
            dayOfWeek: 0,
            opensAt: "06:00",
            closesAt: "12:00",
            label: "morning",
          },
        ],
        exceptions: [],
        notes: null,
        verificationStatus: "verified",
        verifiedAt: OLD_VERIFIED_AT,
        expiresAt: null,
      },
    });
    const detail = mapPublishedToDetail(fixture, { now: FIXED_NOW });
    assert.equal(detail.visit.scheduleStatus, "stale");
    assert.equal(detail.visit.morning, "6:00 AM – 12:00 PM");
  });

  it("treats null, unknown, disputed, or unverified-timestamp schedules as unknown", () => {
    const nullSchedule = mapPublishedToDetail(
      buildPublishedFixture({ schedule: null }),
      { now: FIXED_NOW },
    );
    assert.equal(nullSchedule.visit.scheduleStatus, "unknown");
    assert.equal(nullSchedule.visit.morning, undefined);
    assert.equal(nullSchedule.visit.evening, undefined);

    const unknownStatus = mapPublishedToDetail(
      buildPublishedFixture({
        schedule: {
          timezone: "Asia/Kolkata",
          weekly: [
            {
              dayOfWeek: 0,
              opensAt: "06:00",
              closesAt: "12:00",
              label: "morning",
            },
          ],
          exceptions: [],
          notes: "Unverified note",
          verificationStatus: "unknown",
          verifiedAt: RECENT_VERIFIED_AT,
          expiresAt: null,
        },
      }),
      { now: FIXED_NOW },
    );
    assert.equal(unknownStatus.visit.scheduleStatus, "unknown");
    assert.equal(unknownStatus.visit.morning, undefined);

    const missingTimestamp = mapPublishedToDetail(
      buildPublishedFixture({
        schedule: {
          timezone: "Asia/Kolkata",
          weekly: [
            {
              dayOfWeek: 0,
              opensAt: "06:00",
              closesAt: "12:00",
              label: "morning",
            },
          ],
          exceptions: [],
          notes: null,
          verificationStatus: "verified",
          verifiedAt: null,
          expiresAt: null,
        },
      }),
      { now: FIXED_NOW },
    );
    assert.equal(missingTimestamp.visit.scheduleStatus, "unknown");
    assert.equal(missingTimestamp.visit.morning, undefined);
  });

  it("handles missing location, empty claims, and non-standard time strings gracefully", () => {
    const detail = mapPublishedToDetail(
      buildPublishedFixture({
        location: null,
        claims: [],
        facilities: [],
        traditions: [],
        settings: [],
        overview: { summary: "", status: "reviewed" },
        schedule: {
          timezone: "Asia/Kolkata",
          weekly: [
            {
              dayOfWeek: 0,
              opensAt: "sunrise",
              closesAt: "sunset",
              label: "general",
            },
            {
              dayOfWeek: 0,
              opensAt: "",
              closesAt: "12:00",
              label: "morning",
            },
          ],
          exceptions: [],
          notes: null,
          verificationStatus: "verified",
          verifiedAt: RECENT_VERIFIED_AT,
          expiresAt: null,
        },
      }),
      { now: FIXED_NOW },
    );
    assert.equal(detail.lat, null);
    assert.equal(detail.lng, null);
    assert.equal(detail.deity, "Hindu Sacred Kshetram");
    assert.equal(detail.setting, "Town");
    assert.equal(detail.visit.morning, "sunrise – sunset");
    assert.match(
      detail.sourceStatus,
      /Archival and epigraphical documentation/,
    );
  });
});
