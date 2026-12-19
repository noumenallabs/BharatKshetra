import { describe, it } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { scanDirectory, scanFile } from "../../scripts/check-tokens.mjs";

const REPO_ROOT = path.resolve(import.meta.dirname, "../..");

describe("Gazetteer design token guardrail (scripts/check-tokens.mjs)", () => {
  it("passes with zero violations across src/", () => {
    const violations = scanDirectory(REPO_ROOT);
    assert.deepEqual(violations, []);
  });

  it("rejects raw hex color literals outside globals.css and tokens.ts", () => {
    const violations = scanFile(
      "src/components/example.tsx",
      `export const x = <div style={{ color: "#16a34a" }} />;`,
    );
    assert.equal(violations.length, 1);
    assert.equal(violations[0]?.rule, "no-raw-hex");
    assert.equal(violations[0]?.token, "#16a34a");
  });

  it("allows raw hex color literals inside src/app/globals.css and src/lib/design/tokens.ts", () => {
    assert.deepEqual(
      scanFile("src/app/globals.css", `:root { --bk-paper: #f6f0e4; }`),
      [],
    );
    assert.deepEqual(
      scanFile("src/lib/design/tokens.ts", `export const PAPER = "#f6f0e4";`),
      [],
    );
  });

  it("rejects off-palette Tailwind color utilities", () => {
    const violations = scanFile(
      "src/app/example/page.tsx",
      `<button className="bg-emerald-600 text-white border-stone-200">Save</button>`,
    );
    const tokens = violations.map((v) => v.token);
    assert.deepEqual(tokens, [
      "bg-emerald-600",
      "text-white",
      "border-stone-200",
    ]);
    assert.ok(violations.every((v) => v.rule === "no-off-palette-tailwind"));
  });

  it("rejects retired legacy CSS variables and legacy Tailwind classes", () => {
    const cssViolations = scanFile(
      "src/components/example.module.css",
      `.card { background: var(--color-bk-sheet); color: var(--color-black-stone); border-color: var(--color-light-sandalwood); }`,
    );
    assert.equal(cssViolations.length, 3);
    assert.ok(cssViolations.every((v) => v.rule === "no-legacy-css-var"));

    const tsxViolations = scanFile(
      "src/components/example.tsx",
      `<div className="bg-bk-paper text-kumkum border-bk-rule" />`,
    );
    assert.equal(tsxViolations.length, 3);
    assert.ok(
      tsxViolations.every((v) => v.rule === "no-legacy-tailwind-class"),
    );
  });

  it("rejects inline <style dangerouslySetInnerHTML> blocks", () => {
    const violations = scanFile(
      "src/components/example.tsx",
      `<style dangerouslySetInnerHTML={{ __html: ".a { color: inherit; }" }} />`,
    );
    assert.equal(violations.length, 1);
    assert.equal(violations[0]?.rule, "no-inline-style-tag");
  });

  it("accepts clean Gazetteer semantic tokens and Tailwind utilities", () => {
    const violations = scanFile(
      "src/components/clean.tsx",
      `<section className="bg-surface text-text-primary border border-border rounded-sm">
        <a href="#content" className="text-accent hover:text-accent-strong">Skip</a>
      </section>`,
    );
    assert.deepEqual(violations, []);
  });
});
