import type { Coordinates, Temple, TempleSetting } from "@/types";

export type SavedState = {
  v: 1;
  ids: string[];
  notes: Record<string, string>;
  updatedAt: string;
};

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value: string): boolean {
  return UUID_REGEX.test(value.trim());
}

export function dedupePreserveOrder(ids: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const id of ids) {
    const trimmed = id.trim();
    if (!trimmed || seen.has(trimmed)) continue;
    seen.add(trimmed);
    out.push(trimmed);
  }
  return out;
}

export function migrateSavedStateToSlugs(
  prev: SavedState,
  uuidToSlug: Record<string, string>,
  nowIso: string = new Date().toISOString(),
): { next: SavedState; changed: boolean } {
  const mappedIds = prev.ids.map((id) => uuidToSlug[id] || id);
  const dedupedIds = dedupePreserveOrder(mappedIds);

  let idsChanged = dedupedIds.length !== prev.ids.length;
  if (!idsChanged) {
    for (let i = 0; i < dedupedIds.length; i++) {
      if (dedupedIds[i] !== prev.ids[i]) {
        idsChanged = true;
        break;
      }
    }
  }

  const nextNotes: Record<string, string> = {};
  let notesChanged = false;

  // First pass: copy non-remapped keys so existing canonical slug notes take precedence.
  for (const [key, value] of Object.entries(prev.notes)) {
    if (!uuidToSlug[key]) {
      nextNotes[key] = value;
    }
  }

  // Second pass: remap legacy UUID note keys to their canonical slug.
  for (const [key, value] of Object.entries(prev.notes)) {
    const mappedSlug = uuidToSlug[key];
    if (!mappedSlug) continue;
    notesChanged = true;
    const existing = nextNotes[mappedSlug];
    if (!existing || existing.trim() === "") {
      nextNotes[mappedSlug] = value;
    }
  }

  if (!idsChanged && !notesChanged) {
    return { next: prev, changed: false };
  }

  return {
    next: {
      v: 1,
      ids: dedupedIds,
      notes: nextNotes,
      updatedAt: nowIso,
    },
    changed: true,
  };
}

function asNonEmptyString(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

function asFiniteNumber(value: unknown): number | undefined {
  return typeof value === "number" && Number.isFinite(value)
    ? value
    : undefined;
}

export function extractCanonicalSlug(
  raw: Record<string, unknown>,
): string | undefined {
  return asNonEmptyString(raw.slug) ?? asNonEmptyString(raw.canonical_slug);
}

export function mapApiTempleToSavedTemple(
  raw: Record<string, unknown>,
): Temple | null {
  const slug = extractCanonicalSlug(raw);
  const id = asNonEmptyString(raw.id) ?? slug;
  if (!id || !slug) return null;

  const district = (
    raw.district && typeof raw.district === "object" ? raw.district : null
  ) as Record<string, unknown> | null;
  const state = (
    raw.state && typeof raw.state === "object" ? raw.state : null
  ) as Record<string, unknown> | null;
  const location = (
    raw.location && typeof raw.location === "object" ? raw.location : null
  ) as Record<string, unknown> | null;
  const rawCoords = (
    raw.coordinates && typeof raw.coordinates === "object"
      ? raw.coordinates
      : null
  ) as Record<string, unknown> | null;
  const rawName = (
    raw.name && typeof raw.name === "object" ? raw.name : null
  ) as Record<string, unknown> | null;
  const rawLocality = (
    raw.locality && typeof raw.locality === "object" ? raw.locality : null
  ) as Record<string, unknown> | null;
  const rawOverview = (
    raw.overview && typeof raw.overview === "object" ? raw.overview : null
  ) as Record<string, unknown> | null;
  const rawLogistics = (
    raw.logistics && typeof raw.logistics === "object" ? raw.logistics : null
  ) as Record<string, unknown> | null;
  const rawVisit = (
    raw.visit && typeof raw.visit === "object" ? raw.visit : null
  ) as Record<string, unknown> | null;
  const rawThumbnail = (
    raw.thumbnail && typeof raw.thumbnail === "object" ? raw.thumbnail : null
  ) as Record<string, unknown> | null;
  const traditions = Array.isArray(raw.traditions) ? raw.traditions : [];
  const firstTradition =
    traditions[0] && typeof traditions[0] === "object"
      ? (traditions[0] as Record<string, unknown>)
      : null;
  const settings = Array.isArray(raw.settings) ? raw.settings : [];
  const firstSetting = settings[0];
  const settingName =
    asNonEmptyString(
      firstSetting && typeof firstSetting === "object"
        ? (firstSetting as Record<string, unknown>).name
        : firstSetting,
    ) ?? asNonEmptyString(raw.setting);

  const districtName =
    asNonEmptyString(district?.name) ?? asNonEmptyString(raw.districtName);
  const districtSlug =
    asNonEmptyString(district?.slug) ?? asNonEmptyString(raw.districtSlug);
  const districtNameTe =
    asNonEmptyString(district?.localName) ??
    asNonEmptyString(raw.districtNameTe);
  const stateSlug =
    asNonEmptyString(state?.slug) ??
    asNonEmptyString(raw.stateSlug) ??
    asNonEmptyString(raw.state_slug);

  const lat =
    asFiniteNumber(location?.latitude) ??
    asFiniteNumber(rawCoords?.lat) ??
    asFiniteNumber(raw.latitude);
  const lng =
    asFiniteNumber(location?.longitude) ??
    asFiniteNumber(rawCoords?.lng) ??
    asFiniteNumber(raw.longitude);
  const coordinates: Coordinates | undefined =
    lat !== undefined && lng !== undefined ? { lat, lng } : undefined;

  const nameEn =
    asNonEmptyString(rawName?.primary) ??
    asNonEmptyString(rawName?.en) ??
    asNonEmptyString(raw.name_en) ??
    asNonEmptyString(raw.name) ??
    slug;
  const nameTe =
    asNonEmptyString(rawName?.local) ??
    asNonEmptyString(rawName?.te) ??
    asNonEmptyString(raw.name_te) ??
    "";

  const localityEn =
    asNonEmptyString(rawLocality?.en) ??
    asNonEmptyString(raw.locality_en) ??
    (typeof raw.locality === "string"
      ? asNonEmptyString(raw.locality)
      : undefined) ??
    "";
  const localityTe =
    asNonEmptyString(rawLocality?.te) ??
    asNonEmptyString(raw.localityTe) ??
    asNonEmptyString(raw.locality_te) ??
    "";

  const traditionEn =
    asNonEmptyString(raw.tradition) ??
    asNonEmptyString(raw.primaryDeity) ??
    asNonEmptyString(firstTradition?.name);
  const traditionTe =
    asNonEmptyString(raw.traditionTe) ??
    asNonEmptyString(raw.deityTe) ??
    asNonEmptyString(firstTradition?.name_te);

  let icon: "mountain" | "waves" | "building-2" | "trees" = "building-2";
  if (settingName) {
    const sLow = settingName.toLowerCase();
    if (sLow.includes("hill") || sLow.includes("mountain")) icon = "mountain";
    else if (
      sLow.includes("river") ||
      sLow.includes("coast") ||
      sLow.includes("water")
    ) {
      icon = "waves";
    } else if (sLow.includes("forest") || sLow.includes("tree")) icon = "trees";
  }

  const visitHours = [
    asNonEmptyString(rawVisit?.morning),
    asNonEmptyString(rawVisit?.evening),
  ].filter((v): v is string => Boolean(v));
  const timings =
    asNonEmptyString(rawLogistics?.timings) ??
    (visitHours.length > 0 ? visitHours.join(" / ") : undefined);
  const dressCode =
    asNonEmptyString(rawLogistics?.dressCode) ??
    asNonEmptyString(rawVisit?.etiquette);
  const nearestRail = asNonEmptyString(rawLogistics?.nearestRail);
  const nearestAirport = asNonEmptyString(rawLogistics?.nearestAirport);

  return {
    id,
    slug,
    name: { en: nameEn, te: nameTe },
    locality: { en: localityEn, te: localityTe },
    primaryDeity: traditionEn,
    deityTe: traditionTe,
    complexType: asNonEmptyString(raw.complexType) ?? "Temple",
    tradition: traditionEn,
    traditionTe,
    dynasty: asNonEmptyString(raw.dynasty),
    architectureStyle: asNonEmptyString(raw.architectureStyle),
    century: asNonEmptyString(raw.century),
    centuryCe: asFiniteNumber(raw.centuryCe),
    districtSlug,
    districtName,
    districtNameTe,
    stateSlug,
    setting: settingName as TempleSetting | undefined,
    settingIcon: icon,
    coordinates,
    sthalaPurana:
      asNonEmptyString(raw.sthalaPurana) ??
      asNonEmptyString(rawOverview?.summary) ??
      "",
    sthalaPuranaTe:
      asNonEmptyString(raw.sthalaPuranaTe) ??
      asNonEmptyString(rawOverview?.summaryTe),
    overview:
      asNonEmptyString(rawOverview?.summary) ??
      (typeof raw.overview === "string"
        ? asNonEmptyString(raw.overview)
        : undefined) ??
      "",
    overviewTe:
      asNonEmptyString(rawOverview?.summaryTe) ??
      asNonEmptyString(raw.overviewTe),
    architecturalHighlights: Array.isArray(raw.architecturalHighlights)
      ? (raw.architecturalHighlights as string[])
      : [],
    epigraphicalRecords: Array.isArray(raw.epigraphicalRecords)
      ? (raw.epigraphicalRecords as Temple["epigraphicalRecords"])
      : [],
    festivals: Array.isArray(raw.festivals)
      ? (raw.festivals as Temple["festivals"])
      : [],
    logistics: {
      dressCode,
      timings,
      nearestRail,
      nearestAirport,
      accommodationAvailable: Boolean(rawLogistics?.accommodationAvailable),
    },
    sources: Array.isArray(raw.sources) ? (raw.sources as string[]) : [],
    status: "published",
    prominence: raw.prominence === "flagship" ? "flagship" : "standard",
    images:
      rawThumbnail && asNonEmptyString(rawThumbnail.url)
        ? [
            {
              url: String(rawThumbnail.url),
              caption: asNonEmptyString(rawThumbnail.alt) ?? "",
              credit: "",
              isPrimary: true,
            },
          ]
        : [],
    tags: Array.isArray(raw.tags) ? (raw.tags as string[]) : [],
  };
}

export function calculateDistanceBetweenPoints(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const R = 6371; // Earth radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

export function computeTotalDistanceKm(temples: Temple[]): number {
  const withCoords = temples.filter(
    (t): t is Temple & { coordinates: Coordinates } =>
      t.coordinates !== undefined &&
      Number.isFinite(t.coordinates.lat) &&
      Number.isFinite(t.coordinates.lng),
  );
  if (withCoords.length < 2) return 0;
  let distance = 0;
  for (let i = 0; i < withCoords.length - 1; i++) {
    const p1 = withCoords[i].coordinates;
    const p2 = withCoords[i + 1].coordinates;
    const geodesic = calculateDistanceBetweenPoints(
      p1.lat,
      p1.lng,
      p2.lat,
      p2.lng,
    );
    distance += Math.round(geodesic * 1.25);
  }
  return distance;
}

export interface ItineraryWaypointExport {
  stop: number;
  slug: string;
  name: string;
  nameTe?: string;
  deity?: string;
  dynasty?: string;
  district?: string;
  locality?: string;
  coordinates?: Coordinates;
  timings?: string;
  dressCode?: string;
  nearestRail?: string;
  nearestAirport?: string;
  notes?: string;
}

export interface ItineraryJsonExport {
  title: string;
  generatedAt: string;
  totalTemples: number;
  estimatedDistanceKm: number;
  waypoints: ItineraryWaypointExport[];
}

export function buildItineraryJson(
  savedTemples: Temple[],
  totalDistanceKm: number,
  customNotes: Record<string, string>,
  generatedAt: string = new Date().toISOString(),
): ItineraryJsonExport {
  return {
    title: "Bharat Kshetra Sacred Pilgrimage Itinerary",
    generatedAt,
    totalTemples: savedTemples.length,
    estimatedDistanceKm: totalDistanceKm,
    waypoints: savedTemples.map((t, idx) => {
      const note = asNonEmptyString(customNotes[t.slug]);
      const waypoint: ItineraryWaypointExport = {
        stop: idx + 1,
        slug: t.slug,
        name: t.name.en,
      };
      if (t.name.te && t.name.te !== t.name.en) waypoint.nameTe = t.name.te;
      if (t.primaryDeity) waypoint.deity = t.primaryDeity;
      if (t.dynasty) waypoint.dynasty = t.dynasty;
      if (t.districtName) waypoint.district = t.districtName;
      if (t.locality.en) waypoint.locality = t.locality.en;
      if (t.coordinates) waypoint.coordinates = t.coordinates;
      if (t.logistics.timings) waypoint.timings = t.logistics.timings;
      if (t.logistics.dressCode) waypoint.dressCode = t.logistics.dressCode;
      if (t.logistics.nearestRail)
        waypoint.nearestRail = t.logistics.nearestRail;
      if (t.logistics.nearestAirport)
        waypoint.nearestAirport = t.logistics.nearestAirport;
      if (note) waypoint.notes = note;
      return waypoint;
    }),
  };
}

export function buildItineraryMarkdown(
  savedTemples: Temple[],
  totalDistanceKm: number,
  customNotes: Record<string, string>,
  dateLabel: string = new Date().toLocaleDateString("en-IN", {
    dateStyle: "full",
  }),
): string {
  let md = `# Bharat Kshetra Sacred Pilgrimage Itinerary\n\n`;
  md += `*Generated on ${dateLabel}*\n\n`;
  const distancePart =
    totalDistanceKm > 0
      ? ` | **Estimated Travel Distance**: ~${totalDistanceKm} km`
      : "";
  md += `**Total Sacred Stops**: ${savedTemples.length}${distancePart}\n\n---\n\n`;

  savedTemples.forEach((t, index) => {
    const localSuffix =
      t.name.te && t.name.te !== t.name.en ? ` (${t.name.te})` : "";
    md += `### ${index + 1}. ${t.name.en}${localSuffix}\n`;
    if (t.primaryDeity) {
      md += `- **Primary Deity**: ${t.primaryDeity}\n`;
    }
    const locationParts: string[] = [];
    if (t.locality.en) locationParts.push(t.locality.en);
    if (t.districtName && t.districtName !== t.locality.en) {
      locationParts.push(`${t.districtName} District`);
    }
    if (locationParts.length > 0) {
      md += `- **Location**: ${locationParts.join(", ")}\n`;
    }
    const traditionEra = [t.tradition, t.century].filter(Boolean).join(" · ");
    if (traditionEra) {
      md += `- **Tradition & Era**: ${traditionEra}\n`;
    }
    if (t.dynasty) {
      md += `- **Dynasty**: ${t.dynasty}\n`;
    }
    if (t.logistics.timings) {
      md += `- **Visiting Hours**: ${t.logistics.timings}\n`;
    }
    if (t.logistics.dressCode) {
      md += `- **Dress Code**: ${t.logistics.dressCode}\n`;
    }
    if (t.logistics.nearestRail) {
      md += `- **Nearest Rail**: ${t.logistics.nearestRail}\n`;
    }
    if (t.logistics.nearestAirport) {
      md += `- **Nearest Airport**: ${t.logistics.nearestAirport}\n`;
    }
    const note = asNonEmptyString(customNotes[t.slug]);
    if (note) {
      md += `- **Pilgrim Notes**: ${note}\n`;
    }
    md += `\n`;
  });

  md += `---\n*Documented with care by Bharat Kshetra: The Living Temple Atlas.*`;
  return md;
}
