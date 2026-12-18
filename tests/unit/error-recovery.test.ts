import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  HttpStatusError,
  isAbortError,
  isNotFoundError,
  partitionSavedFetchOutcomes,
  type SavedFetchOutcome,
} from "../../src/lib/http/fetch-error";

describe("HttpStatusError and fetch error helpers", () => {
  it("constructs HttpStatusError with numeric status and never embeds raw bodies", () => {
    const err = new HttpStatusError(503);
    assert.equal(err.name, "HttpStatusError");
    assert.equal(err.status, 503);
    assert.equal(err.message, "HTTP 503");
    assert.equal(isNotFoundError(err), false);
  });

  it("identifies 404 HttpStatusError via isNotFoundError", () => {
    assert.equal(isNotFoundError(new HttpStatusError(404)), true);
    assert.equal(isNotFoundError(new HttpStatusError(500)), false);
    assert.equal(isNotFoundError(new Error("HTTP 404")), false);
    assert.equal(isNotFoundError(null), false);
  });

  it("identifies AbortError via isAbortError", () => {
    const abortErr = new Error("The operation was aborted");
    abortErr.name = "AbortError";
    assert.equal(isAbortError(abortErr), true);
    assert.equal(isAbortError(new Error("Network error")), false);
    assert.equal(isAbortError("AbortError"), false);
  });

  it("partitions saved fetch outcomes into deduplicated items, 404 missing IDs, and transient failures", () => {
    const outcomes: SavedFetchOutcome<{ id: string; name: string }>[] = [
      { status: "ok", id: "t1", item: { id: "t1", name: "Tirumala" } },
      { status: "ok", id: "t1-alias", item: { id: "t1", name: "Tirumala" } },
      { status: "missing", id: "draft-temple" },
      { status: "transient", id: "timed-out-temple" },
      { status: "ok", id: "t2", item: { id: "t2", name: "Srisailam" } },
    ];

    const result = partitionSavedFetchOutcomes(outcomes, (item) => item.id);
    assert.deepEqual(result.items, [
      { id: "t1", name: "Tirumala" },
      { id: "t2", name: "Srisailam" },
    ]);
    assert.deepEqual(result.missingIds, ["draft-temple"]);
    assert.deepEqual(result.failedIds, ["timed-out-temple"]);
  });
});
