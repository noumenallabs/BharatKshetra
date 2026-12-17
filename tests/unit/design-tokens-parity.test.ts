import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { palette } from "../../src/lib/design/tokens";

function cssVarToCamel(cssVarName: string): string {
  return cssVarName
    .replace(/^--bk-/, "")
    .replace(/-([a-z])/g, (_, ch: string) => ch.toUpperCase());
}

function parseBkPrimitivesFromGlobalsCss(cssContent: string): Record<string, string> {
  const rootMatch = cssContent.match(/:root\s*\{([\s\S]*?)\}/);
  assert.ok(rootMatch, "Expected a :root block in src/app/globals.css");

  const primitives: Record<string, string> = {};
  const varRegex = /(--bk-[a-z-]+)\s*:\s*(#[0-9a-fA-F]{3,8})\s*;/g;
  for (const match of rootMatch[1].matchAll(varRegex)) {
    const [, cssVar, hex] = match;
    primitives[cssVarToCamel(cssVar)] = hex.toLowerCase();
  }
  return primitives;
}

describe("Gazetteer design token parity (globals.css ↔ tokens.ts)", () => {
  const globalsPath = path.resolve(process.cwd(), "src/app/globals.css");
  const globalsCss = fs.readFileSync(globalsPath, "utf8");
  const cssPrimitives = parseBkPrimitivesFromGlobalsCss(globalsCss);

  it("extracts all --bk-* hex primitives from src/app/globals.css", () => {
    assert.ok(
      Object.keys(cssPrimitives).length >= 15,
      `Expected at least 15 --bk-* primitives in globals.css, found ${Object.keys(cssPrimitives).length}`,
    );
  });

  it("matches every palette key and hex value in src/lib/design/tokens.ts exactly", () => {
    const tsEntries = Object.entries(palette).map(([key, hex]) => [key, hex.toLowerCase()] as const);
    const tsKeys = new Set(tsEntries.map(([key]) => key));
    const cssKeys = new Set(Object.keys(cssPrimitives));

    for (const [key, tsHex] of tsEntries) {
      assert.ok(
        cssKeys.has(key),
        `palette.${key} in src/lib/design/tokens.ts has no matching --bk-* primitive in src/app/globals.css`,
      );
      assert.equal(
        tsHex,
        cssPrimitives[key],
        `Hex mismatch for "${key}": tokens.ts has ${tsHex}, globals.css has ${cssPrimitives[key]}`,
      );
    }

    for (const cssKey of cssKeys) {
      assert.ok(
        tsKeys.has(cssKey),
        `--bk-* primitive "${cssKey}" in src/app/globals.css is missing from palette in src/lib/design/tokens.ts`,
      );
    }
  });
});
