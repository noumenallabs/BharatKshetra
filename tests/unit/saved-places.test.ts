import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  addSavedId,
  buildResolvedNotesMap,
  extractScheduleHours,
  getAliasesForId,
  getCanonicalId,
  isTempleSaved,
  normalizeSavedState,
  removeSavedId,
  setNormalizedNote,
  toggleSavedId,
  type TempleIdentity,
} from "../../src/lib/saved-places";

const TIRUMALA: TempleIdentity = {
  id: "11111111-1111-4111-8111-111111111111",
  slug: "sri-venkateswara-swamy-temple-tirumala",
};

const SRISAILAM: TempleIdentity = {
  id: "22222222-2222-4222-8222-222222222222",
  slug: "sri-bhramaramba-mallikarjuna-swamy-temple-srisailam",
};

const RESOLVED: Record<string, TempleIdentity> = {
  [TIRUMALA.id]: TIRUMALA,
  [TIRUMALA.slug]: TIRUMALA,
  [SRISAILAM.id]: SRISAILAM,
  [SRISAILAM.slug]: SRISAILAM,
};

describe("saved-places ID normalization", () => {
  it("resolves aliases and canonical IDs for both UUID and slug", () => {
    const aliases = getAliasesForId(TIRUMALA.slug, RESOLVED);
    assert.ok(aliases.has(TIRUMALA.id));
    assert.ok(aliases.has(TIRUMALA.slug));
    assert.equal(getCanonicalId(TIRUMALA.slug, RESOLVED), TIRUMALA.id);
    assert.equal(getCanonicalId(TIRUMALA.id, RESOLVED), TIRUMALA.id);
    assert.equal(getCanonicalId("unknown-slug", RESOLVED), "unknown-slug");
    assert.equal(getAliasesForId("", RESOLVED).size, 0);
  });

  it("matches saved temples regardless of whether stored as UUID or slug", () => {
    assert.equal(isTempleSaved([TIRUMALA.slug], TIRUMALA.id, RESOLVED), true);
    assert.equal(isTempleSaved([TIRUMALA.id], TIRUMALA.slug, RESOLVED), true);
    assert.equal(isTempleSaved([TIRUMALA.id], SRISAILAM.slug, RESOLVED), false);
    assert.equal(isTempleSaved([TIRUMALA.id], "", RESOLVED), false);
  });

  it("prevents duplicate saves when adding by UUID after slug or slug after UUID", () => {
    const afterSlug = addSavedId([TIRUMALA.slug], TIRUMALA.id, RESOLVED);
    assert.deepEqual(afterSlug, [TIRUMALA.slug]);

    const afterUuid = addSavedId([TIRUMALA.id], TIRUMALA.slug, RESOLVED);
    assert.deepEqual(afterUuid, [TIRUMALA.id]);

    const addedNew = addSavedId([TIRUMALA.id], SRISAILAM.slug, RESOLVED);
    assert.deepEqual(addedNew, [TIRUMALA.id, SRISAILAM.id]);

    assert.deepEqual(addSavedId([TIRUMALA.id], "", RESOLVED), [TIRUMALA.id]);
  });

  it("removes slug-saved temples when called with UUID and vice versa", () => {
    assert.deepEqual(
      removeSavedId([TIRUMALA.slug, SRISAILAM.slug], TIRUMALA.id, RESOLVED),
      [SRISAILAM.slug],
    );
    assert.deepEqual(
      removeSavedId([TIRUMALA.id, SRISAILAM.id], SRISAILAM.slug, RESOLVED),
      [TIRUMALA.id],
    );
    assert.deepEqual(removeSavedId([TIRUMALA.id], "", RESOLVED), [TIRUMALA.id]);
  });

  it("toggles saved state cleanly across UUID and slug aliases", () => {
    const removed = toggleSavedId([TIRUMALA.slug], TIRUMALA.id, RESOLVED);
    assert.deepEqual(removed, []);

    const added = toggleSavedId([], TIRUMALA.slug, RESOLVED);
    assert.deepEqual(added, [TIRUMALA.id]);

    assert.deepEqual(toggleSavedId([TIRUMALA.id], "", RESOLVED), [TIRUMALA.id]);
  });

  it("normalizes and deduplicates mixed UUID/slug state and migrates notes", () => {
    const initial = {
      v: 1 as const,
      ids: [TIRUMALA.slug, TIRUMALA.id, SRISAILAM.slug],
      notes: {
        [TIRUMALA.slug]: "Early morning Supatham darshan",
        [SRISAILAM.slug]: "Book Sparsha darshan",
      },
      updatedAt: "2026-01-01T00:00:00.000Z",
    };

    const { next, changed } = normalizeSavedState(initial, RESOLVED);
    assert.equal(changed, true);
    assert.deepEqual(next.ids, [TIRUMALA.id, SRISAILAM.id]);
    assert.deepEqual(next.notes, {
      [TIRUMALA.id]: "Early morning Supatham darshan",
      [SRISAILAM.id]: "Book Sparsha darshan",
    });

    const secondPass = normalizeSavedState(next, RESOLVED);
    assert.equal(secondPass.changed, false);
    assert.strictEqual(secondPass.next, next);
  });

  it("prefers existing non-empty canonical notes over alias notes during normalization", () => {
    const initial = {
      v: 1 as const,
      ids: [TIRUMALA.id],
      notes: {
        [TIRUMALA.slug]: "Old slug note",
        [TIRUMALA.id]: "Newer canonical note",
      },
      updatedAt: "2026-01-01T00:00:00.000Z",
    };

    const { next, changed } = normalizeSavedState(initial, RESOLVED);
    assert.equal(changed, true);
    assert.equal(next.notes[TIRUMALA.id], "Newer canonical note");
  });

  it("sets notes on canonical IDs and exposes lookups for both UUID and slug", () => {
    const updated = setNormalizedNote(
      { [TIRUMALA.slug]: "Old note" },
      TIRUMALA.id,
      "Wear traditional attire",
      RESOLVED,
    );
    assert.deepEqual(updated, { [TIRUMALA.id]: "Wear traditional attire" });

    const expanded = buildResolvedNotesMap(updated, RESOLVED);
    assert.equal(expanded[TIRUMALA.id], "Wear traditional attire");
    assert.equal(expanded[TIRUMALA.slug], "Wear traditional attire");
  });
});

describe("extractScheduleHours", () => {
  it("extracts morning and evening hours from scheduleWindows snake_case fields", () => {
    const hours = extractScheduleHours({
      scheduleWindows: [
        { opens_at: "06:00", closes_at: "12:30", label: "Morning" },
        { opens_at: "16:00", closes_at: "20:30", label: "Evening" },
      ],
    });
    assert.deepEqual(hours, {
      morning: "06:00 – 12:30",
      evening: "16:00 – 20:30",
    });
  });

  it("deduplicates 7-day schedule.weekly camelCase rows into morning and evening", () => {
    const weekly = [0, 1, 2, 3, 4, 5, 6].flatMap((dayOfWeek) => [
      {
        dayOfWeek,
        opensAt: "05:30",
        closesAt: "12:00",
        label: "Morning Darshan",
      },
      {
        dayOfWeek,
        opensAt: "16:30",
        closesAt: "21:00",
        label: "Evening Darshan",
      },
    ]);
    const hours = extractScheduleHours({ schedule: { weekly } });
    assert.deepEqual(hours, {
      morning: "05:30 – 12:00",
      evening: "16:30 – 21:00",
    });
  });

  it("assigns second distinct window to evening when labels are absent", () => {
    const hours = extractScheduleHours({
      schedule: {
        windows: [
          { opens_at: "6:00 AM", closes_at: "12:00 PM" },
          { opens_at: "4:00 PM", closes_at: "8:30 PM" },
        ],
      },
    });
    assert.deepEqual(hours, {
      morning: "6:00 AM – 12:00 PM",
      evening: "4:00 PM – 8:30 PM",
    });
  });

  it("handles single window, visit fallbacks, and empty data safely", () => {
    assert.deepEqual(
      extractScheduleHours({
        scheduleWindows: [{ opens_at: "06:00", closes_at: "12:00" }],
      }),
      { morning: "06:00 – 12:00", evening: undefined },
    );
    assert.deepEqual(
      extractScheduleHours({
        visit: { morning: "6:00 AM - 12:00 PM", evening: "5:00 PM - 8:00 PM" },
      }),
      { morning: "6:00 AM - 12:00 PM", evening: "5:00 PM - 8:00 PM" },
    );
    assert.deepEqual(extractScheduleHours(null), {});
  });
});
