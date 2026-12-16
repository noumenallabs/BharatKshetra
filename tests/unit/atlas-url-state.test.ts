import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  EMPTY_ATLAS_STATE,
  activeFilterCount,
  describeView,
  formatCamera,
  isHistoryStep,
  parseAtlasState,
  parseCamera,
  serializeAtlasState,
} from "../../src/lib/atlas/url-state";

describe("parseCamera", () => {
  it("reads centre and zoom", () => {
    assert.deepEqual(parseCamera("15.82,78.87,9.4z"), {
      lat: 15.82,
      lng: 78.87,
      zoom: 9.4,
    });
  });

  it("reads bearing and pitch when present", () => {
    assert.deepEqual(parseCamera("@15.82,78.87,9.4z,30b,45p"), {
      lat: 15.82,
      lng: 78.87,
      zoom: 9.4,
      bearing: 30,
      pitch: 45,
    });
  });

  it("rejects values out of range or without the zoom suffix", () => {
    assert.equal(parseCamera("95,78.87,9z"), null);
    assert.equal(parseCamera("15.82,200,9z"), null);
    assert.equal(parseCamera("15.82,78.87,9"), null);
    assert.equal(parseCamera("15.82,78.87"), null);
    assert.equal(parseCamera("a,b,cz"), null);
  });
});

describe("formatCamera", () => {
  it("uses fewer decimals when zoomed out", () => {
    assert.equal(
      formatCamera({ lat: 15.8234, lng: 78.8712, zoom: 4.83 }),
      "15.82,78.87,4.8z",
    );
    assert.equal(
      formatCamera({ lat: 15.8234, lng: 78.8712, zoom: 9.44 }),
      "15.823,78.871,9.4z",
    );
  });

  it("appends bearing and pitch only when non-zero", () => {
    assert.equal(
      formatCamera({ lat: 15, lng: 78, zoom: 9, bearing: 0, pitch: 0 }),
      "15,78,9z",
    );
    assert.equal(
      formatCamera({ lat: 15, lng: 78, zoom: 9, bearing: 30.4, pitch: 45 }),
      "15,78,9z,30b,45p",
    );
  });

  it("round-trips through parseCamera", () => {
    const camera = { lat: 16.5062, lng: 80.648, zoom: 12.3, bearing: -20 };
    assert.deepEqual(parseCamera(formatCamera(camera)), camera);
  });
});

describe("parseAtlasState", () => {
  it("gives the empty state for no params", () => {
    assert.deepEqual(
      parseAtlasState(new URLSearchParams("")),
      EMPTY_ATLAS_STATE,
    );
  });

  it("reads the spec's example address", () => {
    const state = parseAtlasState(
      new URLSearchParams(
        "@15.82,78.87,9.4z&t=shaiva,shakta&s=hill&p=srisailam-bhramaramba-mallikarjuna-temple",
      ),
    );
    assert.deepEqual(state.camera, { lat: 15.82, lng: 78.87, zoom: 9.4 });
    assert.deepEqual(state.traditions, ["shiva", "shakti"]);
    assert.deepEqual(state.settings, ["hill"]);
    assert.equal(state.place, "srisailam-bhramaramba-mallikarjuna-temple");
  });

  it("reads the camera from Next's searchParams object too", () => {
    const state = parseAtlasState({ "@15.82,78.87,9.4z": "", t: "vaishnava" });
    assert.deepEqual(state.camera, { lat: 15.82, lng: 78.87, zoom: 9.4 });
    assert.deepEqual(state.traditions, ["vishnu"]);
  });

  it("drops values that are not slugs and repeated values", () => {
    const state = parseAtlasState(
      new URLSearchParams("s=hill,hill,<script>,river&p=../etc"),
    );
    assert.deepEqual(state.settings, ["hill", "river"]);
    assert.equal(state.place, null);
  });

  it("keeps old ?temple= links working", () => {
    assert.equal(
      parseAtlasState(new URLSearchParams("temple=srisailam")).place,
      "srisailam",
    );
    assert.equal(
      parseAtlasState(
        new URLSearchParams("temple=0193b7a2-5c1e-7d2f-9a4b-1c2d3e4f5a6b"),
      ).place,
      "0193b7a2-5c1e-7d2f-9a4b-1c2d3e4f5a6b",
    );
    assert.equal(
      parseAtlasState(new URLSearchParams("p=a&temple=b")).place,
      "a",
    );
  });

  it("keeps the parked era and future view params", () => {
    const state = parseAtlasState(
      new URLSearchParams("y=900-1300&v=river:krishna&c=pancharama&l=terrain"),
    );
    assert.equal(state.era, "900-1300");
    assert.equal(state.view, "river:krishna");
    assert.equal(state.circuit, "pancharama");
    assert.deepEqual(state.layers, ["terrain"]);
  });
});

describe("serializeAtlasState", () => {
  it("omits defaults", () => {
    assert.equal(serializeAtlasState(EMPTY_ATLAS_STATE), "");
  });

  it("writes keys in a fixed order with readable camera and view", () => {
    const query = serializeAtlasState({
      ...EMPTY_ATLAS_STATE,
      view: "stars:jyotirlinga",
      place: "srisailam",
      settings: ["hill"],
      traditions: ["shakti", "shiva"],
      camera: { lat: 15.82, lng: 78.87, zoom: 9.4 },
    });
    assert.equal(
      query,
      "@15.82,78.87,9.4z&t=shakta,shaiva&s=hill&p=srisailam&v=stars:jyotirlinga",
    );
  });

  it("round-trips through parseAtlasState", () => {
    const state = {
      ...EMPTY_ATLAS_STATE,
      camera: { lat: 13.6833, lng: 79.3474, zoom: 11.2 },
      traditions: ["vishnu"],
      facilities: ["annadanam"],
      era: "1100",
      place: "tirumala-venkateswara-temple",
      circuit: "pancharama",
    };
    assert.deepEqual(
      parseAtlasState(new URLSearchParams(serializeAtlasState(state))),
      state,
    );
  });
});

describe("isHistoryStep", () => {
  it("pushes for a new place or filter, replaces for a camera move", () => {
    const base = {
      ...EMPTY_ATLAS_STATE,
      camera: { lat: 15, lng: 78, zoom: 7 },
    };
    assert.equal(
      isHistoryStep(base, { ...base, camera: { lat: 16, lng: 79, zoom: 8 } }),
      false,
    );
    assert.equal(isHistoryStep(base, { ...base, place: "srisailam" }), true);
    assert.equal(isHistoryStep(base, { ...base, settings: ["hill"] }), true);
  });
});

describe("describeView", () => {
  it("names the filters and the area", () => {
    const state = {
      ...EMPTY_ATLAS_STATE,
      traditions: ["shakti"],
      settings: ["hill"],
    };
    assert.equal(
      describeView(state, "Andhra Pradesh"),
      "Shakta temples on hills, Andhra Pradesh",
    );
  });

  it("joins several values", () => {
    const state = {
      ...EMPTY_ATLAS_STATE,
      traditions: ["shiva", "vishnu"],
      settings: ["river", "coast"],
    };
    assert.equal(
      describeView(state, null),
      "Shaiva and Vaishnava temples by rivers or on the coast",
    );
  });

  it("returns null with no filters", () => {
    assert.equal(describeView(EMPTY_ATLAS_STATE, "Andhra Pradesh"), null);
  });

  it("counts active filters", () => {
    assert.equal(
      activeFilterCount({
        traditions: ["shiva"],
        settings: ["hill", "river"],
        architecture: [],
        facilities: [],
      }),
      3,
    );
  });
});
