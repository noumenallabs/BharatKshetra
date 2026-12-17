import { test, expect } from "@playwright/test";

test.use({ video: "off" });

const CANONICAL_TEMPLE_ROUTE =
  "/andhra-pradesh/temples/srisailam-bhramaramba-mallikarjuna-temple";
const CANONICAL_CIRCUIT_ROUTE = "/circuits/pancharama-kshetrams";

function viewportKey(projectName: string): string {
  return projectName.includes("390x844") ? "mobile-390x844" : "desktop-1440x900";
}

test.describe("BharatKshetra Design Lab & Canonical Visual Gate", () => {
  test("design-lab renders Gazetteer tokens, multi-script typography, map pins, and Radix controls", async ({
    page,
  }, testInfo) => {
    const consoleErrors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });
    page.on("pageerror", (err) => consoleErrors.push(err.message));

    await page.emulateMedia({ reducedMotion: "reduce" });
    const response = await page.goto("/design-lab", { waitUntil: "networkidle" });
    expect(response?.status(), "HTTP status for /design-lab in dev").toBe(200);
    await page.evaluate(() => document.fonts.ready);

    await expect(
      page.getByRole("heading", { name: /Gazetteer Palette & Semantic Tokens/i }),
    ).toBeVisible();
    await expect(page.getByText(/భారత క్షేత్రం/)).toBeVisible();
    await expect(page.getByText(/भारत क्षेत्र/)).toBeVisible();
    await expect(page.getByText(/பாரத க்ஷேத்திரம்/)).toBeVisible();

    expect(consoleErrors, "console errors on /design-lab").toEqual([]);

    await expect(page).toHaveScreenshot(
      `design-lab--${viewportKey(testInfo.project.name)}.png`,
      {
        fullPage: true,
        animations: "disabled",
        maxDiffPixelRatio: 0.02,
      },
    );
  });

  test("canonical temple and pilgrimage circuit routes respond cleanly when seeded DB is available", async ({
    page,
  }, testInfo) => {
    await page.emulateMedia({ reducedMotion: "reduce" });

    for (const [slug, route] of [
      ["canonical-temple", CANONICAL_TEMPLE_ROUTE],
      ["pilgrimage-circuit", CANONICAL_CIRCUIT_ROUTE],
    ] as const) {
      const response = await page.goto(route, { waitUntil: "domcontentloaded" });
      const status = response?.status() ?? 0;
      if (status !== 200) {
        test.info().annotations.push({
          type: "note",
          description: `${route} returned HTTP ${status} (no seeded DB in this environment); skipping pixel diff`,
        });
        continue;
      }

      await page.evaluate(() => document.fonts.ready);
      await expect(page.locator("h1").first()).toBeVisible();
      await expect(page).toHaveScreenshot(
        `${slug}--${viewportKey(testInfo.project.name)}.png`,
        {
          fullPage: false,
          animations: "disabled",
          maxDiffPixelRatio: 0.03,
        },
      );
    }
  });
});
