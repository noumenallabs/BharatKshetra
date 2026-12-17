import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const ROOT = process.cwd();
const read = (rel: string) => readFileSync(resolve(ROOT, rel), "utf8");

describe("modern CSS primitives and native top-layer overlays", () => {
  const atlasCss = read("src/app/atlas.css");
  const siteCss = read("src/components/site/site.module.css");
  const templeView = read("src/components/temple/temple-view.tsx");
  const filtersSheet = read("src/components/atlas/filters-sheet.tsx");
  const savedSheet = read("src/components/atlas/saved-sheet.tsx");
  const templeDrawer = read("src/components/atlas/temple-drawer.tsx");
  const omnibox = read("src/components/site/omnibox.tsx");

  it("uses native <dialog> with showModal() and close() in atlas overlays", () => {
    for (const [name, src] of [
      ["filters-sheet.tsx", filtersSheet],
      ["saved-sheet.tsx", savedSheet],
      ["temple-drawer.tsx", templeDrawer],
    ] as const) {
      assert.match(src, /<dialog\b/, `${name} must render a native <dialog>`);
      assert.match(src, /\.showModal\(\)/, `${name} must open via showModal()`);
      assert.match(src, /\.close\(\)/, `${name} must close via close()`);
      assert.doesNotMatch(
        src,
        /<aside\b/,
        `${name} must not render a custom <aside>`,
      );
    }
  });

  it("removes manual Tab focus-trap and body scroll locking from TempleDrawer", () => {
    assert.doesNotMatch(templeDrawer, /document\.body\.style\.overflow/);
    assert.doesNotMatch(templeDrawer, /e\.key === "Tab"/);
    assert.doesNotMatch(templeDrawer, /previousFocusRef/);
  });

  it("uses native Popover API for search suggestions in Omnibox", () => {
    assert.match(omnibox, /popover="manual"/);
    assert.match(omnibox, /\.showPopover\(\)/);
    assert.match(omnibox, /\.hidePopover\(\)/);
  });

  it("uses @starting-style and transition-behavior: allow-discrete for overlays", () => {
    assert.match(atlasCss, /@starting-style\b/);
    assert.match(atlasCss, /transition-behavior:\s*allow-discrete/);
    assert.match(siteCss, /@starting-style\b/);
    assert.match(siteCss, /transition-behavior:\s*allow-discrete/);
  });

  it("uses @container queries and CSS subgrid in atlas.css and temple-view.tsx", () => {
    assert.match(atlasCss, /@container\s+atlas-shell\b/);
    assert.match(atlasCss, /@container\s+temple-drawer\b/);
    assert.match(atlasCss, /grid-template-columns:\s*subgrid/);

    assert.match(templeView, /@container\s+temple-page\b/);
    assert.match(templeView, /@container\s+temple-main\b/);
    assert.match(templeView, /grid-template-rows:\s*subgrid/);
    assert.doesNotMatch(templeView, /@media\s*\(/);
  });

  it("enforces Gazetteer motion budgets and compositor hygiene in atlas.css", () => {
    assert.doesNotMatch(atlasCss, /transition:\s*all\b/);
    assert.doesNotMatch(atlasCss, /cubic-bezier\(/);

    // Every transition duration in atlas.css must be <= 250ms (0.25s).
    const durations = [...atlasCss.matchAll(/(\d+(?:\.\d+)?)(ms|s)\b/g)];
    for (const [, raw, unit] of durations) {
      const ms = unit === "s" ? Number(raw) * 1000 : Number(raw);
      assert.ok(
        ms <= 250,
        `Expected duration <= 250ms in atlas.css, found ${raw}${unit}`,
      );
    }

    // Closed panels must not declare permanent will-change: transform.
    const willChangeMatches = [
      ...atlasCss.matchAll(/([^{}]+)\{[^}]*will-change:\s*transform/g),
    ];
    for (const [, selector] of willChangeMatches) {
      assert.match(
        selector,
        /\.is-dragging\b/,
        `Unexpected permanent will-change: transform on selector: ${selector.trim()}`,
      );
    }
  });

  it("maps all non-top-layer z-index rules in atlas.css and site.module.css to --z-* tokens", () => {
    for (const [name, css] of [
      ["atlas.css", atlasCss],
      ["site.module.css", siteCss],
    ] as const) {
      const matches = [...css.matchAll(/z-index:\s*([^;]+);/g)];
      for (const [, val] of matches) {
        const trimmed = val.trim();
        if (trimmed === "auto") continue;
        assert.match(
          trimmed,
          /var\(--z-[a-z-]+\)/,
          `${name} contains raw z-index value "${trimmed}" instead of a --z-* token`,
        );
      }
    }
  });
});
