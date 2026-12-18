import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  filterSearchResults,
  mapApiSearchItems,
} from "../../src/lib/search/search-page-helpers";

describe("mapApiSearchItems", () => {
  it("preserves kind=state as type=state and maps temple deity and settings metadata", () => {
    const mapped = mapApiSearchItems([
      {
        id: "t-1",
        kind: "temple",
        slug: "mallikarjuna-swamy",
        title: "Mallikarjuna Swamy Temple",
        titleTe: "మల్లికార్జున స్వామి",
        subtitle: "Srisailam • Nandyal • Andhra Pradesh",
        stateSlug: "andhra-pradesh",
        districtSlug: "nandyal",
        districtName: "Nandyal",
        deity: "Shaiva",
        setting: "Hill / Mountain Sanctuary",
        settings: ["Hill / Mountain Sanctuary", "Forest Sanctuary"],
      },
      {
        id: "s-1",
        kind: "state",
        slug: "andhra-pradesh",
        title: "Andhra Pradesh",
        titleTe: "ఆంధ్రప్రదేశ్",
        subtitle: "State",
        stateSlug: "andhra-pradesh",
        districtSlug: "",
      },
      {
        id: "d-1",
        kind: "district",
        slug: "nandyal",
        title: "Nandyal",
        subtitle: "NDL District • Andhra Pradesh",
        stateSlug: "andhra-pradesh",
        districtSlug: "nandyal",
      },
      {
        id: "c-1",
        kind: "circuit",
        slug: "pancharama",
        title: "Pancharama Kshetras",
        subtitle: "Coastal Andhra • Andhra Pradesh",
        stateSlug: "andhra-pradesh",
        districtSlug: "",
      },
    ]);

    assert.equal(mapped.length, 4);
    assert.equal(mapped[0].type, "temple");
    assert.equal(mapped[0].deity, "Shaiva");
    assert.equal(mapped[0].setting, "Hill / Mountain Sanctuary");
    assert.deepEqual(mapped[0].settings, [
      "Hill / Mountain Sanctuary",
      "Forest Sanctuary",
    ]);

    assert.equal(mapped[1].type, "state");
    assert.equal(mapped[1].url, "/andhra-pradesh");

    assert.equal(mapped[2].type, "district");
    assert.equal(mapped[2].url, "/andhra-pradesh/districts/nandyal");

    assert.equal(mapped[3].type, "route");
    assert.equal(mapped[3].url, "/circuits/pancharama");
  });
});

describe("filterSearchResults", () => {
  const sampleResults = mapApiSearchItems([
    {
      id: "t-1",
      kind: "temple",
      slug: "mallikarjuna-swamy",
      title: "Mallikarjuna Swamy Temple",
      subtitle: "Srisailam • Nandyal • Andhra Pradesh",
      stateSlug: "andhra-pradesh",
      districtSlug: "nandyal",
      deity: "Shaiva",
      setting: "Hill / Mountain Sanctuary",
      settings: ["Hill / Mountain Sanctuary", "Forest Sanctuary"],
    },
    {
      id: "t-2",
      kind: "temple",
      slug: "kanaka-durga",
      title: "Kanaka Durga Temple",
      subtitle: "Vijayawada • NTR • Andhra Pradesh",
      stateSlug: "andhra-pradesh",
      districtSlug: "ntr",
      deity: "Shakta",
      setting: "Riverfront / Confluence",
      settings: ["Riverfront / Confluence"],
    },
    {
      id: "s-1",
      kind: "state",
      slug: "andhra-pradesh",
      title: "Andhra Pradesh",
      subtitle: "State",
      stateSlug: "andhra-pradesh",
      districtSlug: "",
    },
  ]);

  it("keeps backend deity, fuzzy, and alternate-name hits without literal substring stripping", () => {
    // Query "Shiva" is NOT a substring of "Mallikarjuna Swamy Temple" or "Shaiva"
    const res = filterSearchResults(sampleResults, [], {
      query: "Shiva",
      selectedType: "all",
      selectedSetting: "all",
    });
    assert.equal(res.length, 3);
    assert.equal(res[0].slug, "mallikarjuna-swamy");

    // Misspelled shrine query
    const fuzzy = filterSearchResults(sampleResults, [], {
      query: "Malikarjunaa",
      selectedType: "all",
      selectedSetting: "all",
    });
    assert.equal(fuzzy.length, 3);
  });

  it("filters temples accurately by landscape setting using the settings array", () => {
    const hill = filterSearchResults(sampleResults, [], {
      query: "Shiva",
      selectedType: "all",
      selectedSetting: "Hill",
    });
    assert.deepEqual(
      hill.map((i) => i.slug),
      ["mallikarjuna-swamy"],
    );

    const forest = filterSearchResults(sampleResults, [], {
      query: "Shiva",
      selectedType: "all",
      selectedSetting: "Forest",
    });
    assert.deepEqual(
      forest.map((i) => i.slug),
      ["mallikarjuna-swamy"],
    );

    const river = filterSearchResults(sampleResults, [], {
      query: "Shiva",
      selectedType: "all",
      selectedSetting: "River",
    });
    assert.deepEqual(
      river.map((i) => i.slug),
      ["kanaka-durga"],
    );
  });

  it("filters by selectedType=state to return only state cards", () => {
    const states = filterSearchResults(sampleResults, [], {
      query: "Andhra",
      selectedType: "state",
      selectedSetting: "all",
    });
    assert.deepEqual(
      states.map((i) => ({ type: i.type, slug: i.slug })),
      [{ type: "state", slug: "andhra-pradesh" }],
    );
  });
});
