export const STORAGE_KEY_V2 = "bharatkshetra.saved-temple-ids.v2"; // gitleaks:allow
export const STORAGE_KEY_V1 = "bharatkshetra.saved-temple-ids.v1"; // gitleaks:allow
export const LEGACY_STORAGE_KEY = "dvara.saved-temple-ids.v1"; // gitleaks:allow
export const LEGACY_IDS_KEY = "dvara_saved_temples";
export const LEGACY_NOTES_KEY = "dvara_saved_notes";
export const CHANNEL_NAME = "bharatkshetra.saved";

export const DEFAULT_LIST_ID = "default";
export const DEFAULT_LIST_NAME = "My Pilgrimage";

export interface SavedTripDay {
  id: string;
  title: string;
  templeIds: string[];
}

export interface SavedTripList {
  id: string;
  name: string;
  templeIds: string[];
  days?: SavedTripDay[];
  visited: Record<string, boolean>;
  createdAt: string;
  updatedAt: string;
}

export interface SavedPlacesStateV2 {
  v: 2;
  activeListId: string;
  lists: SavedTripList[];
  notes: Record<string, string>;
  /** Maps known aliases (e.g. slug -> canonical UUID) for reliable lookup and removal. */
  aliases: Record<string, string>;
  updatedAt: string;
}

export interface ExportableTemple {
  id: string;
  slug: string;
  name: string;
  nameTe?: string | null;
  deity: string;
  tradition?: string;
  century?: string;
  districtName: string;
  locality: string;
  coordinates?: { lat: number; lng: number } | null;
  timings?: string;
  dressCode?: string;
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export function normalizeId(raw: string): string {
  return typeof raw === "string" ? raw.trim() : "";
}

export function createDefaultDay(templeIds: string[] = []): SavedTripDay {
  return {
    id: "day-1",
    title: "Day 1",
    templeIds: dedupeIds(templeIds),
  };
}

function generateDayId(existingIds: Set<string>): string {
  let n = 1;
  while (existingIds.has(`day-${n}`)) {
    n += 1;
  }
  return `day-${n}`;
}

/**
 * Ensures day buckets are non-empty, have unique IDs, contain no duplicate temple IDs
 * across days, preserve any fallback IDs not yet assigned (defaulting into Day 1),
 * and produce a synchronized flattened `templeIds` array.
 */
export function syncListDaysAndIds(
  rawDays: ReadonlyArray<Partial<SavedTripDay>> | undefined,
  fallbackTempleIds: ReadonlyArray<string> = [],
): { days: SavedTripDay[]; templeIds: string[] } {
  const seenTemples = new Set<string>();
  const seenDayIds = new Set<string>();
  const days: SavedTripDay[] = [];

  if (Array.isArray(rawDays) && rawDays.length > 0) {
    for (let i = 0; i < rawDays.length; i++) {
      const rawDay = rawDays[i];
      if (!rawDay || typeof rawDay !== "object") continue;
      const rawId = typeof rawDay.id === "string" ? normalizeId(rawDay.id) : "";
      const id =
        rawId && !seenDayIds.has(rawId) ? rawId : generateDayId(seenDayIds);
      seenDayIds.add(id);

      const rawTitle =
        typeof rawDay.title === "string" ? rawDay.title.trim() : "";
      const title = rawTitle || `Day ${days.length + 1}`;

      const dayTempleIds: string[] = [];
      if (Array.isArray(rawDay.templeIds)) {
        for (const item of rawDay.templeIds) {
          if (typeof item !== "string") continue;
          const clean = normalizeId(item);
          if (!clean || seenTemples.has(clean)) continue;
          seenTemples.add(clean);
          dayTempleIds.push(clean);
        }
      }

      days.push({ id, title, templeIds: dayTempleIds });
    }
  }

  if (days.length === 0) {
    days.push(createDefaultDay([]));
  }

  // Ensure any fallback IDs (e.g. legacy flat templeIds) are placed into Day 1 without loss.
  for (const item of fallbackTempleIds) {
    if (typeof item !== "string") continue;
    const clean = normalizeId(item);
    if (!clean || seenTemples.has(clean)) continue;
    seenTemples.add(clean);
    days[0].templeIds.push(clean);
  }

  const templeIds = days.flatMap((d) => d.templeIds);
  return { days, templeIds };
}

export function getListDays(list: SavedTripList): SavedTripDay[] {
  return syncListDaysAndIds(list.days, list.templeIds).days;
}

export function createDefaultList(
  templeIds: string[] = [],
  now = "",
): SavedTripList {
  const deduped = dedupeIds(templeIds);
  return {
    id: DEFAULT_LIST_ID,
    name: DEFAULT_LIST_NAME,
    templeIds: deduped,
    days: [createDefaultDay(deduped)],
    visited: {},
    createdAt: now,
    updatedAt: now,
  };
}

export function createEmptyState(now = ""): SavedPlacesStateV2 {
  return {
    v: 2,
    activeListId: DEFAULT_LIST_ID,
    lists: [createDefaultList([], now)],
    notes: {},
    aliases: {},
    updatedAt: now,
  };
}

export function dedupeIds(ids: string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const raw of ids) {
    const id = normalizeId(raw);
    if (!id || seen.has(id)) continue;
    seen.add(id);
    result.push(id);
  }
  return result;
}

function sanitizeStringRecord(raw: unknown): Record<string, string> {
  const out: Record<string, string> = {};
  if (!raw || typeof raw !== "object") return out;
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    const key = normalizeId(k);
    if (key && typeof v === "string") {
      out[key] = v;
    }
  }
  return out;
}

function sanitizeBooleanRecord(raw: unknown): Record<string, boolean> {
  const out: Record<string, boolean> = {};
  if (!raw || typeof raw !== "object") return out;
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    const key = normalizeId(k);
    if (key && v === true) {
      out[key] = true;
    }
  }
  return out;
}

export function isValidV2State(v: unknown): v is SavedPlacesStateV2 {
  if (!v || typeof v !== "object") return false;
  const o = v as Record<string, unknown>;
  if (o.v !== 2) return false;
  if (typeof o.activeListId !== "string") return false;
  if (!Array.isArray(o.lists) || o.lists.length === 0) return false;
  if (!o.notes || typeof o.notes !== "object") return false;
  if (typeof o.updatedAt !== "string") return false;
  for (const item of o.lists) {
    if (!item || typeof item !== "object") return false;
    const l = item as Record<string, unknown>;
    if (
      typeof l.id !== "string" ||
      !l.id.trim() ||
      typeof l.name !== "string" ||
      !Array.isArray(l.templeIds)
    ) {
      return false;
    }
  }
  return true;
}

export function sanitizeV2State(
  raw: SavedPlacesStateV2,
  now = new Date().toISOString(),
): SavedPlacesStateV2 {
  const lists: SavedTripList[] = raw.lists.map((l) => {
    const flatIds = dedupeIds(
      l.templeIds.filter((x): x is string => typeof x === "string"),
    );
    const { days, templeIds } = syncListDaysAndIds(l.days, flatIds);
    return {
      id: normalizeId(l.id) || DEFAULT_LIST_ID,
      name: l.name.trim() || DEFAULT_LIST_NAME,
      templeIds,
      days,
      visited: sanitizeBooleanRecord(l.visited),
      createdAt: typeof l.createdAt === "string" ? l.createdAt : now,
      updatedAt: typeof l.updatedAt === "string" ? l.updatedAt : now,
    };
  });

  const uniqueLists: SavedTripList[] = [];
  const seenListIds = new Set<string>();
  for (const l of lists) {
    if (seenListIds.has(l.id)) continue;
    seenListIds.add(l.id);
    uniqueLists.push(l);
  }
  if (uniqueLists.length === 0) {
    uniqueLists.push(createDefaultList([], now));
  }

  const activeListId = uniqueLists.some((l) => l.id === raw.activeListId)
    ? raw.activeListId
    : uniqueLists[0].id;

  return {
    v: 2,
    activeListId,
    lists: uniqueLists,
    notes: sanitizeStringRecord(raw.notes),
    aliases: sanitizeStringRecord(raw.aliases),
    updatedAt: raw.updatedAt || now,
  };
}

function parseV1Payload(
  parsed: unknown,
): { ids: string[]; notes: Record<string, string>; updatedAt?: string } | null {
  if (!parsed) return null;
  if (Array.isArray(parsed)) {
    const ids = dedupeIds(
      parsed.filter((x): x is string => typeof x === "string"),
    );
    return { ids, notes: {} };
  }
  if (typeof parsed !== "object") return null;
  const o = parsed as Record<string, unknown>;
  if (Array.isArray(o.ids)) {
    const ids = dedupeIds(
      o.ids.filter((x): x is string => typeof x === "string"),
    );
    const notes = sanitizeStringRecord(o.notes);
    return {
      ids,
      notes,
      updatedAt: typeof o.updatedAt === "string" ? o.updatedAt : undefined,
    };
  }
  if (Array.isArray(o.templeIds)) {
    const ids = dedupeIds(
      o.templeIds.filter((x): x is string => typeof x === "string"),
    );
    const notes = sanitizeStringRecord(o.notes);
    return {
      ids,
      notes,
      updatedAt: typeof o.updatedAt === "string" ? o.updatedAt : undefined,
    };
  }
  return null;
}

/**
 * Loads v2 state from storage, automatically migrating v1 or legacy keys
 * into the default v2 list without data loss.
 */
export function loadAndMigrateState(
  storage: StorageLike | null | undefined,
  now = new Date().toISOString(),
): SavedPlacesStateV2 {
  if (!storage) return createEmptyState(now);

  try {
    const rawV2 = storage.getItem(STORAGE_KEY_V2);
    if (rawV2) {
      const parsed = JSON.parse(rawV2);
      if (isValidV2State(parsed)) {
        return sanitizeV2State(parsed, now);
      }
    }

    const rawV1 =
      storage.getItem(STORAGE_KEY_V1) || storage.getItem(LEGACY_STORAGE_KEY);
    if (rawV1) {
      const parsed = JSON.parse(rawV1);
      if (isValidV2State(parsed)) {
        const sanitized = sanitizeV2State(parsed, now);
        try {
          storage.setItem(STORAGE_KEY_V2, JSON.stringify(sanitized));
        } catch {}
        return sanitized;
      }
      const v1 = parseV1Payload(parsed);
      if (v1) {
        const migrated: SavedPlacesStateV2 = {
          v: 2,
          activeListId: DEFAULT_LIST_ID,
          lists: [createDefaultList(v1.ids, v1.updatedAt || now)],
          notes: v1.notes,
          aliases: {},
          updatedAt: v1.updatedAt || now,
        };
        try {
          storage.setItem(STORAGE_KEY_V2, JSON.stringify(migrated));
        } catch {}
        return migrated;
      }
    }

    // Legacy dvara_saved_temples / dvara_saved_notes one-shot migration
    const legacyIdsRaw = storage.getItem(LEGACY_IDS_KEY);
    const legacyNotesRaw = storage.getItem(LEGACY_NOTES_KEY);
    let legacyIds: string[] = [];
    let legacyNotes: Record<string, string> = {};
    let hasLegacy = false;

    if (legacyIdsRaw) {
      try {
        const arr = JSON.parse(legacyIdsRaw);
        if (Array.isArray(arr)) {
          legacyIds = dedupeIds(
            arr.filter((x): x is string => typeof x === "string"),
          );
          hasLegacy = true;
        }
      } catch {}
    }
    if (legacyNotesRaw) {
      try {
        const parsedNotes = JSON.parse(legacyNotesRaw);
        legacyNotes = sanitizeStringRecord(parsedNotes);
        if (Object.keys(legacyNotes).length > 0) hasLegacy = true;
      } catch {}
    }

    if (hasLegacy) {
      const migrated: SavedPlacesStateV2 = {
        v: 2,
        activeListId: DEFAULT_LIST_ID,
        lists: [createDefaultList(legacyIds, now)],
        notes: legacyNotes,
        aliases: {},
        updatedAt: now,
      };
      try {
        storage.setItem(STORAGE_KEY_V2, JSON.stringify(migrated));
      } catch {}
      return migrated;
    }
  } catch {}

  return createEmptyState(now);
}

/**
 * Resolves an identifier to its canonical ID using the alias map (if known).
 */
export function resolveCanonicalId(
  id: string,
  aliases: Record<string, string>,
): string {
  const clean = normalizeId(id);
  if (!clean) return "";
  return aliases[clean] || clean;
}

/**
 * Returns the set of all known equivalent identifiers (canonical ID + any aliases pointing to it).
 */
export function getEquivalentIds(
  id: string,
  aliases: Record<string, string>,
): Set<string> {
  const clean = normalizeId(id);
  const eq = new Set<string>();
  if (!clean) return eq;
  const canonical = aliases[clean] || clean;
  eq.add(clean);
  eq.add(canonical);
  for (const [alias, target] of Object.entries(aliases)) {
    if (target === canonical || alias === clean) {
      eq.add(alias);
      eq.add(target);
    }
  }
  return eq;
}

export function getActiveList(state: SavedPlacesStateV2): SavedTripList {
  return state.lists.find((l) => l.id === state.activeListId) || state.lists[0];
}

export function getAllSavedTempleIds(state: SavedPlacesStateV2): string[] {
  const seen = new Set<string>();
  const all: string[] = [];
  for (const list of state.lists) {
    for (const rawId of list.templeIds) {
      const canonical = resolveCanonicalId(rawId, state.aliases);
      if (!canonical || seen.has(canonical)) continue;
      seen.add(canonical);
      all.push(rawId);
    }
  }
  return all;
}

export function isTempleSavedInList(
  state: SavedPlacesStateV2,
  templeId: string,
  listId?: string,
): boolean {
  const eq = getEquivalentIds(templeId, state.aliases);
  if (eq.size === 0) return false;
  const targetList = listId
    ? state.lists.find((l) => l.id === listId)
    : getActiveList(state);
  if (!targetList) return false;
  return targetList.templeIds.some((id) => eq.has(id));
}

export function isTempleVisitedInList(
  state: SavedPlacesStateV2,
  templeId: string,
  listId?: string,
): boolean {
  const eq = getEquivalentIds(templeId, state.aliases);
  if (eq.size === 0) return false;
  const targetList = listId
    ? state.lists.find((l) => l.id === listId)
    : getActiveList(state);
  if (!targetList) return false;
  for (const candidate of eq) {
    if (targetList.visited[candidate] === true) return true;
  }
  return false;
}

export function getTempleNote(
  state: SavedPlacesStateV2,
  templeId: string,
  aliasSlug?: string,
): string {
  const eq = getEquivalentIds(templeId, state.aliases);
  if (aliasSlug) {
    for (const id of getEquivalentIds(aliasSlug, state.aliases)) {
      eq.add(id);
    }
  }
  for (const candidate of eq) {
    if (
      typeof state.notes[candidate] === "string" &&
      state.notes[candidate].length > 0
    ) {
      return state.notes[candidate];
    }
  }
  return "";
}

/**
 * Registers a temple's canonical ID (UUID) and slug alias, normalizing any existing
 * slug entries across all lists, visited maps, and notes to the canonical ID.
 */
export function registerTempleIdentityInState(
  state: SavedPlacesStateV2,
  canonicalIdRaw: string,
  slugRaw: string,
  now = new Date().toISOString(),
): SavedPlacesStateV2 {
  const canonicalId = normalizeId(canonicalIdRaw);
  const slug = normalizeId(slugRaw);
  if (!canonicalId || !slug || canonicalId === slug) return state;

  const alreadyMapped = state.aliases[slug] === canonicalId;
  const needsListNormalization = state.lists.some(
    (l) =>
      l.templeIds.includes(slug) ||
      l.visited[slug] !== undefined ||
      (Array.isArray(l.days) && l.days.some((d) => d.templeIds.includes(slug))),
  );
  const needsNoteNormalization = state.notes[slug] !== undefined;

  if (alreadyMapped && !needsListNormalization && !needsNoteNormalization) {
    return state;
  }

  const nextAliases = { ...state.aliases, [slug]: canonicalId };

  const nextLists = state.lists.map((list) => {
    let changed = false;
    const currentDays = getListDays(list);
    const seen = new Set<string>();
    const mappedDays: SavedTripDay[] = currentDays.map((day) => {
      const nextDayIds: string[] = [];
      for (const rawId of day.templeIds) {
        const mapped = rawId === slug ? canonicalId : rawId;
        if (rawId === slug) changed = true;
        if (seen.has(mapped)) {
          changed = true;
          continue;
        }
        seen.add(mapped);
        nextDayIds.push(mapped);
      }
      return { ...day, templeIds: nextDayIds };
    });

    const nextIds = mappedDays.flatMap((d) => d.templeIds);
    if (
      nextIds.length !== list.templeIds.length ||
      nextIds.some((id, idx) => id !== list.templeIds[idx])
    ) {
      changed = true;
    }

    let nextVisited = list.visited;
    if (list.visited[slug] !== undefined) {
      changed = true;
      nextVisited = { ...list.visited };
      if (nextVisited[slug]) {
        nextVisited[canonicalId] = true;
      }
      delete nextVisited[slug];
    }

    return changed
      ? {
          ...list,
          templeIds: nextIds,
          days: mappedDays,
          visited: nextVisited,
          updatedAt: now,
        }
      : list;
  });

  let nextNotes = state.notes;
  if (state.notes[slug] !== undefined) {
    nextNotes = { ...state.notes };
    if (!nextNotes[canonicalId] && nextNotes[slug]) {
      nextNotes[canonicalId] = nextNotes[slug];
    }
    delete nextNotes[slug];
  }

  return {
    ...state,
    lists: nextLists,
    notes: nextNotes,
    aliases: nextAliases,
    updatedAt: now,
  };
}

export function addSaveInState(
  state: SavedPlacesStateV2,
  templeIdRaw: string,
  listId?: string,
  now = new Date().toISOString(),
  dayId?: string,
): SavedPlacesStateV2 {
  const canonical = resolveCanonicalId(templeIdRaw, state.aliases);
  if (!canonical) return state;
  const targetId = listId || state.activeListId;
  const eq = getEquivalentIds(canonical, state.aliases);

  let changed = false;
  const nextLists = state.lists.map((list) => {
    if (list.id !== targetId) return list;
    if (list.templeIds.some((id) => eq.has(id))) return list;
    changed = true;
    const currentDays = getListDays(list);
    const targetDayIndex = dayId
      ? currentDays.findIndex((d) => d.id === dayId)
      : currentDays.length - 1;
    const idx = targetDayIndex >= 0 ? targetDayIndex : currentDays.length - 1;
    const nextDays = currentDays.map((d, i) =>
      i === idx ? { ...d, templeIds: [...d.templeIds, canonical] } : d,
    );
    const { days, templeIds } = syncListDaysAndIds(nextDays);
    return {
      ...list,
      templeIds,
      days,
      updatedAt: now,
    };
  });

  return changed ? { ...state, lists: nextLists, updatedAt: now } : state;
}

export function removeSaveInState(
  state: SavedPlacesStateV2,
  templeIdRaw: string,
  listId?: string,
  now = new Date().toISOString(),
): SavedPlacesStateV2 {
  const eq = getEquivalentIds(templeIdRaw, state.aliases);
  if (eq.size === 0) return state;
  const targetId = listId || state.activeListId;

  let changed = false;
  const nextLists = state.lists.map((list) => {
    if (list.id !== targetId) return list;
    const currentDays = getListDays(list);
    const nextDays = currentDays.map((d) => ({
      ...d,
      templeIds: d.templeIds.filter((id) => !eq.has(id)),
    }));
    const nextIds = nextDays.flatMap((d) => d.templeIds);
    if (nextIds.length === list.templeIds.length) return list;
    changed = true;
    const nextVisited = { ...list.visited };
    for (const candidate of eq) {
      delete nextVisited[candidate];
    }
    return {
      ...list,
      templeIds: nextIds,
      days: nextDays,
      visited: nextVisited,
      updatedAt: now,
    };
  });

  return changed ? { ...state, lists: nextLists, updatedAt: now } : state;
}

export function removeSaveFromAllListsInState(
  state: SavedPlacesStateV2,
  templeIdRaw: string,
  now = new Date().toISOString(),
): SavedPlacesStateV2 {
  const eq = getEquivalentIds(templeIdRaw, state.aliases);
  if (eq.size === 0) return state;

  let changed = false;
  const nextLists = state.lists.map((list) => {
    const currentDays = getListDays(list);
    const nextDays = currentDays.map((d) => ({
      ...d,
      templeIds: d.templeIds.filter((id) => !eq.has(id)),
    }));
    const nextIds = nextDays.flatMap((d) => d.templeIds);
    if (nextIds.length === list.templeIds.length) return list;
    changed = true;
    const nextVisited = { ...list.visited };
    for (const candidate of eq) {
      delete nextVisited[candidate];
    }
    return {
      ...list,
      templeIds: nextIds,
      days: nextDays,
      visited: nextVisited,
      updatedAt: now,
    };
  });

  return changed ? { ...state, lists: nextLists, updatedAt: now } : state;
}

export function toggleSaveInState(
  state: SavedPlacesStateV2,
  templeIdRaw: string,
  listId?: string,
  now = new Date().toISOString(),
): SavedPlacesStateV2 {
  if (isTempleSavedInList(state, templeIdRaw, listId)) {
    return removeSaveInState(state, templeIdRaw, listId, now);
  }
  return addSaveInState(state, templeIdRaw, listId, now);
}

export function reorderSavedInState(
  state: SavedPlacesStateV2,
  fromIndex: number,
  toIndex: number,
  listId?: string,
  now = new Date().toISOString(),
): SavedPlacesStateV2 {
  const targetId = listId || state.activeListId;
  let changed = false;
  const nextLists = state.lists.map((list) => {
    if (list.id !== targetId) return list;
    const currentDays = getListDays(list);
    const flat = currentDays.flatMap((d) => d.templeIds);
    if (
      fromIndex < 0 ||
      fromIndex >= flat.length ||
      toIndex < 0 ||
      toIndex >= flat.length ||
      fromIndex === toIndex
    ) {
      return list;
    }
    changed = true;
    const updated = [...flat];
    const [moved] = updated.splice(fromIndex, 1);
    updated.splice(toIndex, 0, moved);

    // Re-distribute flattened order back into day buckets preserving each day's stop count.
    let offset = 0;
    const nextDays = currentDays.map((day) => {
      const slice = updated.slice(offset, offset + day.templeIds.length);
      offset += day.templeIds.length;
      return { ...day, templeIds: slice };
    });

    return {
      ...list,
      templeIds: updated,
      days: nextDays,
      updatedAt: now,
    };
  });

  return changed ? { ...state, lists: nextLists, updatedAt: now } : state;
}

export function clearActiveListInState(
  state: SavedPlacesStateV2,
  listId?: string,
  now = new Date().toISOString(),
): SavedPlacesStateV2 {
  const targetId = listId || state.activeListId;
  let changed = false;
  const nextLists = state.lists.map((list) => {
    if (list.id !== targetId) return list;
    const currentDays = getListDays(list);
    if (
      list.templeIds.length === 0 &&
      Object.keys(list.visited).length === 0 &&
      currentDays.length <= 1
    ) {
      return list;
    }
    changed = true;
    return {
      ...list,
      templeIds: [],
      days: [createDefaultDay([])],
      visited: {},
      updatedAt: now,
    };
  });

  return changed ? { ...state, lists: nextLists, updatedAt: now } : state;
}

export function addDayInState(
  state: SavedPlacesStateV2,
  titleRaw?: string,
  listId?: string,
  now = new Date().toISOString(),
): SavedPlacesStateV2 {
  const targetId = listId || state.activeListId;
  let changed = false;
  const nextLists = state.lists.map((list) => {
    if (list.id !== targetId) return list;
    changed = true;
    const currentDays = getListDays(list);
    const existingIds = new Set(currentDays.map((d) => d.id));
    const id = generateDayId(existingIds);
    const trimmed = typeof titleRaw === "string" ? titleRaw.trim() : "";
    const title = trimmed || `Day ${currentDays.length + 1}`;
    const nextDays = [...currentDays, { id, title, templeIds: [] }];
    return {
      ...list,
      days: nextDays,
      templeIds: nextDays.flatMap((d) => d.templeIds),
      updatedAt: now,
    };
  });
  return changed ? { ...state, lists: nextLists, updatedAt: now } : state;
}

export function renameDayInState(
  state: SavedPlacesStateV2,
  dayId: string,
  newTitleRaw: string,
  listId?: string,
  now = new Date().toISOString(),
): SavedPlacesStateV2 {
  const newTitle = newTitleRaw.trim();
  if (!newTitle) return state;
  const targetId = listId || state.activeListId;
  let changed = false;
  const nextLists = state.lists.map((list) => {
    if (list.id !== targetId) return list;
    const currentDays = getListDays(list);
    const nextDays = currentDays.map((day) => {
      if (day.id !== dayId || day.title === newTitle) return day;
      changed = true;
      return { ...day, title: newTitle };
    });
    if (!changed) return list;
    return { ...list, days: nextDays, updatedAt: now };
  });
  return changed ? { ...state, lists: nextLists, updatedAt: now } : state;
}

/** Removes an empty day bucket when at least one other day remains. */
export function removeDayInState(
  state: SavedPlacesStateV2,
  dayId: string,
  listId?: string,
  now = new Date().toISOString(),
): SavedPlacesStateV2 {
  const targetId = listId || state.activeListId;
  let changed = false;
  const nextLists = state.lists.map((list) => {
    if (list.id !== targetId) return list;
    const currentDays = getListDays(list);
    if (currentDays.length <= 1) return list;
    const targetDay = currentDays.find((d) => d.id === dayId);
    if (!targetDay || targetDay.templeIds.length > 0) return list;
    changed = true;
    const nextDays = currentDays.filter((d) => d.id !== dayId);
    return {
      ...list,
      days: nextDays,
      templeIds: nextDays.flatMap((d) => d.templeIds),
      updatedAt: now,
    };
  });
  return changed ? { ...state, lists: nextLists, updatedAt: now } : state;
}

export function moveStopToDayInState(
  state: SavedPlacesStateV2,
  templeIdRaw: string,
  targetDayId: string,
  targetIndex?: number,
  listId?: string,
  now = new Date().toISOString(),
): SavedPlacesStateV2 {
  const eq = getEquivalentIds(templeIdRaw, state.aliases);
  if (eq.size === 0) return state;
  const targetListId = listId || state.activeListId;
  let changed = false;

  const nextLists = state.lists.map((list) => {
    if (list.id !== targetListId) return list;
    const currentDays = getListDays(list);
    const destDayIdx = currentDays.findIndex((d) => d.id === targetDayId);
    if (destDayIdx === -1) return list;

    let srcDayIdx = -1;
    let srcStopIdx = -1;
    let matchedId = "";
    for (let dIdx = 0; dIdx < currentDays.length; dIdx++) {
      const idx = currentDays[dIdx].templeIds.findIndex((id) => eq.has(id));
      if (idx !== -1) {
        srcDayIdx = dIdx;
        srcStopIdx = idx;
        matchedId = currentDays[dIdx].templeIds[idx];
        break;
      }
    }
    if (srcDayIdx === -1 || !matchedId) return list;

    const nextDays = currentDays.map((d) => ({
      ...d,
      templeIds: [...d.templeIds],
    }));

    nextDays[srcDayIdx].templeIds.splice(srcStopIdx, 1);
    const destStops = nextDays[destDayIdx].templeIds;
    const insertAt =
      typeof targetIndex === "number" && Number.isFinite(targetIndex)
        ? Math.max(0, Math.min(Math.trunc(targetIndex), destStops.length))
        : destStops.length;

    if (srcDayIdx === destDayIdx && insertAt === srcStopIdx) {
      return list;
    }

    destStops.splice(insertAt, 0, matchedId);
    changed = true;
    return {
      ...list,
      days: nextDays,
      templeIds: nextDays.flatMap((d) => d.templeIds),
      updatedAt: now,
    };
  });

  return changed ? { ...state, lists: nextLists, updatedAt: now } : state;
}

export function reorderStopInDaysInState(
  state: SavedPlacesStateV2,
  sourceDayId: string,
  fromIndex: number,
  targetDayId: string,
  toIndex: number,
  listId?: string,
  now = new Date().toISOString(),
): SavedPlacesStateV2 {
  const targetListId = listId || state.activeListId;
  let changed = false;

  const nextLists = state.lists.map((list) => {
    if (list.id !== targetListId) return list;
    const currentDays = getListDays(list);
    const srcDayIdx = currentDays.findIndex((d) => d.id === sourceDayId);
    const destDayIdx = currentDays.findIndex((d) => d.id === targetDayId);
    if (srcDayIdx === -1 || destDayIdx === -1) return list;

    const srcStops = currentDays[srcDayIdx].templeIds;
    if (fromIndex < 0 || fromIndex >= srcStops.length) return list;
    if (srcDayIdx === destDayIdx && fromIndex === toIndex) return list;

    const nextDays = currentDays.map((d) => ({
      ...d,
      templeIds: [...d.templeIds],
    }));
    const [moved] = nextDays[srcDayIdx].templeIds.splice(fromIndex, 1);
    const destStops = nextDays[destDayIdx].templeIds;
    const clampedTo = Math.max(
      0,
      Math.min(Math.trunc(toIndex), destStops.length),
    );
    if (srcDayIdx === destDayIdx && clampedTo === fromIndex) return list;

    destStops.splice(clampedTo, 0, moved);
    changed = true;
    return {
      ...list,
      days: nextDays,
      templeIds: nextDays.flatMap((d) => d.templeIds),
      updatedAt: now,
    };
  });

  return changed ? { ...state, lists: nextLists, updatedAt: now } : state;
}

export function setCustomNoteInState(
  state: SavedPlacesStateV2,
  templeIdRaw: string,
  note: string,
  now = new Date().toISOString(),
): SavedPlacesStateV2 {
  const canonical = resolveCanonicalId(templeIdRaw, state.aliases);
  if (!canonical) return state;
  const eq = getEquivalentIds(canonical, state.aliases);
  const nextNotes = { ...state.notes };
  for (const candidate of eq) {
    if (candidate !== canonical) delete nextNotes[candidate];
  }
  if (note.length === 0) {
    delete nextNotes[canonical];
  } else {
    nextNotes[canonical] = note;
  }
  return { ...state, notes: nextNotes, updatedAt: now };
}

export function setVisitedInState(
  state: SavedPlacesStateV2,
  templeIdRaw: string,
  visited: boolean,
  listId?: string,
  now = new Date().toISOString(),
): SavedPlacesStateV2 {
  const canonical = resolveCanonicalId(templeIdRaw, state.aliases);
  if (!canonical) return state;
  const eq = getEquivalentIds(canonical, state.aliases);
  const targetId = listId || state.activeListId;

  let changed = false;
  const nextLists = state.lists.map((list) => {
    if (list.id !== targetId) return list;
    const nextVisited = { ...list.visited };
    for (const candidate of eq) {
      delete nextVisited[candidate];
    }
    if (visited) {
      nextVisited[canonical] = true;
    }
    const prevVal = Array.from(eq).some((id) => list.visited[id] === true);
    if (prevVal === visited) return list;
    changed = true;
    return { ...list, visited: nextVisited, updatedAt: now };
  });

  return changed ? { ...state, lists: nextLists, updatedAt: now } : state;
}

export function toggleVisitedInState(
  state: SavedPlacesStateV2,
  templeIdRaw: string,
  listId?: string,
  now = new Date().toISOString(),
): SavedPlacesStateV2 {
  const current = isTempleVisitedInList(state, templeIdRaw, listId);
  return setVisitedInState(state, templeIdRaw, !current, listId, now);
}

export function setActiveListInState(
  state: SavedPlacesStateV2,
  listId: string,
): SavedPlacesStateV2 {
  if (state.activeListId === listId) return state;
  if (!state.lists.some((l) => l.id === listId)) return state;
  return { ...state, activeListId: listId };
}

function generateListId(name: string, existingIds: Set<string>): string {
  const slug =
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 32) || "trip";
  let candidate = `list-${slug}`;
  let suffix = 2;
  while (existingIds.has(candidate)) {
    candidate = `list-${slug}-${suffix++}`;
  }
  return candidate;
}

export function createListInState(
  state: SavedPlacesStateV2,
  nameRaw: string,
  now = new Date().toISOString(),
): { state: SavedPlacesStateV2; created: SavedTripList | null } {
  const name = nameRaw.trim();
  if (!name) return { state, created: null };
  const existingIds = new Set(state.lists.map((l) => l.id));
  const created: SavedTripList = {
    id: generateListId(name, existingIds),
    name,
    templeIds: [],
    days: [createDefaultDay([])],
    visited: {},
    createdAt: now,
    updatedAt: now,
  };
  return {
    state: {
      ...state,
      activeListId: created.id,
      lists: [...state.lists, created],
      updatedAt: now,
    },
    created,
  };
}

export function renameListInState(
  state: SavedPlacesStateV2,
  listId: string,
  newNameRaw: string,
  now = new Date().toISOString(),
): SavedPlacesStateV2 {
  const newName = newNameRaw.trim();
  if (!newName) return state;
  let changed = false;
  const nextLists = state.lists.map((list) => {
    if (list.id !== listId || list.name === newName) return list;
    changed = true;
    return { ...list, name: newName, updatedAt: now };
  });
  return changed ? { ...state, lists: nextLists, updatedAt: now } : state;
}

export function deleteListInState(
  state: SavedPlacesStateV2,
  listId: string,
  now = new Date().toISOString(),
): SavedPlacesStateV2 {
  if (state.lists.length <= 1) return state;
  const nextLists = state.lists.filter((l) => l.id !== listId);
  if (nextLists.length === state.lists.length) return state;
  const nextActiveId =
    state.activeListId === listId ? nextLists[0].id : state.activeListId;
  return {
    ...state,
    activeListId: nextActiveId,
    lists: nextLists,
    updatedAt: now,
  };
}

export function moveTempleToListInState(
  state: SavedPlacesStateV2,
  templeIdRaw: string,
  targetListId: string,
  sourceListId?: string,
  now = new Date().toISOString(),
): SavedPlacesStateV2 {
  const fromId = sourceListId || state.activeListId;
  if (fromId === targetListId) return state;
  if (!state.lists.some((l) => l.id === targetListId)) return state;
  const wasVisited = isTempleVisitedInList(state, templeIdRaw, fromId);
  let next = addSaveInState(state, templeIdRaw, targetListId, now);
  if (wasVisited) {
    next = setVisitedInState(next, templeIdRaw, true, targetListId, now);
  }
  next = removeSaveInState(next, templeIdRaw, fromId, now);
  return next;
}

/** Haversine great-circle distance in km. */
export function haversineDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

/** Computes total sequential road-estimated distance (1.25x geodesic) across stops with coordinates. */
export function calculateRouteDistanceKm(
  temples: Array<{ coordinates?: { lat: number; lng: number } | null }>,
): number {
  const withCoords = temples.filter(
    (t): t is { coordinates: { lat: number; lng: number } } =>
      Boolean(
        t.coordinates &&
        typeof t.coordinates.lat === "number" &&
        typeof t.coordinates.lng === "number",
      ),
  );
  if (withCoords.length < 2) return 0;
  let total = 0;
  for (let i = 0; i < withCoords.length - 1; i++) {
    const p1 = withCoords[i].coordinates;
    const p2 = withCoords[i + 1].coordinates;
    total += Math.round(
      haversineDistanceKm(p1.lat, p1.lng, p2.lat, p2.lng) * 1.25,
    );
  }
  return total;
}

interface ResolvedExportDay {
  id: string;
  dayNumber: number;
  title: string;
  temples: ExportableTemple[];
}

function resolveExportDays(
  temples: ExportableTemple[],
  days?: ReadonlyArray<SavedTripDay>,
): ResolvedExportDay[] {
  if (!days || days.length === 0) {
    return [
      {
        id: "day-1",
        dayNumber: 1,
        title: "Day 1",
        temples,
      },
    ];
  }

  const byKey = new Map<string, ExportableTemple>();
  for (const t of temples) {
    if (t.id) byKey.set(t.id, t);
    if (t.slug) byKey.set(t.slug, t);
  }

  const assigned = new Set<string>();
  const resolved: ResolvedExportDay[] = days.map((day, idx) => {
    const dayTemples: ExportableTemple[] = [];
    for (const id of day.templeIds) {
      const match = byKey.get(id);
      const dedupeKey = match?.id || match?.slug;
      if (match && dedupeKey && !assigned.has(dedupeKey)) {
        assigned.add(dedupeKey);
        dayTemples.push(match);
      }
    }
    return {
      id: day.id || `day-${idx + 1}`,
      dayNumber: idx + 1,
      title: day.title?.trim() || `Day ${idx + 1}`,
      temples: dayTemples,
    };
  });

  // Ensure any temples not matched to a day are still included in Day 1.
  for (const t of temples) {
    const dedupeKey = t.id || t.slug;
    if (dedupeKey && !assigned.has(dedupeKey)) {
      assigned.add(dedupeKey);
      resolved[0].temples.push(t);
    }
  }

  return resolved;
}

export function buildItineraryJson(params: {
  listName: string;
  temples: ExportableTemple[];
  days?: ReadonlyArray<SavedTripDay>;
  isVisited: (templeId: string, aliasSlug?: string) => boolean;
  getNote: (templeId: string, aliasSlug?: string) => string;
  generatedAt?: string;
}) {
  const {
    listName,
    temples,
    days,
    isVisited,
    getNote,
    generatedAt = new Date().toISOString(),
  } = params;
  const resolvedDays = resolveExportDays(temples, days);
  const orderedTemples = resolvedDays.flatMap((d) => d.temples);
  const estimatedDistanceKm = calculateRouteDistanceKm(orderedTemples);

  const waypoints: Array<{
    stop: number;
    dayId: string;
    dayTitle: string;
    id: string;
    slug: string;
    name: string;
    nameTe: string;
    deity: string;
    district: string;
    locality: string;
    coordinates: { lat: number; lng: number } | null;
    timings: string;
    dressCode: string;
    visited: boolean;
    notes: string;
  }> = [];

  let globalStop = 0;
  const exportedDays = resolvedDays.map((day) => {
    const dayStops = day.temples.map((t, dayIdx) => {
      globalStop += 1;
      const wp = {
        stop: globalStop,
        dayStop: dayIdx + 1,
        dayId: day.id,
        dayTitle: day.title,
        id: t.id,
        slug: t.slug,
        name: t.name,
        nameTe: t.nameTe || "",
        deity: t.deity,
        district: t.districtName,
        locality: t.locality,
        coordinates: t.coordinates || null,
        timings: t.timings || "6:00 AM - 8:30 PM",
        dressCode: t.dressCode || "Traditional attire recommended",
        visited: isVisited(t.id, t.slug),
        notes: getNote(t.id, t.slug),
      };
      waypoints.push({
        stop: wp.stop,
        dayId: wp.dayId,
        dayTitle: wp.dayTitle,
        id: wp.id,
        slug: wp.slug,
        name: wp.name,
        nameTe: wp.nameTe,
        deity: wp.deity,
        district: wp.district,
        locality: wp.locality,
        coordinates: wp.coordinates,
        timings: wp.timings,
        dressCode: wp.dressCode,
        visited: wp.visited,
        notes: wp.notes,
      });
      return wp;
    });

    return {
      id: day.id,
      dayNumber: day.dayNumber,
      title: day.title,
      stopCount: dayStops.length,
      visitedCount: dayStops.filter((s) => s.visited).length,
      estimatedDistanceKm: calculateRouteDistanceKm(day.temples),
      stops: dayStops,
    };
  });

  const visitedCount = waypoints.filter((w) => w.visited).length;

  return {
    title: listName || "Bharat Kshetra Sacred Pilgrimage Itinerary",
    listName: listName || DEFAULT_LIST_NAME,
    generatedAt,
    totalTemples: waypoints.length,
    visitedCount,
    dayCount: exportedDays.length,
    estimatedDistanceKm,
    days: exportedDays,
    waypoints,
  };
}

export function buildItineraryMarkdown(params: {
  listName: string;
  temples: ExportableTemple[];
  days?: ReadonlyArray<SavedTripDay>;
  isVisited: (templeId: string, aliasSlug?: string) => boolean;
  getNote: (templeId: string, aliasSlug?: string) => string;
  dateLabel?: string;
}): string {
  const { listName, temples, days, isVisited, getNote, dateLabel } = params;
  const title = listName || "Bharat Kshetra Sacred Pilgrimage Itinerary";
  const resolvedDays = resolveExportDays(temples, days);
  const orderedTemples = resolvedDays.flatMap((d) => d.temples);
  const estimatedDistanceKm = calculateRouteDistanceKm(orderedTemples);
  const visitedCount = orderedTemples.filter((t) =>
    isVisited(t.id, t.slug),
  ).length;
  const formattedDate =
    dateLabel || new Date().toLocaleDateString("en-IN", { dateStyle: "full" });

  let md = `# ${title}\n\n`;
  md += `*Generated on ${formattedDate}*\n\n`;
  md += `**Total Sacred Stops**: ${orderedTemples.length} | **Visited**: ${visitedCount} of ${orderedTemples.length} | **Days**: ${resolvedDays.length} | **Estimated Travel Distance**: ~${estimatedDistanceKm} km\n\n---\n\n`;

  let globalIndex = 0;
  resolvedDays.forEach((day) => {
    const dayDist = calculateRouteDistanceKm(day.temples);
    const stopLabel = day.temples.length === 1 ? "Stop" : "Stops";
    md += `## ${day.title} (${day.temples.length} ${stopLabel} · ~${dayDist} km)\n\n`;

    if (day.temples.length === 0) {
      md += `*No shrines assigned to this day yet.*\n\n`;
      return;
    }

    day.temples.forEach((t) => {
      globalIndex += 1;
      const visited = isVisited(t.id, t.slug);
      const note = getNote(t.id, t.slug);
      const teSuffix = t.nameTe ? ` (${t.nameTe})` : "";
      md += `### ${globalIndex}. ${t.name}${teSuffix}\n`;
      md += `- **Status**: ${visited ? "[x] Visited" : "[ ] Want to Visit"}\n`;
      md += `- **Primary Deity**: ${t.deity}\n`;
      md += `- **Location**: ${t.locality}, ${t.districtName} District\n`;
      if (t.tradition || t.century) {
        md += `- **Tradition & Era**: ${[t.tradition, t.century].filter(Boolean).join(" · ")}\n`;
      }
      if (t.timings) {
        md += `- **Visiting Hours**: ${t.timings}\n`;
      }
      if (t.dressCode) {
        md += `- **Dress Code**: ${t.dressCode}\n`;
      }
      if (note) {
        md += `- **Pilgrim Notes**: ${note}\n`;
      }
      md += `\n`;
    });
  });

  md += `---\n*Documented with care by Bharat Kshetra: The Living Temple Atlas.*`;
  return md;
}
