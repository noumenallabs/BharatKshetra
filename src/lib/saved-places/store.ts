export const STORAGE_KEY_V2 = "bharatkshetra.saved-temple-ids.v2"; // gitleaks:allow
export const STORAGE_KEY_V1 = "bharatkshetra.saved-temple-ids.v1"; // gitleaks:allow
export const LEGACY_STORAGE_KEY = "dvara.saved-temple-ids.v1"; // gitleaks:allow
export const LEGACY_IDS_KEY = "dvara_saved_temples";
export const LEGACY_NOTES_KEY = "dvara_saved_notes";
export const CHANNEL_NAME = "bharatkshetra.saved";

export const DEFAULT_LIST_ID = "default";
export const DEFAULT_LIST_NAME = "My Pilgrimage";

export interface SavedTripList {
  id: string;
  name: string;
  templeIds: string[];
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

export function createDefaultList(
  templeIds: string[] = [],
  now = "",
): SavedTripList {
  return {
    id: DEFAULT_LIST_ID,
    name: DEFAULT_LIST_NAME,
    templeIds: dedupeIds(templeIds),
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
  const lists: SavedTripList[] = raw.lists.map((l) => ({
    id: normalizeId(l.id) || DEFAULT_LIST_ID,
    name: l.name.trim() || DEFAULT_LIST_NAME,
    templeIds: dedupeIds(
      l.templeIds.filter((x): x is string => typeof x === "string"),
    ),
    visited: sanitizeBooleanRecord(l.visited),
    createdAt: typeof l.createdAt === "string" ? l.createdAt : now,
    updatedAt: typeof l.updatedAt === "string" ? l.updatedAt : now,
  }));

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
    (l) => l.templeIds.includes(slug) || l.visited[slug] !== undefined,
  );
  const needsNoteNormalization = state.notes[slug] !== undefined;

  if (alreadyMapped && !needsListNormalization && !needsNoteNormalization) {
    return state;
  }

  const nextAliases = { ...state.aliases, [slug]: canonicalId };

  const nextLists = state.lists.map((list) => {
    let changed = false;
    const seen = new Set<string>();
    const nextIds: string[] = [];
    for (const rawId of list.templeIds) {
      const mapped = rawId === slug ? canonicalId : rawId;
      if (rawId === slug) changed = true;
      if (seen.has(mapped)) {
        changed = true;
        continue;
      }
      seen.add(mapped);
      nextIds.push(mapped);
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
      ? { ...list, templeIds: nextIds, visited: nextVisited, updatedAt: now }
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
    return {
      ...list,
      templeIds: [...list.templeIds, canonical],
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
    const nextIds = list.templeIds.filter((id) => !eq.has(id));
    if (nextIds.length === list.templeIds.length) return list;
    changed = true;
    const nextVisited = { ...list.visited };
    for (const candidate of eq) {
      delete nextVisited[candidate];
    }
    return {
      ...list,
      templeIds: nextIds,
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
    const nextIds = list.templeIds.filter((id) => !eq.has(id));
    if (nextIds.length === list.templeIds.length) return list;
    changed = true;
    const nextVisited = { ...list.visited };
    for (const candidate of eq) {
      delete nextVisited[candidate];
    }
    return {
      ...list,
      templeIds: nextIds,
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
    if (
      fromIndex < 0 ||
      fromIndex >= list.templeIds.length ||
      toIndex < 0 ||
      toIndex >= list.templeIds.length ||
      fromIndex === toIndex
    ) {
      return list;
    }
    changed = true;
    const updated = [...list.templeIds];
    const [moved] = updated.splice(fromIndex, 1);
    updated.splice(toIndex, 0, moved);
    return { ...list, templeIds: updated, updatedAt: now };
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
    if (list.templeIds.length === 0 && Object.keys(list.visited).length === 0) {
      return list;
    }
    changed = true;
    return { ...list, templeIds: [], visited: {}, updatedAt: now };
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

export function buildItineraryJson(params: {
  listName: string;
  temples: ExportableTemple[];
  isVisited: (templeId: string, aliasSlug?: string) => boolean;
  getNote: (templeId: string, aliasSlug?: string) => string;
  generatedAt?: string;
}) {
  const {
    listName,
    temples,
    isVisited,
    getNote,
    generatedAt = new Date().toISOString(),
  } = params;
  const estimatedDistanceKm = calculateRouteDistanceKm(temples);
  const waypoints = temples.map((t, idx) => ({
    stop: idx + 1,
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
  }));
  const visitedCount = waypoints.filter((w) => w.visited).length;

  return {
    title: listName || "Bharat Kshetra Sacred Pilgrimage Itinerary",
    listName: listName || DEFAULT_LIST_NAME,
    generatedAt,
    totalTemples: waypoints.length,
    visitedCount,
    estimatedDistanceKm,
    waypoints,
  };
}

export function buildItineraryMarkdown(params: {
  listName: string;
  temples: ExportableTemple[];
  isVisited: (templeId: string, aliasSlug?: string) => boolean;
  getNote: (templeId: string, aliasSlug?: string) => string;
  dateLabel?: string;
}): string {
  const { listName, temples, isVisited, getNote, dateLabel } = params;
  const title = listName || "Bharat Kshetra Sacred Pilgrimage Itinerary";
  const estimatedDistanceKm = calculateRouteDistanceKm(temples);
  const visitedCount = temples.filter((t) => isVisited(t.id, t.slug)).length;
  const formattedDate =
    dateLabel || new Date().toLocaleDateString("en-IN", { dateStyle: "full" });

  let md = `# ${title}\n\n`;
  md += `*Generated on ${formattedDate}*\n\n`;
  md += `**Total Sacred Stops**: ${temples.length} | **Visited**: ${visitedCount} of ${temples.length} | **Estimated Travel Distance**: ~${estimatedDistanceKm} km\n\n---\n\n`;

  temples.forEach((t, index) => {
    const visited = isVisited(t.id, t.slug);
    const note = getNote(t.id, t.slug);
    const teSuffix = t.nameTe ? ` (${t.nameTe})` : "";
    md += `### ${index + 1}. ${t.name}${teSuffix}\n`;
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

  md += `---\n*Documented with care by Bharat Kshetra: The Living Temple Atlas.*`;
  return md;
}
