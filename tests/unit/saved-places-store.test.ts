import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_LIST_ID,
  DEFAULT_LIST_NAME,
  LEGACY_IDS_KEY,
  LEGACY_NOTES_KEY,
  LEGACY_STORAGE_KEY,
  STORAGE_KEY_V1,
  STORAGE_KEY_V2,
  type ExportableTemple,
  type StorageLike,
  addDayInState,
  addSaveInState,
  buildItineraryJson,
  buildItineraryMarkdown,
  calculateRouteDistanceKm,
  clearActiveListInState,
  createEmptyState,
  createListInState,
  deleteListInState,
  getActiveList,
  getAllSavedTempleIds,
  getListDays,
  getTempleNote,
  isTempleSavedInList,
  isTempleVisitedInList,
  isValidV2State,
  loadAndMigrateState,
  moveStopToDayInState,
  moveTempleToListInState,
  registerTempleIdentityInState,
  removeDayInState,
  removeSaveFromAllListsInState,
  removeSaveInState,
  renameDayInState,
  renameListInState,
  reorderSavedInState,
  reorderStopInDaysInState,
  sanitizeV2State,
  setActiveListInState,
  setCustomNoteInState,
  setVisitedInState,
  toggleSaveInState,
  toggleVisitedInState,
} from "../../src/lib/saved-places/store";

function createMemoryStorage(
  initial: Record<string, string> = {},
): StorageLike & {
  dump: () => Record<string, string>;
} {
  const store = new Map<string, string>(Object.entries(initial));
  return {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, value);
    },
    dump: () => Object.fromEntries(store.entries()),
  };
}

describe("saved-places v2 store: migration", () => {
  it("returns empty default state when storage is empty or null", () => {
    const emptyNull = loadAndMigrateState(null, "2026-01-01T00:00:00Z");
    assert.equal(emptyNull.v, 2);
    assert.equal(emptyNull.activeListId, DEFAULT_LIST_ID);
    assert.equal(emptyNull.lists.length, 1);
    assert.equal(emptyNull.lists[0].name, DEFAULT_LIST_NAME);
    assert.deepEqual(emptyNull.lists[0].templeIds, []);

    const storage = createMemoryStorage();
    const empty = loadAndMigrateState(storage, "2026-01-01T00:00:00Z");
    assert.deepEqual(empty.lists[0].templeIds, []);
  });

  it("migrates v1 payload (bharatkshetra.saved-temple-ids.v1) with IDs and notes without data loss", () => {
    const storage = createMemoryStorage({
      [STORAGE_KEY_V1]: JSON.stringify({
        v: 1,
        ids: ["uuid-tirumala", "uuid-srikalahasti", "uuid-tirumala"],
        notes: {
          "uuid-tirumala": "Book 300 INR Special Entry Darshan",
          "uuid-srikalahasti": "Rahu-Ketu puja at 7:30 AM",
        },
        updatedAt: "2026-05-01T10:00:00Z",
      }),
    });

    const migrated = loadAndMigrateState(storage, "2026-06-01T00:00:00Z");
    assert.equal(migrated.v, 2);
    assert.equal(migrated.lists.length, 1);
    assert.equal(migrated.lists[0].id, DEFAULT_LIST_ID);
    assert.deepEqual(migrated.lists[0].templeIds, [
      "uuid-tirumala",
      "uuid-srikalahasti",
    ]);
    assert.equal(
      migrated.notes["uuid-tirumala"],
      "Book 300 INR Special Entry Darshan",
    );
    assert.equal(
      migrated.notes["uuid-srikalahasti"],
      "Rahu-Ketu puja at 7:30 AM",
    );
    // Persisted under v2 key automatically
    const storedV2 = storage.getItem(STORAGE_KEY_V2);
    assert.ok(storedV2);
    assert.equal(isValidV2State(JSON.parse(storedV2!)), true);
  });

  it("migrates legacy dvara.saved-temple-ids.v1 and dvara_saved_temples/notes payloads", () => {
    const storageLegacyV1 = createMemoryStorage({
      [LEGACY_STORAGE_KEY]: JSON.stringify({
        version: 1,
        templeIds: ["t1", "t2"],
      }),
    });
    const m1 = loadAndMigrateState(storageLegacyV1);
    assert.deepEqual(m1.lists[0].templeIds, ["t1", "t2"]);

    const storageLegacyKeys = createMemoryStorage({
      [LEGACY_IDS_KEY]: JSON.stringify(["t3", "t4"]),
      [LEGACY_NOTES_KEY]: JSON.stringify({ t3: "Morning abhishekam" }),
    });
    const m2 = loadAndMigrateState(storageLegacyKeys);
    assert.deepEqual(m2.lists[0].templeIds, ["t3", "t4"]);
    assert.equal(m2.notes["t3"], "Morning abhishekam");
  });

  it("reads existing v2 payload directly and ignores corrupt JSON", () => {
    const existing = {
      v: 2 as const,
      activeListId: "list-rayalaseema",
      lists: [
        {
          id: "default",
          name: "My Pilgrimage",
          templeIds: ["t1"],
          visited: { t1: true },
          createdAt: "2026-01-01T00:00:00Z",
          updatedAt: "2026-01-01T00:00:00Z",
        },
        {
          id: "list-rayalaseema",
          name: "Rayalaseema Yatra",
          templeIds: ["t2", "t3"],
          visited: { t2: true },
          createdAt: "2026-01-02T00:00:00Z",
          updatedAt: "2026-01-02T00:00:00Z",
        },
      ],
      notes: { t2: "Carry dhoti" },
      aliases: { "tirumala-slug": "t2" },
      updatedAt: "2026-01-02T00:00:00Z",
    };

    const storage = createMemoryStorage({
      [STORAGE_KEY_V2]: JSON.stringify(existing),
    });
    const loaded = loadAndMigrateState(storage);
    assert.equal(loaded.activeListId, "list-rayalaseema");
    assert.equal(loaded.lists.length, 2);
    assert.equal(loaded.lists[1].visited["t2"], true);

    const corrupt = createMemoryStorage({ [STORAGE_KEY_V2]: "{bad json" });
    const fallback = loadAndMigrateState(corrupt);
    assert.equal(fallback.lists.length, 1);
    assert.deepEqual(fallback.lists[0].templeIds, []);

    const arrayV1 = createMemoryStorage({
      [STORAGE_KEY_V1]: JSON.stringify(["a1", "a2"]),
    });
    const fromArray = loadAndMigrateState(arrayV1);
    assert.deepEqual(fromArray.lists[0].templeIds, ["a1", "a2"]);

    assert.equal(isValidV2State(null), false);
    assert.equal(isValidV2State({ v: 1 }), false);
    assert.equal(
      isValidV2State({
        v: 2,
        activeListId: "default",
        lists: [],
        notes: {},
        updatedAt: "",
      }),
      false,
    );
  });
});

describe("saved-places v2 store: named lists, reorder, visited, notes", () => {
  it("supports creating, switching, renaming, deleting lists, and moving temples across lists", () => {
    let state = createEmptyState("2026-01-01T00:00:00Z");
    state = addSaveInState(state, "t1");
    state = addSaveInState(state, "t2");
    state = setVisitedInState(state, "t1", true);

    // Empty name is a no-op
    assert.equal(createListInState(state, "   ").created, null);

    const { state: withNewList, created } = createListInState(
      state,
      "Rayalaseema 3-Day Yatra",
    );
    assert.ok(created);
    assert.equal(withNewList.lists.length, 2);
    assert.equal(withNewList.activeListId, created!.id);

    // Duplicate list name gets a unique suffix
    const dup = createListInState(withNewList, "Rayalaseema 3-Day Yatra");
    assert.ok(dup.created && dup.created.id !== created!.id);

    state = setActiveListInState(withNewList, DEFAULT_LIST_ID);
    assert.equal(getActiveList(state).id, DEFAULT_LIST_ID);
    // Switching to unknown list or already-active list is a no-op
    assert.equal(setActiveListInState(state, "nonexistent"), state);
    assert.equal(setActiveListInState(state, DEFAULT_LIST_ID), state);

    // Move to same or unknown list is a no-op
    assert.equal(
      moveTempleToListInState(state, "t1", DEFAULT_LIST_ID, DEFAULT_LIST_ID),
      state,
    );
    assert.equal(
      moveTempleToListInState(state, "t1", "missing-list", DEFAULT_LIST_ID),
      state,
    );

    // Move t1 from default list to Rayalaseema list (preserving visited status)
    state = moveTempleToListInState(state, "t1", created!.id, DEFAULT_LIST_ID);
    assert.equal(isTempleSavedInList(state, "t1", DEFAULT_LIST_ID), false);
    assert.equal(isTempleSavedInList(state, "t1", created!.id), true);
    assert.equal(isTempleVisitedInList(state, "t1", created!.id), true);

    // All saved IDs spans both lists without duplicates
    assert.deepEqual(getAllSavedTempleIds(state), ["t2", "t1"]);

    // Rename list (and blank rename is no-op)
    assert.equal(renameListInState(state, created!.id, "   "), state);
    state = renameListInState(state, created!.id, "Rayalaseema Yatra");
    assert.equal(
      state.lists.find((l) => l.id === created!.id)?.name,
      "Rayalaseema Yatra",
    );

    // Delete active list falls back to remaining list
    state = setActiveListInState(state, created!.id);
    state = deleteListInState(state, created!.id);
    assert.equal(state.lists.length, 1);
    assert.equal(state.activeListId, DEFAULT_LIST_ID);

    // Cannot delete the last remaining list
    const unchanged = deleteListInState(state, DEFAULT_LIST_ID);
    assert.equal(unchanged.lists.length, 1);
    // Single-temple distance is 0
    assert.equal(
      calculateRouteDistanceKm([{ coordinates: { lat: 13.6, lng: 79.3 } }]),
      0,
    );
  });

  it("reorders stops and updates route distance", () => {
    let state = createEmptyState();
    state = addSaveInState(state, "tirumala");
    state = addSaveInState(state, "vijayawada");
    state = addSaveInState(state, "srikalahasti");

    const coords: Record<string, { lat: number; lng: number }> = {
      tirumala: { lat: 13.6833, lng: 79.3472 },
      srikalahasti: { lat: 13.7498, lng: 79.6984 },
      vijayawada: { lat: 16.5151, lng: 80.6061 },
    };

    const distBefore = calculateRouteDistanceKm(
      getActiveList(state).templeIds.map((id) => ({ coordinates: coords[id] })),
    );

    // Move srikalahasti (index 2) up to index 1 (between tirumala and vijayawada)
    state = reorderSavedInState(state, 2, 1);
    assert.deepEqual(getActiveList(state).templeIds, [
      "tirumala",
      "srikalahasti",
      "vijayawada",
    ]);

    const distAfter = calculateRouteDistanceKm(
      getActiveList(state).templeIds.map((id) => ({ coordinates: coords[id] })),
    );
    assert.ok(distAfter < distBefore, "Optimized order should be shorter");

    // Out-of-bounds reorder is a no-op
    assert.equal(reorderSavedInState(state, 0, 99), state);
    assert.equal(reorderSavedInState(state, -1, 0), state);
  });

  it("toggles visited, stores notes, toggles save, and clears active list", () => {
    let state = createEmptyState();
    state = toggleSaveInState(state, "t1");
    assert.equal(isTempleSavedInList(state, "t1"), true);

    state = toggleVisitedInState(state, "t1");
    assert.equal(isTempleVisitedInList(state, "t1"), true);
    state = toggleVisitedInState(state, "t1");
    assert.equal(isTempleVisitedInList(state, "t1"), false);

    state = setCustomNoteInState(state, "t1", "Early morning darshan");
    assert.equal(getTempleNote(state, "t1"), "Early morning darshan");

    state = setCustomNoteInState(state, "t1", "");
    assert.equal(getTempleNote(state, "t1"), "");

    state = clearActiveListInState(state);
    assert.deepEqual(getActiveList(state).templeIds, []);
  });
});

describe("saved-places v2 store: canonical ID normalization (slug <-> UUID)", () => {
  it("normalizes saved slug to canonical UUID and removes reliably by UUID or slug", () => {
    let state = createEmptyState();
    // Simulate shared link saving a slug
    state = addSaveInState(state, "sri-venkateswara-swamy-temple");
    state = setCustomNoteInState(
      state,
      "sri-venkateswara-swamy-temple",
      "Special entry",
    );
    state = setVisitedInState(state, "sri-venkateswara-swamy-temple", true);

    // Register canonical UUID <-> slug mapping when API resolves the temple
    state = registerTempleIdentityInState(
      state,
      "11111111-1111-4111-8111-111111111111",
      "sri-venkateswara-swamy-temple",
    );

    assert.deepEqual(getActiveList(state).templeIds, [
      "11111111-1111-4111-8111-111111111111",
    ]);
    assert.equal(
      isTempleSavedInList(state, "11111111-1111-4111-8111-111111111111"),
      true,
    );
    assert.equal(
      isTempleSavedInList(state, "sri-venkateswara-swamy-temple"),
      true,
    );
    assert.equal(
      getTempleNote(state, "11111111-1111-4111-8111-111111111111"),
      "Special entry",
    );
    assert.equal(
      isTempleVisitedInList(state, "11111111-1111-4111-8111-111111111111"),
      true,
    );

    // Adding the same temple again by slug or UUID does not create duplicates
    state = addSaveInState(state, "sri-venkateswara-swamy-temple");
    assert.equal(getActiveList(state).templeIds.length, 1);

    // Removing by UUID succeeds on the first try
    state = removeSaveInState(state, "11111111-1111-4111-8111-111111111111");
    assert.equal(getActiveList(state).templeIds.length, 0);

    // Re-add by UUID and remove from all lists by slug
    state = addSaveInState(state, "11111111-1111-4111-8111-111111111111");
    state = removeSaveFromAllListsInState(
      state,
      "sri-venkateswara-swamy-temple",
    );
    assert.equal(getActiveList(state).templeIds.length, 0);
  });
});

describe("saved-places v2 store: JSON & Markdown exports", () => {
  const sampleTemples: ExportableTemple[] = [
    {
      id: "uuid-1",
      slug: "tirumala",
      name: "Sri Venkateswara Swamy Temple",
      nameTe: "శ్రీ వేంకటేశ్వర స్వామి దేవాలయం",
      deity: "Vaishnava",
      tradition: "Vaishnava",
      century: "9th Century CE",
      districtName: "Tirupati",
      locality: "Tirumala",
      coordinates: { lat: 13.6833, lng: 79.3472 },
      timings: "3:00 AM - 12:00 AM",
      dressCode: "Traditional attire",
    },
    {
      id: "uuid-2",
      slug: "srikalahasti",
      name: "Sri Kalahasteeswara Temple",
      nameTe: "శ్రీ కాళహస్తీశ్వర దేవాలయం",
      deity: "Shaiva",
      districtName: "Tirupati",
      locality: "Srikalahasti",
      coordinates: { lat: 13.7498, lng: 79.6984 },
    },
  ];

  it("includes list title, stop order, visited status, and notes in JSON and Markdown exports", () => {
    const visited = new Set(["uuid-1"]);
    const notes: Record<string, string> = {
      "uuid-1": "Book 300 INR Special Entry Darshan",
      "uuid-2": "Rahu-Ketu puja at 7:30 AM",
    };

    const json = buildItineraryJson({
      listName: "Rayalaseema 3-Day Yatra",
      temples: sampleTemples,
      isVisited: (id) => visited.has(id),
      getNote: (id) => notes[id] || "",
      generatedAt: "2026-12-18T00:00:00Z",
    });

    assert.equal(json.title, "Rayalaseema 3-Day Yatra");
    assert.equal(json.totalTemples, 2);
    assert.equal(json.visitedCount, 1);
    assert.ok(json.estimatedDistanceKm > 0);
    assert.equal(json.waypoints[0].stop, 1);
    assert.equal(json.waypoints[0].visited, true);
    assert.equal(json.waypoints[0].notes, "Book 300 INR Special Entry Darshan");
    assert.equal(json.waypoints[1].stop, 2);
    assert.equal(json.waypoints[1].visited, false);
    assert.equal(json.waypoints[1].notes, "Rahu-Ketu puja at 7:30 AM");

    const md = buildItineraryMarkdown({
      listName: "Rayalaseema 3-Day Yatra",
      temples: sampleTemples,
      isVisited: (id) => visited.has(id),
      getNote: (id) => notes[id] || "",
      dateLabel: "Friday, 18 December 2026",
    });

    assert.match(md, /# Rayalaseema 3-Day Yatra/);
    assert.match(md, /\*\*Visited\*\*: 1 of 2/);
    assert.match(md, /### 1\. Sri Venkateswara Swamy Temple/);
    assert.match(md, /\[x\] Visited/);
    assert.match(md, /Book 300 INR Special Entry Darshan/);
    assert.match(md, /### 2\. Sri Kalahasteeswara Temple/);
    assert.match(md, /\[ \] Want to Visit/);
    assert.match(md, /Rahu-Ketu puja at 7:30 AM/);
  });
});

describe("saved-places v2 store: multi-day itinerary buckets", () => {
  it("migrates legacy v2 payloads without days cleanly into Day 1 preserving stops and visited flags", () => {
    const legacyV2 = {
      v: 2 as const,
      activeListId: "default",
      lists: [
        {
          id: "default",
          name: "My Pilgrimage",
          templeIds: ["t1", "t2", "t3"],
          visited: { t1: true, t3: true },
          createdAt: "2026-01-01T00:00:00Z",
          updatedAt: "2026-01-02T00:00:00Z",
        },
      ],
      notes: { t2: "Morning darshan" },
      aliases: {},
      updatedAt: "2026-01-02T00:00:00Z",
    };

    const sanitized = sanitizeV2State(legacyV2);
    const list = sanitized.lists[0];
    assert.deepEqual(list.templeIds, ["t1", "t2", "t3"]);
    assert.equal(list.visited["t1"], true);
    assert.equal(list.visited["t3"], true);
    assert.ok(Array.isArray(list.days));
    assert.equal(list.days!.length, 1);
    assert.equal(list.days![0].id, "day-1");
    assert.equal(list.days![0].title, "Day 1");
    assert.deepEqual(list.days![0].templeIds, ["t1", "t2", "t3"]);
  });

  it("supports adding, renaming, and removing empty days while rejecting removal of non-empty or last day", () => {
    let state = createEmptyState("2026-01-01T00:00:00Z");
    state = addSaveInState(state, "t1");
    state = addSaveInState(state, "t2");

    // Add Day 2 and custom Day 3
    state = addDayInState(state);
    state = addDayInState(state, "Day 3: Return");
    let days = getListDays(getActiveList(state));
    assert.equal(days.length, 3);
    assert.equal(days[1].title, "Day 2");
    assert.equal(days[2].title, "Day 3: Return");

    // Rename Day 2 (blank rename is a no-op)
    assert.equal(renameDayInState(state, days[1].id, "   "), state);
    state = renameDayInState(state, days[1].id, "Day 2: Rayalaseema");
    days = getListDays(getActiveList(state));
    assert.equal(days[1].title, "Day 2: Rayalaseema");

    // Cannot remove Day 1 because it is non-empty
    const nonEmptyUnchanged = removeDayInState(state, days[0].id);
    assert.equal(nonEmptyUnchanged, state);

    // Can remove empty Day 3 and Day 2
    state = removeDayInState(state, days[2].id);
    state = removeDayInState(state, days[1].id);
    days = getListDays(getActiveList(state));
    assert.equal(days.length, 1);

    // Cannot remove the only remaining day even if empty
    state = clearActiveListInState(state);
    assert.equal(removeDayInState(state, "day-1"), state);
  });

  it("moves stops across days and reorders within/across days while keeping templeIds synchronized", () => {
    let state = createEmptyState("2026-01-01T00:00:00Z");
    state = addSaveInState(state, "t1");
    state = addSaveInState(state, "t2");
    state = addSaveInState(state, "t3");
    state = addDayInState(state); // day-2

    // Move t2 to Day 2
    state = moveStopToDayInState(state, "t2", "day-2");
    let list = getActiveList(state);
    assert.deepEqual(list.days![0].templeIds, ["t1", "t3"]);
    assert.deepEqual(list.days![1].templeIds, ["t2"]);
    assert.deepEqual(list.templeIds, ["t1", "t3", "t2"]);

    // Move t3 to Day 2 at index 0 (before t2)
    state = reorderStopInDaysInState(state, "day-1", 1, "day-2", 0);
    list = getActiveList(state);
    assert.deepEqual(list.days![0].templeIds, ["t1"]);
    assert.deepEqual(list.days![1].templeIds, ["t3", "t2"]);
    assert.deepEqual(list.templeIds, ["t1", "t3", "t2"]);

    // Reorder within Day 2 (swap t3 and t2)
    state = reorderStopInDaysInState(state, "day-2", 0, "day-2", 1);
    list = getActiveList(state);
    assert.deepEqual(list.days![1].templeIds, ["t2", "t3"]);
    assert.deepEqual(list.templeIds, ["t1", "t2", "t3"]);

    // Persisting and reloading via localStorage preserves day buckets
    const storage = createMemoryStorage({
      [STORAGE_KEY_V2]: JSON.stringify(state),
    });
    const reloaded = loadAndMigrateState(storage);
    const reloadedDays = getListDays(getActiveList(reloaded));
    assert.equal(reloadedDays.length, 2);
    assert.deepEqual(reloadedDays[0].templeIds, ["t1"]);
    assert.deepEqual(reloadedDays[1].templeIds, ["t2", "t3"]);
    assert.deepEqual(getActiveList(reloaded).templeIds, ["t1", "t2", "t3"]);
  });

  it("normalizes canonical temple IDs across day buckets without losing day assignments", () => {
    let state = createEmptyState();
    state = addSaveInState(state, "tirumala-slug");
    state = addDayInState(state);
    state = addSaveInState(
      state,
      "srikalahasti-slug",
      undefined,
      undefined,
      "day-2",
    );

    state = registerTempleIdentityInState(state, "uuid-2", "srikalahasti-slug");
    const days = getListDays(getActiveList(state));
    assert.deepEqual(days[0].templeIds, ["tirumala-slug"]);
    assert.deepEqual(days[1].templeIds, ["uuid-2"]);
    assert.deepEqual(getActiveList(state).templeIds, [
      "tirumala-slug",
      "uuid-2",
    ]);
  });

  it("exports day groupings, per-day distances, and visited state in JSON and Markdown", () => {
    const temples: ExportableTemple[] = [
      {
        id: "uuid-1",
        slug: "tirumala",
        name: "Sri Venkateswara Swamy Temple",
        deity: "Vaishnava",
        districtName: "Tirupati",
        locality: "Tirumala",
        coordinates: { lat: 13.6833, lng: 79.3472 },
      },
      {
        id: "uuid-2",
        slug: "srikalahasti",
        name: "Sri Kalahasteeswara Temple",
        deity: "Shaiva",
        districtName: "Tirupati",
        locality: "Srikalahasti",
        coordinates: { lat: 13.7498, lng: 79.6984 },
      },
      {
        id: "uuid-3",
        slug: "lepakshi",
        name: "Sri Veerabhadra Swamy Temple",
        deity: "Shaiva",
        districtName: "Sri Sathya Sai",
        locality: "Lepakshi",
        coordinates: { lat: 13.8037, lng: 77.6094 },
      },
    ];
    const days = [
      { id: "day-1", title: "Day 1", templeIds: ["uuid-1", "uuid-2"] },
      { id: "day-2", title: "Day 2", templeIds: ["uuid-3"] },
    ];
    const visited = new Set(["uuid-1", "uuid-3"]);

    const json = buildItineraryJson({
      listName: "Rayalaseema Yatra",
      temples,
      days,
      isVisited: (id) => visited.has(id),
      getNote: () => "",
      generatedAt: "2026-12-19T00:00:00Z",
    });

    assert.equal(json.dayCount, 2);
    assert.equal(json.days.length, 2);
    assert.equal(json.days[0].title, "Day 1");
    assert.equal(json.days[0].stopCount, 2);
    assert.equal(json.days[0].visitedCount, 1);
    assert.ok(json.days[0].estimatedDistanceKm > 0);
    assert.equal(json.days[1].title, "Day 2");
    assert.equal(json.days[1].stopCount, 1);
    assert.equal(json.days[1].visitedCount, 1);
    assert.equal(json.days[1].estimatedDistanceKm, 0);
    assert.equal(json.waypoints.length, 3);
    assert.equal(json.waypoints[2].dayTitle, "Day 2");

    const md = buildItineraryMarkdown({
      listName: "Rayalaseema Yatra",
      temples,
      days,
      isVisited: (id) => visited.has(id),
      getNote: () => "",
      dateLabel: "Saturday, 19 December 2026",
    });

    assert.match(md, /\*\*Days\*\*: 2/);
    assert.match(md, /## Day 1 \(2 Stops · ~\d+ km\)/);
    assert.match(md, /## Day 2 \(1 Stop · ~0 km\)/);
    assert.match(md, /### 3\. Sri Veerabhadra Swamy Temple/);
  });
});
