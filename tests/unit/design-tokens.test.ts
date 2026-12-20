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

  it("rejects unscoped transition: all and transition-all declarations", () => {
    const cssViolations = scanFile(
      "src/components/example.module.css",
      `.pin { transition: all 180ms ease; }`,
    );
    assert.equal(cssViolations.length, 1);
    assert.equal(cssViolations[0]?.rule, "no-transition-all");

    const inlineViolations = scanFile(
      "src/components/example.tsx",
      `<button style={{ transition: "all 0.15s ease" }} />`,
    );
    assert.equal(inlineViolations.length, 1);
    assert.equal(inlineViolations[0]?.rule, "no-transition-all");

    const twViolations = scanFile(
      "src/components/example.tsx",
      `<button className="px-4 py-2 transition-all hover:opacity-90" />`,
    );
    assert.equal(twViolations.length, 1);
    assert.equal(twViolations[0]?.rule, "no-transition-all");
    assert.equal(twViolations[0]?.token, "transition-all");
  });

  it("rejects retired --ease-* motion tokens across CSS and TSX", () => {
    const cssViolations = scanFile(
      "src/components/example.module.css",
      `.a { transition: transform 150ms var(--ease-sanctum-out); }
.b { transition: opacity 150ms var(--ease-sanctum-in); }
.c { transition: color 150ms var(--ease-consecration); }
.d { transition: transform 150ms var(--ease-blossom); }`,
    );
    assert.deepEqual(
      cssViolations.map((v) => v.token),
      [
        "--ease-sanctum-out",
        "--ease-sanctum-in",
        "--ease-consecration",
        "--ease-blossom",
      ],
    );
    assert.ok(cssViolations.every((v) => v.rule === "no-retired-ease-token"));
  });

  it("accepts clean Gazetteer semantic tokens, motion tokens, and Tailwind utilities", () => {
    const violations = scanFile(
      "src/components/clean.tsx",
      `<section className="bg-surface text-text-primary border border-border rounded-sm">
        <a href="#content" className="text-accent hover:text-accent-strong transition-colors" style={{ transition: "color var(--duration-fast) var(--ease-atlas)" }}>Skip</a>
      </section>`,
    );
    assert.deepEqual(violations, []);
  });
});
