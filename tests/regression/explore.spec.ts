import { test, expect, type Page, type APIRequestContext } from "@playwright/test";

/**
 * Explore / map regressions. Each test names the bug it guards against.
 * Data-agnostic: temples are picked from the public API, never hard-coded.
 */

const STATE = "/andhra-pradesh";

interface ApiTemple {
  slug: string;
  canonicalUrl: string;
  name: { primary: string };
  location?: { latitude: number; longitude: number } | null;
}

async function firstLocatedTemple(request: APIRequestContext): Promise<ApiTemple> {
  const res = await request.get("/api/v1/temples?limit=50");
  expect(res.ok(), "public temples API responds").toBeTruthy();
  const { items } = (await res.json()) as { items: ApiTemple[] };
  const t = items.find((i) => i.location && Number.isFinite(i.location.latitude));
  expect(t, "at least one published temple has a location").toBeTruthy();
  return t!;
}

function collectPageErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  return errors;
}

async function openExplore(page: Page) {
  await page.goto(STATE, { waitUntil: "domcontentloaded" });
  await expect(page.locator(".explore-sheet")).toBeVisible();
}

test.describe("security headers", () => {
  test("Permissions-Policy lets the site itself use geolocation (locate-me was silently blocked by geolocation=())", async ({ request }) => {
    const res = await request.get(STATE);
    const policy = res.headers()["permissions-policy"] ?? "";
    expect(policy).toContain("geolocation=(self)");
    expect(policy).toContain("camera=()");
  });
});

test.describe("explore without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  for (const path of ["/", STATE]) {
    test(`${path} serves the survey map and district links (Suspense once left it on "Loading atlas…")`, async ({ page }) => {
      await page.goto(path);
      await expect(page.getByText("Loading atlas", { exact: false })).toHaveCount(0);
      const html = await page.content();
      expect(html).toMatch(/<svg[^>]*aria-label="Districts with published temples"/);
      expect((html.match(/href="\/[a-z-]+\/districts\/[a-z0-9-]+"/g) ?? []).length).toBeGreaterThan(0);
    });
  }
});

test.describe("interactive map", () => {
  test("map renders without falling back to the district list (a bad layer filter once crashed it)", async ({ page }) => {
    const errors = collectPageErrors(page);
    await openExplore(page);
    await expect(page.locator(".maplibregl-canvas").first()).toBeVisible();
    await page.waitForTimeout(3000);
    await expect(page.getByText("Map failed to load", { exact: false })).toHaveCount(0);
    await expect(page.locator(".district-fallback")).toHaveCount(0);
    expect(errors, "no uncaught page errors").toEqual([]);
  });

  test("sheet lists temples in view, ordered by significance until the user locates themselves", async ({ page }) => {
    await openExplore(page);
    const head = page.locator(".explore-head");
    await expect(head).toContainText(/\d+\+? temples? in view/);
    await expect(head).toContainText("Most significant first");
    await expect(head).not.toContainText(/distance from map centre/i);
  });

  test("sacred routes stay on the Explore screen (they were once removed to make room for the sheet)", async ({ page, isMobile }) => {
    await openExplore(page);
    if (isMobile) {
      await expect(page.locator(".explore-routes")).toBeAttached();
      await expect(page.locator(".explore-routes")).toContainText(/Sacred routes/i);
    } else {
      await expect(page.getByRole("region", { name: "Sacred routes" })).toBeVisible();
    }
  });

  test("a shared ?temple= link opens a card that leads with the temple and still offers Directions (detail API once lacked a location)", async ({ page, request }) => {
    const temple = await firstLocatedTemple(request);
    const state = temple.canonicalUrl.split("/")[1];
    await page.goto(`/${state}?temple=${encodeURIComponent(temple.slug)}`, { waitUntil: "domcontentloaded" });
    const primary = page.locator(".explore-sheet .explore-primary");
    await expect(primary).toHaveText("View temple");
    await expect(primary).toHaveAttribute("href", new RegExp(`/temples/${temple.slug}$`));
    const directions = page.locator('.explore-sheet a[href*="google.com/maps/dir"]');
    await expect(directions).toBeVisible();
    await expect(directions).not.toHaveClass(/explore-primary/);
  });

  test("district temple pin tooltips render HTML characters as literal text (innerHTML once enabled XSS)", async ({
    page,
  }) => {
    const errors = collectPageErrors(page);
    const xssName = 'Sri Shiva Temple <b data-xss-marker="bharatkshetra-pin">Test</b>';
    await page.route("**/api/v1/temples?district=*", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          items: [
            {
              id: "xss-regression-pin",
              slug: "xss-regression-pin",
              name: { primary: xssName },
              location: { latitude: 13.6288, longitude: 79.4192 },
              settings: ["Hill"],
              districtSlug: "tirupati",
            },
          ],
        }),
      });
    });

    await page.goto("/?district=tirupati", { waitUntil: "domcontentloaded" });
    const tooltip = page.locator(".dvara-temple-pin .pin-tooltip").first();
    await expect(tooltip).toBeAttached();
    await expect(tooltip.locator('b[data-xss-marker="bharatkshetra-pin"]')).toHaveCount(0);
    await expect(tooltip).toHaveText(xssName);
    expect(errors, "no uncaught page errors").toEqual([]);
  });
});

test.describe("tablet widths", () => {
  // The header floats over the map below 900px, but the map only filled the screen below 768px,
  // so in between it was squeezed into the header's 64px row and the page looked empty.
  for (const width of [768, 820, 899]) {
    test(`the map fills the screen at ${width}px (it once collapsed to a 64px strip)`, async ({ page }) => {
      await page.setViewportSize({ width, height: 1100 });
      for (const path of ["/", STATE]) {
        await page.goto(path, { waitUntil: "domcontentloaded" });
        // Matches the interactive map and its list fallback, whichever loads.
        const map = page.getByRole("application", { name: /explore by district/ });
        await expect(map).toBeVisible();
        await expect.poll(async () => (await map.boundingBox())?.height ?? 0).toBeGreaterThan(900);
      }
    });
  }
});

test.describe("locate me", () => {
  test("locating switches the list to nearest-first and shows straight-line distance", async ({ page, context, request }) => {
    const temple = await firstLocatedTemple(request);
    await context.grantPermissions(["geolocation"]);
    await context.setGeolocation({ latitude: temple.location!.latitude, longitude: temple.location!.longitude, accuracy: 50 });
    await openExplore(page);
    const locate = page.getByRole("button", { name: "Show my location" });
    await locate.click();
    await expect(page.getByRole("button", { name: /Stop following my location|Recentre on my location/ })).toBeVisible();
    await expect(page.locator(".explore-head")).toContainText("Nearest to you");
    await expect(page.locator(".explore-sheet")).toContainText(/\d+(\.\d+)?\s?(m|km)\b/);
  });
});

test.describe("mobile sheet", () => {
  test.skip(({ isMobile }) => !isMobile, "mobile only");

  test("the sheet paints at peek, the handle expands it and Escape collapses it", async ({ page }) => {
    await page.goto(STATE, { waitUntil: "commit" });
    await page.locator(".explore-sheet").waitFor();
    // Head stylesheets block rendering, so nothing paints before they load. Measure from there:
    // earlier, script can read a layout the visitor never sees (production splits the CSS).
    await page.waitForFunction(() =>
      Array.from(document.querySelectorAll<HTMLLinkElement>('head link[rel="stylesheet"]')).every((l) => l.sheet)
    );
    const sheet = page.locator(".explore-sheet");
    const top = async () => (await sheet.boundingBox())!.y;
    const vh = page.viewportSize()!.height;
    // First paint must already be at peek (it once painted at 72dvh over the map, then jumped).
    const firstPaint = await top();
    expect(firstPaint).toBeGreaterThan(vh * 0.6);
    await page.waitForLoadState("load");
    const peek = await top();
    expect(Math.abs(peek - firstPaint)).toBeLessThan(4);
    await page.getByRole("button", { name: "Expand list" }).click();
    await expect.poll(top).toBeLessThan(peek - 100);
    await page.keyboard.press("Escape");
    await expect.poll(top).toBeGreaterThan(peek - 20);
  });

  test("filters can be tapped (the backdrop once sat above the sheet, so any tap closed it)", async ({ page }) => {
    await page.goto(STATE);
    await page.locator('button[aria-label^="Filters"]').first().click();
    const dialog = page.getByRole("dialog", { name: "Filters" });
    // A real tap at the chip's centre: it must land on the chip, not on the backdrop.
    await dialog.locator("label", { hasText: "Shaiva" }).tap({ timeout: 5000 });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole("checkbox", { name: /Shaiva/ })).toBeChecked();
  });

  test("picking a temple takes the map to it, with its buttons clear of the map tools", async ({ page }) => {
    const closeTiles: string[] = [];
    page.on("request", (r) => {
      if (/\/api\/v1\/tiles\/1[2-6]\//.test(r.url())) closeTiles.push(r.url());
    });
    await page.goto(STATE);
    await page.getByRole("button", { name: "Expand list" }).click();
    await page.locator(".explore-sheet li button").first().click();
    // Resizing the sheet for the card once cancelled the flight, so the map stayed at state zoom.
    await expect.poll(() => closeTiles.length, { timeout: 15000 }).toBeGreaterThan(0);
    const view = page.locator(".explore-sheet").getByText("View temple", { exact: true });
    const box = (await view.boundingBox())!;
    const width = page.viewportSize()!.width;
    const covered = await page.evaluate(
      ([x, y]) => !document.elementFromPoint(x, y)?.closest(".explore-sheet"),
      [width - 40, box.y + box.height / 2]
    );
    expect(covered).toBe(false);
  });
});
