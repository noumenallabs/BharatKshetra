// Local TempleDetail view-model (decoupled from mock fixtures — DB is authority)
import { mapFacilitiesToLabels } from "./public-display";
import { detectLocalLang } from "../i18n/local-script";

const NINETY_DAYS_MS = 90 * 24 * 60 * 60 * 1000;

const CLAIM_KIND_LABELS: Record<string, { en: string; te: string }> = {
  inscription: { en: "Inscription", te: "శాసనం" },
  official_record: { en: "Official record", te: "అధికారిక రికార్డు" },
  scholarly_interpretation: {
    en: "Scholarly interpretation",
    te: "విద్వాంసుల వివరణ",
  },
  oral_tradition: { en: "Oral tradition", te: "మౌఖిక సంప్రదాయం" },
};

function getClaimKindLabel(kind: string, locale: "en" | "te"): string {
  const entry = CLAIM_KIND_LABELS[kind];
  if (entry) {
    return locale === "te" ? entry.te : entry.en;
  }
  return locale === "te" ? "చారిత్రక రికార్డు" : "Historical record";
}

export interface TempleClaimSource {
  id: string;
  title: string;
  author?: string | null;
  qualityLevel?: string | null;
  url?: string | null;
}

export interface TempleHistoryClaim {
  id?: string;
  kind:
    | "official_record"
    | "inscription"
    | "scholarly_interpretation"
    | "oral_tradition"
    | string;
  label: string;
  text: string;
  periodLabel?: string | null;
  confidence: "high" | "medium" | "low" | string;
  disputed?: boolean;
  disputeNote?: string | null;
  sources?: TempleClaimSource[];
}

export interface TempleFacility {
  id?: string;
  slug: string;
  name: string;
  status: "available" | "limited" | "unavailable" | "unknown" | string;
  note?: string | null;
}

export interface TempleMediaItem {
  id: string;
  url: string;
  width?: number | null;
  height?: number | null;
  alt: string;
  caption?: string | null;
  isPrimary?: boolean;
  license?: string | null;
}

export interface TempleFestival {
  id: string;
  name: string;
  description?: string | null;
  annualDate?: string | null;
  lunarDate?: string | null;
}

export interface TempleRelatedRoute {
  id: string;
  slug: string;
  title: string;
  stopOrder: number;
}

export interface TempleVisitWindow {
  dayOfWeek: number;
  opensAt: string;
  closesAt: string;
  label: string;
}

export interface TempleVisitException {
  startsAt: string;
  endsAt: string;
  status: string;
  windows?: TempleVisitWindow[];
}

export interface TempleVisit {
  morning?: string;
  evening?: string;
  scheduleStatus?: "verified" | "stale" | "disputed" | "unknown" | null;
  verifiedAt?: string | null;
  expiresAt?: string | null;
  timezone?: string;
  weeklyWindows?: TempleVisitWindow[];
  exceptions?: TempleVisitException[];
  scheduleNotice?: string;
  notes?: string;
  scheduleNotes?: string;
  bestWindow?: string;
  etiquette?: string;
  accessibility?: string;
  transport?: string;
}

export interface TempleDetail {
  id: string;
  slug: string;
  name: string;
  nameTe: string | null;
  nameLocalLang?: string | null;
  locality: string;
  localityTe?: string | null;
  stateSlug?: string;
  stateName?: string;
  districtName: string;
  districtSlug: string;
  districtNameTe: string | null;
  deity: string;
  deityTe?: string;
  setting: "Hill" | "River" | "Coast" | "Town" | "Forest";
  settingIcon: "mountain" | "waves" | "building-2" | "trees";
  lat: number | null;
  lng: number | null;
  overview: string;
  overviewTe?: string | null;
  specialities: string[];
  features: string[];
  facilities: TempleFacility[];
  media: TempleMediaItem[];
  festivals: TempleFestival[];
  relatedRoutes: TempleRelatedRoute[];
  history: TempleHistoryClaim[];
  visit: TempleVisit;
  sourceStatus: string;
  evidenceTier: "source_attributed" | "community_attributed" | "governed";
}

export interface MapPublishedToDetailOptions {
  locale?: "en" | "te";
  now?: Date;
}

function mapClaimSources(rawSources: unknown): TempleClaimSource[] {
  if (!Array.isArray(rawSources)) return [];
  const mapped: TempleClaimSource[] = [];
  for (const s of rawSources) {
    const rec = s as Record<string, unknown> | null;
    const title = cleanString(rec?.title);
    if (!title) continue;
    mapped.push({
      id: cleanString(rec?.id) || title,
      title,
      author: cleanString(rec?.author) ?? null,
      qualityLevel:
        cleanString(rec?.qualityLevel ?? rec?.quality_level) ?? null,
      url: cleanString(rec?.url) ?? null,
    });
  }
  return mapped;
}

function countUniqueSources(claims: readonly TempleHistoryClaim[]): number {
  const seen = new Set<string>();
  for (const claim of claims) {
    for (const src of claim.sources ?? []) {
      const key =
        src.id && src.id !== src.title
          ? `id:${src.id}`
          : `ref:${src.title.toLowerCase()}|${(src.author ?? "").toLowerCase()}|${(src.url ?? "").toLowerCase()}`;
      seen.add(key);
    }
  }
  return seen.size;
}

function cleanString(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  return trimmed ? trimmed : undefined;
}

function pickLocalizedValue(
  value: unknown,
  locale: "en" | "te" = "en",
): string | undefined {
  if (typeof value === "string") return cleanString(value);
  if (value && typeof value === "object") {
    const record = value as Record<string, unknown>;
    if (locale === "te") {
      return cleanString(record.te) ?? cleanString(record.en);
    }
    return cleanString(record.en) ?? cleanString(record.te);
  }
  return undefined;
}

function humanizeSlug(slug: string): string {
  const words = slug.trim().replace(/[_-]+/g, " ").replace(/\s+/g, " ");
  if (!words) return "";
  return words.charAt(0).toUpperCase() + words.slice(1);
}

function normalizeTimeString(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const match = raw.trim().match(/^(\d{1,2}):(\d{2})(?::\d{2})?$/);
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) return null;
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

function timeToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

export function formatVerifiedDate(
  verifiedAt: string | null | undefined,
  locale: "en" | "te" = "en",
): string | null {
  const raw = cleanString(verifiedAt);
  if (!raw) return null;
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return null;
  return new Intl.DateTimeFormat(locale === "te" ? "te-IN" : "en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(parsed);
}

export function formatFacilityStatus(
  status: string | null | undefined,
  locale: "en" | "te" = "en",
): string {
  const normalized = String(status || "unknown")
    .trim()
    .toLowerCase();
  if (locale === "te") {
    switch (normalized) {
      case "available":
        return "అందుబాటులో ఉంది";
      case "limited":
        return "పరిమితంగా ఉంది";
      case "unavailable":
        return "అందుబాటులో లేదు";
      default:
        return "ధృవీకరించబడలేదు";
    }
  }
  switch (normalized) {
    case "available":
      return "Available";
    case "limited":
      return "Limited";
    case "unavailable":
      return "Unavailable";
    default:
      return "Unverified";
  }
}

export function formatMediaLicense(
  license: string | null | undefined,
): string | null {
  const raw = cleanString(license);
  if (!raw) return null;
  switch (raw.toLowerCase()) {
    case "owned":
      return "Archival Field Survey, Bharat Kshetra";
    case "cc_by":
      return "CC BY";
    case "cc_by_sa":
      return "CC BY-SA";
    case "public_domain":
      return "Public Domain";
    case "permission_granted":
      return "Permission granted";
    default:
      return raw;
  }
}

export function normalizeTempleFacilities(
  rawFacilities: unknown,
  locale: "en" | "te" = "en",
): TempleFacility[] {
  if (!Array.isArray(rawFacilities)) return [];
  const out: TempleFacility[] = [];
  for (const item of rawFacilities) {
    if (!item) continue;
    if (typeof item === "string") {
      const slug = item.trim();
      if (!slug) continue;
      out.push({
        slug,
        name: humanizeSlug(slug),
        status: "unknown",
        note: null,
      });
      continue;
    }
    const f = item as Record<string, unknown>;
    const slug = cleanString(f.slug) ?? "";
    const localizedName =
      cleanString(f.name) ??
      (locale === "te"
        ? (cleanString(f.nameTe) ??
          cleanString(f.name_te) ??
          cleanString(f.nameEn) ??
          cleanString(f.name_en))
        : (cleanString(f.nameEn) ??
          cleanString(f.name_en) ??
          cleanString(f.nameTe) ??
          cleanString(f.name_te))) ??
      (slug ? humanizeSlug(slug) : undefined);

    if (!localizedName) continue;

    const localizedNote =
      cleanString(f.note) ??
      (locale === "te"
        ? (cleanString(f.noteTe) ??
          cleanString(f.note_te) ??
          cleanString(f.noteEn) ??
          cleanString(f.note_en))
        : (cleanString(f.noteEn) ??
          cleanString(f.note_en) ??
          cleanString(f.noteTe) ??
          cleanString(f.note_te))) ??
      null;

    out.push({
      id: cleanString(f.id),
      slug: slug || localizedName.toLowerCase().replace(/\s+/g, "_"),
      name: localizedName,
      status: cleanString(f.status) ?? "unknown",
      note: localizedNote,
    });
  }
  return out;
}

export function normalizeTempleMedia(
  rawMedia: unknown,
  fallbackAlt = "Temple photograph",
  locale: "en" | "te" = "en",
): TempleMediaItem[] {
  if (!Array.isArray(rawMedia)) return [];
  const items: TempleMediaItem[] = [];
  for (let i = 0; i < rawMedia.length; i++) {
    const raw = rawMedia[i] as Record<string, unknown> | null;
    if (!raw || typeof raw !== "object") continue;
    const url = cleanString(raw.url) ?? cleanString(raw.source_url);
    if (!url) continue;

    const alt =
      cleanString(raw.alt) ??
      (locale === "te"
        ? (cleanString(raw.alt_text_te) ?? cleanString(raw.alt_text_en))
        : (cleanString(raw.alt_text_en) ?? cleanString(raw.alt_text_te))) ??
      fallbackAlt;

    const caption =
      cleanString(raw.caption) ??
      (locale === "te"
        ? (cleanString(raw.caption_te) ?? cleanString(raw.caption_en))
        : (cleanString(raw.caption_en) ?? cleanString(raw.caption_te))) ??
      null;

    items.push({
      id: cleanString(raw.id) ?? `media-${i}`,
      url,
      width: typeof raw.width === "number" ? raw.width : null,
      height: typeof raw.height === "number" ? raw.height : null,
      alt,
      caption,
      isPrimary: Boolean(raw.isPrimary ?? raw.is_primary),
      license: cleanString(raw.license) ?? null,
    });
  }

  return items.sort(
    (a, b) => Number(Boolean(b.isPrimary)) - Number(Boolean(a.isPrimary)),
  );
}

export function normalizeTempleFestivals(
  rawFestivals: unknown,
): TempleFestival[] {
  if (!Array.isArray(rawFestivals)) return [];
  const out: TempleFestival[] = [];
  for (let i = 0; i < rawFestivals.length; i++) {
    const raw = rawFestivals[i] as Record<string, unknown> | null;
    if (!raw || typeof raw !== "object") continue;
    const name = cleanString(raw.name);
    if (!name) continue;
    out.push({
      id: cleanString(raw.id) ?? `festival-${i}`,
      name,
      description: cleanString(raw.description) ?? null,
      annualDate:
        cleanString(raw.annualDate) ?? cleanString(raw.annual_date) ?? null,
      lunarDate:
        cleanString(raw.lunarDate) ?? cleanString(raw.lunar_date) ?? null,
    });
  }
  return out;
}

export function normalizeTempleRelatedRoutes(
  rawRoutes: unknown,
  locale: "en" | "te" = "en",
): TempleRelatedRoute[] {
  if (!Array.isArray(rawRoutes)) return [];
  const out: TempleRelatedRoute[] = [];
  for (let i = 0; i < rawRoutes.length; i++) {
    const raw = rawRoutes[i] as Record<string, unknown> | null;
    if (!raw || typeof raw !== "object") continue;
    const slug = cleanString(raw.slug);
    if (!slug) continue;
    const title =
      cleanString(raw.title) ??
      (locale === "te"
        ? (cleanString(raw.titleTe) ??
          cleanString(raw.title_te) ??
          cleanString(raw.titleEn) ??
          cleanString(raw.title_en))
        : (cleanString(raw.titleEn) ??
          cleanString(raw.title_en) ??
          cleanString(raw.titleTe) ??
          cleanString(raw.title_te))) ??
      humanizeSlug(slug);
    const stopOrderRaw = raw.stopOrder ?? raw.stop_order;
    const stopOrder =
      typeof stopOrderRaw === "number" && Number.isFinite(stopOrderRaw)
        ? stopOrderRaw
        : Number(stopOrderRaw) || i + 1;

    out.push({
      id: cleanString(raw.id) ?? `route-${i}`,
      slug,
      title,
      stopOrder,
    });
  }
  return out;
}

interface ParsedWindow {
  dayOfWeek: number;
  opensAt: string;
  closesAt: string;
  label: string;
}

function extractWeeklyWindows(published: any, schedule: any): ParsedWindow[] {
  const rawList: unknown[] = Array.isArray(schedule?.weekly)
    ? schedule.weekly
    : Array.isArray(schedule?.windows)
      ? schedule.windows
      : Array.isArray(published?.scheduleWindows)
        ? published.scheduleWindows
        : [];

  const parsed: ParsedWindow[] = [];
  for (const item of rawList) {
    if (!item || typeof item !== "object") continue;
    const w = item as Record<string, unknown>;
    const opensAt = normalizeTimeString(w.opensAt ?? w.opens_at);
    const closesAt = normalizeTimeString(w.closesAt ?? w.closes_at);
    if (!opensAt || !closesAt) continue;
    const dowRaw = w.dayOfWeek ?? w.day_of_week;
    const dayOfWeek =
      typeof dowRaw === "number" && Number.isFinite(dowRaw) ? dowRaw : 1;
    const label = cleanString(w.label)?.toLowerCase() ?? "general";
    parsed.push({ dayOfWeek, opensAt, closesAt, label });
  }
  return parsed;
}

function pickRepresentativeRange(windows: ParsedWindow[]): string | undefined {
  if (windows.length === 0) return undefined;
  const counts = new Map<string, { count: number; opensMinutes: number }>();
  for (const w of windows) {
    const key = `${w.opensAt} – ${w.closesAt} IST`;
    const existing = counts.get(key);
    if (existing) {
      existing.count += 1;
    } else {
      counts.set(key, { count: 1, opensMinutes: timeToMinutes(w.opensAt) });
    }
  }
  let bestKey: string | undefined;
  let bestCount = -1;
  let bestMinutes = Infinity;
  for (const [key, meta] of counts.entries()) {
    if (
      meta.count > bestCount ||
      (meta.count === bestCount && meta.opensMinutes < bestMinutes)
    ) {
      bestKey = key;
      bestCount = meta.count;
      bestMinutes = meta.opensMinutes;
    }
  }
  return bestKey;
}

function deriveMorningAndEvening(windows: ParsedWindow[]): {
  morning?: string;
  evening?: string;
} {
  if (windows.length === 0) return {};

  const darshanOrGeneral = windows.filter(
    (w) => w.label === "darshan" || w.label === "general",
  );
  const candidateWindows =
    darshanOrGeneral.length > 0
      ? darshanOrGeneral
      : windows.filter((w) => w.label !== "office");
  const activeWindows =
    candidateWindows.length > 0 ? candidateWindows : windows;

  const morningWindows: ParsedWindow[] = [];
  const eveningWindows: ParsedWindow[] = [];

  for (const w of activeWindows) {
    const openMins = timeToMinutes(w.opensAt);
    if (openMins < 13 * 60) {
      morningWindows.push(w);
    } else {
      eveningWindows.push(w);
    }
  }

  return {
    morning: pickRepresentativeRange(morningWindows),
    evening: pickRepresentativeRange(eveningWindows),
  };
}

export function normalizeTempleVisit(
  published: any,
  facilities: TempleFacility[],
  locale: "en" | "te" = "en",
  options?: { now?: Date },
): TempleVisit {
  const schedule = published?.schedule || published?.temple_schedules || null;
  const rawVisit = published?.visit || null;
  const evidenceTier: TempleDetail["evidenceTier"] =
    published?.evidenceTier || published?.evidence_tier || "governed";

  const stepFreeFacility = facilities.find(
    (f) =>
      f.slug === "step_free_approach" &&
      (f.status === "available" || f.status === "limited"),
  );

  const accessibility =
    pickLocalizedValue(rawVisit?.accessibilityNote, locale) ??
    cleanString(schedule?.accessibility) ??
    (stepFreeFacility
      ? stepFreeFacility.note ||
        (locale === "te"
          ? "ప్రధాన ప్రాకార ప్రవేశద్వారం వద్ద మెట్లలేని మార్గం అందుబాటులో ఉంది."
          : "Step-free approach available at main prakara entrance.")
      : undefined);

  const transport =
    pickLocalizedValue(rawVisit?.transportNote, locale) ??
    cleanString(schedule?.transport) ??
    (cleanString(published?.location?.addressLine)
      ? `${locale === "te" ? "చిరునామా" : "Address"}: ${published.location.addressLine}`
      : undefined);

  const rawStatus = cleanString(
    schedule?.verificationStatus ??
      schedule?.verification_status ??
      published?.scheduleStatus,
  )?.toLowerCase();

  const verifiedAt =
    cleanString(schedule?.verifiedAt ?? schedule?.verified_at) ?? null;
  const parsedVerifiedAt = verifiedAt ? new Date(verifiedAt) : null;
  const hasValidVerifiedAt =
    parsedVerifiedAt !== null && !Number.isNaN(parsedVerifiedAt.getTime());

  const expiresAt =
    cleanString(schedule?.expiresAt ?? schedule?.expires_at) ?? null;
  const parsedExpiresAt = expiresAt ? new Date(expiresAt) : null;
  const hasValidExpiresAt =
    parsedExpiresAt !== null && !Number.isNaN(parsedExpiresAt.getTime());

  const now = options?.now ?? new Date();
  const isExpiredByAge =
    hasValidVerifiedAt &&
    now.getTime() - parsedVerifiedAt.getTime() > NINETY_DAYS_MS;
  const isExpiredByDate =
    hasValidExpiresAt && parsedExpiresAt.getTime() <= now.getTime();

  const baseStatus: TempleVisit["scheduleStatus"] =
    rawStatus === "verified" ||
    rawStatus === "stale" ||
    rawStatus === "disputed" ||
    rawStatus === "unknown"
      ? rawStatus
      : hasValidVerifiedAt
        ? "verified"
        : "unknown";

  const scheduleStatus: TempleVisit["scheduleStatus"] =
    baseStatus === "verified" && (isExpiredByAge || isExpiredByDate)
      ? "stale"
      : baseStatus;

  const isUnknown =
    !schedule ||
    scheduleStatus === "unknown" ||
    ((scheduleStatus === "verified" || scheduleStatus === "stale") &&
      !hasValidVerifiedAt &&
      rawStatus !== "disputed");

  // Honesty rule (docs/editorial/content-admission.md): never synthesize default darshan timings.
  if (evidenceTier === "community_attributed" || isUnknown) {
    return {
      morning: undefined,
      evening: undefined,
      scheduleStatus: "unknown",
      verifiedAt: null,
      expiresAt: null,
      timezone: undefined,
      weeklyWindows: undefined,
      exceptions: [],
      scheduleNotice: undefined,
      notes: undefined,
      scheduleNotes: undefined,
      bestWindow: undefined,
      etiquette: undefined,
      accessibility,
      transport,
    };
  }

  const weeklyWindows = extractWeeklyWindows(published, schedule);
  const { morning, evening } = deriveMorningAndEvening(weeklyWindows);
  const timezone = cleanString(schedule?.timezone) ?? "Asia/Kolkata";
  const exceptions: TempleVisitException[] = Array.isArray(schedule?.exceptions)
    ? schedule.exceptions
        .filter((ex: unknown): ex is Record<string, unknown> =>
          Boolean(ex && typeof ex === "object"),
        )
        .map((ex: Record<string, unknown>) => ({
          startsAt: cleanString(ex.startsAt ?? ex.starts_at) ?? "",
          endsAt: cleanString(ex.endsAt ?? ex.ends_at) ?? "",
          status: cleanString(ex.status) ?? "closed",
        }))
        .filter((ex: TempleVisitException) => Boolean(ex.startsAt && ex.endsAt))
    : [];

  const notes =
    pickLocalizedValue(schedule?.notes, locale) ??
    (locale === "te"
      ? (cleanString(schedule?.notes_te) ?? cleanString(schedule?.notes_en))
      : (cleanString(schedule?.notes_en) ?? cleanString(schedule?.notes_te)));

  const formattedDate = formatVerifiedDate(verifiedAt, locale);

  let scheduleNotice: string | undefined;
  if (scheduleStatus === "stale") {
    scheduleNotice =
      locale === "te"
        ? formattedDate
          ? `చివరిసారిగా ${formattedDate}న ధృవీకరించబడింది — సందర్శించే ముందు స్థానికంగా నిర్ధారించుకోండి.`
          : "సమయాలు పాతవి కావచ్చు — సందర్శించే ముందు స్థానికంగా నిర్ధారించుకోండి."
        : formattedDate
          ? `Last verified ${formattedDate} — confirm locally before visiting.`
          : "Timings may be outdated — confirm locally before visiting.";
  } else if (scheduleStatus === "disputed") {
    scheduleNotice =
      locale === "te"
        ? "సమయాలు వివాదాస్పదంగా ఉన్నాయి — సందర్శించే ముందు స్థానికంగా నిర్ధారించుకోండి."
        : "Timings disputed — confirm locally before visiting.";
  } else if (scheduleStatus === "verified") {
    scheduleNotice =
      locale === "te"
        ? formattedDate
          ? `ధృవీకరించబడింది · ${formattedDate}`
          : "ధృవీకరించబడింది"
        : formattedDate
          ? `Verified ${formattedDate}`
          : "Verified";
  }

  const bestWindow =
    pickLocalizedValue(rawVisit?.bestWindow, locale) ??
    cleanString(schedule?.bestWindow ?? schedule?.best_window);

  const etiquette =
    pickLocalizedValue(rawVisit?.etiquette, locale) ??
    cleanString(schedule?.etiquette) ??
    cleanString(published?.practices?.[0]?.description) ??
    cleanString(published?.practices?.[0]?.text);

  return {
    morning,
    evening,
    scheduleStatus,
    verifiedAt,
    expiresAt,
    timezone,
    weeklyWindows,
    exceptions,
    scheduleNotice,
    notes,
    scheduleNotes: notes,
    bestWindow,
    etiquette,
    accessibility,
    transport,
  };
}

export function mapPublishedToDetail(
  published: any,
  localeOrOptions?: "en" | "te" | MapPublishedToDetailOptions,
): TempleDetail {
  const options: MapPublishedToDetailOptions =
    typeof localeOrOptions === "string"
      ? { locale: localeOrOptions }
      : (localeOrOptions ?? {});
  const locale: "en" | "te" =
    options.locale ?? (published?.locale === "te" ? "te" : "en");

  const name =
    published?.name?.primary ||
    published?.name_en ||
    (locale === "te" ? "తెలియని ఆలయం" : "Unknown Temple");
  const nameTe =
    published?.name?.local ||
    published?.name_local ||
    published?.name_te ||
    null;
  const resolvedStateSlug =
    published?.state?.slug || published?.stateSlug || undefined;
  const nameLocalLang = nameTe
    ? (published?.name?.localLang ??
      published?.name_local_lang ??
      detectLocalLang(nameTe, resolvedStateSlug))
    : null;
  const districtName =
    published?.district?.name ||
    published?.districtName ||
    (locale === "te" ? "భారతదేశం" : "India");
  const districtSlug =
    published?.district?.slug || published?.districtSlug || "unknown";
  const districtNameTe =
    published?.district?.localName || published?.districtNameTe || null;

  const lat =
    typeof published?.location?.latitude === "number"
      ? published.location.latitude
      : published?.latitude;
  const lng =
    typeof published?.location?.longitude === "number"
      ? published.location.longitude
      : published?.longitude;

  const overviewTe =
    published?.overview?.summaryTe || published?.summary_te || null;
  const overview =
    (locale === "te"
      ? overviewTe ||
        published?.overview?.summary ||
        published?.overview ||
        published?.summary_en
      : published?.overview?.summary ||
        published?.overview ||
        published?.summary_en) || "";

  const specialities: string[] = (
    published?.specialities ||
    published?.temple_specialities ||
    []
  )
    .map((s: any) => (typeof s === "string" ? s : s.text))
    .filter(Boolean);

  const claims: TempleHistoryClaim[] = (published?.claims || []).map(
    (c: any) => {
      const kind = cleanString(c.kind) || "official_record";
      const periodLabel = cleanString(c.periodLabel ?? c.period_label) ?? null;
      const explicitLabel = cleanString(c.label);
      const label =
        explicitLabel || periodLabel || getClaimKindLabel(kind, locale);
      return {
        id: cleanString(c.id),
        kind,
        label,
        text: c.text,
        periodLabel,
        confidence: cleanString(c.confidence) || "low",
        disputed: Boolean(c.disputed),
        disputeNote: cleanString(c.disputeNote ?? c.dispute_note) ?? null,
        sources: mapClaimSources(c.sources),
      };
    },
  );

  const rawFacilities =
    published?.facilities || published?.temple_facilities || [];
  const facilities = normalizeTempleFacilities(rawFacilities, locale);
  const features = mapFacilitiesToLabels(rawFacilities, locale);
  const media = normalizeTempleMedia(published?.media || [], name, locale);
  const festivals = normalizeTempleFestivals(published?.festivals || []);
  const relatedRoutes = normalizeTempleRelatedRoutes(
    published?.relatedRoutes || [],
    locale,
  );

  const evidenceTier: TempleDetail["evidenceTier"] =
    published?.evidenceTier || published?.evidence_tier || "governed";

  const visit = normalizeTempleVisit(published, facilities, locale, {
    now: options.now,
  });

  const citedSourceCount = countUniqueSources(claims);
  const sourceStatus =
    locale === "te"
      ? evidenceTier === "community_attributed"
        ? "సంఘం సూచించిన స్థానం — ఇంకా సంపాదకీయ సమీక్ష జరగలేదు"
        : evidenceTier === "source_attributed"
          ? citedSourceCount > 0
            ? `పేర్కొన్న ${citedSourceCount} ${citedSourceCount === 1 ? "ఆధారం" : "ఆధారాలు"} ఆధారంగా — సంపాదకీయ సమీక్ష కొనసాగుతోంది`
            : claims.length > 0
              ? `నమోదైన ${claims.length} ${claims.length === 1 ? "ఆధారం" : "ఆధారాలు"} ఆధారంగా — సంపాదకీయ సమీక్ష కొనసాగుతోంది`
              : "ప్రాథమిక రికార్డు సంకలనం చేయబడింది — సంపాదకీయ సమీక్ష కొనసాగుతోంది"
          : citedSourceCount > 0
            ? `పేర్కొన్న ${citedSourceCount} ${citedSourceCount === 1 ? "ఆధారం" : "ఆధారాలు"} ఆధారంగా`
            : claims.length > 0
              ? `నమోదైన ${claims.length} చారిత్రక ${claims.length === 1 ? "రికార్డు" : "రికార్డులు"} ఆధారంగా`
              : "చారిత్రక ఆధారాల సంకలనం కొనసాగుతోంది"
      : evidenceTier === "community_attributed"
        ? "Community-submitted location — not yet editorially reviewed"
        : evidenceTier === "source_attributed"
          ? citedSourceCount > 0
            ? `Based on ${citedSourceCount} cited ${citedSourceCount === 1 ? "source" : "sources"} — editorial review ongoing`
            : claims.length > 0
              ? `Based on ${claims.length} recorded ${claims.length === 1 ? "claim" : "claims"} — editorial review ongoing`
              : "Initial record compiled — editorial review ongoing"
          : citedSourceCount > 0
            ? `Based on ${citedSourceCount} cited ${citedSourceCount === 1 ? "source" : "sources"}`
            : claims.length > 0
              ? `Based on ${claims.length} documented ${claims.length === 1 ? "record" : "records"}`
              : "Historical documentation in progress";

  const primaryTradition = Array.isArray(published?.traditions)
    ? (published.traditions.find((t: any) => t?.primary) ??
      published.traditions[0])
    : undefined;

  return {
    id: published?.id,
    slug: published?.slug || published?.canonical_slug,
    stateSlug: published?.state?.slug || published?.stateSlug || undefined,
    stateName: published?.state?.name || published?.stateName || undefined,
    name,
    nameTe,
    nameLocalLang,
    locality: published?.locality?.en || published?.locality_en || districtName,
    localityTe: published?.locality?.te || published?.locality_te || null,
    districtName,
    districtSlug,
    districtNameTe,
    deity:
      published?.tradition ||
      (primaryTradition?.name as string) ||
      published?.primaryDeity ||
      (locale === "te" ? "హిందూ పుణ్యక్షేత్రం" : "Hindu Sacred Kshetram"),
    deityTe:
      published?.traditionTe ||
      (primaryTradition?.nameTe as string) ||
      undefined,
    setting: ((published?.settings?.[0]?.name as string) ||
      published?.setting ||
      "Town") as unknown as TempleDetail["setting"],
    settingIcon: ((published?.settings?.[0]?.icon as string) ||
      published?.settingIcon ||
      "building-2") as TempleDetail["settingIcon"],
    lat: typeof lat === "number" ? lat : null,
    lng: typeof lng === "number" ? lng : null,
    overview:
      overview ||
      (locale === "te"
        ? "ప్రాంతీయ శాసన గెజిటీర్ల ఆధారంగా స్థల పురాణం మరియు శిల్పకళా సమగ్ర పరిచయం సంకలనం చేయబడుతోంది."
        : "Sthala purana and architectural overview are actively being compiled from regional epigraphical gazetteers."),
    overviewTe,
    specialities,
    features,
    facilities,
    media,
    festivals,
    relatedRoutes,
    history: claims,
    visit,
    sourceStatus,
    evidenceTier,
  };
}
