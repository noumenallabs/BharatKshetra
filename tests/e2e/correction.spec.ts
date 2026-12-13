import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { Client } from "pg";

test("a visitor can contribute a source without changing the public place", async ({
  page,
  baseURL,
}) => {
  const url = new URL(process.env.DATABASE_URL!);
  const local = ["127.0.0.1", "localhost"];
  if (
    !local.includes(url.hostname) ||
    !url.pathname.endsWith("_test") ||
    !baseURL ||
    !local.includes(new URL(baseURL).hostname)
  ) {
    throw new Error("Correction fixtures require local test services");
  }
  const db = new Client({ connectionString: url.toString() });
  await db.connect();
  const id = randomUUID();
  const slug = "report-" + id;
  try {
    await db.query(
      `INSERT INTO places (id,slug,primary_name,geom,state_slug,source_name,source_url,source_license)
      VALUES ($1,$2,'Survey fixture',ST_SetSRID(ST_Point(79,16),4326),'andhra-pradesh',
        'Local fixture','https://example.org/location','test')`,
      [id, slug],
    );
    await page.goto("/temples/" + slug);
    await page
      .getByRole("link", { name: "Contribute a source" })
      .click({ timeout: 35000 });
    await expect(page.locator("#temple-search-input")).toHaveValue(
      "Survey fixture",
    );
    await page.getByLabel("Your Name").fill("Local reviewer");
    await page.getByLabel("Email Address").fill("reviewer@example.org");
    await page.getByLabel("Correction Category").selectOption("coordinates");
    await page
      .getByLabel("Proposed Changes")
      .fill("Compare this location with the district map.");
    await page.locator("#consent-check").check();
    const submitted = page.waitForResponse(
      (r) =>
        r.url().endsWith("/api/v1/corrections") &&
        r.request().method() === "POST",
    );
    await page
      .getByRole("button", { name: "Submit Correction for Review" })
      .click();
    expect((await submitted).status()).toBe(202);
    await expect(page.getByText(/Thank you! Your correction/)).toBeVisible();
    const result = await db.query(
      `SELECT c.status,p.primary_name FROM correction_submissions c
      JOIN public_places p ON p.id=c.place_id WHERE c.place_id=$1`,
      [id],
    );
    expect(result.rows).toEqual([
      { status: "new", primary_name: "Survey fixture" },
    ]);
  } finally {
    await db.query("DELETE FROM correction_submissions WHERE place_id=$1", [
      id,
    ]);
    await db.query("UPDATE places SET status='withdrawn' WHERE id=$1", [id]);
    await db.query("DELETE FROM places WHERE id=$1", [id]);
    await db.end();
  }
});
