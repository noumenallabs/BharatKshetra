import type { PublishedTempleProfile } from "@/lib/repositories/temple-repository";

// Local TempleDetail view-model (decoupled from mock fixtures — DB is authority)
export interface TempleDetail {
  id: string;
  slug: string;
  name: string;
  nameTe: string | null;
  locality: string;
  localityTe?: string | null;
  stateSlug?: string;
  stateName?: string;
  districtName: string;
  districtSlug: string;
  districtNameTe: string | null;
  deity: string;
  deityTe?: string;
  setting: string;
  settingIcon: string;
  lat: number | null;
  lng: number | null;
  overview: string;
  overviewTe?: string | null;
  specialities: string[];
  features: string[];
  history: Array<{
    kind: string;
    label: string;
    text: string;
    periodLabel?: string | null;
    confidence: "high" | "medium" | "low";
  }>;
  visit: {
    morning?: string;
    evening?: string;
    bestWindow?: string;
    etiquette?: string;
    accessibility?: string;
    transport?: string;
    scheduleStatus?: "verified" | "stale" | "unknown";
    verifiedAt?: string;
    scheduleNotes?: string;
  };
  sourceStatus: string;
  evidenceTier: "source_attributed" | "community_attributed" | "governed";
}

const NINETY_DAYS_MS = 90 * 24 * 60 * 60 * 1000;

function formatTime12h(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  if (/[ap]\.?m\.?$/i.test(trimmed)) return trimmed;
  const match = /^(\d{1,2}):(\d{2})(?::\d{2})?$/.exec(trimmed);
  if (!match) return trimmed;
  const hours = Number(match[1]);
  const minutes = match[2];
  if (hours < 0 || hours > 23) return trimmed;
  const period = hours >= 12 ? "PM" : "AM";
  const h12 = hours % 12 === 0 ? 12 : hours % 12;
  return `${h12}:${minutes} ${period}`;
}

function parseStartHour(raw: string): number | null {
  const trimmed = raw.trim();
  const match24 = /^(\d{1,2}):(\d{2})(?::\d{2})?$/.exec(trimmed);
  if (match24) {
    const hours = Number(match24[1]);
    return hours >= 0 && hours <= 23 ? hours : null;
  }
  const match12 = /^(\d{1,2}):(\d{2})\s*([ap])\.?m\.?$/i.exec(trimmed);
  if (match12) {
    let hours = Number(match12[1]) % 12;
    if (match12[3].toLowerCase() === "p") hours += 12;
    return hours;
  }
  return null;
}

function classifyWindowBucket(
  label: string,
  opensAt: string,
): "morning" | "evening" {
  const normalized = label.toLowerCase();
  if (/(morning|forenoon|suprabhatam|\bam\b)/.test(normalized)) {
    return "morning";
  }
  if (/(evening|afternoon|night|sayaraksha|\bpm\b)/.test(normalized)) {
    return "evening";
  }
  const startHour = parseStartHour(opensAt);
  return startHour !== null && startHour >= 12 ? "evening" : "morning";
}

function formatWeeklyWindows(
  weekly: NonNullable<PublishedTempleProfile["schedule"]>["weekly"],
): { morning?: string; evening?: string } {
  const morningRanges: string[] = [];
  const eveningRanges: string[] = [];

  for (const w of weekly) {
    const open = formatTime12h(w.opensAt);
    const close = formatTime12h(w.closesAt);
    if (!open || !close) continue;
    const range = `${open} – ${close}`;
    const bucket = classifyWindowBucket(w.label ?? "", w.opensAt);
    const target = bucket === "morning" ? morningRanges : eveningRanges;
    if (!target.includes(range)) {
      target.push(range);
    }
  }

  return {
    morning: morningRanges.length > 0 ? morningRanges.join(", ") : undefined,
    evening: eveningRanges.length > 0 ? eveningRanges.join(", ") : undefined,
  };
}

export function mapPublishedToDetail(
  published: PublishedTempleProfile,
  options?: { now?: Date },
): TempleDetail {
  const name = published.name.primary || "Unknown Temple";
  const nameTe = published.name.local || null;
  const districtName = published.district.name || "India";
  const districtSlug = published.district.slug || "unknown";
  const districtNameTe = published.district.localName || null;

  const lat =
    typeof published.location?.latitude === "number"
      ? published.location.latitude
      : null;
  const lng =
    typeof published.location?.longitude === "number"
      ? published.location.longitude
      : null;

  const overview = published.overview.summary || "";

  const specialities: string[] = published.specialities
    .map((s) => s.text)
    .filter(Boolean);

  const claims = published.claims.map((c) => ({
    kind: c.kind || "official_record",
    label: c.periodLabel || c.kind || "Record",
    text: c.text,
    periodLabel: c.periodLabel || null,
    confidence: c.confidence || "low",
  }));

  const schedule = published.schedule;
  const rawScheduleStatus = schedule?.verificationStatus ?? null;
  const verifiedAt = schedule?.verifiedAt ?? null;
  const parsedVerifiedAt = verifiedAt ? new Date(verifiedAt) : null;
  const hasValidVerifiedAt =
    parsedVerifiedAt !== null && !Number.isNaN(parsedVerifiedAt.getTime());

  const isUnknown =
    !schedule ||
    (rawScheduleStatus !== "verified" && rawScheduleStatus !== "stale") ||
    !hasValidVerifiedAt;

  const now = options?.now ?? new Date();
  const isExpiredByAge =
    hasValidVerifiedAt &&
    now.getTime() - parsedVerifiedAt.getTime() > NINETY_DAYS_MS;

  const effectiveScheduleStatus: "verified" | "stale" | "unknown" = isUnknown
    ? "unknown"
    : rawScheduleStatus === "stale" || isExpiredByAge
      ? "stale"
      : "verified";

  const facilities = published.facilities;
  const hasStepFree = facilities.some(
    (f) =>
      f.slug === "step_free_approach" &&
      (f.status === "available" || f.status === "limited"),
  );

  const evidenceTier: TempleDetail["evidenceTier"] = published.evidenceTier;

  const accessibility =
    published.visit.accessibilityNote?.trim() ||
    (hasStepFree
      ? "Step-free approach available at main prakara entrance."
      : undefined);
  const transport = published.visit.transportNote?.trim() || undefined;

  // Honesty rule (docs/editorial/content-admission.md): never synthesize default darshan timings.
  let visit: TempleDetail["visit"];
  if (evidenceTier === "community_attributed" || isUnknown) {
    visit = {
      morning: undefined,
      evening: undefined,
      bestWindow: undefined,
      etiquette: undefined,
      accessibility,
      transport,
      scheduleStatus: "unknown",
      verifiedAt: undefined,
      scheduleNotes: undefined,
    };
  } else {
    const formatted = formatWeeklyWindows(schedule.weekly ?? []);
    const notes = schedule.notes?.trim() || undefined;
    const hasWindows = Boolean(formatted.morning || formatted.evening);

    visit = {
      morning: hasWindows ? formatted.morning : notes,
      evening: formatted.evening,
      bestWindow: published.visit.bestWindow?.trim() || undefined,
      etiquette: published.visit.etiquette?.trim() || undefined,
      accessibility,
      transport,
      scheduleStatus: effectiveScheduleStatus,
      verifiedAt: verifiedAt ?? undefined,
      scheduleNotes: hasWindows ? notes : undefined,
    };
  }

  const sourceStatus =
    evidenceTier === "community_attributed"
      ? "Community-sourced record — not yet verified; help improve it"
      : evidenceTier === "source_attributed"
        ? `Source-attributed — ${claims.length} machine-collected citation(s), verification ongoing`
        : claims.length > 0
          ? `Documented — ${claims.length} verified epigraphical/historical record(s)`
          : "Archival and epigraphical documentation in progress";

  const primaryTradition =
    published.traditions.find((t) => t.primary) ?? published.traditions[0];

  return {
    id: published.id,
    slug: published.slug,
    stateSlug: published.state.slug || undefined,
    stateName: published.state.name || undefined,
    name,
    nameTe,
    locality: published.locality.en || districtName,
    localityTe: published.locality.te || null,
    districtName,
    districtSlug,
    districtNameTe,
    deity: primaryTradition?.name || "Hindu Sacred Kshetram",
    setting: published.settings[0]?.name || "Town",
    settingIcon: published.settings[0]?.icon || "building-2",
    lat,
    lng,
    overview:
      overview ||
      "Sthala purana and architectural overview are actively being compiled from regional epigraphical gazetteers.",
    specialities,
    features: facilities.map((f) => f.slug).filter(Boolean),
    history: claims,
    visit,
    sourceStatus,
    evidenceTier,
  };
}
