export interface TempleIdentity {
  id: string;
  slug: string;
}

export interface SavedStateLike {
  v: 1;
  ids: string[];
  notes: Record<string, string>;
  updatedAt: string;
}

export interface ScheduleWindowLike {
  opens_at?: string | null;
  closes_at?: string | null;
  opensAt?: string | null;
  closesAt?: string | null;
  label?: string | null;
  day_of_week?: number | null;
  dayOfWeek?: number | null;
}

export interface ScheduleDataLike {
  scheduleWindows?: ScheduleWindowLike[] | null;
  schedule?: {
    windows?: ScheduleWindowLike[] | null;
    weekly?: ScheduleWindowLike[] | null;
  } | null;
  visit?: {
    morning?: string | null;
    evening?: string | null;
  } | null;
}

function findIdentity(
  identifier: string,
  resolvedTemples: Record<string, TempleIdentity>,
): TempleIdentity | null {
  const direct = resolvedTemples[identifier];
  if (direct) return direct;
  for (const item of Object.values(resolvedTemples)) {
    if (item && (item.id === identifier || item.slug === identifier)) {
      return item;
    }
  }
  return null;
}

/**
 * Returns all known identifiers (UUID, canonical slug, and the queried identifier)
 * for a temple using resolved temple metadata.
 */
export function getAliasesForId(
  identifier: string,
  resolvedTemples: Record<string, TempleIdentity>,
): Set<string> {
  const aliases = new Set<string>();
  if (!identifier) return aliases;
  aliases.add(identifier);
  const identity = findIdentity(identifier, resolvedTemples);
  if (identity) {
    if (identity.id) aliases.add(identity.id);
    if (identity.slug) aliases.add(identity.slug);
  }
  return aliases;
}

/**
 * Returns the canonical identifier (UUID when resolved, otherwise the original identifier).
 */
export function getCanonicalId(
  identifier: string,
  resolvedTemples: Record<string, TempleIdentity>,
): string {
  const identity = findIdentity(identifier, resolvedTemples);
  if (identity?.id) return identity.id;
  return identifier;
}

export function isTempleSaved(
  savedIds: readonly string[],
  identifier: string,
  resolvedTemples: Record<string, TempleIdentity>,
): boolean {
  if (!identifier) return false;
  const aliases = getAliasesForId(identifier, resolvedTemples);
  return savedIds.some((id) => aliases.has(id));
}

export function addSavedId(
  savedIds: readonly string[],
  identifier: string,
  resolvedTemples: Record<string, TempleIdentity>,
): string[] {
  if (!identifier) return [...savedIds];
  if (isTempleSaved(savedIds, identifier, resolvedTemples)) {
    return [...savedIds];
  }
  return [...savedIds, getCanonicalId(identifier, resolvedTemples)];
}

export function removeSavedId(
  savedIds: readonly string[],
  identifier: string,
  resolvedTemples: Record<string, TempleIdentity>,
): string[] {
  if (!identifier) return [...savedIds];
  const aliases = getAliasesForId(identifier, resolvedTemples);
  return savedIds.filter((id) => !aliases.has(id));
}

export function toggleSavedId(
  savedIds: readonly string[],
  identifier: string,
  resolvedTemples: Record<string, TempleIdentity>,
): string[] {
  if (!identifier) return [...savedIds];
  if (isTempleSaved(savedIds, identifier, resolvedTemples)) {
    return removeSavedId(savedIds, identifier, resolvedTemples);
  }
  return addSavedId(savedIds, identifier, resolvedTemples);
}

/**
 * Normalizes saved IDs to canonical UUIDs when resolved, deduplicates entries
 * that refer to the same temple (e.g. one UUID and one slug), and migrates any
 * slug-keyed notes onto the canonical UUID key.
 */
export function normalizeSavedState<T extends SavedStateLike>(
  state: T,
  resolvedTemples: Record<string, TempleIdentity>,
): { next: T; changed: boolean } {
  const seen = new Set<string>();
  const nextIds: string[] = [];
  let changed = false;

  for (const rawId of state.ids) {
    const canonical = getCanonicalId(rawId, resolvedTemples);
    if (canonical !== rawId) {
      changed = true;
    }
    if (seen.has(canonical)) {
      changed = true;
      continue;
    }
    seen.add(canonical);
    nextIds.push(canonical);
  }

  const nextNotes: Record<string, string> = {};
  for (const [key, value] of Object.entries(state.notes)) {
    const canonical = getCanonicalId(key, resolvedTemples);
    if (canonical !== key) {
      changed = true;
    }
    // Prefer an existing non-empty canonical note over a migrating alias note.
    if (
      nextNotes[canonical] === undefined ||
      (nextNotes[canonical] === "" && value !== "")
    ) {
      nextNotes[canonical] = value;
    } else if (key === canonical && value !== "") {
      nextNotes[canonical] = value;
    }
  }

  if (!changed) {
    return { next: state, changed: false };
  }

  return {
    next: {
      ...state,
      ids: nextIds,
      notes: nextNotes,
      updatedAt: new Date().toISOString(),
    },
    changed: true,
  };
}

/**
 * Sets a custom note under the temple's canonical ID and removes any duplicate
 * alias keys (such as a legacy slug key) so there is a single source of truth.
 */
export function setNormalizedNote(
  notes: Record<string, string>,
  identifier: string,
  note: string,
  resolvedTemples: Record<string, TempleIdentity>,
): Record<string, string> {
  const canonical = getCanonicalId(identifier, resolvedTemples);
  const aliases = getAliasesForId(identifier, resolvedTemples);
  const next: Record<string, string> = {};
  for (const [k, v] of Object.entries(notes)) {
    if (!aliases.has(k)) {
      next[k] = v;
    }
  }
  next[canonical] = note;
  return next;
}

/**
 * Builds a lookup map where every note is accessible by both its temple UUID
 * and canonical slug (when resolved).
 */
export function buildResolvedNotesMap(
  notes: Record<string, string>,
  resolvedTemples: Record<string, TempleIdentity>,
): Record<string, string> {
  const expanded: Record<string, string> = { ...notes };
  for (const [key, value] of Object.entries(notes)) {
    const identity = findIdentity(key, resolvedTemples);
    if (identity) {
      if (identity.id && expanded[identity.id] === undefined) {
        expanded[identity.id] = value;
      }
      if (identity.slug && expanded[identity.slug] === undefined) {
        expanded[identity.slug] = value;
      }
    }
  }
  return expanded;
}

function parseStartHour(timeStr: string): number | null {
  const trimmed = timeStr.trim();
  const match = /^(\d{1,2})(?::(\d{2}))?\s*(am|pm)?$/i.exec(trimmed);
  if (!match) return null;
  let hour = Number(match[1]);
  const meridiem = match[3]?.toLowerCase();
  if (meridiem === "pm" && hour < 12) hour += 12;
  if (meridiem === "am" && hour === 12) hour = 0;
  return Number.isFinite(hour) ? hour : null;
}

/**
 * Extracts formatted morning and evening darshan hours from any supported
 * temple schedule payload shape (`scheduleWindows`, `schedule.windows`,
 * `schedule.weekly`, or fallback `visit.morning`/`visit.evening`).
 */
export function extractScheduleHours(
  data: ScheduleDataLike | null | undefined,
): {
  morning?: string;
  evening?: string;
} {
  if (!data) return {};

  const rawWindows = Array.isArray(data.scheduleWindows)
    ? data.scheduleWindows
    : Array.isArray(data.schedule?.windows)
      ? data.schedule.windows
      : Array.isArray(data.schedule?.weekly)
        ? data.schedule.weekly
        : [];

  const normalized: Array<{
    opensAt: string;
    closesAt: string;
    label: string;
    formatted: string;
  }> = [];
  const seen = new Set<string>();

  for (const w of rawWindows) {
    if (!w) continue;
    const opensAt = (w.opens_at ?? w.opensAt ?? "").trim();
    const closesAt = (w.closes_at ?? w.closesAt ?? "").trim();
    if (!opensAt || !closesAt) continue;
    const label = (w.label ?? "").trim();
    const formatted = `${opensAt} – ${closesAt}`;
    const dedupeKey = `${opensAt}|${closesAt}|${label.toLowerCase()}`;
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);
    normalized.push({ opensAt, closesAt, label, formatted });
  }

  let morning: string | undefined;
  let evening: string | undefined;

  if (normalized.length > 0) {
    const morningCandidate =
      normalized.find((w) => /morning|forenoon|dawn|am\b/i.test(w.label)) ??
      normalized.find((w) => {
        const h = parseStartHour(w.opensAt);
        return h !== null && h < 13;
      }) ??
      normalized[0];

    morning = morningCandidate.formatted;

    const remaining = normalized.filter(
      (w) => w !== morningCandidate && w.formatted !== morning,
    );
    const eveningCandidate =
      remaining.find((w) => /evening|afternoon|night|pm\b/i.test(w.label)) ??
      remaining.find((w) => {
        const h = parseStartHour(w.opensAt);
        return h !== null && h >= 13;
      }) ??
      remaining[0];

    if (eveningCandidate) {
      evening = eveningCandidate.formatted;
    }
  }

  if (!morning && data.visit?.morning) {
    morning = data.visit.morning;
  }
  if (!evening && data.visit?.evening) {
    evening = data.visit.evening;
  }

  return { morning, evening };
}
