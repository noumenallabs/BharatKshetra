import { test } from "node:test";
import assert from "node:assert/strict";
import { effectiveSourceQuality } from "../../scripts/seed-pass1-urban";

// Pass 1 swarm records once published Wikipedia links as level-A "inscription"
// evidence. The swarm's letter is now capped by the quality the ingest registry
// gives the same source.
test("crowd-sourced and encyclopedic sources never rise above C", () => {
  assert.equal(effectiveSourceQuality("https://en.wikipedia.org/wiki/X", "A"), "C");
  assert.equal(effectiveSourceQuality("https://www.wikidata.org/wiki/Q1", "B"), "C");
  assert.equal(effectiveSourceQuality("https://www.openstreetmap.org/node/1", "A"), "C");
});

test("government portals cap at B, ASI keeps its claimed level", () => {
  assert.equal(effectiveSourceQuality("https://itms.kar.nic.in/x", "A"), "B");
  assert.equal(effectiveSourceQuality("https://www.incredibleindia.gov.in/x", "A"), "B");
  assert.equal(effectiveSourceQuality("https://asi.nic.in/x", "A"), "A");
});

test("a weaker claimed level is kept, and junk falls to D", () => {
  assert.equal(effectiveSourceQuality("https://asi.nic.in/x", "C"), "C");
  assert.equal(effectiveSourceQuality("not a url", "A"), "D");
  assert.equal(effectiveSourceQuality("https://en.wikipedia.org/wiki/X", "?"), "D");
});
