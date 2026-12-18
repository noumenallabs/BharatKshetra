import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Combobox, nextComboboxIndex } from "../../src/components/ui/combobox";

const ROOT = resolve(process.cwd());

describe("Combobox keyboard navigation (WCAG 2.1.1 / 4.1.2)", () => {
  it("returns -1 for all navigation keys when item list is empty", () => {
    assert.equal(nextComboboxIndex(-1, 0, "ArrowDown"), -1);
    assert.equal(nextComboboxIndex(-1, 0, "ArrowUp"), -1);
    assert.equal(nextComboboxIndex(0, 0, "Home"), -1);
    assert.equal(nextComboboxIndex(0, 0, "End"), -1);
  });

  it("moves forward with ArrowDown and wraps from last to first", () => {
    assert.equal(nextComboboxIndex(-1, 3, "ArrowDown"), 0);
    assert.equal(nextComboboxIndex(0, 3, "ArrowDown"), 1);
    assert.equal(nextComboboxIndex(1, 3, "ArrowDown"), 2);
    assert.equal(nextComboboxIndex(2, 3, "ArrowDown"), 0);
  });

  it("moves backward with ArrowUp and wraps from first or unset to last", () => {
    assert.equal(nextComboboxIndex(-1, 3, "ArrowUp"), 2);
    assert.equal(nextComboboxIndex(0, 3, "ArrowUp"), 2);
    assert.equal(nextComboboxIndex(2, 3, "ArrowUp"), 1);
    assert.equal(nextComboboxIndex(1, 3, "ArrowUp"), 0);
  });

  it("jumps to start and end with Home and End", () => {
    assert.equal(nextComboboxIndex(2, 4, "Home"), 0);
    assert.equal(nextComboboxIndex(0, 4, "End"), 3);
  });

  it("renders combobox ARIA attributes in closed and open states", () => {
    interface Item {
      id: string;
      name: string;
    }
    const items: Item[] = [
      { id: "t1", name: "Tirumala Venkateswara" },
      { id: "t2", name: "Srisailam Mallikarjuna" },
    ];

    const closedHtml = renderToStaticMarkup(
      React.createElement(Combobox<Item>, {
        id: "temple-search-input",
        value: "",
        onValueChange: () => {},
        items,
        getItemKey: (i) => i.id,
        renderItem: (i) => React.createElement("span", null, i.name),
        onSelect: () => {},
        open: false,
        onOpenChange: () => {},
        listboxLabel: "Temple suggestions",
      }),
    );

    assert.match(closedHtml, /role="combobox"/);
    assert.match(closedHtml, /aria-expanded="false"/);
    assert.match(closedHtml, /aria-controls="[^"]+"/);
    assert.match(closedHtml, /aria-autocomplete="list"/);
    assert.doesNotMatch(closedHtml, /role="listbox"/);

    const openHtml = renderToStaticMarkup(
      React.createElement(Combobox<Item>, {
        id: "temple-search-input",
        value: "Sri",
        onValueChange: () => {},
        items,
        getItemKey: (i) => i.id,
        renderItem: (i) => React.createElement("span", null, i.name),
        onSelect: () => {},
        open: true,
        onOpenChange: () => {},
        listboxLabel: "Temple suggestions",
      }),
    );

    assert.match(openHtml, /role="combobox"/);
    assert.match(openHtml, /aria-expanded="true"/);
    const controlsMatch = openHtml.match(/aria-controls="([^"]+)"/);
    assert.ok(controlsMatch, "aria-controls attribute should be present");
    const listboxId = controlsMatch[1];
    assert.match(
      openHtml,
      new RegExp(
        `id="${listboxId.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}"[^>]*role="listbox"`,
      ),
    );
    assert.match(openHtml, /role="option"/);
    assert.match(openHtml, /aria-selected="false"/);
  });

  it("renders loading status inside the listbox when searching", () => {
    const html = renderToStaticMarkup(
      React.createElement(Combobox<{ id: string }>, {
        id: "temple-search-input",
        value: "Sri",
        onValueChange: () => {},
        items: [],
        getItemKey: (i) => i.id,
        renderItem: () => null,
        onSelect: () => {},
        open: true,
        onOpenChange: () => {},
        loading: true,
        loadingText: "Searching catalog…",
      }),
    );

    assert.match(html, /role="listbox"/);
    assert.match(html, /role="status"/);
    assert.match(html, /Searching catalog…/);
  });
});

describe("Radix Dialog overlays & dependency hygiene (WCAG 2.1.1 / 2.4.3 / 4.1.2)", () => {
  it("SheetDialog primitive uses @radix-ui/react-dialog and @radix-ui/react-visually-hidden", () => {
    const src = readFileSync(
      resolve(ROOT, "src/components/ui/sheet-dialog.tsx"),
      "utf8",
    );
    assert.match(src, /@radix-ui\/react-dialog/);
    assert.match(src, /@radix-ui\/react-visually-hidden/);
    assert.match(src, /Dialog\.Root/);
    assert.match(src, /Dialog\.Portal/);
    assert.match(src, /Dialog\.Overlay/);
    assert.match(src, /Dialog\.Content/);
  });

  it("FiltersSheet and SavedSheet use SheetDialog instead of raw <aside> overlays", () => {
    const filtersSrc = readFileSync(
      resolve(ROOT, "src/components/atlas/filters-sheet.tsx"),
      "utf8",
    );
    const savedSrc = readFileSync(
      resolve(ROOT, "src/components/atlas/saved-sheet.tsx"),
      "utf8",
    );
    assert.match(filtersSrc, /<SheetDialog\b/);
    assert.match(filtersSrc, /<SheetDialogTitle\b/);
    assert.doesNotMatch(filtersSrc, /<aside\b/);

    assert.match(savedSrc, /<SheetDialog\b/);
    assert.match(savedSrc, /<SheetDialogTitle\b/);
    assert.doesNotMatch(savedSrc, /<aside\b/);
  });

  it("TempleDrawer wraps all render branches inside one persistent SheetDialog root", () => {
    const drawerSrc = readFileSync(
      resolve(ROOT, "src/components/atlas/temple-drawer.tsx"),
      "utf8",
    );
    const sheetDialogMatches = drawerSrc.match(/<SheetDialog\b/g) ?? [];
    assert.equal(
      sheetDialogMatches.length,
      1,
      "TempleDrawer must render exactly one persistent SheetDialog root across loading, error, and loaded states",
    );
    assert.doesNotMatch(drawerSrc, /<aside\b/);
  });

  it("CorrectionsPage uses the shared Combobox primitive", () => {
    const correctionsSrc = readFileSync(
      resolve(ROOT, "src/app/corrections/page.tsx"),
      "utf8",
    );
    assert.match(correctionsSrc, /from "@\/components\/ui\/combobox"/);
    assert.match(correctionsSrc, /<Combobox/);
    assert.match(correctionsSrc, /id="temple-search-input"/);
  });

  it("package.json has no unused @radix-ui dependencies", () => {
    const pkg = JSON.parse(
      readFileSync(resolve(ROOT, "package.json"), "utf8"),
    ) as { dependencies?: Record<string, string> };
    const radixDeps = Object.keys(pkg.dependencies ?? {}).filter((d) =>
      d.startsWith("@radix-ui/"),
    );
    assert.deepEqual(radixDeps.sort(), [
      "@radix-ui/react-dialog",
      "@radix-ui/react-visually-hidden",
    ]);
  });
});
