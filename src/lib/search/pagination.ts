export interface RankedSearchItem {
  id: string;
  title: string;
  rankScore?: number;
}

/**
 * Encodes a non-negative pagination offset into an opaque base64url cursor.
 */
export function encodeSearchCursor(offset: number): string {
  const safeOffset = Math.max(0, Math.floor(offset));
  return Buffer.from(JSON.stringify({ offset: safeOffset }), "utf8").toString(
    "base64url",
  );
}

/**
 * Decodes a search pagination cursor back to a non-negative integer offset.
 * Accepts either our base64url JSON cursor or a plain non-negative integer string.
 * Returns null if the cursor is malformed.
 */
export function decodeSearchCursor(cursor: string): number | null {
  const trimmed = cursor.trim();
  if (!trimmed) return null;

  if (/^\d+$/.test(trimmed)) {
    const num = Number(trimmed);
    return Number.isSafeInteger(num) && num >= 0 ? num : null;
  }

  try {
    const decoded = Buffer.from(trimmed, "base64url").toString("utf8");
    const parsed = JSON.parse(decoded) as { offset?: unknown };
    if (
      typeof parsed?.offset === "number" &&
      Number.isInteger(parsed.offset) &&
      Number.isSafeInteger(parsed.offset) &&
      parsed.offset >= 0
    ) {
      return parsed.offset;
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Deterministic descending rank comparator for merged multi-entity search results.
 */
export function compareRankedSearchItems(
  a: RankedSearchItem,
  b: RankedSearchItem,
): number {
  const scoreDiff = (b.rankScore ?? 0) - (a.rankScore ?? 0);
  if (scoreDiff !== 0) return scoreDiff;
  const titleDiff = a.title.localeCompare(b.title);
  if (titleDiff !== 0) return titleDiff;
  return a.id.localeCompare(b.id);
}

/**
 * Computes the bounded temple SQL OFFSET/LIMIT window needed to produce an exact
 * merged slice [offset, offset + limit) when combined with at most `nonTempleCount`
 * non-temple hits (states, circuits, districts).
 */
export function computeTempleFetchWindow(
  offset: number,
  limit: number,
  nonTempleCount: number,
): { templeOffset: number; templeLimit: number } {
  const safeOffset = Math.max(0, Math.floor(offset));
  const safeLimit = Math.max(1, Math.floor(limit));
  const safeNonTemple = Math.max(0, Math.floor(nonTempleCount));

  const templeOffset = Math.max(0, safeOffset - safeNonTemple);
  const templeLimit = safeLimit + Math.min(safeOffset, safeNonTemple);
  return { templeOffset, templeLimit };
}

/**
 * Merges a bounded window of temple hits (fetched at `templeOffset`) with all
 * non-temple hits and returns the exact slice for `[offset, offset + limit)`.
 */
export function mergeAndSliceSearchPage<T extends RankedSearchItem>(params: {
  temples: T[];
  nonTemples: T[];
  templeOffset: number;
  offset: number;
  limit: number;
}): T[] {
  const { temples, nonTemples, templeOffset, offset, limit } = params;

  if (templeOffset === 0) {
    const merged = [...nonTemples, ...temples].sort(compareRankedSearchItems);
    return merged.slice(offset, offset + limit);
  }

  if (temples.length === 0) {
    return [];
  }

  const firstFetchedTemple = temples[0];
  let nonTempleBeforeCount = 0;
  const nonTempleAtOrAfter: T[] = [];

  for (const item of nonTemples) {
    if (compareRankedSearchItems(item, firstFetchedTemple) < 0) {
      nonTempleBeforeCount += 1;
    } else {
      nonTempleAtOrAfter.push(item);
    }
  }

  const baseIndex = templeOffset + nonTempleBeforeCount;
  const startInWindow = offset - baseIndex;
  if (startInWindow < 0) {
    return [];
  }

  const windowMerged = [...nonTempleAtOrAfter, ...temples].sort(
    compareRankedSearchItems,
  );
  return windowMerged.slice(startInWindow, startInWindow + limit);
}
