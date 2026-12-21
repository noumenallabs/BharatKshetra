#!/usr/bin/env node
/**
 * Gazetteer design-system token guardrail.
 *
 * Enforces Rollout Phase 5 of docs/design/gazetteer-for-pilgrims.md:
 *   1. No raw hex color literals outside src/app/globals.css and src/lib/design/tokens.ts
 *   2. No off-palette Tailwind color utilities (stone, amber, emerald, white, black, etc.)
 *   3. No retired legacy CSS variables (--color-bk-*, --color-jasmine-*, --color-kumkum, etc.)
 *      or retired legacy Tailwind color classes (bg-bk-*, text-kumkum, etc.)
 *   4. No inline <style dangerouslySetInnerHTML={...}> blocks in components
 *   5. No unscoped transition: all / transition-all declarations
 *   6. No retired --ease-* motion tokens (--ease-sanctum-out, --ease-sanctum-in,
 *      --ease-consecration, --ease-blossom)
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ALLOWED_HEX_FILES = new Set([
  "src/app/globals.css",
  "src/lib/design/tokens.ts",
]);

const SCAN_EXTENSIONS = new Set([".ts", ".tsx", ".css", ".js", ".jsx", ".mjs"]);

const HEX_COLOR_RE =
  /(?<![a-zA-Z0-9_/-])#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})(?![a-zA-Z0-9_-])/g;

const OFF_PALETTE_TW_RE =
  /\b(?:bg|text|border|ring|fill|stroke|from|via|to|outline|decoration|divide|placeholder)-(?:stone|amber|emerald|red|blue|slate|gray|zinc|neutral|green|yellow|orange|indigo|purple|pink|rose|cyan|teal|sky|lime|violet|fuchsia|white|black)(?:-\d{2,3})?(?:\/\d{1,3})?\b/g;

const LEGACY_CSS_VAR_RE =
  /--(?:color-(?:jasmine-canvas|jasmine-raised|pale-sandalwood|light-sandalwood|sandalwood|deep-sandalwood|dark-sandalwood|black-stone|soft-stone|kumkum|aged-brass|bk-[a-z0-9-]+)|sand-(?:500|700|900)|kumkum-(?:vivid|deep))\b/g;

const LEGACY_TW_CLASS_RE =
  /\b(?:bg|text|border|ring|fill|stroke|from|via|to)-(?:bk-[a-z0-9-]+|jasmine-(?:canvas|raised)|pale-sandalwood|light-sandalwood|sandalwood|deep-sandalwood|dark-sandalwood|black-stone|soft-stone|kumkum|aged-brass)\b/g;

const INLINE_STYLE_TAG_RE = /<style\b[^>]*dangerouslySetInnerHTML/;

const TRANSITION_ALL_CSS_RE = /\btransition\s*[:=]\s*["']?all\b/gi;

const TRANSITION_ALL_TW_RE = /\btransition-all\b/g;

const RETIRED_EASE_VAR_RE =
  /--ease-(?:sanctum-out|sanctum-in|consecration|blossom)\b/g;
const COLOR_VAR_DECL_RE = /(--color-[a-z0-9-]+)\s*:/g;
const COLOR_VAR_REF_RE = /\bvar\(\s*(--color-[a-z0-9-]+)\b/g;

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_GLOBALS_CSS_PATH = path.resolve(
  SCRIPT_DIR,
  "../src/app/globals.css",
);

/**
 * Parse every declared `--color-*` custom property from CSS text (e.g. `src/app/globals.css`).
 * @param {string} cssContent
 * @returns {Set<string>}
 */
export function parseDefinedColorTokens(cssContent) {
  const tokens = new Set();
  for (const match of cssContent.matchAll(COLOR_VAR_DECL_RE)) {
    tokens.add(match[1]);
  }
  return tokens;
}

/**
 * Load declared `--color-*` tokens from a globals.css file.
 * @param {string} [globalsCssPath]
 * @returns {Set<string>}
 */
export function loadDefinedColorTokens(
  globalsCssPath = DEFAULT_GLOBALS_CSS_PATH,
) {
  if (!fs.existsSync(globalsCssPath)) {
    return new Set();
  }
  return parseDefinedColorTokens(fs.readFileSync(globalsCssPath, "utf8"));
}

export const DEFINED_COLOR_TOKENS = loadDefinedColorTokens();

function isLegacyCssVar(token) {
  LEGACY_CSS_VAR_RE.lastIndex = 0;
  return LEGACY_CSS_VAR_RE.test(token);
}

/**
 * Scan a single file's contents and return an array of violation objects.
 * @param {string} relPath POSIX relative path (e.g. "src/app/page.tsx")
 * @param {string} content File text
 * @param {{ definedColorTokens?: Set<string> }} [options]
 */
export function scanFile(relPath, content, options = {}) {
  const normalized = relPath.replace(/\\/g, "/");
  const ext = path.extname(normalized);
  const violations = [];
  const lines = content.split(/\r?\n/);

  const allowHex = ALLOWED_HEX_FILES.has(normalized);
  const isCodeFile = ext !== ".css";
  const definedColorTokens = options.definedColorTokens ?? DEFINED_COLOR_TOKENS;

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    const lineNum = i + 1;

    if (!allowHex) {
      for (const match of line.matchAll(HEX_COLOR_RE)) {
        violations.push({
          file: normalized,
          line: lineNum,
          rule: "no-raw-hex",
          token: match[0],
          message: `Raw hex literal "${match[0]}" is forbidden outside globals.css and tokens.ts`,
        });
      }
    }

    if (isCodeFile) {
      for (const match of line.matchAll(OFF_PALETTE_TW_RE)) {
        violations.push({
          file: normalized,
          line: lineNum,
          rule: "no-off-palette-tailwind",
          token: match[0],
          message: `Off-palette Tailwind utility "${match[0]}" is forbidden; use Gazetteer semantic tokens`,
        });
      }
    }

    for (const match of line.matchAll(LEGACY_CSS_VAR_RE)) {
      violations.push({
        file: normalized,
        line: lineNum,
        rule: "no-legacy-css-var",
        token: match[0],
        message: `Retired legacy CSS variable "${match[0]}" is forbidden; use Gazetteer semantic tokens`,
      });
    }

    if (definedColorTokens.size > 0) {
      for (const match of line.matchAll(COLOR_VAR_REF_RE)) {
        const varName = match[1];
        if (!definedColorTokens.has(varName) && !isLegacyCssVar(varName)) {
          violations.push({
            file: normalized,
            line: lineNum,
            rule: "no-undefined-css-var",
            token: varName,
            message: `Undefined CSS color variable "${varName}" is not declared in src/app/globals.css`,
          });
        }
      }
    }

    if (isCodeFile) {
      for (const match of line.matchAll(LEGACY_TW_CLASS_RE)) {
        violations.push({
          file: normalized,
          line: lineNum,
          rule: "no-legacy-tailwind-class",
          token: match[0],
          message: `Retired legacy Tailwind class "${match[0]}" is forbidden; use Gazetteer semantic tokens`,
        });
      }

      if (INLINE_STYLE_TAG_RE.test(line)) {
        violations.push({
          file: normalized,
          line: lineNum,
          rule: "no-inline-style-tag",
          token: "<style dangerouslySetInnerHTML>",
          message:
            "Inline <style dangerouslySetInnerHTML> is forbidden; use a CSS Module",
        });
      }

      for (const match of line.matchAll(TRANSITION_ALL_TW_RE)) {
        violations.push({
          file: normalized,
          line: lineNum,
          rule: "no-transition-all",
          token: match[0],
          message:
            'Unscoped "transition-all" utility is forbidden; transition explicit properties instead',
        });
      }
    }

    for (const match of line.matchAll(TRANSITION_ALL_CSS_RE)) {
      violations.push({
        file: normalized,
        line: lineNum,
        rule: "no-transition-all",
        token: match[0],
        message:
          'Unscoped "transition: all" is forbidden; transition explicit properties with Gazetteer motion tokens',
      });
    }

    for (const match of line.matchAll(RETIRED_EASE_VAR_RE)) {
      violations.push({
        file: normalized,
        line: lineNum,
        rule: "no-retired-ease-token",
        token: match[0],
        message: `Retired easing token "${match[0]}" is forbidden; use var(--ease-atlas)`,
      });
    }
  }

  return violations;
}

/**
 * Recursively walk `srcDir` under `rootDir` and collect all violations.
 * @param {string} rootDir Repository root directory
 * @param {string} [srcSubdir="src"] Subdirectory to scan
 */
export function scanDirectory(rootDir, srcSubdir = "src") {
  const startDir = path.join(rootDir, srcSubdir);
  const violations = [];

  if (!fs.existsSync(startDir)) {
    return violations;
  }

  const rootGlobalsPath = path.join(rootDir, "src/app/globals.css");
  const definedColorTokens = fs.existsSync(rootGlobalsPath)
    ? loadDefinedColorTokens(rootGlobalsPath)
    : DEFINED_COLOR_TOKENS;

  function walk(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (entry.name === "node_modules" || entry.name === ".next") continue;
        walk(fullPath);
      } else if (
        entry.isFile() &&
        SCAN_EXTENSIONS.has(path.extname(entry.name))
      ) {
        const relPath = path.relative(rootDir, fullPath).replace(/\\/g, "/");
        const content = fs.readFileSync(fullPath, "utf8");
        violations.push(...scanFile(relPath, content, { definedColorTokens }));
      }
    }
  }

  walk(startDir);
  return violations;
}

const isMain =
  process.argv[1] &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isMain) {
  const scriptDir = path.dirname(fileURLToPath(import.meta.url));
  const repoRoot = path.resolve(scriptDir, "..");
  const violations = scanDirectory(repoRoot);

  if (violations.length > 0) {
    console.error(
      `\nGazetteer token check failed with ${violations.length} violation(s):\n`,
    );
    for (const v of violations) {
      console.error(`  ${v.file}:${v.line} [${v.rule}] ${v.message}`);
    }
    console.error("");
    process.exit(1);
  }

  console.log("Gazetteer token check passed (0 violations in src/).");
}
