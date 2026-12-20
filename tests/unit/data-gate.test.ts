import { test } from "node:test";
import assert from "node:assert/strict";
import {
  classifySource,
  foldTransliteration,
} from "../../src/lib/ingest/quality/source-specificity";
import {
  claimSupported,
  htmlToText,
  mentionsOpeningHours,
  quoteInSource,
} from "../../src/lib/ingest/quality/grounding";
import {
  analyzeRouteBatch,
  analyzeTempleBatch,
  DEFAULT_GATE_CONFIG,
  type SeedTempleRecord,
} from "../../src/lib/ingest/quality/batch-gate";

const subject = {
  name_en: "Kaitabheshwara Temple, Kubatur",
  locality_en: "Kubatur",
  district_slug: "shivamogga",
  state_slug: "karnataka",
};

// ── Source specificity ──────────────────────────────────────────────────────

test("an OpenStreetMap feature or Wikidata item identifies the temple", () => {
  assert.equal(
    classifySource("https://www.openstreetmap.org/node/123456", subject)
      .specific,
    true,
  );
  assert.equal(
    classifySource("https://www.openstreetmap.org/way/42", subject).specific,
    true,
  );
  assert.equal(
    classifySource("https://www.wikidata.org/wiki/Q12345", subject).specific,
    true,
  );
  assert.equal(
    classifySource("https://www.openstreetmap.org/search?query=temple", subject)
      .specific,
    false,
  );
  assert.equal(
    classifySource("https://www.wikidata.org/wiki/Special:Search", subject)
      .specific,
    false,
  );
});

test("a Wikipedia article counts only when it is about the temple", () => {
  assert.equal(
    classifySource(
      "https://en.wikipedia.org/wiki/Kaitabheshwara_Temple",
      subject,
    ).specific,
    true,
  );
  // Same temple, another romanization.
  assert.equal(
    classifySource(
      "https://en.wikipedia.org/wiki/Kaitabheshvara_Temple",
      subject,
    ).specific,
    true,
  );
  const town = classifySource("https://en.wikipedia.org/wiki/Kubatur", subject);
  assert.equal(town.specific, false);
  assert.match(town.reason, /does not name this temple/);
  const topic = classifySource(
    "https://en.wikipedia.org/wiki/Religion_in_Mizoram",
    {
      name_en: "Durga Mandir, Tuipang",
      locality_en: "Tuipang",
      state_slug: "mizoram",
    },
  );
  assert.equal(topic.specific, false);
  assert.match(topic.reason, /topic article/);
});

test("a native-script Wikipedia title is judged on shape alone", () => {
  const ta = classifySource(
    "https://ta.wikipedia.org/wiki/%E0%AE%95%E0%AF%8B%E0%AE%AF%E0%AE%BF%E0%AE%B2%E0%AF%8D",
    subject,
  );
  assert.equal(ta.specific, true);
});

test("a portal's home page is not evidence, however official the host", () => {
  const home = classifySource("https://siaha.nic.in/", subject);
  assert.equal(home.specific, false);
  assert.equal(home.kind, "official_page");
  assert.equal(
    classifySource("https://siaha.nic.in/tourist-place/durga-mandir/", subject)
      .specific,
    true,
  );
  assert.equal(classifySource("not a url", subject).kind, "invalid");
  assert.equal(classifySource("ftp://example.org/x", subject).specific, false);
  assert.equal(classifySource(null, subject).specific, false);
});

test("transliteration folding joins common romanization variants", () => {
  assert.equal(
    foldTransliteration("Kaitabheshwara"),
    foldTransliteration("Kaitabheshvara"),
  );
  assert.equal(foldTransliteration("Sree"), foldTransliteration("Sri"));
  assert.notEqual(foldTransliteration("Shiva"), foldTransliteration("Vishnu"));
});

// ── Grounding ───────────────────────────────────────────────────────────────

test("a quote is found despite markup, punctuation and footnote noise", () => {
  const page = htmlToText(
    "<p>The temple was built by the <b>Kadamba</b> kings in 1105&nbsp;CE.[3] It faces east.</p>",
  );
  assert.equal(
    quoteInSource("built by the Kadamba kings in 1105 CE. It faces east", page),
    true,
  );
  assert.equal(
    quoteInSource("built by the Hoysala kings in 1105 CE", page),
    false,
  );
  assert.equal(
    quoteInSource("faces east", page),
    false,
    "too short to identify",
  );
});

test("a claim is supported only when its numbers, times and names are in the quote", () => {
  const quote =
    "The temple was built by the Kadamba kings in 1105 CE and is open 6:00 AM to 12:00 PM.";
  assert.equal(
    claimSupported("Built by the Kadamba kings in 1105 CE.", quote).supported,
    true,
  );
  const year = claimSupported("Built by the Kadamba kings in 1150 CE.", quote);
  assert.equal(year.supported, false);
  assert.deepEqual(year.missing, ["1150"]);
  assert.equal(
    claimSupported("Open 6:00 AM to 12:00 PM.", quote).supported,
    true,
  );
  assert.equal(
    claimSupported("Open 6:30 AM to 11:00 AM.", quote).supported,
    false,
  );
  const names = claimSupported(
    "Founded by Raja Krishnadevaraya of Vijayanagara.",
    quote,
  );
  assert.equal(names.supported, false);
});

test("opening hours are recognized inside free text", () => {
  assert.equal(
    mentionsOpeningHours("Open daily 6:30 AM–11:00 AM and 5 PM–7 PM."),
    true,
  );
  assert.equal(mentionsOpeningHours("Darshan hours: 7 am to noon"), true);
  assert.equal(mentionsOpeningHours("A hilltop shrine to Durga."), false);
  assert.equal(mentionsOpeningHours(null), false);
});

// ── Batch gate ──────────────────────────────────────────────────────────────

let nodeId = 1000;
function rec(
  overrides: Partial<SeedTempleRecord> & { slug: string },
): SeedTempleRecord {
  nodeId += 1;
  return {
    name_en: `Temple ${overrides.slug}`,
    locality_en: "Town",
    district_slug: "district",
    state_slug: "karnataka",
    latitude: 13,
    longitude: 77,
    source_url: `https://www.openstreetmap.org/node/${nodeId}`,
    ...overrides,
  };
}

const codes = (r: ReturnType<typeof analyzeTempleBatch>) =>
  r.findings
    .filter((f) => f.severity === "error")
    .map((f) => f.code)
    .sort();

test("a pin with a feature-level source and no history passes", () => {
  const base = [
    rec({ slug: "a", name_en: "Ganesha Temple, Alpha", latitude: 12 }),
  ];
  const head = [
    ...base,
    rec({ slug: "b", name_en: "Hanuman Mandir, Beta", latitude: 14 }),
  ];
  const r = analyzeTempleBatch(base, head);
  assert.deepEqual(codes(r), []);
  assert.equal(r.stats.added, 1);
});

test("generic sources, concentration and ungrounded history fail", () => {
  const head = Array.from({ length: 7 }, (_, i) =>
    rec({
      slug: `t${i}`,
      name_en: `Durga Mandir ${["Alpha", "Beta", "Gamma", "Delta", "Eps", "Zeta", "Eta"][i]}`,
      latitude: 10 + i,
      source_url: "https://siaha.nic.in/",
      historical_claim: "Founded in 1952 by local families.",
      summary_en: "Open daily 6:30 AM–11:00 AM.",
    }),
  );
  const r = analyzeTempleBatch([], head);
  assert.deepEqual(codes(r), [
    "GENERIC_SOURCE",
    "SOURCE_CONCENTRATION",
    "UNGROUNDED_CLAIM",
  ]);
});

test("history with a grounded quote from a specific source passes", () => {
  const r = analyzeTempleBatch(
    [],
    [
      rec({
        slug: "k",
        name_en: "Kaitabheshwara Temple, Kubatur",
        locality_en: "Kubatur",
        source_url: "https://en.wikipedia.org/wiki/Kaitabheshwara_Temple",
        historical_claim: "Built by the Kadamba kings in 1100 CE.",
        evidence: [
          {
            field: "historical_claim",
            quote: "The temple was built by the Kadamba kings in 1100 CE",
            source_url: "https://en.wikipedia.org/wiki/Kaitabheshwara_Temple",
          },
        ],
      }),
    ],
  );
  assert.deepEqual(codes(r), []);
});

test("a quote that lacks the claim's year does not ground it", () => {
  const r = analyzeTempleBatch(
    [],
    [
      rec({
        slug: "k",
        historical_claim: "Built in 1100 CE.",
        evidence: [
          {
            field: "historical_claim",
            quote: "The temple is one of the oldest in the region.",
            source_url: "https://www.openstreetmap.org/node/1",
          },
        ],
      }),
    ],
  );
  const f = r.findings.find((x) => x.code === "UNGROUNDED_CLAIM");
  assert.ok(f);
  assert.match(f.message, /says things its quote does not/);
});

test("non-Hindu sites and duplicates are rejected", () => {
  const base = [
    rec({
      slug: "v",
      name_en: "Venkateswara Temple, Hill",
      latitude: 13,
      longitude: 77,
    }),
  ];
  const head = [
    ...base,
    rec({ slug: "c", name_en: "St. Mary's Church", latitude: 15 }),
    rec({
      slug: "v2",
      name_en: "Sri Venkateswara Swamy Temple Hill",
      latitude: 13.001,
      longitude: 77,
    }),
  ];
  const r = analyzeTempleBatch(base, head);
  assert.deepEqual(codes(r), ["DUPLICATE", "NOT_A_HINDU_SHRINE"]);
});

test("edits are judged only on the fields they change", () => {
  const before = rec({
    slug: "e",
    source_url: "https://en.wikipedia.org/wiki/Bangalore",
    historical_claim: "Old claim kept from before the gate.",
  });
  const renamed = { ...before, name_en: "Renamed Temple" };
  assert.deepEqual(codes(analyzeTempleBatch([before], [renamed])), []);
  const newHistory = {
    ...before,
    historical_claim: "Built in 1500 by a chieftain.",
  };
  assert.deepEqual(codes(analyzeTempleBatch([before], [newHistory])), [
    "UNGROUNDED_CLAIM",
  ]);
});

test("oversized batches fail and surges and boilerplate warn", () => {
  const towns = Array.from(
    { length: 30 },
    (_, i) => `Placename${String.fromCharCode(65 + (i % 26))}${i}`,
  );
  const head = towns.map((t, i) =>
    rec({
      slug: `m${i}`,
      name_en: `Kali Mandir ${t}`,
      state_slug: "mizoram",
      latitude: 22 + i * 0.1,
      summary_en: `A hilltop rural Devi shrine in ${t} village of Siaha district near the border with evening lamps.`,
    }),
  );
  const r = analyzeTempleBatch([], head, {
    ...DEFAULT_GATE_CONFIG,
    maxNewRecords: 10,
    stateSurgeMinAdded: 20,
    templatedSkeletonMax: 20,
  });
  assert.ok(codes(r).includes("BATCH_TOO_LARGE"));
  const warnings = r.findings
    .filter((f) => f.severity === "warning")
    .map((f) => f.code);
  assert.ok(warnings.includes("STATE_SURGE"));
  assert.ok(warnings.includes("TEMPLATED_TEXT"));
});

// ── Circuits ────────────────────────────────────────────────────────────────

test("new circuits need a source, a state and stops that are known temples", () => {
  const states = new Set(["karnataka"]);
  const known = new Set(["hampi-virupaksha"]);
  const good = {
    slug: "new",
    stateSlug: "karnataka",
    sources: [
      {
        title: "Karnataka Tourism",
        url: "https://karnatakatourism.org/circuits/hampi",
      },
    ],
    waypoints: [{ templeSlug: "hampi-virupaksha" }],
  };
  assert.deepEqual(analyzeRouteBatch(new Set(), [good], known, states), []);
  const bad = { slug: "bad", waypoints: [{ templeSlug: "missing-temple" }] };
  const findings = analyzeRouteBatch(new Set(), [good, bad], known, states);
  assert.deepEqual(findings.map((f) => f.code).sort(), [
    "ROUTE_NO_STATE",
    "ROUTE_UNKNOWN_STOP",
    "ROUTE_UNSOURCED",
  ]);
  // Existing circuits are not re-judged.
  assert.deepEqual(
    analyzeRouteBatch(new Set(["bad"]), [bad], known, states),
    [],
  );
});
