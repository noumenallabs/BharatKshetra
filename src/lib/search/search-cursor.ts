/**
 * Pure cursor encoding/decoding and query parameter validation for `/api/v1/search`.
 */

export type SearchTypeParam =
  "all" | "temple" | "district" | "circuit" | "route" | "state";

export type NormalizedSearchType =
  "all" | "temple" | "district" | "circuit" | "state";

export const SEARCH_MAX_LIMIT = 50;
export const SEARCH_DEFAULT_LIMIT = 10;
export const SEARCH_MAX_OFFSET = 5000;

const VALID_TYPES = new Set<string>([
  "all",
  "temple",
  "district",
  "circuit",
  "route",
  "state",
]);

const SETTING_SLUG_RE = /^[a-z0-9][a-z0-9-]{0,63}$/;
const BASE64URL_RE = /^[A-Za-z0-9_-]+$/;

function badRequest(message: string): Error & { status: number } {
  return Object.assign(new Error(message), { status: 400 });
}

/**
 * Encodes a non-negative integer page offset into an opaque base64url cursor.
 */
export function encodeSearchCursor(offset: number): string {
  if (!Number.isInteger(offset) || offset < 0 || offset > SEARCH_MAX_OFFSET) {
    throw badRequest("Search pagination offset is out of range.");
  }
  return Buffer.from(JSON.stringify({ v: 1, o: offset }), "utf8").toString(
    "base64url",
  );
}

/**
 * Decodes and validates an opaque search cursor.
 * Throws an error with `{ status: 400 }` if the cursor is malformed or out of bounds.
 */
export function decodeSearchCursor(cursor: string): number {
  if (
    typeof cursor !== "string" ||
    cursor.length === 0 ||
    cursor.length > 128 ||
    !BASE64URL_RE.test(cursor)
  ) {
    throw badRequest("cursor is not a valid search cursor.");
  }

  let parsed: unknown;
  try {
    const raw = Buffer.from(cursor, "base64url").toString("utf8");
    parsed = JSON.parse(raw);
  } catch {
    throw badRequest("cursor is not a valid search cursor.");
  }

  if (
    typeof parsed !== "object" ||
    parsed === null ||
    Array.isArray(parsed) ||
    (parsed as { v?: unknown }).v !== 1
  ) {
    throw badRequest("cursor is not a valid search cursor.");
  }

  const offset = (parsed as { o?: unknown }).o;
  if (
    typeof offset !== "number" ||
    !Number.isInteger(offset) ||
    offset < 0 ||
    offset > SEARCH_MAX_OFFSET
  ) {
    throw badRequest("cursor offset is invalid or out of range.");
  }

  return offset;
}

/**
 * Normalizes the optional `type` query parameter.
 * Returns `null` when the value is invalid.
 */
export function parseSearchType(
  raw: string | null | undefined,
): NormalizedSearchType | null {
  if (raw === null || raw === undefined || raw.trim() === "") return "all";
  const normalized = raw.trim().toLowerCase();
  if (!VALID_TYPES.has(normalized)) return null;
  if (normalized === "route") return "circuit";
  return normalized as NormalizedSearchType;
}

/**
 * Normalizes the optional `setting` query parameter.
 * Returns `undefined` when omitted or `"all"`, and `null` when malformed.
 */
export function parseSearchSetting(
  raw: string | null | undefined,
): string | undefined | null {
  if (raw === null || raw === undefined || raw.trim() === "") return undefined;
  const normalized = raw.trim().toLowerCase();
  if (normalized === "all") return undefined;
  if (!SETTING_SLUG_RE.test(normalized)) return null;
  return normalized;
}

/**
 * Normalizes the optional `tradition` query parameter.
 * Returns `undefined` when omitted or `"all"`, and `null` when malformed.
 */
export function parseSearchTradition(
  raw: string | null | undefined,
): string | undefined | null {
  if (raw === null || raw === undefined || raw.trim() === "") return undefined;
  const normalized = raw.trim().toLowerCase();
  if (normalized === "all") return undefined;
  if (!SETTING_SLUG_RE.test(normalized)) return null;
  return normalized;
}

/**
 * Parses and validates the optional `limit` query parameter (1..SEARCH_MAX_LIMIT).
 * Returns `null` when malformed or out of bounds.
 */
export function parseSearchLimit(
  raw: string | null | undefined,
): number | null {
  if (raw === null || raw === undefined || raw.trim() === "") {
    return SEARCH_DEFAULT_LIMIT;
  }
  if (!/^\d+$/.test(raw.trim())) return null;
  const n = Number(raw.trim());
  if (!Number.isInteger(n) || n < 1 || n > SEARCH_MAX_LIMIT) return null;
  return n;
}
