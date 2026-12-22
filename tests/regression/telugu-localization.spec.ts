import { test, expect, type APIRequestContext } from "@playwright/test";

async function firstTempleWithTelugu(request: APIRequestContext): Promise<{
  id: string;
  slug: string;
  canonicalUrl: string;
  name: string;
  nameTe: string | null;
}> {
  const res = await request.get("/api/v1/temples?limit=50");
  expect(res.ok()).toBeTruthy();
  const body = await res.json();
  const items = body.items ?? body.data?.items ?? [];
  expect(items.length, "at least one published temple").toBeGreaterThan(0);
  const withTe =
    items.find(
      (t: { name?: { local?: string | null }; nameTe?: string | null }) =>
        Boolean(t.name?.local || t.nameTe),
    ) ?? items[0];
  return {
    id: withTe.id,
    slug: withTe.slug,
    canonicalUrl: withTe.canonicalUrl,
    name: withTe.name?.primary ?? withTe.name ?? withTe.slug,
    nameTe: withTe.name?.local ?? withTe.nameTe ?? null,
  };
}

async function firstRouteSlug(request: APIRequestContext): Promise<string> {
  const res = await request.get("/api/v1/routes?limit=10");
  expect(res.ok()).toBeTruthy();
  const body = await res.json();
  const items = body.items ?? body.data ?? [];
  expect(items.length, "at least one published route").toBeGreaterThan(0);
  return items[0].slug as string;
}

test.describe("canonical temple SSR locale propagation", () => {
  test("renders Telugu SSR heading, metadata, and sections when bharatkshetra.locale=te cookie is set (without JS)", async ({
    browser,
    request,
    baseURL,
  }) => {
    const temple = await firstTempleWithTelugu(request);
    const context = await browser.newContext({ javaScriptEnabled: false });
    await context.addCookies([
      {
        name: "bharatkshetra.locale",
        value: "te",
        url: baseURL ?? "http://localhost:3000",
      },
    ]);
    const page = await context.newPage();
    await page.goto(temple.canonicalUrl, { waitUntil: "domcontentloaded" });

    const h1 = page.locator("h1");
    await expect(h1).toHaveCount(1);
    if (temple.nameTe) {
      await expect(h1).toHaveAttribute("lang", "te");
      await expect(h1).toHaveText(temple.nameTe);
      await expect(page.locator("main header")).toContainText(temple.name);
      const title = await page.title();
      expect(title).toContain(temple.nameTe);
    }

    for (const heading of [
      "సంక్షిప్త వివరాలు",
      "ఆధారాలు",
      "సందర్శన వివరాలు",
      "మూలాలు",
    ]) {
      await expect(
        page.getByRole("heading", { level: 2, name: heading }),
      ).toBeVisible();
    }

    // If the temple has coordinates, Nearby temples section should also be localized in Telugu
    const nearbyHeading = page.locator("#tp-nearby");
    if ((await nearbyHeading.count()) > 0) {
      await expect(nearbyHeading).toHaveText("సమీప ఆలయాలు");
    }

    await context.close();
  });

  test("switches canonical temple page from English to Telugu via header toggle without manual reload", async ({
    page,
    request,
  }) => {
    const temple = await firstTempleWithTelugu(request);
    await page.goto(temple.canonicalUrl, { waitUntil: "domcontentloaded" });

    // Baseline English SSR
    await expect(
      page.getByRole("heading", { level: 2, name: "At a glance" }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { level: 2, name: "Visit" }),
    ).toBeVisible();

    // Click Telugu switcher in header; LanguageContext writes cookie and calls router.refresh()
    await page.getByRole("button", { name: "తె" }).click();

    await expect(
      page.getByRole("heading", { level: 2, name: "సంక్షిప్త వివరాలు" }),
    ).toBeVisible({ timeout: 10000 });
    await expect(
      page.getByRole("heading", { level: 2, name: "సందర్శన వివరాలు" }),
    ).toBeVisible();

    if (temple.nameTe) {
      await expect(page.locator("h1")).toHaveText(temple.nameTe);
    }

    const nearbyHeading = page.locator("#tp-nearby");
    if ((await nearbyHeading.count()) > 0) {
      await expect(nearbyHeading).toHaveText("సమీప ఆలయాలు");
    }
  });
});

test.describe("Telugu localization across circuit, search, and saved views", () => {
  test("localizes pilgrimage circuit view in English and Telugu without duplicate Telugu headings", async ({
    page,
    request,
  }) => {
    const slug = await firstRouteSlug(request);
    await page.goto(`/circuits/${slug}`, { waitUntil: "domcontentloaded" });

    await expect(page.locator("h1")).toBeVisible();
    await expect(
      page.getByText("Sacred Circuits", { exact: true }),
    ).toBeVisible();
    await expect(
      page.getByText("Pilgrimage Circuit", { exact: true }),
    ).toBeVisible();

    await page.getByRole("button", { name: "తె" }).click();

    await expect(page.getByText("యాత్రా పథాలు", { exact: true })).toBeVisible();
    await expect(page.getByText("యాత్రా పథం", { exact: true })).toBeVisible();
    const h1Text = (await page.locator("h1").textContent())?.trim() ?? "";
    expect(h1Text.length).toBeGreaterThan(0);

    // Ensure Telugu title is not duplicated in an adjacent subtitle
    const nextSibling = page.locator("h1 + p");
    if ((await nextSibling.count()) > 0) {
      const siblingText = (await nextSibling.textContent())?.trim() ?? "";
      expect(siblingText).not.toBe(h1Text);
    }
  });

  test("localizes universal search view in English and Telugu", async ({
    page,
  }) => {
    await page.goto("/search?q=Shiva", { waitUntil: "domcontentloaded" });

    await expect(
      page.getByRole("heading", { level: 1, name: "Universal Sacred Search" }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: /All Results/ }),
    ).toBeVisible();
    await expect(page.getByRole("button", { name: /Temples/ })).toBeVisible();

    await page.getByRole("button", { name: "తె" }).click();

    await expect(
      page.getByRole("heading", { level: 1, name: "సమగ్ర ఆలయ శోధన" }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: /అన్ని ఫలితాలు/ }),
    ).toBeVisible();
    await expect(page.getByRole("button", { name: /ఆలయాలు/ })).toBeVisible();
    await expect(
      page.getByRole("button", { name: /యాత్రా పథాలు/ }),
    ).toBeVisible();
  });

  test("localizes saved itinerary page in English and Telugu without duplicating temple Telugu names", async ({
    page,
    request,
  }) => {
    const temple = await firstTempleWithTelugu(request);
    await page.goto(`/saved?ids=${encodeURIComponent(temple.id)}`, {
      waitUntil: "domcontentloaded",
    });

    await expect(
      page.getByRole("heading", {
        level: 1,
        name: "Shared Pilgrimage Itinerary",
      }),
    ).toBeVisible();
    const card = page.getByTestId("itinerary-stop-card").first();
    await expect(card).toBeVisible({ timeout: 10000 });
    await expect(card).toContainText("View Full Story & History");

    await page.getByRole("button", { name: "తె" }).click();

    await expect(
      page.getByRole("heading", {
        level: 1,
        name: "భాగస్వామ్య యాత్రా ప్రణాళిక",
      }),
    ).toBeVisible();
    await expect(card).toContainText("పూర్తి చరిత్ర & వివరాలు చూడండి");

    if (temple.nameTe) {
      const cardHeading = card.locator("h4");
      await expect(cardHeading).toHaveText(temple.nameTe);
      // Secondary subtitle should be English, not a duplicate of temple.nameTe
      const subtitle = card.locator("h4 + span");
      if ((await subtitle.count()) > 0) {
        const subText = (await subtitle.textContent())?.trim() ?? "";
        expect(subText).not.toBe(temple.nameTe);
      }
    }
  });
});
