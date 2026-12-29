import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  formatIstMinutes12h,
  formatLiveStatusLabel,
  formatVerifiedShortDate,
  freshnessLabel,
  getIstClock,
  isOpenNow,
  isScheduleExpired,
  scheduleExpiryForSource,
  type ScheduleWindowInput,
} from "../../src/lib/visit/freshness";
import { templeFilterQuerySchema } from "../../src/lib/validations";
import {
  buildDistrictTemplesUrl,
  buildTemplesListUrl,
} from "../../src/lib/atlas/tile-filters";
import {
  activeFilterCount,
  EMPTY_ATLAS_STATE,
  isHistoryStep,
  parseAtlasState,
  serializeAtlasState,
} from "../../src/lib/atlas/url-state";

const DAILY_SPLIT_WINDOWS: ScheduleWindowInput[] = [
  1, 2, 3, 4, 5, 6, 7,
].flatMap((dayOfWeek) => [
  { dayOfWeek, opensAt: "06:30", closesAt: "12:30", label: "darshan" },
  { dayOfWeek, opensAt: "16:00", closesAt: "20:30", label: "darshan" },
  { dayOfWeek, opensAt: "10:00", closesAt: "17:00", label: "office" },
]);

const FUTURE_EXPIRY = "2027-06-01T00:00:00.000Z";
const PAST_EXPIRY = "2026-01-01T00:00:00.000Z";

describe("getIstClock & formatIstMinutes12h", () => {
  it("converts UTC timestamps into Asia/Kolkata dayOfWeek and minutes across midnight", () => {
    // Sunday 2026-06-14 18:29 UTC => Sunday 23:59 IST
    assert.deepEqual(getIstClock(new Date("2026-06-14T18:29:00.000Z")), {
      dayOfWeek: 7,
      minutes: 23 * 60 + 59,
    });
    // Sunday 2026-06-14 18:30 UTC => Monday 00:00 IST
    assert.deepEqual(getIstClock(new Date("2026-06-14T18:30:00.000Z")), {
      dayOfWeek: 1,
      minutes: 0,
    });
    // Monday 2026-06-15 06:00 UTC => Monday 11:30 IST
    assert.deepEqual(getIstClock(new Date("2026-06-15T06:00:00.000Z")), {
      dayOfWeek: 1,
      minutes: 11 * 60 + 30,
    });
  });

  it("formats 12-hour IST minute values cleanly", () => {
    assert.equal(formatIstMinutes12h(0), "12:00 AM");
    assert.equal(formatIstMinutes12h(6 * 60 + 30), "6:30 AM");
    assert.equal(formatIstMinutes12h(12 * 60), "12:00 PM");
    assert.equal(formatIstMinutes12h(13 * 60), "1:00 PM");
    assert.equal(formatIstMinutes12h(16 * 60), "4:00 PM");
    assert.equal(formatIstMinutes12h(1440), "12:00 AM");
  });
});

describe("isOpenNow (Asia/Kolkata IST evaluation)", () => {
  it("evaluates identically regardless of UTC, US Pacific, or IST instants", () => {
    // Monday 2026-06-15 10:00 IST = 04:30 UTC = Sunday 2026-06-14 21:30 PDT (-07:00)
    const fromUtc = new Date("2026-06-15T04:30:00.000Z");
    const fromUsPacific = new Date("2026-06-14T21:30:00-07:00");
    const fromIst = new Date("2026-06-15T10:00:00+05:30");

    for (const instant of [fromUtc, fromUsPacific, fromIst]) {
      const res = isOpenNow({
        verificationStatus: "verified",
        expiresAt: FUTURE_EXPIRY,
        windows: DAILY_SPLIT_WINDOWS,
        exceptions: [],
        now: instant,
      });
      assert.equal(res.state, "open");
      assert.equal(res.closesAt, "12:30 PM");
    }
  });

  it("handles midday closure gap and ignores office hours when darshan hours exist", () => {
    // Monday 13:30 IST (office is 10:00-17:00, but darshan closed at 12:30 and reopens at 16:00)
    const res = isOpenNow({
      verificationStatus: "verified",
      expiresAt: FUTURE_EXPIRY,
      windows: DAILY_SPLIT_WINDOWS,
      exceptions: [],
      now: new Date("2026-06-15T13:30:00+05:30"),
    });
    assert.equal(res.state, "closed");
    assert.equal(res.nextOpensAt, "4:00 PM");
    assert.equal(res.nextOpensDayOffset, 0);
    assert.equal(res.opensInMinutes, 150);
  });

  it("returns opens_soon when next opening is within 60 minutes", () => {
    // Monday 15:20 IST -> opens at 16:00 IST (40 mins)
    const res = isOpenNow({
      verificationStatus: "verified",
      expiresAt: FUTURE_EXPIRY,
      windows: DAILY_SPLIT_WINDOWS,
      exceptions: [],
      now: new Date("2026-06-15T15:20:00+05:30"),
    });
    assert.equal(res.state, "opens_soon");
    assert.equal(res.nextOpensAt, "4:00 PM");
    assert.equal(res.nextOpensDayOffset, 0);
    assert.equal(res.opensInMinutes, 40);
  });

  it("returns tomorrow morning opening after evening darshan closes", () => {
    // Monday 21:00 IST -> next opening Tuesday 6:30 AM IST
    const res = isOpenNow({
      verificationStatus: "verified",
      expiresAt: FUTURE_EXPIRY,
      windows: DAILY_SPLIT_WINDOWS,
      exceptions: [],
      now: new Date("2026-06-15T21:00:00+05:30"),
    });
    assert.equal(res.state, "closed");
    assert.equal(res.nextOpensAt, "6:30 AM");
    assert.equal(res.nextOpensDayOffset, 1);
    assert.equal(res.nextOpensDayOfWeek, 2);
  });

  it("handles midnight closing (00:00) and overnight windows crossing midnight", () => {
    const overnightWindows: ScheduleWindowInput[] = [
      { dayOfWeek: 7, opensAt: "22:00", closesAt: "02:00", label: "darshan" },
      { dayOfWeek: 1, opensAt: "18:00", closesAt: "00:00", label: "darshan" },
    ];
    // Sunday 23:30 IST -> open until 2:00 AM
    const sunLate = isOpenNow({
      verificationStatus: "verified",
      expiresAt: FUTURE_EXPIRY,
      windows: overnightWindows,
      now: new Date("2026-06-14T23:30:00+05:30"),
    });
    assert.equal(sunLate.state, "open");
    assert.equal(sunLate.closesAt, "2:00 AM");

    // Monday 01:15 IST -> still open from Sunday's overnight window until 2:00 AM
    const monEarly = isOpenNow({
      verificationStatus: "verified",
      expiresAt: FUTURE_EXPIRY,
      windows: overnightWindows,
      now: new Date("2026-06-15T01:15:00+05:30"),
    });
    assert.equal(monEarly.state, "open");
    assert.equal(monEarly.closesAt, "2:00 AM");

    // Monday 23:45 IST -> open until 12:00 AM
    const monLate = isOpenNow({
      verificationStatus: "verified",
      expiresAt: FUTURE_EXPIRY,
      windows: overnightWindows,
      now: new Date("2026-06-15T23:45:00+05:30"),
    });
    assert.equal(monLate.state, "open");
    assert.equal(monLate.closesAt, "12:00 AM");
  });

  it("respects active closed exceptions and festival_hours overrides", () => {
    const closedEx = isOpenNow({
      verificationStatus: "verified",
      expiresAt: FUTURE_EXPIRY,
      windows: DAILY_SPLIT_WINDOWS,
      exceptions: [
        {
          startsAt: "2026-06-15T06:00:00+05:30",
          endsAt: "2026-06-15T14:00:00+05:30",
          status: "closed",
        },
      ],
      now: new Date("2026-06-15T09:00:00+05:30"),
    });
    assert.equal(closedEx.state, "closed");
    assert.equal(closedEx.nextOpensAt, "4:00 PM");

    const festivalEx = isOpenNow({
      verificationStatus: "verified",
      expiresAt: FUTURE_EXPIRY,
      windows: DAILY_SPLIT_WINDOWS,
      exceptions: [
        {
          startsAt: "2026-06-15T00:00:00+05:30",
          endsAt: "2026-06-15T23:59:59+05:30",
          status: "festival_hours",
          windows: [
            {
              dayOfWeek: 1,
              opensAt: "04:00",
              closesAt: "23:00",
              label: "darshan",
            },
          ],
        },
      ],
      now: new Date("2026-06-15T14:00:00+05:30"),
    });
    assert.equal(festivalEx.state, "open");
    assert.equal(festivalEx.closesAt, "11:00 PM");
  });

  it("fails closed to unknown for stale, disputed, expired, unverified, empty, and community_attributed schedules", () => {
    const now = new Date("2026-06-15T10:00:00+05:30");

    assert.deepEqual(
      isOpenNow({
        verificationStatus: "verified",
        expiresAt: FUTURE_EXPIRY,
        windows: DAILY_SPLIT_WINDOWS,
        evidenceTier: "community_attributed",
        now,
      }),
      { state: "unknown", reason: "community_attributed" },
    );

    assert.deepEqual(
      isOpenNow({
        verificationStatus: "stale",
        expiresAt: FUTURE_EXPIRY,
        windows: DAILY_SPLIT_WINDOWS,
        now,
      }),
      { state: "unknown", reason: "stale" },
    );

    assert.deepEqual(
      isOpenNow({
        verificationStatus: "disputed",
        expiresAt: FUTURE_EXPIRY,
        windows: DAILY_SPLIT_WINDOWS,
        now,
      }),
      { state: "unknown", reason: "disputed" },
    );

    assert.deepEqual(
      isOpenNow({
        verificationStatus: "unknown",
        expiresAt: FUTURE_EXPIRY,
        windows: DAILY_SPLIT_WINDOWS,
        now,
      }),
      { state: "unknown", reason: "unverified" },
    );

    assert.deepEqual(
      isOpenNow({
        verificationStatus: "verified",
        expiresAt: PAST_EXPIRY,
        windows: DAILY_SPLIT_WINDOWS,
        now,
      }),
      { state: "unknown", reason: "expired" },
    );

    assert.deepEqual(
      isOpenNow({
        verificationStatus: "verified",
        expiresAt: FUTURE_EXPIRY,
        windows: [],
        now,
      }),
      { state: "unknown", reason: "no_windows" },
    );
  });
});

describe("formatLiveStatusLabel & freshness helpers", () => {
  it("formats bilingual English and Telugu labels for full and compact variants", () => {
    assert.equal(
      formatLiveStatusLabel(
        { state: "open", closesAt: "1:00 PM" },
        "en",
        "full",
      ),
      "Open now · Closes 1:00 PM IST",
    );
    assert.equal(
      formatLiveStatusLabel(
        { state: "open", closesAt: "1:00 PM" },
        "en",
        "compact",
      ),
      "Open now · until 1:00 PM",
    );
    assert.equal(
      formatLiveStatusLabel(
        { state: "open", closesAt: "1:00 PM" },
        "te",
        "full",
      ),
      "ఇప్పుడు తెరిచి ఉంది · 1:00 PM IST వరకు",
    );
    assert.equal(
      formatLiveStatusLabel(
        { state: "opens_soon", nextOpensAt: "4:00 PM", nextOpensDayOffset: 0 },
        "en",
        "full",
      ),
      "Opens soon · 4:00 PM IST",
    );
    assert.equal(
      formatLiveStatusLabel(
        { state: "closed", nextOpensAt: "4:00 PM", nextOpensDayOffset: 0 },
        "en",
        "compact",
      ),
      "Opens 4:00 PM IST",
    );
    assert.equal(
      formatLiveStatusLabel(
        { state: "closed", nextOpensAt: "6:30 AM", nextOpensDayOffset: 1 },
        "en",
        "full",
      ),
      "Closed · Opens tomorrow 6:30 AM IST",
    );
    assert.equal(
      formatLiveStatusLabel(
        { state: "closed", nextOpensAt: "6:30 AM", nextOpensDayOffset: 1 },
        "te",
        "full",
      ),
      "మూసి ఉంది · రేపు 6:30 AM IST కు తెరుచుకుంటుంది",
    );
    assert.equal(
      formatLiveStatusLabel(
        { state: "unknown", reason: "stale" },
        "en",
        "full",
      ),
      "Confirm locally",
    );
    assert.equal(
      formatLiveStatusLabel(
        { state: "unknown", reason: "disputed" },
        "te",
        "full",
      ),
      "స్థానికంగా నిర్ధారించుకోండి",
    );
    assert.equal(
      formatLiveStatusLabel(
        { state: "unknown", reason: "unverified" },
        "en",
        "full",
      ),
      "Hours not verified",
    );
    assert.equal(
      formatLiveStatusLabel(
        { state: "unknown", reason: "unverified" },
        "te",
        "full",
      ),
      "సమయాలు ధృవీకరించబడలేదు",
    );
  });

  it("computes expiry, freshnessLabel, and short verified date", () => {
    const exp = scheduleExpiryForSource(
      "official_digital",
      "2026-01-01T00:00:00.000Z",
    );
    assert.equal(exp, "2026-04-01T00:00:00.000Z");
    assert.equal(isScheduleExpired(null), true);
    assert.equal(isScheduleExpired("invalid"), true);
    assert.equal(freshnessLabel(null, null, null), "Timings not yet verified");
    assert.equal(
      freshnessLabel("2026-01-01T00:00:00.000Z", FUTURE_EXPIRY, "disputed"),
      "Timings disputed — confirm locally",
    );
    const shortEn = formatVerifiedShortDate("2026-11-12T06:00:00.000Z", "en");
    assert.ok(
      shortEn && shortEn.includes("Verified") && shortEn.includes("2026"),
    );
    const shortTe = formatVerifiedShortDate("2026-11-12T06:00:00.000Z", "te");
    assert.ok(shortTe && shortTe.includes("ధృవీకరించబడింది"));
  });
});

describe("openNow API validation, URL state, and list URL builders", () => {
  it("validates openNow in templeFilterQuerySchema", () => {
    const t = templeFilterQuerySchema.safeParse({ openNow: "true" });
    assert.equal(t.success, true);
    if (t.success) assert.equal(t.data.openNow, true);

    const f = templeFilterQuerySchema.safeParse({ openNow: "false" });
    assert.equal(f.success, true);
    if (f.success) assert.equal(f.data.openNow, false);

    const bad = templeFilterQuerySchema.safeParse({ openNow: "maybe" });
    assert.equal(bad.success, false);
  });

  it("forwards openNow=true in buildTemplesListUrl and buildDistrictTemplesUrl", () => {
    const listUrl = buildTemplesListUrl({
      bbox: "77.0,13.0,82.0,18.0",
      limit: 60,
      locale: "en",
      openNow: true,
    });
    assert.ok(listUrl.includes("openNow=true"));

    const districtUrl = buildDistrictTemplesUrl("ntr", { openNow: true });
    assert.ok(districtUrl.includes("openNow=true"));
  });

  it("round-trips openNow in AtlasUrlState", () => {
    const parsed = parseAtlasState(new URLSearchParams("open=1&t=shakta"));
    assert.equal(parsed.openNow, true);
    assert.equal(activeFilterCount(parsed), 2);
    assert.equal(serializeAtlasState(parsed), "t=shakta&open=1");
    assert.equal(
      isHistoryStep(EMPTY_ATLAS_STATE, { ...EMPTY_ATLAS_STATE, openNow: true }),
      true,
    );
  });
});
