import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  MAX_RECENT_SEARCHES,
  RECENT_SEARCHES_STORAGE_NAME,
  clearRecentSearches,
  loadRecentSearches,
  removeRecentSearch,
  saveRecentSearch,
} from "../../src/lib/search/recent-searches";

function createMemoryStorage(initial: Record<string, string> = {}): Storage {
  const map = new Map<string, string>(Object.entries(initial));
  return {
    get length() {
      return map.size;
    },
    clear() {
      map.clear();
    },
    getItem(key: string) {
      return map.has(key) ? (map.get(key) ?? null) : null;
    },
    key(index: number) {
      return Array.from(map.keys())[index] ?? null;
    },
    removeItem(key: string) {
      map.delete(key);
    },
    setItem(key: string, value: string) {
      map.set(key, value);
    },
  };
}

function createThrowingStorage(): Storage {
  const err = () => {
    throw new Error("Storage quota exceeded or blocked");
  };
  return {
    get length() {
      return 0;
    },
    clear: err,
    getItem: err,
    key: () => null,
    removeItem: err,
    setItem: err,
  };
}

describe("recent searches localStorage helper", () => {
  it("stores, deduplicates case-insensitively, and orders newest first", () => {
    const store = createMemoryStorage();

    saveRecentSearch(
      { kind: "query", label: "Tirumala", query: "Tirumala" },
      store,
    );
    saveRecentSearch(
      { kind: "query", label: "Srisailam", query: "Srisailam" },
      store,
    );
    const updated = saveRecentSearch(
      { kind: "query", label: "tirumala", query: "  tirumala  " },
      store,
    );

    assert.equal(updated.length, 2);
    assert.equal(updated[0].label, "tirumala");
    assert.equal(updated[0].query, "tirumala");
    assert.equal(updated[1].label, "Srisailam");

    const reloaded = loadRecentSearches(store);
    assert.equal(reloaded.length, 2);
    assert.equal(reloaded[0].id, "query:tirumala");
  });

  it("caps stored entries at 6 items", () => {
    const store = createMemoryStorage();
    const terms = [
      "Tirupati",
      "Srisailam",
      "Varanasi",
      "Madurai",
      "Kanchipuram",
      "Puri",
      "Hampi",
      "Kedarnath",
    ];
    for (const term of terms) {
      saveRecentSearch({ kind: "query", label: term, query: term }, store);
    }

    const items = loadRecentSearches(store);
    assert.equal(items.length, MAX_RECENT_SEARCHES);
    assert.equal(items[0].label, "Kedarnath");
    assert.equal(items[MAX_RECENT_SEARCHES - 1].label, "Varanasi");
  });

  it("supports visited items, single-item removal, and clearing all", () => {
    const store = createMemoryStorage();

    saveRecentSearch(
      {
        id: "temple:srisailam-mallikarjuna",
        kind: "temple",
        label: "Srisailam Mallikarjuna",
        labelTe: "శ్రీశైలం మల్లికార్జున",
        subtitle: "Nandyal, Andhra Pradesh",
        href: "/temples/srisailam-mallikarjuna",
      },
      store,
    );
    saveRecentSearch(
      { kind: "query", label: "Tirupati", query: "Tirupati" },
      store,
    );

    const afterRemove = removeRecentSearch(
      "temple:srisailam-mallikarjuna",
      store,
    );
    assert.equal(afterRemove.length, 1);
    assert.equal(afterRemove[0].label, "Tirupati");

    const afterClear = clearRecentSearches(store);
    assert.deepEqual(afterClear, []);
    assert.equal(store.getItem(RECENT_SEARCHES_STORAGE_NAME), null);
  });

  it("ignores empty queries and visited items missing href", () => {
    const store = createMemoryStorage();
    assert.deepEqual(
      saveRecentSearch({ kind: "query", label: "   ", query: "   " }, store),
      [],
    );
    assert.deepEqual(
      saveRecentSearch({ kind: "temple", label: "Missing Href" }, store),
      [],
    );
  });

  it("degrades safely when localStorage is blocked, throws, or contains corrupt JSON", () => {
    const throwing = createThrowingStorage();
    assert.deepEqual(loadRecentSearches(throwing), []);
    assert.doesNotThrow(() =>
      saveRecentSearch(
        { kind: "query", label: "Hampi", query: "Hampi" },
        throwing,
      ),
    );
    assert.doesNotThrow(() => removeRecentSearch("query:hampi", throwing));
    assert.doesNotThrow(() => clearRecentSearches(throwing));

    const corrupt = createMemoryStorage({
      [RECENT_SEARCHES_STORAGE_NAME]: "{not-valid-json",
    });
    assert.deepEqual(loadRecentSearches(corrupt), []);

    const nonArray = createMemoryStorage({
      [RECENT_SEARCHES_STORAGE_NAME]: JSON.stringify({ foo: "bar" }),
    });
    assert.deepEqual(loadRecentSearches(nonArray), []);

    const mixed = createMemoryStorage({
      [RECENT_SEARCHES_STORAGE_NAME]: JSON.stringify([
        null,
        { id: "", label: "Bad", kind: "query", query: "Bad", timestamp: 1 },
        {
          id: "bad-kind",
          label: "Bad",
          kind: "unknown",
          href: "/x",
          timestamp: 1,
        },
        { id: "missing-href", label: "Bad", kind: "temple", timestamp: 1 },
        {
          id: "query:valid",
          label: "Valid",
          kind: "query",
          query: "Valid",
          timestamp: 10,
        },
      ]),
    });
    const loaded = loadRecentSearches(mixed);
    assert.equal(loaded.length, 1);
    assert.equal(loaded[0].id, "query:valid");
  });
});
