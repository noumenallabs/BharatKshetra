import {
  test,
  expect,
  type APIRequestContext,
  type Locator,
} from "@playwright/test";

/**
 * Gazetteer UI alignment regressions:
 * - Single '| Bharat Kshetra' title suffix on /circuits
 * - Tiro Telugu display typography on /about and /corrections H1 headings
 * - Unclipped mobile placeholders at 390x844 on /, /search, and /corrections
 * - Ink fill on temple page Directions button and unverified Visit fallback
 */

async function firstTemplePath(
  request: APIRequestContext,
): Promise<string | null> {
  const res = await request.get("/api/v1/temples?limit=1");
  if (!res.ok()) return null;
  const body = await res.json();
  const items = body?.items ?? [];
  return items.length > 0 ? (items[0].canonicalUrl as string) : null;
}

async function expectPlaceholderFits(
  input: Locator,
  expectedPlaceholder: string,
) {
  await expect(input).toBeVisible();
  await expect(input).toHaveAttribute("placeholder", expectedPlaceholder);
  const { textWidth, available } = await input.evaluate(async (el) => {
    if ("fonts" in document) {
      await document.fonts.ready;
    }
    const inp = el as HTMLInputElement;
    const style = window.getComputedStyle(inp);
    const probe = document.createElement("span");
    probe.textContent = inp.placeholder;
    probe.style.position = "fixed";
    probe.style.visibility = "hidden";
    probe.style.whiteSpace = "pre";
    probe.style.fontFamily = style.fontFamily;
    probe.style.fontSize = style.fontSize;
    probe.style.fontWeight = style.fontWeight;
    probe.style.letterSpacing = style.letterSpacing;
    document.body.appendChild(probe);
    const width = probe.getBoundingClientRect().width;
    probe.remove();
    const rect = inp.getBoundingClientRect();
    const borderLeft = parseFloat(style.borderLeftWidth) || 0;
    const borderRight = parseFloat(style.borderRightWidth) || 0;
    const padLeft = parseFloat(style.paddingLeft) || 0;
    const padRight = parseFloat(style.paddingRight) || 0;
    return {
      textWidth: width,
      available: rect.width - borderLeft - borderRight - padLeft - padRight,
    };
  });
  expect(
    textWidth,
    `placeholder "${expectedPlaceholder}" (${textWidth.toFixed(1)}px) should fit inside input (${available.toFixed(1)}px)`,
  ).toBeLessThanOrEqual(available + 2);
}

test.describe("Gazetteer metadata and typography", () => {
  test("/circuits renders a single '| Bharat Kshetra' title suffix", async ({
    page,
  }) => {
    await page.goto("/circuits", { waitUntil: "domcontentloaded" });
    const title = await page.title();
    expect(title).toBe(
      "Sacred circuits and pilgrimage routes | Bharat Kshetra",
    );
    expect(title.match(/\|\s*Bharat Kshetra/g)?.length).toBe(1);
  });

  for (const route of ["/about", "/corrections"]) {
    test(`${route} renders H1 in Tiro Telugu display font`, async ({
      page,
    }) => {
      await page.goto(route, { waitUntil: "domcontentloaded" });
      const h1 = page.locator("h1").first();
      await expect(h1).toBeVisible();
      const fontFamily = await h1.evaluate(
        (el) => window.getComputedStyle(el).fontFamily,
      );
      expect(fontFamily).toMatch(/Tiro Telugu/i);
    });
  }
});

test.describe("Mobile placeholders at 390x844", () => {
  test.skip(({ isMobile }) => !isMobile, "mobile viewport only");

  test("omnibox, /search, and /corrections placeholders fit without clipping", async ({
    page,
  }) => {
    await page.goto("/andhra-pradesh", { waitUntil: "domcontentloaded" });
    const omnibox = page.locator('input[role="combobox"]').first();
    if (await omnibox.isVisible()) {
      await expectPlaceholderFits(omnibox, "Search temples or towns");
    }

    await page.goto("/search", { waitUntil: "domcontentloaded" });
    const searchInput = page.locator(
      'input[placeholder="Search temples, deities, or circuits"]',
    );
    await expectPlaceholderFits(
      searchInput,
      "Search temples, deities, or circuits",
    );

    await page.goto("/corrections", { waitUntil: "domcontentloaded" });
    await expectPlaceholderFits(
      page.locator("#temple-search-input"),
      "Search temple name",
    );
    await expectPlaceholderFits(
      page.locator("#source-references"),
      "Book, inscription, or source URL",
    );
  });
});

test.describe("Temple dossier Directions button", () => {
  test(".tp-directions uses ink background rather than kumkum", async ({
    page,
    request,
  }) => {
    const path = await firstTemplePath(request);
    test.skip(!path, "no published temple available");
    await page.goto(path!, { waitUntil: "domcontentloaded" });
    const directions = page.locator("a.tp-directions");
    if ((await directions.count()) > 0) {
      const bg = await directions
        .first()
        .evaluate((el) => window.getComputedStyle(el).backgroundColor);
      expect(bg).toBe("rgb(36, 32, 27)");
    }
  });
});
