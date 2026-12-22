/**
 * Client-side recent search history helper backed by localStorage (`bk_recent_searches`).
 * Stores up to 6 deduplicated recent queries and visited items, degrading safely when
 * storage is blocked, full, or contains malformed JSON.
 */

export const RECENT_SEARCHES_STORAGE_NAME = "bk_recent_searches";
export const MAX_RECENT_SEARCHES = 6;
export const RECENT_SEARCHES_EVENT = "bk:recent-searches-updated";

export type RecentSearchKind =
  "query" | "temple" | "district" | "circuit" | "state";

export interface RecentSearchItem {
  id: string;
  label: string;
  labelTe?: string | null;
  subtitle?: string;
  kind: RecentSearchKind;
  query?: string;
  href?: string;
  timestamp: number;
}

export interface SaveRecentSearchInput {
  id?: string;
  label: string;
  labelTe?: string | null;
  subtitle?: string;
  kind: RecentSearchKind;
  query?: string;
  href?: string;
}

const VALID_KINDS = new Set<string>([
  "query",
  "temple",
  "district",
  "circuit",
  "state",
]);

function resolveStorage(explicit?: Storage | null): Storage | null {
  if (explicit !== undefined) return explicit;
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function notifyUpdated(): void {
  if (typeof window === "undefined") return;
  try {
    window.dispatchEvent(new Event(RECENT_SEARCHES_EVENT));
  } catch {
    // Ignore dispatch errors in non-browser environments.
  }
}

function isValidItem(raw: unknown): raw is RecentSearchItem {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    return false;
  }
  const obj = raw as Record<string, unknown>;
  if (
    typeof obj.id !== "string" ||
    obj.id.trim().length === 0 ||
    typeof obj.label !== "string" ||
    obj.label.trim().length === 0 ||
    typeof obj.kind !== "string" ||
    !VALID_KINDS.has(obj.kind) ||
    typeof obj.timestamp !== "number" ||
    !Number.isFinite(obj.timestamp)
  ) {
    return false;
  }
  if (
    obj.kind === "query" &&
    (typeof obj.query !== "string" || obj.query.trim().length === 0)
  ) {
    return false;
  }
  if (
    obj.kind !== "query" &&
    (typeof obj.href !== "string" || obj.href.trim().length === 0)
  ) {
    return false;
  }
  return true;
}

function persistItems(
  items: RecentSearchItem[],
  storage?: Storage | null,
): void {
  const store = resolveStorage(storage);
  if (!store) return;
  try {
    if (items.length === 0) {
      store.removeItem(RECENT_SEARCHES_STORAGE_NAME);
    } else {
      store.setItem(RECENT_SEARCHES_STORAGE_NAME, JSON.stringify(items));
    }
  } catch {
    // Ignore quota or privacy mode errors.
  }
  notifyUpdated();
}

export function loadRecentSearches(
  storage?: Storage | null,
): RecentSearchItem[] {
  const store = resolveStorage(storage);
  if (!store) return [];
  try {
    const raw = store.getItem(RECENT_SEARCHES_STORAGE_NAME);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const seen = new Set<string>();
    const valid: RecentSearchItem[] = [];
    for (const entry of parsed) {
      if (!isValidItem(entry)) continue;
      if (seen.has(entry.id)) continue;
      seen.add(entry.id);
      valid.push({
        id: entry.id,
        label: entry.label.trim(),
        ...(entry.labelTe ? { labelTe: entry.labelTe } : {}),
        ...(entry.subtitle ? { subtitle: entry.subtitle } : {}),
        kind: entry.kind,
        ...(entry.query ? { query: entry.query.trim() } : {}),
        ...(entry.href ? { href: entry.href.trim() } : {}),
        timestamp: entry.timestamp,
      });
      if (valid.length >= MAX_RECENT_SEARCHES) break;
    }
    return valid;
  } catch {
    return [];
  }
}

export function saveRecentSearch(
  input: SaveRecentSearchInput,
  storage?: Storage | null,
): RecentSearchItem[] {
  const trimmedLabel = input.label.trim();
  const trimmedQuery = input.query?.trim();
  const trimmedHref = input.href?.trim();

  if (!trimmedLabel) {
    return loadRecentSearches(storage);
  }
  if (input.kind === "query" && !trimmedQuery) {
    return loadRecentSearches(storage);
  }
  if (input.kind !== "query" && !trimmedHref) {
    return loadRecentSearches(storage);
  }

  const normalizedId =
    input.kind === "query"
      ? `query:${trimmedQuery!.toLowerCase()}`
      : input.id?.trim() || `${input.kind}:${trimmedHref!}`;

  const item: RecentSearchItem = {
    id: normalizedId,
    label: trimmedLabel,
    ...(input.labelTe ? { labelTe: input.labelTe } : {}),
    ...(input.subtitle ? { subtitle: input.subtitle } : {}),
    kind: input.kind,
    ...(trimmedQuery ? { query: trimmedQuery } : {}),
    ...(trimmedHref ? { href: trimmedHref } : {}),
    timestamp: Date.now(),
  };

  const existing = loadRecentSearches(storage);
  const deduped = existing.filter((entry) => entry.id !== item.id);
  const next = [item, ...deduped].slice(0, MAX_RECENT_SEARCHES);
  persistItems(next, storage);
  return next;
}

export function removeRecentSearch(
  id: string,
  storage?: Storage | null,
): RecentSearchItem[] {
  const existing = loadRecentSearches(storage);
  const next = existing.filter((entry) => entry.id !== id);
  persistItems(next, storage);
  return next;
}

export function clearRecentSearches(
  storage?: Storage | null,
): RecentSearchItem[] {
  persistItems([], storage);
  return [];
}
