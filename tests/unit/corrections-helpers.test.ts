import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  CORRECTION_CATEGORIES,
  CORRECTION_CATEGORY_LABELS,
  buildCorrectionHref,
  clearCorrectionDraft,
  formatWaitDuration,
  getCorrectionDraftKey,
  loadCorrectionDraft,
  parseCorrectionCategory,
  parseRetryAfterSeconds,
  saveCorrectionDraft,
  type StorageLike,
} from "../../src/lib/corrections-helpers";
import { MIGRATIONS } from "../../src/lib/db/migrate";

function createMemoryStorage(): StorageLike & { store: Map<string, string> } {
  const store = new Map<string, string>();
  return {
    store,
    getItem: (key) => (store.has(key) ? store.get(key)! : null),
    setItem: (key, value) => {
      store.set(key, value);
    },
    removeItem: (key) => {
      store.delete(key);
    },
  };
}

test("parseCorrectionCategory accepts every known category and falls back safely", () => {
  for (const cat of CORRECTION_CATEGORIES) {
    assert.equal(parseCorrectionCategory(cat), cat);
    assert.ok(CORRECTION_CATEGORY_LABELS[cat].length > 0);
  }
  assert.equal(parseCorrectionCategory("unknown_cat"), "sthala_purana");
  assert.equal(parseCorrectionCategory(undefined, "logistics"), "logistics");
  assert.equal(parseCorrectionCategory(null, "coordinates"), "coordinates");
});

test("buildCorrectionHref encodes templeId, temple slug, and optional category", () => {
  assert.equal(
    buildCorrectionHref({
      templeId: "123e4567-e89b-12d3-a456-426614174000",
      templeSlug: "tirumala-venkateswara",
      category: "coordinates",
    }),
    "/corrections?templeId=123e4567-e89b-12d3-a456-426614174000&temple=tirumala-venkateswara&category=coordinates",
  );
  assert.equal(
    buildCorrectionHref({
      templeId: "t-1",
      templeSlug: "srisailam",
    }),
    "/corrections?templeId=t-1&temple=srisailam",
  );
});

test("sessionStorage draft helpers scope by temple, persist fields, exclude captcha tokens, and clear on submit", () => {
  assert.equal(
    getCorrectionDraftKey("tirumala"),
    "bk:correction-draft:tirumala",
  );
  assert.equal(getCorrectionDraftKey("  "), "bk:correction-draft:general");
  assert.equal(getCorrectionDraftKey(null), "bk:correction-draft:general");

  const storage = createMemoryStorage();
  const key = getCorrectionDraftKey("tirumala");

  saveCorrectionDraft(storage, key, {
    templeId: "uuid-1",
    templeName: "Sri Venkateswara Swamy Temple",
    templeSlug: "tirumala",
    templeStateSlug: "andhra-pradesh",
    submittedBy: "Dr. K. Ramanathan",
    email: "ramanathan@example.edu",
    category: "logistics",
    proposedChanges: "Updated Suprabhatam reporting time to 02:15 AM.",
    sourceReferences: "TTD Circular 2025-04",
    ...({ captchaToken: "secret-turnstile-token" } as Record<string, unknown>),
  });

  const raw = storage.store.get(key);
  assert.ok(raw);
  assert.doesNotMatch(raw, /captchaToken|secret-turnstile-token/);

  const loaded = loadCorrectionDraft(storage, key);
  assert.deepEqual(loaded, {
    templeId: "uuid-1",
    templeName: "Sri Venkateswara Swamy Temple",
    templeSlug: "tirumala",
    templeStateSlug: "andhra-pradesh",
    submittedBy: "Dr. K. Ramanathan",
    email: "ramanathan@example.edu",
    category: "logistics",
    proposedChanges: "Updated Suprabhatam reporting time to 02:15 AM.",
    sourceReferences: "TTD Circular 2025-04",
  });

  clearCorrectionDraft(storage, key);
  assert.equal(loadCorrectionDraft(storage, key), null);
});

test("sessionStorage draft helpers handle null, corrupt JSON, and throwing storage gracefully", () => {
  assert.equal(loadCorrectionDraft(null, "k"), null);
  saveCorrectionDraft(null, "k", {
    templeId: "",
    templeName: "",
    submittedBy: "",
    email: "",
    category: "other",
    proposedChanges: "",
    sourceReferences: "",
  });
  clearCorrectionDraft(null, "k");

  const storage = createMemoryStorage();
  storage.store.set("bad-json", "{not valid json");
  assert.equal(loadCorrectionDraft(storage, "bad-json"), null);

  storage.store.set("primitive-json", "42");
  assert.equal(loadCorrectionDraft(storage, "primitive-json"), null);

  const throwingStorage: StorageLike = {
    getItem() {
      throw new Error("blocked");
    },
    setItem() {
      throw new Error("quota");
    },
    removeItem() {
      throw new Error("blocked");
    },
  };
  assert.equal(loadCorrectionDraft(throwingStorage, "k"), null);
  assert.doesNotThrow(() =>
    saveCorrectionDraft(throwingStorage, "k", {
      templeId: "",
      templeName: "Test",
      submittedBy: "A",
      email: "a@b.c",
      category: "other",
      proposedChanges: "Details here",
      sourceReferences: "",
    }),
  );
  assert.doesNotThrow(() => clearCorrectionDraft(throwingStorage, "k"));
});

test("parseRetryAfterSeconds handles numeric seconds, HTTP dates, and invalid values", () => {
  const now = Date.UTC(2026, 0, 1, 12, 0, 0);
  assert.equal(parseRetryAfterSeconds("45", now), 45);
  assert.equal(parseRetryAfterSeconds(" 120 ", now), 120);
  assert.equal(parseRetryAfterSeconds("0", now, 60), 60);
  assert.equal(parseRetryAfterSeconds("", now, 60), 60);
  assert.equal(parseRetryAfterSeconds(null, now, 60), 60);
  assert.equal(parseRetryAfterSeconds("not-a-date", now, 60), 60);

  const futureDate = new Date(now + 90_000).toUTCString();
  assert.equal(parseRetryAfterSeconds(futureDate, now), 90);

  const pastDate = new Date(now - 5_000).toUTCString();
  assert.equal(parseRetryAfterSeconds(pastDate, now), 1);
});

test("formatWaitDuration formats seconds and minutes in plain language", () => {
  assert.equal(formatWaitDuration(0), "1 second");
  assert.equal(formatWaitDuration(1), "1 second");
  assert.equal(formatWaitDuration(45), "45 seconds");
  assert.equal(formatWaitDuration(60), "1 minute");
  assert.equal(formatWaitDuration(61), "1 minute 1 second");
  assert.equal(formatWaitDuration(90), "1 minute 30 seconds");
  assert.equal(formatWaitDuration(120), "2 minutes");
  assert.equal(formatWaitDuration(135), "2 minutes 15 seconds");
});

test("v015_correction_submitted_by migration is registered and submitCorrection persists reported_name and submitted_by", () => {
  assert.ok(
    MIGRATIONS.some((m) => m.name === "v015_correction_submitted_by"),
    "v015_correction_submitted_by must be registered in MIGRATIONS",
  );
  const serviceSrc = readFileSync(
    "src/lib/services/public-catalog-service.ts",
    "utf8",
  );
  assert.match(serviceSrc, /reported_name:\s*input\.templeName/);
  assert.match(serviceSrc, /submitted_by:\s*input\.submittedBy/);
  assert.match(serviceSrc, /status:\s*"new"/);
});
