import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  SEARCH_DEFAULT_LIMIT,
  SEARCH_MAX_LIMIT,
  SEARCH_MAX_OFFSET,
  decodeSearchCursor,
  encodeSearchCursor,
  parseSearchLimit,
  parseSearchSetting,
  parseSearchTradition,
  parseSearchType,
} from "../../src/lib/search/search-cursor";

describe("search cursor encoding and decoding", () => {
  it("round-trips valid non-negative integer offsets", () => {
    for (const offset of [0, 1, 20, 100, SEARCH_MAX_OFFSET]) {
      const token = encodeSearchCursor(offset);
      assert.match(token, /^[A-Za-z0-9_-]+$/);
      assert.equal(decodeSearchCursor(token), offset);
    }
  });

  it("rejects out-of-range offsets when encoding", () => {
    for (const bad of [-1, 1.5, Number.NaN, SEARCH_MAX_OFFSET + 1]) {
      assert.throws(
        () => encodeSearchCursor(bad),
        (err: unknown) => (err as { status?: number })?.status === 400,
      );
    }
  });

  it("rejects malformed, non-JSON, wrong-version, or out-of-bounds cursors with status 400", () => {
    const badCursors = [
      "",
      "not-valid-base64!!!",
      Buffer.from("not json").toString("base64url"),
      Buffer.from(JSON.stringify([1, 2])).toString("base64url"),
      Buffer.from(JSON.stringify({ v: 2, o: 10 })).toString("base64url"),
      Buffer.from(JSON.stringify({ v: 1, o: -5 })).toString("base64url"),
      Buffer.from(JSON.stringify({ v: 1, o: 1.5 })).toString("base64url"),
      Buffer.from(JSON.stringify({ v: 1, o: "10" })).toString("base64url"),
      Buffer.from(JSON.stringify({ v: 1, o: SEARCH_MAX_OFFSET + 1 })).toString(
        "base64url",
      ),
      "a".repeat(129),
    ];

    for (const bad of badCursors) {
      assert.throws(
        () => decodeSearchCursor(bad),
        (err: unknown) => (err as { status?: number })?.status === 400,
      );
    }
  });
});

describe("search query parameter parsers", () => {
  it("normalizes valid type values and maps route to circuit", () => {
    assert.equal(parseSearchType(undefined), "all");
    assert.equal(parseSearchType(null), "all");
    assert.equal(parseSearchType(""), "all");
    assert.equal(parseSearchType("all"), "all");
    assert.equal(parseSearchType("TEMPLE"), "temple");
    assert.equal(parseSearchType("district"), "district");
    assert.equal(parseSearchType("route"), "circuit");
    assert.equal(parseSearchType("circuit"), "circuit");
    assert.equal(parseSearchType("state"), "state");
    assert.equal(parseSearchType("unknown"), null);
  });

  it("normalizes valid setting slugs and rejects malformed values", () => {
    assert.equal(parseSearchSetting(undefined), undefined);
    assert.equal(parseSearchSetting(null), undefined);
    assert.equal(parseSearchSetting(""), undefined);
    assert.equal(parseSearchSetting("all"), undefined);
    assert.equal(parseSearchSetting("Hill"), "hill");
    assert.equal(parseSearchSetting("river"), "river");
    assert.equal(parseSearchSetting("rock-cut"), "rock-cut");
    assert.equal(parseSearchSetting("../etc"), null);
    assert.equal(parseSearchSetting("hill; DROP TABLE"), null);
  });

  it("normalizes valid tradition slugs and rejects malformed values", () => {
    assert.equal(parseSearchTradition(undefined), undefined);
    assert.equal(parseSearchTradition(null), undefined);
    assert.equal(parseSearchTradition(""), undefined);
    assert.equal(parseSearchTradition("all"), undefined);
    assert.equal(parseSearchTradition("Shiva"), "shiva");
    assert.equal(parseSearchTradition("vishnu"), "vishnu");
    assert.equal(parseSearchTradition("shakti"), "shakti");
    assert.equal(parseSearchTradition("smart-tradition"), "smart-tradition");
    assert.equal(parseSearchTradition("../etc"), null);
    assert.equal(parseSearchTradition("shiva; DROP TABLE"), null);
  });

  it("parses valid limit values and rejects invalid or out-of-range limits", () => {
    assert.equal(parseSearchLimit(undefined), SEARCH_DEFAULT_LIMIT);
    assert.equal(parseSearchLimit(""), SEARCH_DEFAULT_LIMIT);
    assert.equal(parseSearchLimit("1"), 1);
    assert.equal(parseSearchLimit("20"), 20);
    assert.equal(parseSearchLimit(String(SEARCH_MAX_LIMIT)), SEARCH_MAX_LIMIT);
    assert.equal(parseSearchLimit("0"), null);
    assert.equal(parseSearchLimit("-5"), null);
    assert.equal(parseSearchLimit(String(SEARCH_MAX_LIMIT + 1)), null);
    assert.equal(parseSearchLimit("abc"), null);
    assert.equal(parseSearchLimit("10.5"), null);
  });
});
