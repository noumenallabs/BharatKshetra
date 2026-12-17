import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { oklchPalette, palette, withAlpha } from "../../src/lib/design/tokens";

function oklchToSrgbChannels(oklchStr: string): [number, number, number] {
  const match = oklchStr.match(
    /oklch\(\s*([\d.]+)%\s+([\d.]+)\s+([\d.]+)\s*\)/,
  );
  assert.ok(match, `Invalid oklch string: ${oklchStr}`);
  const L = Number(match[1]) / 100;
  const C = Number(match[2]);
  const H = (Number(match[3]) * Math.PI) / 180;
  const a = C * Math.cos(H);
  const b = C * Math.sin(H);

  const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = L - 0.0894841775 * a - 1.291485548 * b;

  const l = l_ * l_ * l_;
  const m = m_ * m_ * m_;
  const s = s_ * s_ * s_;

  const linear = [
    +4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];

  const toSrgb = (c: number) => {
    const clamped = Math.min(1, Math.max(0, c));
    const encoded =
      clamped <= 0.0031308
        ? 12.92 * clamped
        : 1.055 * Math.pow(clamped, 1 / 2.4) - 0.055;
    return Math.round(encoded * 255);
  };

  return [toSrgb(linear[0]), toSrgb(linear[1]), toSrgb(linear[2])];
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace("#", "");
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

const KEY_TO_CSS_VAR: Record<keyof typeof palette, string> = {
  paper: "--bk-paper",
  paperRaised: "--bk-paper-raised",
  paperSunk: "--bk-paper-sunk",
  ink: "--bk-ink",
  inkMuted: "--bk-ink-muted",
  hairline: "--bk-hairline",
  ruleStrong: "--bk-rule-strong",
  kumkum: "--bk-kumkum",
  kumkumDeep: "--bk-kumkum-deep",
  brass: "--bk-brass",
  turmeric: "--bk-turmeric",
  turmericWash: "--bk-turmeric-wash",
  river: "--bk-river",
  sea: "--bk-sea",
  waterLabel: "--bk-water-label",
  evInscription: "--bk-ev-inscription",
  evScholarship: "--bk-ev-scholarship",
};

test("globals.css OKLCH primitives stay synchronized with tokens.ts sRGB palette", () => {
  const globalsPath = path.join(process.cwd(), "src/app/globals.css");
  const css = fs.readFileSync(globalsPath, "utf8");

  for (const [key, cssVar] of Object.entries(KEY_TO_CSS_VAR) as Array<
    [keyof typeof palette, string]
  >) {
    const varMatch = css.match(new RegExp(`${cssVar}:\\s*([^;]+);`));
    assert.ok(varMatch, `Missing ${cssVar} in src/app/globals.css`);
    const cssValue = varMatch[1].trim();
    assert.equal(
      cssValue,
      oklchPalette[key],
      `oklchPalette.${key} drifted from ${cssVar} in globals.css`,
    );

    const [r1, g1, b1] = oklchToSrgbChannels(cssValue);
    const [r2, g2, b2] = hexToRgb(palette[key]);
    assert.ok(
      Math.abs(r1 - r2) <= 1,
      `${key} red channel mismatch: ${r1} vs ${r2}`,
    );
    assert.ok(
      Math.abs(g1 - g2) <= 1,
      `${key} green channel mismatch: ${g1} vs ${g2}`,
    );
    assert.ok(
      Math.abs(b1 - b2) <= 1,
      `${key} blue channel mismatch: ${b1} vs ${b2}`,
    );
  }
});

test("globals.css deletes all legacy token aliases", () => {
  const globalsPath = path.join(process.cwd(), "src/app/globals.css");
  const css = fs.readFileSync(globalsPath, "utf8");
  assert.doesNotMatch(css, /--color-jasmine-/);
  assert.doesNotMatch(css, /--color-bk-/);
  assert.doesNotMatch(css, /--sand-\d+/);
  assert.doesNotMatch(css, /--color-(?:pale|light|deep|dark)-sandalwood/);
  assert.doesNotMatch(
    css,
    /--color-(?:black-stone|soft-stone|kumkum|aged-brass)\b/,
  );
});

test("withAlpha appends clamped hex alpha channel", () => {
  assert.equal(withAlpha(palette.ink, 0.5), "#24201B80");
  assert.equal(withAlpha(palette.paperRaised, 0), "#FBF8F100");
  assert.equal(withAlpha(palette.paperRaised, 1), "#FBF8F1FF");
});
