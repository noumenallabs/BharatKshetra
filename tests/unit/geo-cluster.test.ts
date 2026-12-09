import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { clusterPoints, type ClusterInput } from "../../src/lib/geo/cluster";

const pt = (id: string, x: number, y: number): ClusterInput => ({ id, x, y });

describe("clusterPoints", () => {
  it("merges points within the radius into one cluster with a mean centroid", () => {
    const clusters = clusterPoints([pt("a", 0, 0), pt("b", 4, 0)], 10);
    assert.equal(clusters.length, 1);
    assert.deepEqual(clusters[0].members.map((m) => m.id), ["a", "b"]);
    assert.equal(clusters[0].x, 2);
    assert.equal(clusters[0].y, 0);
  });

  it("keeps points beyond the radius as separate clusters", () => {
    const clusters = clusterPoints([pt("a", 0, 0), pt("b", 50, 0)], 10);
    assert.equal(clusters.length, 2);
    assert.equal(clusters[0].members[0].id, "a");
    assert.equal(clusters[1].members[0].id, "b");
  });

  it("treats radius 0 (or negative) as no merging", () => {
    const pts = [pt("a", 0, 0), pt("b", 0, 0), pt("c", 1, 1)];
    assert.equal(clusterPoints(pts, 0).length, 3);
    assert.equal(clusterPoints(pts, -5).length, 3);
  });

  it("recomputes the centroid after each join, so later points can join", () => {
    // a at 0; b at 8 joins a (centroid 4); c at 12 is 8 from centroid 4, so
    // it joins. Measured from a alone (0) it would be 12 away and not join.
    const clusters = clusterPoints([pt("a", 0, 0), pt("b", 8, 0), pt("c", 12, 0)], 10);
    assert.equal(clusters.length, 1);
    assert.equal(clusters[0].members.length, 3);
    assert.equal(clusters[0].x, 20 / 3);
  });

  it("is deterministic and orders clusters by their first member", () => {
    const pts = [pt("far", 100, 100), pt("a", 0, 0), pt("near-a", 1, 0), pt("b", 50, 0)];
    const first = clusterPoints(pts, 5);
    const second = clusterPoints(pts, 5);
    assert.deepEqual(first, second);
    assert.deepEqual(
      first.map((c) => c.members[0].id),
      ["far", "a", "b"],
    );
    assert.deepEqual(first[1].members.map((m) => m.id), ["a", "near-a"]);
  });

  it("returns an empty list for no points", () => {
    assert.deepEqual(clusterPoints([], 10), []);
  });
});
