export type VerificationStatus = "verified" | "stale" | "disputed";
export type ScheduleVerificationStatus = VerificationStatus | "unknown";
export type ScheduleSourceKind = "official_digital" | "official_offline" | "secondary";

export interface ScheduleWindowInput {
  dayOfWeek: number;
  opensAt: string;
  closesAt: string;
  label?: string;
}

export interface ScheduleExceptionInput {
  startsAt: string;
  endsAt: string;
  status: string;
  windows?: ScheduleWindowInput[];
}

export type LiveScheduleState = "open" | "closed" | "opens_soon" | "unknown";

export type LiveScheduleUnknownReason =
  | "unverified"
  | "stale"
  | "disputed"
  | "expired"
  | "no_windows"
  | "community_attributed";

export interface LiveScheduleStatus {
  state: LiveScheduleState;
  /** Formatted 12-hour IST closing time when currently open, e.g. "1:00 PM" */
  closesAt?: string;
  /** Formatted 12-hour IST opening time when closed or opening soon, e.g. "4:00 PM" */
  nextOpensAt?: string;
  /** Day offset from current IST date (0 = today, 1 = tomorrow, 2..6 = later this week) */
  nextOpensDayOffset?: number;
  /** ISO day of week (1=Mon .. 7=Sun) of next opening window */
  nextOpensDayOfWeek?: number;
  /** Minutes until the next opening window */
  opensInMinutes?: number;
  /** Reason when state is "unknown" */
  reason?: LiveScheduleUnknownReason;
}

export interface IsOpenNowParams {
  verificationStatus?: ScheduleVerificationStatus | string | null;
  expiresAt?: string | null;
  windows?: readonly ScheduleWindowInput[] | null;
  exceptions?: readonly ScheduleExceptionInput[] | null;
  evidenceTier?: "source_attributed" | "community_attributed" | "governed" | string | null;
  timezone?: string | null;
  now?: Date;
}

const IST_OFFSET_MS = 330 * 60 * 1000; // Asia/Kolkata is permanently UTC+05:30 (no DST)
const OPENS_SOON_THRESHOLD_MINUTES = 60;

const DAY_SHORT_EN: Record<number, string> = {
  1: "Mon",
  2: "Tue",
  3: "Wed",
  4: "Thu",
  5: "Fri",
  6: "Sat",
  7: "Sun",
};

const DAY_SHORT_TE: Record<number, string> = {
  1: "సోమవారం",
  2: "మంగళవారం",
  3: "బుధవారం",
  4: "గురువారం",
  5: "శుక్రవారం",
  6: "శనివారం",
  7: "ఆదివారం",
};

export function scheduleExpiryForSource(kind: ScheduleSourceKind, verifiedAt: string): string {
  const base = new Date(verifiedAt).getTime();
  const days = kind === "official_digital" ? 90 : kind === "official_offline" ? 60 : 30;
  return new Date(base + days * 24 * 60 * 60 * 1000).toISOString();
}

export function isScheduleExpired(expiresAt: string | null | undefined, now = Date.now()): boolean {
  if (!expiresAt) return true;
  const ts = new Date(expiresAt).getTime();
  if (Number.isNaN(ts)) return true;
  return ts <= now;
}

export function freshnessLabel(
  verifiedAt: string | null,
  expiresAt: string | null,
  status: VerificationStatus | null,
): string {
  if (!verifiedAt) return "Timings not yet verified";
  if (status === "disputed") return "Timings disputed — confirm locally";
  if (isScheduleExpired(expiresAt))
    return `Timings stale — last verified ${new Date(verifiedAt).toLocaleDateString()}`;
  if (status === "stale")
    return `Timings stale — last verified ${new Date(verifiedAt).toLocaleDateString()}`;
  return `Verified ${new Date(verifiedAt).toLocaleDateString()}`;
}

/**
 * Returns ISO day-of-week (1=Mon .. 7=Sun) and minutes since midnight (0..1439)
 * in Asia/Kolkata (IST, UTC+05:30), completely independent of host/browser TZ.
 */
export function getIstClock(now: Date): { dayOfWeek: number; minutes: number } {
  const ist = new Date(now.getTime() + IST_OFFSET_MS);
  const jsDay = ist.getUTCDay(); // 0=Sun .. 6=Sat
  const dayOfWeek = jsDay === 0 ? 7 : jsDay;
  const minutes = ist.getUTCHours() * 60 + ist.getUTCMinutes();
  return { dayOfWeek, minutes };
}

function parseTimeToMinutes(raw: string): number | null {
  const match = /^(\d{1,2}):(\d{2})(?::\d{2})?$/.exec(raw.trim());
  if (!match) return null;
  const h = Number(match[1]);
  const m = Number(match[2]);
  if (h === 24 && m === 0) return 1440;
  if (h < 0 || h > 23 || m < 0 || m > 59) return null;
  return h * 60 + m;
}

export function formatIstMinutes12h(totalMins: number): string {
  const normalized = ((totalMins % 1440) + 1440) % 1440;
  const h24 = Math.floor(normalized / 60);
  const m = normalized % 60;
  const suffix = h24 >= 12 ? "PM" : "AM";
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${String(m).padStart(2, "0")} ${suffix}`;
}

interface NormalizedWindow {
  dayOfWeek: number;
  openMins: number;
  closeMins: number;
  overnight: boolean;
  label: string;
}

function selectActiveWindows(
  rawWindows: readonly ScheduleWindowInput[],
): NormalizedWindow[] {
  const parsed: NormalizedWindow[] = [];
  for (const w of rawWindows) {
    if (
      typeof w.dayOfWeek !== "number" ||
      !Number.isInteger(w.dayOfWeek) ||
      w.dayOfWeek < 1 ||
      w.dayOfWeek > 7
    ) {
      continue;
    }
    const openMins = parseTimeToMinutes(w.opensAt);
    let closeMins = parseTimeToMinutes(w.closesAt);
    if (openMins === null || closeMins === null) continue;
    if (openMins === closeMins) continue;
    // Treat 00:00 closing after a positive opening as end-of-day midnight (1440)
    let overnight = false;
    if (closeMins === 0 && openMins > 0) {
      closeMins = 1440;
    } else if (closeMins < openMins) {
      overnight = true;
    }
    parsed.push({
      dayOfWeek: w.dayOfWeek,
      openMins,
      closeMins,
      overnight,
      label: (w.label ?? "general").trim().toLowerCase(),
    });
  }
  if (parsed.length === 0) return [];
  const darshanOrGeneral = parsed.filter(
    (w) => w.label === "darshan" || w.label === "general",
  );
  if (darshanOrGeneral.length > 0) return darshanOrGeneral;
  const nonOffice = parsed.filter((w) => w.label !== "office");
  return nonOffice.length > 0 ? nonOffice : parsed;
}

function findNextOpening(
  windows: readonly NormalizedWindow[],
  fromDayOfWeek: number,
  fromMinutes: number,
): {
  nextOpensAt: string;
  nextOpensDayOffset: number;
  nextOpensDayOfWeek: number;
  opensInMinutes: number;
} | null {
  let best: {
    openMins: number;
    dayOffset: number;
    dayOfWeek: number;
    delta: number;
  } | null = null;

  for (let offset = 0; offset <= 7; offset++) {
    const targetDow = ((fromDayOfWeek - 1 + offset) % 7) + 1;
    for (const w of windows) {
      if (w.dayOfWeek !== targetDow) continue;
      const delta = offset * 1440 + w.openMins - fromMinutes;
      if (delta <= 0) continue;
      if (!best || delta < best.delta) {
        best = {
          openMins: w.openMins,
          dayOffset: offset,
          dayOfWeek: targetDow,
          delta,
        };
      }
    }
    if (best && best.dayOffset === offset) {
      // Earliest opening on the nearest day with a future window is strictly minimal.
      break;
    }
  }

  if (!best) return null;
  return {
    nextOpensAt: formatIstMinutes12h(best.openMins),
    nextOpensDayOffset: best.dayOffset,
    nextOpensDayOfWeek: best.dayOfWeek,
    opensInMinutes: best.delta,
  };
}

/**
 * Evaluates live temple operating status in Asia/Kolkata (IST) time.
 * Fails closed to `state: "unknown"` for community_attributed, unverified,
 * stale, disputed, expired, or windowless schedules.
 */
export function isOpenNow(params: IsOpenNowParams): LiveScheduleStatus {
  const now = params.now ?? new Date();
  const nowMs = now.getTime();

  if (params.evidenceTier === "community_attributed") {
    return { state: "unknown", reason: "community_attributed" };
  }

  const status = params.verificationStatus?.toLowerCase() ?? "unknown";
  if (status === "disputed") {
    return { state: "unknown", reason: "disputed" };
  }
  if (status === "stale") {
    return { state: "unknown", reason: "stale" };
  }
  if (status !== "verified") {
    return { state: "unknown", reason: "unverified" };
  }

  if (isScheduleExpired(params.expiresAt, nowMs)) {
    return { state: "unknown", reason: "expired" };
  }

  const exceptions = params.exceptions ?? [];
  let overrideWindows: readonly ScheduleWindowInput[] | null = null;
  for (const ex of exceptions) {
    const s = new Date(ex.startsAt).getTime();
    const e = new Date(ex.endsAt).getTime();
    if (Number.isNaN(s) || Number.isNaN(e)) continue;
    if (nowMs >= s && nowMs <= e) {
      if (ex.status === "closed") {
        // Compute next opening after the closed exception ends
        const baseWindows = selectActiveWindows(params.windows ?? []);
        if (baseWindows.length === 0) return { state: "closed" };
        const afterEnd = new Date(e + 60_000);
        const afterClock = getIstClock(afterEnd);
        const nowClock = getIstClock(now);
        const nextAfter = findNextOpening(
          baseWindows,
          afterClock.dayOfWeek,
          afterClock.minutes,
        );
        if (!nextAfter) return { state: "closed" };
        const extraMins = Math.max(0, Math.round((afterEnd.getTime() - nowMs) / 60_000));
        const totalDelta = extraMins + nextAfter.opensInMinutes;
        const dayOffset = Math.floor((nowClock.minutes + totalDelta) / 1440);
        return {
          state: totalDelta <= OPENS_SOON_THRESHOLD_MINUTES ? "opens_soon" : "closed",
          nextOpensAt: nextAfter.nextOpensAt,
          nextOpensDayOffset: dayOffset,
          nextOpensDayOfWeek: nextAfter.nextOpensDayOfWeek,
          opensInMinutes: totalDelta,
        };
      }
      if (
        (ex.status === "modified" || ex.status === "festival_hours") &&
        Array.isArray(ex.windows) &&
        ex.windows.length > 0
      ) {
        overrideWindows = ex.windows;
      }
    }
  }

  const windows = selectActiveWindows(overrideWindows ?? params.windows ?? []);
  if (windows.length === 0) {
    return { state: "unknown", reason: "no_windows" };
  }

  const { dayOfWeek, minutes } = getIstClock(now);
  const prevDayOfWeek = dayOfWeek === 1 ? 7 : dayOfWeek - 1;

  // Check if currently inside an active window (handling regular, midnight-end, and overnight windows)
  let activeCloseMins: number | null = null;
  for (const w of windows) {
    if (!w.overnight) {
      if (w.dayOfWeek === dayOfWeek && minutes >= w.openMins && minutes < w.closeMins) {
        if (activeCloseMins === null || w.closeMins > activeCloseMins) {
          activeCloseMins = w.closeMins;
        }
      }
    } else {
      // Overnight window: e.g. 22:00 - 02:00
      if (w.dayOfWeek === dayOfWeek && minutes >= w.openMins) {
        activeCloseMins = w.closeMins;
      } else if (w.dayOfWeek === prevDayOfWeek && minutes < w.closeMins) {
        activeCloseMins = w.closeMins;
      }
    }
  }

  if (activeCloseMins !== null) {
    return {
      state: "open",
      closesAt: formatIstMinutes12h(activeCloseMins),
    };
  }

  const next = findNextOpening(windows, dayOfWeek, minutes);
  if (!next) {
    return { state: "closed" };
  }

  return {
    state:
      next.opensInMinutes <= OPENS_SOON_THRESHOLD_MINUTES
        ? "opens_soon"
        : "closed",
    nextOpensAt: next.nextOpensAt,
    nextOpensDayOffset: next.nextOpensDayOffset,
    nextOpensDayOfWeek: next.nextOpensDayOfWeek,
    opensInMinutes: next.opensInMinutes,
  };
}

/**
 * Formats a LiveScheduleStatus into concise bilingual (English / Telugu) copy.
 */
export function formatLiveStatusLabel(
  status: LiveScheduleStatus,
  locale: "en" | "te" = "en",
  variant: "full" | "compact" = "full",
): string {
  const te = locale === "te";

  if (status.state === "open") {
    if (variant === "compact") {
      if (status.closesAt) {
        return te
          ? `తెరిచి ఉంది · ${status.closesAt} వరకు`
          : `Open now · until ${status.closesAt}`;
      }
      return te ? "తెరిచి ఉంది" : "Open now";
    }
    if (status.closesAt) {
      return te
        ? `ఇప్పుడు తెరిచి ఉంది · ${status.closesAt} IST వరకు`
        : `Open now · Closes ${status.closesAt} IST`;
    }
    return te ? "ఇప్పుడు తెరిచి ఉంది" : "Open now";
  }

  if (status.state === "opens_soon") {
    if (variant === "compact") {
      if (status.nextOpensAt) {
        return te
          ? `${status.nextOpensAt} IST కు తెరుచుకుంటుంది`
          : `Opens ${status.nextOpensAt} IST`;
      }
      return te ? "త్వరలో తెరుచుకుంటుంది" : "Opens soon";
    }
    if (status.nextOpensAt) {
      return te
        ? `త్వరలో తెరుచుకుంటుంది · ${status.nextOpensAt} IST`
        : `Opens soon · ${status.nextOpensAt} IST`;
    }
    return te ? "త్వరలో తెరుచుకుంటుంది" : "Opens soon";
  }

  if (status.state === "closed") {
    if (variant === "compact") {
      if (status.nextOpensAt && status.nextOpensDayOffset === 0) {
        return te
          ? `${status.nextOpensAt} IST కు తెరుచుకుంటుంది`
          : `Opens ${status.nextOpensAt} IST`;
      }
      if (status.nextOpensAt && status.nextOpensDayOffset === 1) {
        return te
          ? `రేపు ${status.nextOpensAt} IST`
          : `Opens tomorrow ${status.nextOpensAt}`;
      }
      return te ? "మూసి ఉంది" : "Closed";
    }

    if (status.nextOpensAt) {
      if (status.nextOpensDayOffset === 0) {
        return te
          ? `మూసి ఉంది · ${status.nextOpensAt} IST కు తెరుచుకుంటుంది`
          : `Closed · Opens ${status.nextOpensAt} IST`;
      }
      if (status.nextOpensDayOffset === 1) {
        return te
          ? `మూసి ఉంది · రేపు ${status.nextOpensAt} IST కు తెరుచుకుంటుంది`
          : `Closed · Opens tomorrow ${status.nextOpensAt} IST`;
      }
      const dayLabel = status.nextOpensDayOfWeek
        ? (te
            ? DAY_SHORT_TE[status.nextOpensDayOfWeek]
            : DAY_SHORT_EN[status.nextOpensDayOfWeek])
        : undefined;
      if (dayLabel) {
        return te
          ? `మూసి ఉంది · ${dayLabel} ${status.nextOpensAt} IST కు తెరుచుకుంటుంది`
          : `Closed · Opens ${dayLabel} ${status.nextOpensAt} IST`;
      }
    }
    return te ? "మూసి ఉంది" : "Closed";
  }

  // state === "unknown"
  if (
    status.reason === "stale" ||
    status.reason === "disputed" ||
    status.reason === "expired"
  ) {
    return te ? "స్థానికంగా నిర్ధారించుకోండి" : "Confirm locally";
  }
  // Says what is unchecked: the hours, not the temple (gazetteer spec 4).
  return te ? "సమయాలు ధృవీకరించబడలేదు" : "Hours not verified";
}

export function formatVerifiedShortDate(
  verifiedAt: string | null | undefined,
  locale: "en" | "te" = "en",
): string | null {
  if (!verifiedAt) return null;
  const d = new Date(verifiedAt);
  if (Number.isNaN(d.getTime())) return null;
  try {
    const formatted = new Intl.DateTimeFormat(
      locale === "te" ? "te-IN" : "en-GB",
      {
        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone: "Asia/Kolkata",
      },
    ).format(d);
    return locale === "te" ? `ధృవీకరించబడింది ${formatted}` : `Verified ${formatted}`;
  } catch {
    const iso = d.toISOString().slice(0, 10);
    return locale === "te" ? `ధృవీకరించబడింది ${iso}` : `Verified ${iso}`;
  }
}

