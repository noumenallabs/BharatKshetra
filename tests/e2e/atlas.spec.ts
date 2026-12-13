import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { Client } from "pg";

test("a tile pin opens its attributed place and links to a no-JS page", async ({
  page,
  browser,
  baseURL,
}) => {
  const database = new URL(process.env.DATABASE_URL!);
  if (
    !["localhost", "127.0.0.1"].includes(database.hostname) ||
    !database.pathname.endsWith("_test")
  ) {
    throw new Error("Atlas fixtures require a local *_test database");
  }
  const db = new Client({ connectionString: database.toString() });
  await db.connect();
  const prefix = "atlas-" + randomUUID();
  try {
    await db.query(
      `INSERT INTO places(slug,primary_name,geom,state_slug,source_name,source_url,source_license)
      SELECT $1::text || '-' || i, 'Atlas fixture ' || lpad(i::text,3,'0'),
        ST_SetSRID(ST_MakePoint(78.5108 + ((120-i) % 11) * 0.005,17.3850 + ((120-i) / 11) * 0.005),4326),
        'telangana','Fixture registry','https://example.org/registry','Test data'
      FROM generate_series(0,120) i`,
      [prefix],
    );
    await page.route("https://tiles.openfreemap.org/**", (route) =>
      route.fulfill({
        json: {
          version: 8,
          sources: {},
          layers: [{ id: "land", type: "background" }],
        },
      }),
    );
    const tile = page.waitForResponse(
      (response) =>
        response.url().includes("/api/v1/tiles/") &&
        response.url().includes("v=") &&
        response.ok(),
      { timeout: 35000 },
    );
    await page.goto("/?lat=17.385&lng=78.5108&z=13");
    await tile;
    const canvas = page.locator("#place-map canvas");
    await expect(async () => {
      if (!(await page.getByRole("dialog").isVisible())) await canvas.click();
      await expect(page.getByRole("dialog")).toBeVisible({ timeout: 600 });
    }).toPass({ timeout: 15000 });
    const dialog = page.getByRole("dialog");
    await expect(
      dialog.getByRole("heading", { name: "Atlas fixture 120", exact: true }),
    ).toBeVisible();
    await expect(dialog.getByText("Fixture registry")).toBeVisible();
    await expect(dialog.getByText("No verified history yet.")).toBeVisible();
    const path = "/temples/" + prefix + "-120";
    await expect(
      dialog.getByRole("link", { name: "Full page" }),
    ).toHaveAttribute("href", path);
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
    await expect(canvas).toBeFocused();
    const noJs = await browser.newContext({
      javaScriptEnabled: false,
      baseURL,
    });
    try {
      const plain = await noJs.newPage();
      await plain.goto("/");
      await expect(
        plain.locator("#place-list a[href^='/temples/']").first(),
      ).toBeVisible();
      await plain.goto(path);
      await expect(
        plain.getByRole("heading", { name: "Atlas fixture 120", exact: true }),
      ).toBeVisible();
    } finally {
      await noJs.close();
    }
  } finally {
    await db.query("UPDATE places SET status='withdrawn' WHERE slug LIKE $1", [
      prefix + "-%",
    ]);
    await db.query("DELETE FROM places WHERE slug LIKE $1", [prefix + "-%"]);
    await db.end();
  }
});
