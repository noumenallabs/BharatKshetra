/**
 * Typed HTTP status error for public client fetches.
 * Never embeds raw HTTP response bodies in `message` so internal details
 * cannot leak into public UI surfaces.
 */
export class HttpStatusError extends Error {
  readonly status: number;

  constructor(status: number) {
    super(`HTTP ${status}`);
    this.name = "HttpStatusError";
    this.status = status;
  }
}

export function isNotFoundError(error: unknown): boolean {
  return error instanceof HttpStatusError && error.status === 404;
}

export function isAbortError(error: unknown): boolean {
  return error instanceof Error && error.name === "AbortError";
}

export type SavedFetchOutcome<T> =
  | { status: "ok"; id: string; item: T }
  | { status: "missing"; id: string }
  | { status: "transient"; id: string };

/**
 * Classifies a settled batch of saved-place fetch outcomes into loaded items
 * (deduplicated by `getKey`), missing/unpublished IDs (HTTP 404), and
 * transient failure IDs (5xx / network errors).
 */
export function partitionSavedFetchOutcomes<T>(
  outcomes: ReadonlyArray<SavedFetchOutcome<T>>,
  getKey: (item: T) => string,
): {
  items: T[];
  missingIds: string[];
  failedIds: string[];
} {
  const items: T[] = [];
  const seen = new Set<string>();
  const missingIds: string[] = [];
  const failedIds: string[] = [];

  for (const outcome of outcomes) {
    if (outcome.status === "ok") {
      const key = getKey(outcome.item);
      if (!seen.has(key)) {
        seen.add(key);
        items.push(outcome.item);
      }
    } else if (outcome.status === "missing") {
      missingIds.push(outcome.id);
    } else {
      failedIds.push(outcome.id);
    }
  }

  return { items, missingIds, failedIds };
}
