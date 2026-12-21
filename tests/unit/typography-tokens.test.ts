import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();

function readFile(relPath: string): string {
  return fs.readFileSync(path.join(ROOT, relPath), "utf8");
}

function collectSourceFiles(dir: string): string[] {
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectSourceFiles(full));
    } else if (/\.(tsx|css)$/.test(entry.name)) {
      results.push(full);
    }
  }
  return results;
}

describe("Gazetteer typography tokens and native weight guardrails", () => {
  it("defines shared fluid type scale tokens, font-synthesis: none, Telugu line-height guard, and text-wrap rules in globals.css", () => {
    const css = readFile("src/app/globals.css");

    for (const token of [
      "--bk-text-caption",
      "--bk-text-small",
      "--bk-text-body",
      "--bk-text-body-lg",
      "--bk-text-lead",
      "--bk-text-h3",
      "--bk-text-h2",
      "--bk-text-h1",
      "--bk-text-display",
      "--bk-leading-h1",
      "--bk-leading-h2",
      "--bk-leading-display",
    ]) {
      assert.match(
        css,
        new RegExp(`${token}\\s*:`),
        `Missing ${token} in globals.css`,
      );
    }

    assert.match(
      css,
      /font-synthesis:\s*none/,
      "globals.css must disable browser font synthesis on display faces",
    );
    assert.match(
      css,
      /\[lang="te"\][\s\S]*?max\(\s*1\.4/,
      'globals.css must protect [lang="te"] with a 1.4 minimum line-height floor',
    );
    assert.match(
      css,
      /text-wrap:\s*balance/,
      "globals.css must apply text-wrap: balance to headings",
    );
    assert.match(
      css,
      /text-wrap:\s*pretty/,
      "globals.css must apply text-wrap: pretty to paragraphs",
    );
  });

  it("never requests bold weights (600/700/font-bold) on single-weight Tiro display faces", () => {
    const files = collectSourceFiles(path.join(ROOT, "src"));
    const violations: string[] = [];

    for (const file of files) {
      const content = fs.readFileSync(file, "utf8");
      const rel = path.relative(ROOT, file);

      // Check CSS rule blocks `{ ... }` and JSX `style={{ ... }}` blocks that use Tiro display/native/telugu vars
      const blockPattern = /(?:style=\{\{([\s\S]*?)\}\}|\{([^{}]+)\})/g;
      for (const match of content.matchAll(blockPattern)) {
        const block = match[1] ?? match[2] ?? "";
        if (
          /font-(?:display|telugu|native|sacred|brand)/.test(block) &&
          !/--font-(?:display|telugu|native|sacred|brand)\s*:/.test(block) &&
          !/language === "te" \?/.test(block)
        ) {
          if (
            /font-weight:\s*(?:600|700|bold)/.test(block) ||
            /fontWeight:\s*(?:600|700|"bold")/.test(block)
          ) {
            const lineNum = content
              .slice(0, match.index ?? 0)
              .split("\n").length;
            violations.push(`${rel}:${lineNum}`);
          }
        }
      }

      // Also check Tailwind className lines pairing Tiro font classes with font-semibold/font-bold
      const lines = content.split("\n");
      for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        if (
          /font-(?:display|telugu|native|sacred|brand)/.test(line) &&
          /\bfont-(?:semibold|bold)\b/.test(line) &&
          !/language === "te" \?/.test(line)
        ) {
          violations.push(`${rel}:${i + 1}`);
        }
      }
    }

    assert.deepEqual(
      violations,
      [],
      `Found faux-bold weights requested on single-weight Tiro faces: ${violations.join(", ")}`,
    );
  });

  it("enforces Telugu line-height >= 1.4 in site.module.css and temple-view.tsx", () => {
    const siteCss = readFile("src/components/site/site.module.css");
    assert.doesNotMatch(
      siteCss,
      /\.wordmarkLocal\s*\{[^}]*\/1\s+var\(/,
      ".wordmarkLocal must not use line-height 1",
    );
    assert.match(
      siteCss,
      /\.langOption\[lang="te"\][\s\S]*?line-height:\s*1\.4/,
      '.langOption[lang="te"] must enforce line-height >= 1.4',
    );

    const templeCss = readFile("src/components/temple/temple-view.module.css");
    assert.doesNotMatch(
      templeCss,
      /\.native\s*\{[^}]*line-height:\s*1\.[0-3]/,
      ".native must not drop line-height below 1.4",
    );
  });

  it("applies tabular-nums to atlas summary metrics and mobile tab badges", () => {
    const atlasOverlaysCss = readFile(
      "src/components/atlas/atlas-overlays.module.css",
    );
    assert.match(
      atlasOverlaysCss,
      /\.summaryItem\s+strong\s*\{[^}]*font-variant-numeric:\s*tabular-nums/,
      ".summaryItem strong in atlas-overlays.module.css must apply tabular-nums",
    );

    const siteCss = readFile("src/components/site/site.module.css");
    assert.match(
      siteCss,
      /\.tabBadge\s*\{[^}]*font-variant-numeric:\s*tabular-nums/,
      ".tabBadge in site.module.css must apply tabular-nums",
    );
  });

  it('applies lang="te" on Telugu headings and dynamic or Telugu lang on subtitles across circuit, saved, and search views', () => {
    for (const rel of [
      "src/components/circuits/route-view.tsx",
      "src/app/saved/page.tsx",
      "src/app/search/page.tsx",
    ]) {
      const content = readFile(rel);
      assert.match(
        content,
        /lang=\{locale === "te" \? "te" : undefined\}/,
        `${rel} must set lang="te" on Telugu headings`,
      );
      if (rel === "src/app/saved/page.tsx") {
        assert.match(
          content,
          /lang=\{\s*temple\.nameLocalLang \|\|\s*undefined\s*\}/,
          `${rel} must set dynamic BCP-47 lang on native-script temple subtitles`,
        );
      } else if (rel === "src/app/search/page.tsx") {
        assert.match(
          content,
          /lang=\{item\.titleLocalLang \|\| undefined\}/,
          `${rel} must set dynamic BCP-47 lang on native-script search subtitles`,
        );
      } else {
        assert.match(
          content,
          /lang="te"/,
          `${rel} must set lang="te" on Telugu native subtitles`,
        );
      }
    }
  });

  it("wires all 9 Gazetteer fluid type and leading tokens into @theme inline and body, and fixes --bk-leading-te", () => {
    const css = readFile("src/app/globals.css");
    const themeMatch = css.match(/@theme\s+inline\s*\{([\s\S]*?)\n\}/);
    assert.ok(
      themeMatch,
      "Expected @theme inline block in src/app/globals.css",
    );
    const themeBlock = themeMatch[1];

    for (const step of [
      "caption",
      "small",
      "body",
      "body-lg",
      "lead",
      "h3",
      "h2",
      "h1",
      "display",
    ]) {
      assert.match(
        themeBlock,
        new RegExp(`--text-${step}:\\s*var\\(--bk-text-${step}\\)`),
        `Missing --text-${step} mapping in @theme inline`,
      );
      assert.match(
        themeBlock,
        new RegExp(
          `--text-${step}--line-height:\\s*var\\(--bk-leading-${step}\\)`,
        ),
        `Missing --text-${step}--line-height mapping in @theme inline`,
      );
      assert.match(
        themeBlock,
        new RegExp(`--leading-${step}:\\s*var\\(--bk-leading-${step}\\)`),
        `Missing --leading-${step} mapping in @theme inline`,
      );
    }

    assert.match(
      css,
      /body\s*\{[^}]*font-size:\s*var\(--bk-text-body\)/,
      "body must use var(--bk-text-body)",
    );
    assert.match(
      css,
      /body\s*\{[^}]*line-height:\s*var\(--bk-leading-body\)/,
      "body must use var(--bk-leading-body)",
    );
    assert.match(
      css,
      /max\(\s*1\.4,\s*var\(--bk-leading-te,\s*1\.55\)\s*\)\s*!important/,
      "Telugu diacritic protection must read --bk-leading-te",
    );
    assert.doesNotMatch(
      css,
      /--bk-te-leading/,
      "Undefined --bk-te-leading must not appear in src/app/globals.css",
    );
  });

  it("enforces 680px editorial measure, 16px body-lg prose, and no font-mono on methodology freshness labels", () => {
    for (const rel of [
      "src/app/about/page.tsx",
      "src/app/methodology/page.tsx",
      "src/app/privacy/page.tsx",
      "src/app/terms/page.tsx",
    ]) {
      const content = readFile(rel);
      assert.match(
        content,
        /max-w-\[680px\]/,
        `${rel} must constrain editorial content to max-w-[680px]`,
      );
      assert.match(
        content,
        /\btext-body-lg\b/,
        `${rel} must render editorial body copy with text-body-lg (16px)`,
      );
    }

    const methodology = readFile("src/app/methodology/page.tsx");
    assert.doesNotMatch(
      methodology,
      /\bfont-mono\b/,
      "src/app/methodology/page.tsx must not use font-mono on non-code validity badges",
    );
  });

  it("applies tabular-nums to search result counts and circuit stop/duration counters", () => {
    const search = readFile("src/app/search/page.tsx");
    assert.match(
      search,
      /tabular-nums[\s\S]*?displayedResults\.length/,
      "src/app/search/page.tsx must apply tabular-nums to result counts",
    );

    const circuitsList = readFile("src/components/circuits/circuits-list.tsx");
    assert.match(
      circuitsList,
      /<dd\s+className="[^"]*tabular-nums[^"]*">\{route\.stopCount\}<\/dd>/,
      "circuits-list.tsx must apply tabular-nums to route.stopCount",
    );
    assert.match(
      circuitsList,
      /<dd\s+className="[^"]*tabular-nums[^"]*">[\s\S]*?\{route\.suggestedDuration\}[\s\S]*?<\/dd>/,
      "circuits-list.tsx must apply tabular-nums to route.suggestedDuration",
    );

    const routeView = readFile("src/components/circuits/route-view.tsx");
    assert.match(
      routeView,
      /Recommended Duration[\s\S]*?fontVariantNumeric:\s*"tabular-nums"/,
      "route-view.tsx must apply tabular-nums to Recommended Duration",
    );
    assert.match(
      routeView,
      /Sacred Waypoints[\s\S]*?fontVariantNumeric:\s*"tabular-nums"/,
      "route-view.tsx must apply tabular-nums to Sacred Waypoints",
    );
  });
});
