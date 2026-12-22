import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  CORRECTION_CATEGORIES,
  CORRECTION_CATEGORY_LABELS,
  CORRECTION_CATEGORY_LABELS_TE,
  MAX_RECENT_SUBMISSIONS,
  RECENT_SUBMISSIONS_STORAGE_NAME,
  buildCorrectionHref,
  clearCorrectionDraft,
  clearRecentSubmissions,
  formatMissingTempleProposedChanges,
  formatShortReferenceId,
  formatWaitDuration,
  getCorrectionDraftKey,
  isValidCorrectionId,
  loadCorrectionDraft,
  loadRecentSubmissions,
  normalizeCorrectionStatus,
  parseCorrectionCategory,
  parseRetryAfterSeconds,
  saveCorrectionDraft,
  saveRecentSubmission,
  type StorageLike,
} from "../../src/lib/corrections-helpers";
import { correctionSubmissionSchema } from "../../src/lib/validations";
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

test("v016_correction_submitted_by migration is registered and submitCorrection persists reported_name and submitted_by", () => {
  assert.ok(
    MIGRATIONS.some((m) => m.name === "v016_correction_submitted_by"),
    "v016_correction_submitted_by must be registered in MIGRATIONS",
  );
  const serviceSrc = readFileSync(
    "src/lib/services/public-catalog-service.ts",
    "utf8",
  );
  assert.match(serviceSrc, /reported_name:\s*input\.templeName/);
  assert.match(serviceSrc, /submitted_by:\s*input\.submittedBy/);
  assert.match(serviceSrc, /status:\s*"new"/);
});

test("normalizeCorrectionStatus maps all DB statuses identically to admin vocabulary", () => {
  assert.equal(normalizeCorrectionStatus("new"), "pending");
  assert.equal(normalizeCorrectionStatus("needs_source"), "pending");
  assert.equal(normalizeCorrectionStatus("pending"), "pending");
  assert.equal(normalizeCorrectionStatus("triaged"), "in_review");
  assert.equal(normalizeCorrectionStatus("in_review"), "in_review");
  assert.equal(normalizeCorrectionStatus("accepted"), "approved");
  assert.equal(normalizeCorrectionStatus("applied"), "approved");
  assert.equal(normalizeCorrectionStatus("closed"), "approved");
  assert.equal(normalizeCorrectionStatus("approved"), "approved");
  assert.equal(normalizeCorrectionStatus("rejected"), "rejected");
  assert.equal(normalizeCorrectionStatus("duplicate"), "rejected");
  assert.equal(normalizeCorrectionStatus(null), "pending");
  assert.equal(normalizeCorrectionStatus("unknown_state"), "pending");
});

test("isValidCorrectionId and formatShortReferenceId validate and truncate UUIDs", () => {
  const validId = "01947c2e-8a11-7d2f-b34a-9f12c0e5a811";
  assert.equal(isValidCorrectionId(validId), true);
  assert.equal(isValidCorrectionId(`  ${validId}  `), true);
  assert.equal(isValidCorrectionId("not-a-uuid"), false);
  assert.equal(isValidCorrectionId(""), false);
  assert.equal(isValidCorrectionId(null), false);

  assert.equal(formatShortReferenceId(validId), "01947c2e...a811");
  assert.equal(formatShortReferenceId("short-id"), "short-id");
});

test("recent submissions localStorage tracker persists only non-PII fields, deduplicates, caps at 20, and clears", () => {
  const storage = createMemoryStorage();
  assert.deepEqual(loadRecentSubmissions(storage), []);
  assert.deepEqual(loadRecentSubmissions(null), []);

  // Save 25 items; verify cap at MAX_RECENT_SUBMISSIONS (20) and newest-first order
  for (let i = 1; i <= 25; i += 1) {
    saveRecentSubmission(storage, {
      id: `01947c2e-8a11-7d2f-b34a-9f12c0e5a${String(i).padStart(3, "0")}`,
      templeName: `Temple ${i}`,
      category: i % 2 === 0 ? "missing_temple" : "epigraphy",
      submittedAt: `2026-12-19T12:00:${String(i).padStart(2, "0")}Z`,
      ...({
        email: "contributor@example.com",
        captchaToken: "turnstile-secret",
      } as Record<string, unknown>),
    });
  }

  const raw = storage.store.get(RECENT_SUBMISSIONS_STORAGE_NAME) || "";
  assert.doesNotMatch(raw, /contributor@example\.com|turnstile-secret/);

  const loaded = loadRecentSubmissions(storage);
  assert.equal(loaded.length, MAX_RECENT_SUBMISSIONS);
  assert.equal(loaded[0].templeName, "Temple 25");
  assert.equal(loaded[MAX_RECENT_SUBMISSIONS - 1].templeName, "Temple 6");

  // Re-saving an existing ID moves it to the top without duplicating
  const updated = saveRecentSubmission(storage, {
    id: loaded[5].id,
    templeName: "Updated Temple Name",
    category: "sthala_purana",
    submittedAt: "2026-12-20T00:00:00Z",
  });
  assert.equal(updated.length, MAX_RECENT_SUBMISSIONS);
  assert.equal(updated[0].id, loaded[5].id);
  assert.equal(updated[0].templeName, "Updated Temple Name");

  clearRecentSubmissions(storage);
  assert.deepEqual(loadRecentSubmissions(storage), []);

  // Corrupt or throwing storage degrades gracefully
  storage.store.set(RECENT_SUBMISSIONS_STORAGE_NAME, "{bad");
  assert.deepEqual(loadRecentSubmissions(storage), []);
  storage.store.set(
    RECENT_SUBMISSIONS_STORAGE_NAME,
    JSON.stringify([{ bad: 1 }, null]),
  );
  assert.deepEqual(loadRecentSubmissions(storage), []);
});

test("formatMissingTempleProposedChanges formats structured fields cleanly and avoids double-prepending", () => {
  for (const cat of CORRECTION_CATEGORIES) {
    assert.ok(CORRECTION_CATEGORY_LABELS_TE[cat].length > 0);
  }

  const formatted = formatMissingTempleProposedChanges(
    "16th-century Vijayanagara mandapa with granite pillars.",
    {
      state: "Andhra Pradesh",
      district: "Kadapa",
      latitude: 14.3958,
      longitude: 79.0265,
      primaryDeity: "Sri Rama",
      photoReference: {
        url: "https://commons.wikimedia.org/wiki/File:Vontimitta.jpg",
        license: "CC BY-SA 4.0",
        credit: "Wikimedia Contributor",
      },
    },
  );

  assert.match(formatted, /State: Andhra Pradesh/);
  assert.match(formatted, /District: Kadapa/);
  assert.match(formatted, /Coordinates: 14\.3958, 79\.0265/);
  assert.match(formatted, /Primary Deity: Sri Rama/);
  assert.match(
    formatted,
    /Photo Reference: https:\/\/commons\.wikimedia\.org\/wiki\/File:Vontimitta\.jpg \(CC BY-SA 4\.0; Credit: Wikimedia Contributor\)/,
  );
  assert.match(formatted, /16th-century Vijayanagara mandapa/);

  // Idempotent when called again on already-formatted text
  assert.equal(
    formatMissingTempleProposedChanges(formatted, {
      state: "Andhra Pradesh",
      district: "Kadapa",
      latitude: 14.3958,
      longitude: 79.0265,
      primaryDeity: "Sri Rama",
      photoReference: {
        url: "https://commons.wikimedia.org/wiki/File:Vontimitta.jpg",
        license: "CC BY-SA 4.0",
        credit: "Wikimedia Contributor",
      },
    }),
    formatted,
  );
});

test("correctionSubmissionSchema validates missing_temple payloads, coordinates pairs, and photo credits", () => {
  const validMissing = correctionSubmissionSchema.safeParse({
    templeName: "Sri Kodandarama Swamy Temple",
    submittedBy: "Dr. K. Ramanathan",
    email: "ramanathan@example.edu",
    category: "missing_temple",
    proposedChanges:
      "16th-century Vijayanagara temple built during Chola-Vijayanagara transition.",
    sourceReferences: "ASI Kadapa Survey Vol. II",
    missingTemple: {
      state: "Andhra Pradesh",
      district: "Kadapa",
      latitude: 14.3958,
      longitude: 79.0265,
      primaryDeity: "Sri Rama",
      photoReference: {
        url: "https://commons.wikimedia.org/wiki/File:Vontimitta.jpg",
        license: "CC BY-SA 4.0",
        credit: "Photo by A. Rao",
      },
    },
  });
  assert.equal(validMissing.success, true);

  // Rejects latitude without longitude
  const partialCoords = correctionSubmissionSchema.safeParse({
    templeName: "Test Temple",
    submittedBy: "A. Rao",
    email: "a@example.com",
    category: "missing_temple",
    proposedChanges: "Valid length historical description for test temple.",
    missingTemple: {
      state: "Andhra Pradesh",
      district: "Kadapa",
      latitude: 14.3958,
    },
  });
  assert.equal(partialCoords.success, false);

  // Rejects photoReference without credit
  const missingCredit = correctionSubmissionSchema.safeParse({
    templeName: "Test Temple",
    submittedBy: "A. Rao",
    email: "a@example.com",
    category: "missing_temple",
    proposedChanges: "Valid length historical description for test temple.",
    missingTemple: {
      state: "Andhra Pradesh",
      district: "Kadapa",
      photoReference: {
        url: "https://commons.wikimedia.org/wiki/File:Vontimitta.jpg",
        license: "CC BY-SA 4.0",
        credit: "",
      },
    },
  });
  assert.equal(missingCredit.success, false);
});

test("GET /api/v1/corrections/[id] route and public status query omit PII fields", () => {
  const routeSrc = readFileSync(
    "src/app/api/v1/corrections/[id]/route.ts",
    "utf8",
  );
  assert.match(routeSrc, /GET_correctionById as GET/);

  const serviceSrc = readFileSync(
    "src/lib/services/public-catalog-service.ts",
    "utf8",
  );
  const statusMethodMatch = serviceSrc.match(
    /async getCorrectionStatus[\s\S]*?return \{[\s\S]*?\};/,
  );
  assert.ok(statusMethodMatch, "getCorrectionStatus method must exist");
  assert.doesNotMatch(
    statusMethodMatch[0],
    /contact_email|submitted_by|reviewed_by|\.notes/,
  );
});
