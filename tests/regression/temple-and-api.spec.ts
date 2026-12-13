import { test, expect, type APIRequestContext } from "@playwright/test";

/** Temple page, site chrome and public API regressions. */

async function firstTempleSlug(request: APIRequestContext): Promise<string> {
  const res = await request.get("/api/v1/temples?limit=1");
  expect(res.ok()).toBeTruthy();
  const { items } = await res.json();
  expect(items.length, "at least one published temple").toBeGreaterThan(0);
  return items[0].slug as string;
}

test.describe("temple page without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("every section is server-rendered, with no tabs hiding content (the old tabbed view needed JS)", async ({ page, request }) => {
    const slug = await firstTempleSlug(request);
    await page.goto(`/andhra-pradesh/temples/${slug}`);
    await expect(page.locator("h1")).toHaveCount(1);
    for (const heading of ["At a glance", "Evidence", "Visit", "Sources"]) {
      await expect(page.getByRole("heading", { level: 2, name: heading })).toBeVisible();
    }
    await expect(page.getByRole("tablist")).toHaveCount(0);
  });

  test("missing visit facts say so instead of disappearing", async ({ page, request }) => {
    const slug = await firstTempleSlug(request);
    await page.goto(`/andhra-pradesh/temples/${slug}`);
    const visit = page.locator("section", { has: page.getByRole("heading", { level: 2, name: "Visit" }) });
    for (const label of ["Morning hours", "Evening hours", "Getting there"]) {
      await expect(visit).toContainText(label);
    }
  });
});

test.describe("site chrome", () => {
  test("navbar uses the atlas wordmark, not the old uppercase tagline", async ({ page, request }) => {
    const slug = await firstTempleSlug(request);
    await page.goto(`/andhra-pradesh/temples/${slug}`, { waitUntil: "domcontentloaded" });
    await expect(page.getByText("Bharat Kshetra").first()).toBeVisible();
    await expect(page.getByText("LIVING TEMPLE ATLAS", { exact: true })).toHaveCount(0);
  });
});

test.describe("public API", () => {
  test("temple detail includes its location (map deep links need it for Directions)", async ({ request }) => {
    const list = await request.get("/api/v1/temples?limit=50");
    const { items } = await list.json();
    const located = items.find((t: { location?: { latitude?: number } }) => Number.isFinite(t.location?.latitude));
    test.skip(!located, "no located temple published");
    const res = await request.get(`/api/v1/temples/${located.slug}`);
    expect(res.ok()).toBeTruthy();
    const body = await res.json();
    const temple = (body.data ?? body).temple ?? body.data ?? body;
    expect(temple.location?.latitude).toBeCloseTo(located.location.latitude, 5);
    expect(temple.location?.longitude).toBeCloseTo(located.location.longitude, 5);
  });

  test("near= orders temples by distance and adds distanceKm", async ({ request }) => {
    const res = await request.get("/api/v1/temples?near=16.074,78.8683&limit=10");
    expect(res.status()).toBe(200);
    const { items } = await res.json();
    expect(items.length).toBeGreaterThan(0);
    let prev = -Infinity;
    for (const item of items) {
      expect(typeof item.distanceKm).toBe("number");
      expect(item.distanceKm).toBeGreaterThanOrEqual(prev);
      prev = item.distanceKm;
    }
  });

  test("sort=distance without near is rejected with the standard 400 envelope", async ({ request }) => {
    const res = await request.get("/api/v1/temples?sort=distance");
    expect(res.status()).toBe(400);
    const body = await res.json();
    expect(body.error?.code ?? body.code).toBe("VALIDATION_ERROR");
  });

  test("district rows carry their state slug so nationwide views can link to them", async ({ request }) => {
    const res = await request.get("/api/v1/districts");
    expect(res.ok()).toBeTruthy();
    const { items } = await res.json();
    expect(items.length).toBeGreaterThan(0);
    expect(items.every((d: { stateSlug?: string | null }) => typeof d.stateSlug === "string" && d.stateSlug.length > 0)).toBeTruthy();
  });
});
