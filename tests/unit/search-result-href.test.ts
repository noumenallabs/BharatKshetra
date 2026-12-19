import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  groupHits,
  normaliseKind,
  searchResultHref,
  searchResultMapHref,
} from "../../src/lib/search/result-href";

describe("searchResultHref", () => {
  it("opens a temple on its temple page", () => {
    assert.equal(
      searchResultHref({
        kind: "temple",
        slug: "srisailam-temple",
        stateSlug: "andhra-pradesh",
      }),
      "/andhra-pradesh/temples/srisailam-temple",
    );
  });

  it("falls back to the atlas when a temple's state is unknown", () => {
    assert.equal(
      searchResultHref({ kind: "temple", slug: "srisailam-temple" }),
      "/?p=srisailam-temple",
    );
  });

  it("frames districts, circuits and states", () => {
    assert.equal(
      searchResultHref({
        kind: "district",
        slug: "kurnool",
        stateSlug: "andhra-pradesh",
      }),
      "/andhra-pradesh/districts/kurnool",
    );
    assert.equal(
      searchResultHref({
        kind: "circuit",
        slug: "pancharama",
        stateSlug: "andhra-pradesh",
      }),
      "/circuits/pancharama",
    );
    assert.equal(
      searchResultHref({ kind: "state", slug: "telangana" }),
      "/telangana",
    );
  });

  it("refuses slugs that are not path-safe", () => {
    assert.equal(
      searchResultHref({
        kind: "temple",
        slug: "../admin",
        stateSlug: "andhra-pradesh",
      }),
      null,
    );
    assert.equal(searchResultHref({ kind: "district", slug: "kurnool" }), null);
  });
});

describe("groupHits", () => {
  it("orders groups temples first and caps each group", () => {
    const hits = [
      { kind: normaliseKind("state"), id: "s" },
      ...Array.from({ length: 7 }, (_, i) => ({
        kind: normaliseKind("temple"),
        id: `t${i}`,
      })),
      { kind: normaliseKind("route"), id: "c" },
    ];
    const groups = groupHits(hits);
    assert.deepEqual(
      groups.map((g) => [g.kind, g.items.length]),
      [
        ["temple", 5],
        ["circuit", 1],
        ["state", 1],
      ],
    );
  });
});

describe("searchResultMapHref", () => {
  it("focuses the atlas map on temples via /?p=<slug>", () => {
    assert.equal(
      searchResultMapHref({
        kind: "temple",
        slug: "srisailam-temple",
        stateSlug: "andhra-pradesh",
      }),
      "/?p=srisailam-temple",
    );
  });

  it("focuses the atlas map on districts, circuits, and states", () => {
    assert.equal(
      searchResultMapHref({
        kind: "district",
        slug: "nandyal",
        stateSlug: "andhra-pradesh",
      }),
      "/andhra-pradesh/districts/nandyal",
    );
    assert.equal(
      searchResultMapHref({
        kind: "circuit",
        slug: "pancharama",
        stateSlug: "andhra-pradesh",
      }),
      "/?c=pancharama",
    );
    assert.equal(
      searchResultMapHref({ kind: "state", slug: "andhra-pradesh" }),
      "/andhra-pradesh",
    );
  });

  it("returns null for unsafe slugs or districts without stateSlug", () => {
    assert.equal(searchResultMapHref({ kind: "temple", slug: "../etc" }), null);
    assert.equal(
      searchResultMapHref({ kind: "district", slug: "nandyal" }),
      null,
    );
  });
});
