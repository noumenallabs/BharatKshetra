import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  compareRankedSearchItems,
  computeTempleFetchWindow,
  decodeSearchCursor,
  encodeSearchCursor,
  mergeAndSliceSearchPage,
} from "../../src/lib/search/pagination";

describe("search pagination cursors", () => {
  it("round-trips non-negative integer offsets", () => {
    for (const offset of [0, 1, 20, 40, 250]) {
      const cursor = encodeSearchCursor(offset);
      assert.equal(decodeSearchCursor(cursor), offset);
    }
  });

  it("accepts plain non-negative integer cursor strings and rejects invalid values", () => {
    assert.equal(decodeSearchCursor("0"), 0);
    assert.equal(decodeSearchCursor("40"), 40);
    assert.equal(decodeSearchCursor(""), null);
    assert.equal(decodeSearchCursor("-5"), null);
    assert.equal(decodeSearchCursor("not-a-valid-cursor"), null);
    assert.equal(
      decodeSearchCursor(Buffer.from('{"offset":-1}').toString("base64url")),
      null,
    );
    assert.equal(
      decodeSearchCursor(Buffer.from('{"offset":1.5}').toString("base64url")),
      null,
    );
  });
});

describe("mergeAndSliceSearchPage", () => {
  it("produces exact, non-overlapping pages matching a full global sort", () => {
    const nonTemples = [
      { id: "s1", title: "Andhra Pradesh", rankScore: 12 },
      { id: "d1", title: "Nandyal", rankScore: 6.5 },
      { id: "c1", title: "Pancharama", rankScore: 2.2 },
    ];
    const allTemples = Array.from({ length: 25 }, (_, i) => ({
      id: `t${String(i + 1).padStart(2, "0")}`,
      title: `Temple ${String(i + 1).padStart(2, "0")}`,
      rankScore: 10 - i * 0.4,
    })).sort(compareRankedSearchItems);

    const expectedFull = [...nonTemples, ...allTemples].sort(
      compareRankedSearchItems,
    );

    const pageSize = 7;
    const collected: typeof expectedFull = [];

    for (let offset = 0; offset < expectedFull.length; offset += pageSize) {
      const { templeOffset, templeLimit } = computeTempleFetchWindow(
        offset,
        pageSize,
        nonTemples.length,
      );
      const templeSlice = allTemples.slice(
        templeOffset,
        templeOffset + templeLimit,
      );
      const page = mergeAndSliceSearchPage({
        temples: templeSlice,
        nonTemples,
        templeOffset,
        offset,
        limit: pageSize,
      });
      collected.push(...page);
    }

    assert.deepEqual(
      collected.map((i) => i.id),
      expectedFull.map((i) => i.id),
    );
  });

  it("returns empty array when offset is beyond available temples", () => {
    const page = mergeAndSliceSearchPage({
      temples: [],
      nonTemples: [{ id: "s1", title: "Andhra Pradesh", rankScore: 10 }],
      templeOffset: 50,
      offset: 51,
      limit: 20,
    });
    assert.deepEqual(page, []);
  });
});
