#!/usr/bin/env node
/**
 * Static design-system lint gate for Gazetteer for pilgrims.
 *
 * Fails if any file under src/ introduces:
 *   1. Legacy color token aliases (--color-jasmine-*, --color-*-sandalwood,
 *      --color-black-stone, --color-soft-stone, --color-kumkum, --color-aged-brass,
 *      --sand-*, --kumkum-*, --color-bk-*).
 *   2. Direct primitive token consumption (--bk-*) outside src/app/globals.css.
 *   3. Raw hex color literals (#RGB, #RRGGBB, #RRGGBBAA) outside src/lib/design/tokens.ts.
 *   4. Default Tailwind palette color utility classes (e.g. bg-stone-*, text-emerald-*,
 *      bg-white, text-white, text-red-*).
 */

import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const SRC_DIR = path.join(ROOT, "src");

const LEGACY_TOKEN_RE =
  /--(?:color-(?:jasmine-(?:canvas|raised)|pale-sandalwood|light-sandalwood|sandalwood|deep-sandalwood|dark-sandalwood|black-stone|soft-stone|kumkum|aged-brass|bk-[a-z0-9-]+)|sand-(?:500|700|900)|kumkum-(?:vivid|deep))\b/g;

const PRIMITIVE_TOKEN_RE = /--bk-[a-z0-9-]+\b/g;

const RAW_HEX_RE = /#(?:[0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})\b/g;

const TAILWIND_PALETTE_RE =
  /\b(?:bg|text|border|ring|from|to|via|fill|stroke|divide|outline|accent|decoration|placeholder)-(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose|white|black)(?:-\d{2,3})?(?:\/\d+)?\b/g;

function walk(dir, acc = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(full, acc);
    } else if (/\.(ts|tsx|css|mjs|js)$/.test(entry.name)) {
      acc.push(full);
    }
  }
  return acc;
}

const violations = [];

for (const filePath of walk(SRC_DIR)) {
  const rel = path.relative(ROOT, filePath).split(path.sep).join("/");
  const content = fs.readFileSync(filePath, "utf8");
  const lines = content.split("\n");

  lines.forEach((line, idx) => {
    const lineNo = idx + 1;

    for (const match of line.matchAll(LEGACY_TOKEN_RE)) {
      violations.push({
        file: rel,
        line: lineNo,
        rule: "no-legacy-token",
        token: match[0],
        message: `Legacy color token "${match[0]}" is forbidden. Use canonical semantic --color-* tokens.`,
      });
    }

    if (rel !== "src/app/globals.css") {
      for (const match of line.matchAll(PRIMITIVE_TOKEN_RE)) {
        violations.push({
          file: rel,
          line: lineNo,
          rule: "no-primitive-token",
          token: match[0],
          message: `Primitive token "${match[0]}" must not be read directly outside src/app/globals.css. Use semantic --color-* tokens.`,
        });
      }
    }

    if (rel !== "src/lib/design/tokens.ts") {
      for (const match of line.matchAll(RAW_HEX_RE)) {
        violations.push({
          file: rel,
          line: lineNo,
          rule: "no-raw-hex",
          token: match[0],
          message: `Raw hex literal "${match[0]}" is forbidden in components/styles. Use semantic --color-* tokens or src/lib/design/tokens.ts.`,
        });
      }
    }

    for (const match of line.matchAll(TAILWIND_PALETTE_RE)) {
      violations.push({
        file: rel,
        line: lineNo,
        rule: "no-tailwind-palette",
        token: match[0],
        message: `Default Tailwind palette class "${match[0]}" is forbidden. Use semantic --color-* tokens.`,
      });
    }
  });
}

if (violations.length > 0) {
  console.error(
    `\nDesign token check failed with ${violations.length} violation(s):\n`,
  );
  for (const v of violations.slice(0, 50)) {
    console.error(`  ${v.file}:${v.line} [${v.rule}] ${v.message}`);
  }
  if (violations.length > 50) {
    console.error(`  ... and ${violations.length - 50} more violation(s).`);
  }
  process.exit(1);
}

console.log(
  "Design token check passed: 0 legacy tokens, 0 primitive bypasses, 0 raw hex literals, 0 Tailwind palette classes.",
);
