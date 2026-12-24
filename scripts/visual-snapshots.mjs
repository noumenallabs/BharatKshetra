#!/usr/bin/env node
/**
 * Screenshots of the public pages at desktop and phone size, for checking design changes by eye.
 * Runs against a started app (PLAYWRIGHT_BASE_URL) and writes PNGs to visual-snapshots/.
 * CI runs it in .github/workflows/visual-snapshots.yml and uploads the folder as an artifact.
 *
 *   PLAYWRIGHT_BASE_URL=http://localhost:3000 node scripts/visual-snapshots.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";

const BASE = process.env.PLAYWRIGHT_BASE_URL || "http://localhost:3000";
const OUT = path.resolve(process.env.SNAPSHOT_DIR || "visual-snapshots");
const TEMPLE = "/andhra-pradesh/temples/draksharamam-bhimeswara-swamy-temple";

const VIEWPORTS = {
  desktop: { viewport: { width: 1440, height: 900 } },
  phone: {
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
  },
};

// name, path, sizes, optional step run after the page settles
const SHOTS = [
  { name: "atlas-india", path: "/", sizes: ["desktop", "phone"], map: true },
  {
    name: "atlas-india-first-paint",
    path: "/",
    sizes: ["desktop"],
    firstPaint: true,
  },
  {
    name: "atlas-andhra",
    path: "/andhra-pradesh",
    sizes: ["desktop", "phone"],
    map: true,
  },
  {
    name: "atlas-andhra-zoomed",
    path: "/andhra-pradesh?@=15.6,79.4,7.4z",
    sizes: ["desktop"],
    map: true,
  },
  {
    // Close in, where every temple is drawn as the temple mark (spec 5.4).
    name: "atlas-marks-close",
    path: "/andhra-pradesh?@=16.515,80.62,12.6z",
    sizes: ["desktop", "phone"],
    map: true,
  },
  {
    // Major shrines as marks with names, the rest as dots.
    name: "atlas-marks-major",
    path: "/andhra-pradesh?@=16.3,80.3,8.6z",
    sizes: ["desktop"],
    map: true,
  },
  {
    // Follow a river (spec 5.17): only its temples, source to mouth.
    name: "atlas-river-godavari",
    path: "/?r=godavari",
    sizes: ["desktop", "phone"],
    map: true,
    step: async (page) => {
      const expand = page.getByRole("button", { name: "Expand list" });
      if (await expand.isVisible()) {
        await expand.click();
        await page.waitForTimeout(800);
      }
      await page.waitForTimeout(3000);
    },
  },
  {
    name: "atlas-selected",
    path: "/andhra-pradesh",
    sizes: ["desktop", "phone"],
    map: true,
    step: async (page) => {
      // On a phone the list starts below the fold: raise the sheet as a reader would.
      const expand = page.getByRole("button", { name: "Expand list" });
      if (await expand.isVisible()) {
        await expand.click();
        await page.waitForTimeout(800);
      }
      const row = page.locator(".explore-sheet li button").first();
      if (await row.count()) await row.click();
      await page.waitForTimeout(4000);
    },
  },
  {
    name: "atlas-filters",
    path: "/andhra-pradesh",
    sizes: ["desktop", "phone"],
    map: true,
    step: async (page) => {
      await page
        .getByRole("button", { name: /^Filters/ })
        .first()
        .click();
      await page.waitForTimeout(800);
    },
  },
  {
    name: "atlas-search",
    path: "/andhra-pradesh",
    sizes: ["desktop", "phone"],
    map: true,
    step: async (page) => {
      await page.getByRole("combobox").first().fill("srisailam");
      await page.waitForTimeout(2000);
    },
  },
  { name: "atlas-telugu", path: "/?lang=te", sizes: ["desktop"], map: true },
  { name: "temple", path: TEMPLE, sizes: ["desktop", "phone"], full: true },
  { name: "circuits", path: "/circuits", sizes: ["desktop", "phone"] },
  { name: "search-page", path: "/search?q=srisailam", sizes: ["desktop"] },
  { name: "saved", path: "/saved", sizes: ["desktop", "phone"] },
  { name: "about", path: "/about", sizes: ["desktop"] },
  { name: "methodology", path: "/methodology", sizes: ["desktop"] },
  { name: "corrections", path: "/corrections", sizes: ["desktop"] },
];

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({
    args: [
      "--use-angle=swiftshader",
      "--enable-unsafe-swiftshader",
      "--ignore-gpu-blocklist",
    ],
  });
  const failures = [];
  for (const shot of SHOTS) {
    for (const size of shot.sizes) {
      const context = await browser.newContext(VIEWPORTS[size]);
      const page = await context.newPage();
      const file = path.join(OUT, `${shot.name}--${size}.png`);
      try {
        if (shot.firstPaint) {
          // What a reader sees before the scripts finish: block JS and capture the server HTML.
          await page.route("**/*.js", (route) => route.abort());
          await page.goto(BASE + shot.path, { waitUntil: "load" });
        } else {
          await page.goto(BASE + shot.path, { waitUntil: "load" });
          await page.waitForTimeout(shot.map ? 9000 : 2500);
          if (shot.step) await shot.step(page);
        }
        await page.screenshot({ path: file, fullPage: Boolean(shot.full) });
        console.log("ok", file);
      } catch (err) {
        failures.push(`${shot.name}--${size}: ${err.message}`);
        console.log("failed", shot.name, size, err.message);
      }
      await context.close();
    }
  }
  await browser.close();
  if (failures.length) {
    fs.writeFileSync(path.join(OUT, "failures.txt"), failures.join("\n"));
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
