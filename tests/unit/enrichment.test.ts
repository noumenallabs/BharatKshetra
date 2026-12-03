import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  inferDeityFromName,
  transliterateToTelugu,
  transliterateWordToTelugu,
} from "../../src/lib/ingest/enrichment";

describe("Enrichment — deity inference", () => {
  it("infers clear single-deity names", () => {
    assert.deepEqual(inferDeityFromName("Sri Hanuman Temple"), { slug: "hanuman", matchedToken: "hanuman" });
    assert.deepEqual(inferDeityFromName("Kalahasteeswara Swamy Temple"), { slug: "shiva", matchedToken: "kalahasteeswara" });
    assert.deepEqual(inferDeityFromName("Bhramaramba Devi Temple"), { slug: "shakti", matchedToken: "bhramaramba" });
    assert.deepEqual(inferDeityFromName("Kodandarama Temple"), { slug: "rama", matchedToken: "kodandarama" });
    assert.deepEqual(inferDeityFromName("Subrahmanya Swamy Temple"), { slug: "subrahmanya", matchedToken: "subrahmanya" });
    assert.deepEqual(inferDeityFromName("Suryanarayana Temple"), { slug: "sun", matchedToken: "suryanarayana" });
  });

  it("maps dashavatara epithets to vishnu", () => {
    assert.deepEqual(inferDeityFromName("Dashavatara Temple Deogarh"), { slug: "vishnu", matchedToken: "dashavatara" });
  });

  it("maps annapurna to shakti", () => {
    assert.deepEqual(inferDeityFromName("Annapurna Mandir"), { slug: "shakti", matchedToken: "annapurna" });
  });

  it("never false-hits compounds (bhramaramba is not rama)", () => {
    const r: any = inferDeityFromName("Bhramaramba Temple");
    assert.equal(r?.slug, "shakti");
  });

  it("returns ambiguity instead of guessing", () => {
    const r: any = inferDeityFromName("Lakshmi Narayana Temple");
    assert.equal(r?.ambiguous, true);
    assert.deepEqual([...r.slugs].sort(), ["shakti", "vishnu"]);
    // Two-word "Surya Narayana" hits sun + vishnu: ambiguous, skipped.
    const r2: any = inferDeityFromName("Surya Narayana Temple");
    assert.equal(r2?.ambiguous, true);
  });

  it("returns null when nothing matches", () => {
    assert.equal(inferDeityFromName("Sai Baba Temple"), null);
    assert.equal(inferDeityFromName("Temple"), null);
  });

  it("covers village goddesses and eshwara compounds", () => {
    assert.deepEqual(inferDeityFromName("Gangamma Temple"), { slug: "shakti", matchedToken: "gangamma" });
    assert.deepEqual(inferDeityFromName("Durgamma Temple"), { slug: "shakti", matchedToken: "durgamma" });
    assert.deepEqual(inferDeityFromName("Brameshwara Swami Temple"), { slug: "shiva", matchedToken: "brameshwara" });
    assert.deepEqual(inferDeityFromName("Virabhadra Temple"), { slug: "shiva", matchedToken: "virabhadra" });
    assert.deepEqual(inferDeityFromName("Chennakeshava Temple"), { slug: "vishnu", matchedToken: "chennakeshava" });
    assert.deepEqual(inferDeityFromName("Govindarajaswamy Temple"), { slug: "vishnu", matchedToken: "govindarajaswamy" });
    assert.deepEqual(inferDeityFromName("Mahalakshmi Temple"), { slug: "shakti", matchedToken: "mahalakshmi" });
    assert.deepEqual(inferDeityFromName("Shivalay"), { slug: "shiva", matchedToken: "shivalay" });
  });

  it("catches deity-name misspellings into ambiguity, not wrong links", () => {
    // Kadiri Lakshmi Narasimha: "narashima" must hit narasimha, making the
    // record ambiguous (shakti + narasimha) instead of wrongly shakti-only.
    const r: any = inferDeityFromName("kadhri lakshmi narashima swami temple kadiri");
    assert.equal(r?.ambiguous, true);
    assert.deepEqual(inferDeityFromName("Narsimha Temple"), { slug: "narasimha", matchedToken: "narsimha" });
  });

  it("infers from Telugu-script names with the same rules", () => {
    assert.deepEqual(inferDeityFromName("వీరభద్ర ఆలయం"), { slug: "shiva", matchedToken: "వీరభద్ర" });
    assert.deepEqual(inferDeityFromName("గంగమ్మ గుడి"), { slug: "shakti", matchedToken: "గంగమ్మ" });
    // Sandhi compounds are single tokens: no substring guessing.
    assert.equal(inferDeityFromName("శ్రీ వీరభద్రస్వామి ఆలయం"), null);
    assert.equal(inferDeityFromName("సాయిబాబా ఆలయం"), null);
  });

  it("skips institutions and devotee names instead of guessing", () => {
    assert.equal(inferDeityFromName("Parakala Math"), null);
    assert.equal(inferDeityFromName("Vasavi Bhavan"), null);
    assert.equal(inferDeityFromName("Ganesh Mandap"), null);
    assert.equal(inferDeityFromName("Bhakta Kannappa Temple"), null);
    assert.equal(inferDeityFromName("Ayyappa Temple"), null);
  });
});

describe("Enrichment — Telugu transliteration", () => {
  // Ground truth: standard Telugu spellings. If any fail, the transliterator
  // is wrong (or the expectation is) — both get fixed, none get skipped.
  const WORDS: Array<[string, string]> = [
    ["shiva", "శివ"],
    ["vishnu", "విష్ణు"],
    ["hanuman", "హనుమాన్"],
    ["rama", "రామ"],
    ["krishna", "కృష్ణ"],
    ["tirumala", "తిరుమల"],
    ["tirupati", "తిరుపతి"],
    ["venkateswara", "వెంకటేశ్వర"],
    ["lakshmi", "లక్ష్మి"],
    ["ganesha", "గణేశ"],
    ["sai", "సాయి"],
    ["baba", "బాబా"],
    ["temple", "టెంపుల్"],
    ["mandir", "మందిర్"],
    ["kovil", "కోవిల్"],
    ["alayam", "ఆలయం"],
    ["konda", "కొండ"],
    ["kota", "కోట"],
    ["gopala", "గోపాల"],
    ["chandra", "చంద్ర"],
    ["surya", "సూర్య"],
    ["dharma", "ధర్మ"],
    ["vidya", "విద్య"],
    ["narasimha", "నరసింహ"],
    ["sundara", "సుందర"],
    ["mukunda", "ముకుంద"],
    ["mandapa", "మండప"],
    ["pandu", "పండు"],
    ["pandya", "పాండ్య"],
    ["kunda", "కుండ"],
    ["chandra", "చంద్ర"],
    ["baba", "బాబా"],
    ["sita", "సీత"],
    ["gaja", "గజ"],
    ["kaka", "కాకా"],
    ["venkata", "వెంకట"],
    ["ravana", "రావణ"],
    ["radha", "రాధ"],
    ["varaha", "వరాహ"],
    ["vandana", "వందన"],
    ["kamala", "కమల"],
  ];
  for (const [roman, expected] of WORDS) {
    it(`transliterates ${roman} -> ${expected}`, () => {
      assert.equal(transliterateWordToTelugu(roman), expected);
    });
  }

  it("transliterates multi-word names word by word", () => {
    assert.equal(transliterateToTelugu("Sai Baba"), "సాయి బాబా");
  });
});
