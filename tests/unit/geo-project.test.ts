import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MAP_H, MAP_W, projectLatLng, toPercent } from "../../src/lib/geo/project";
import { IndiaSurveyMap, type SurveyPin } from "../../src/components/atlas/india-survey-map";

describe("India survey map projection (Lambert Conformal Conic)", () => {
  it("exposes the SVG frame size from the generated geometry", () => {
    assert.equal(MAP_W, 800);
    assert.equal(MAP_H, 915);
  });

  it("places the central meridian (lon 80) on the vertical frame centre line", () => {
    // Graticule anchor for lon 80 on the bottom edge is x = 333.5 in the JSON.
    const p = projectLatLng(6.6, 80);
    assert.ok(Math.abs(p.x - 333.5) < 0.5, `x was ${p.x}`);
    assert.ok(Math.abs(p.y - 924.2) < 0.5, `y was ${p.y}`);
  });

  it("reproduces the generated graticule anchor at lat 35, lon 67.2", () => {
    // gl.lat anchor [35, 20.45, 67.13] in src/lib/geo/india-survey-map.json.
    const p = projectLatLng(35, 67.2);
    assert.ok(Math.abs(p.x - 20.45) < 0.1, `x was ${p.x}`);
    assert.ok(Math.abs(p.y - 67.13) < 0.1, `y was ${p.y}`);
  });

  it("places Mallikarjuna Srisailam inland in the Deccan (centre-left, ~70% down)", () => {
    const { left, top } = toPercent(projectLatLng(16.074, 78.8683));
    assert.ok(Math.abs(left - 37.7) < 0.6, `left was ${left}`);
    assert.ok(Math.abs(top - 69.9) < 0.6, `top was ${top}`);
  });

  it("keeps Kanyakumari inside the frame near the bottom", () => {
    const p = projectLatLng(8.0883, 77.5385);
    assert.ok(p.x >= 0 && p.x <= MAP_W);
    assert.ok(p.y >= 0 && p.y <= MAP_H);
    assert.ok(toPercent(p).top > 90, `top was ${toPercent(p).top}`);
  });

  it("places Somnath on the western coast (left < 20%)", () => {
    const { left } = toPercent(projectLatLng(20.888, 70.4013));
    assert.ok(left < 20, `left was ${left}`);
  });

  it("orders latitudes north to south and longitudes west to east", () => {
    const north = projectLatLng(30.7352, 79.0669);
    const south = projectLatLng(9.2881, 79.3174);
    assert.ok(north.y < south.y, "north should have smaller y (higher on the page)");

    const west = projectLatLng(20.888, 70.4013);
    const east = projectLatLng(20.888, 88);
    assert.ok(west.x < east.x, "west should have smaller x");
  });

  it("toPercent expresses a pixel point as percent of the frame", () => {
    const pct = toPercent({ x: MAP_W / 2, y: MAP_H / 4 });
    assert.equal(pct.left, 50);
    assert.equal(pct.top, 25);
  });

  it("keeps every pin distinct when clustering is off", () => {
    const pins: SurveyPin[] = [
      { id: "somnath", lat: 20.888, lng: 70.4013, label: "Somnath", token: "I" },
      { id: "nageshwar", lat: 22.3358, lng: 69.087, label: "Nageshwar", token: "II" },
    ];
    const html = renderToStaticMarkup(createElement(IndiaSurveyMap, { pins }));
    assert.ok(html.includes("<title>Somnath</title>"));
    assert.ok(html.includes("<title>Nageshwar</title>"));
  });
});

describe("IndiaSurveyMap clustering of western Jyotirlingas", () => {
  const western: SurveyPin[] = [
    { id: "somnath", lat: 20.888, lng: 70.4013, label: "Somnath", token: "I" },
    { id: "nageshwar", lat: 22.3358, lng: 69.087, label: "Nageshwar", token: "II" },
    { id: "trimbakeshwar", lat: 19.9322, lng: 73.5306, label: "Trimbakeshwar", token: "III" },
    { id: "bhimashankar", lat: 19.0719, lng: 73.5356, label: "Bhimashankar", token: "IV" },
    { id: "grishneshwar", lat: 20.0247, lng: 75.17, label: "Grishneshwar", token: "V" },
    { id: "mahakaleshwar", lat: 23.1828, lng: 75.7682, label: "Mahakaleshwar", token: "VI" },
  ];

  it("merges dense western pins into fewer token groups, listing member labels", () => {
    const html = renderToStaticMarkup(
      createElement(IndiaSurveyMap, { pins: western, cluster: 40 }),
    );
    // Each unclustered pin contributes one <title> = its label; a cluster
    // contributes one <title> joining its member labels with ", ".
    const titles = [...html.matchAll(/<title>([^<]*)<\/title>/g)].map((m) => m[1]);
    const clusterTitles = titles.filter((t) => t.includes(", "));
    assert.ok(clusterTitles.length >= 1, "expected at least one cluster");
    assert.ok(
      clusterTitles.some((t) => t.includes("Trimbakeshwar")),
      `cluster titles were ${JSON.stringify(clusterTitles)}`,
    );
    const groups = titles.length;
    assert.ok(groups < western.length, `rendered ${groups} groups for 6 pins`);
  });

  it("renders every pin as its own mark when cluster is 0", () => {
    const html = renderToStaticMarkup(createElement(IndiaSurveyMap, { pins: western }));
    assert.equal([...html.matchAll(/<title>/g)].length, western.length);
  });
});
