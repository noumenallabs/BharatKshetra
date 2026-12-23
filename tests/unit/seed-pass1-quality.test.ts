import { test } from "node:test";
import assert from "node:assert/strict";
import {
  effectiveSourceQuality,
  resolveSettingId,
  resolveTraditionId,
} from "../../scripts/seed-pass1-urban";
import { SEED } from "../../src/lib/db";

// Pass 1 swarm records once published Wikipedia links as level-A "inscription"
// evidence. The swarm's letter is now capped by the quality the ingest registry
// gives the same source.
test("crowd-sourced and encyclopedic sources never rise above C", () => {
  assert.equal(
    effectiveSourceQuality("https://en.wikipedia.org/wiki/X", "A"),
    "C",
  );
  assert.equal(
    effectiveSourceQuality("https://www.wikidata.org/wiki/Q1", "B"),
    "C",
  );
  assert.equal(
    effectiveSourceQuality("https://www.openstreetmap.org/node/1", "A"),
    "C",
  );
});

test("government portals cap at B, ASI keeps its claimed level", () => {
  assert.equal(effectiveSourceQuality("https://itms.kar.nic.in/x", "A"), "B");
  assert.equal(
    effectiveSourceQuality("https://www.incredibleindia.gov.in/x", "A"),
    "B",
  );
  assert.equal(effectiveSourceQuality("https://asi.nic.in/x", "A"), "A");
});

test("a weaker claimed level is kept, and junk falls to D", () => {
  assert.equal(effectiveSourceQuality("https://asi.nic.in/x", "C"), "C");
  assert.equal(effectiveSourceQuality("not a url", "A"), "D");
  assert.equal(
    effectiveSourceQuality("https://en.wikipedia.org/wiki/X", "?"),
    "D",
  );
});

test("resolveTraditionId maps known traditions and returns null for smarta, unknown, or empty values", () => {
  assert.equal(resolveTraditionId("shaiva"), SEED.traditionShiva);
  assert.equal(resolveTraditionId("Vaishnava"), SEED.traditionVishnu);
  assert.equal(resolveTraditionId("shakta"), SEED.traditionShakti);
  assert.equal(resolveTraditionId("ganapatya"), SEED.traditionGanapati);
  assert.equal(resolveTraditionId("hanuman"), SEED.traditionHanuman);
  assert.equal(resolveTraditionId("rama"), SEED.traditionRama);
  assert.equal(resolveTraditionId("narasimha"), SEED.traditionNarasimha);
  assert.equal(resolveTraditionId("kaumara"), SEED.traditionSubrahmanya);
  assert.equal(resolveTraditionId("saura"), SEED.traditionSun);

  assert.equal(resolveTraditionId("smarta"), null);
  assert.equal(resolveTraditionId("other"), null);
  assert.equal(resolveTraditionId("unknown"), null);
  assert.equal(resolveTraditionId(""), null);
  assert.equal(resolveTraditionId("   "), null);
  assert.equal(resolveTraditionId(null), null);
  assert.equal(resolveTraditionId(undefined), null);
});

test("resolveSettingId maps known settings and returns null for unknown or empty values", () => {
  assert.equal(resolveSettingId("hill"), SEED.settingHill);
  assert.equal(resolveSettingId("River"), SEED.settingRiver);
  assert.equal(resolveSettingId("coast"), SEED.settingCoast);
  assert.equal(resolveSettingId("town"), SEED.settingTown);
  assert.equal(resolveSettingId("forest"), SEED.settingForest);
  assert.equal(resolveSettingId("cave"), SEED.settingCave);
  assert.equal(resolveSettingId("island"), SEED.settingIsland);
  assert.equal(resolveSettingId("rural"), SEED.settingRural);

  assert.equal(resolveSettingId("unknown"), null);
  assert.equal(resolveSettingId(""), null);
  assert.equal(resolveSettingId("   "), null);
  assert.equal(resolveSettingId(null), null);
  assert.equal(resolveSettingId(undefined), null);
});
