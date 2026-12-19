import { test, expect } from "@playwright/test";

const ATLAS_PATH = "/";

const MOCK_TEMPLE_RESPONSE = {
  data: {
    id: "tirumala-venkateswara",
    slug: "tirumala-venkateswara",
    stateSlug: "andhra-pradesh",
    name: {
      primary: "Sri Venkateswara Swamy Temple",
      local: "శ్రీ వేంకటేశ్వర స్వామి ఆలయం",
    },
    locality: { en: "Tirumala" },
    district: { name: "Tirupati", slug: "tirupati", localName: "తిరుపతి" },
    traditions: [{ name: "Vaishnava", primary: true }],
    settings: [{ name: "Hill" }],
    overview: { summary: "Historic hilltop shrine on the Seshachalam range." },
    claims: [
      {
        kind: "epigraphical_record",
        text: "Pallava and Chola inscriptions record endowments.",
        confidence: "high",
      },
    ],
    specialities: ["Hilltop pilgrimage shrine"],
    facilities: [],
    location: { latitude: 13.6833, longitude: 79.3472, accuracy: "precise" },
    sourceStatus: "Documented",
  },
};

test.describe("Accessible Radix Dialog sheets & drawer (WCAG 2.1.1 / 2.4.3 / 4.1.2)", () => {
  test("FiltersSheet opens as modal dialog, traps Tab focus, closes on Escape and backdrop click, and restores focus", async ({
    page,
  }) => {
    await page.goto(ATLAS_PATH, { waitUntil: "domcontentloaded" });
    const trigger = page.locator('button[aria-label^="Filters"]').first();
    await expect(trigger).toBeVisible();

    await trigger.focus();
    await trigger.click();

    const dialog = page.getByRole("dialog", { name: "Filters" });
    await expect(dialog).toBeVisible();
    await expect(dialog).toHaveAttribute("aria-modal", "true");

    // Focus must move inside the dialog and stay trapped on Tab.
    await page.keyboard.press("Tab");
    const focusInsideAfterTab = await dialog.evaluate((el) =>
      el.contains(document.activeElement),
    );
    expect(focusInsideAfterTab).toBe(true);

    // Escape closes the dialog and restores focus to the trigger button.
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();

    // Re-open and verify backdrop click dismissal.
    await trigger.click();
    await expect(dialog).toBeVisible();
    const overlay = page.locator(".sheet-dialog-overlay");
    await expect(overlay).toBeVisible();
    await overlay.click({ position: { x: 10, y: 10 }, force: true });
    await expect(dialog).toBeHidden();
  });

  test("SavedSheet opens as modal dialog, traps focus, closes on Escape, and restores focus", async ({
    page,
    isMobile,
  }) => {
    await page.goto(ATLAS_PATH, { waitUntil: "domcontentloaded" });
    const trigger = isMobile
      ? page.getByRole("button", { name: /Saved/i }).last()
      : page.getByRole("button", { name: /Saved/i }).first();
    await expect(trigger).toBeVisible();

    await trigger.focus();
    await trigger.click();

    const dialog = page.getByRole("dialog", { name: "Saved places" });
    await expect(dialog).toBeVisible();
    await expect(dialog).toHaveAttribute("aria-modal", "true");

    await page.keyboard.press("Tab");
    const focusInside = await dialog.evaluate((el) =>
      el.contains(document.activeElement),
    );
    expect(focusInside).toBe(true);

    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
  });

  test("TempleDrawer preserves dialog semantics, focus containment, and Escape dismissal across loading, error, and loaded states", async ({
    page,
  }) => {
    await page.route("**/api/v1/temples?*", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ items: [MOCK_TEMPLE_RESPONSE.data] }),
      });
    });

    const detailsTrigger = page
      .locator(".explore-sheet button", { hasText: "Details" })
      .first();
    const dialog = page.getByRole("dialog");

    // 1. Loading state
    let releaseLoading: (() => void) | null = null;
    await page.route("**/api/v1/temples/loading-temple*", async (route) => {
      await new Promise<void>((resolve) => {
        releaseLoading = resolve;
      });
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(MOCK_TEMPLE_RESPONSE),
      });
    });
    await page.route("**/api/v1/temples?*", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          items: [
            {
              ...MOCK_TEMPLE_RESPONSE.data,
              id: "loading-temple",
              slug: "loading-temple",
            },
          ],
        }),
      });
    });
    await page.goto(`${ATLAS_PATH}?temple=loading-temple`, {
      waitUntil: "domcontentloaded",
    });
    await expect(detailsTrigger).toBeVisible();
    await detailsTrigger.click();
    await expect(dialog).toBeVisible();
    await expect(dialog).toHaveAttribute("aria-modal", "true");
    await expect(dialog).toContainText(/Loading temple record/i);
    await page.keyboard.press("Tab");
    expect(
      await dialog.evaluate((el) => el.contains(document.activeElement)),
    ).toBe(true);
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    if (releaseLoading) (releaseLoading as () => void)();

    // 2. Error state (404)
    await page.route("**/api/v1/temples/missing-temple*", async (route) => {
      await route.fulfill({
        status: 404,
        contentType: "application/json",
        body: JSON.stringify({ error: { message: "Not found" } }),
      });
    });
    await page.route("**/api/v1/temples?*", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          items: [
            {
              ...MOCK_TEMPLE_RESPONSE.data,
              id: "missing-temple",
              slug: "missing-temple",
            },
          ],
        }),
      });
    });
    await page.goto(`${ATLAS_PATH}?temple=missing-temple`, {
      waitUntil: "domcontentloaded",
    });
    await expect(detailsTrigger).toBeVisible();
    await detailsTrigger.click();
    await expect(dialog).toBeVisible();
    await expect(dialog).toHaveAttribute("aria-modal", "true");
    await expect(dialog).toContainText(/Temple record not available/i);
    await page.keyboard.press("Tab");
    expect(
      await dialog.evaluate((el) => el.contains(document.activeElement)),
    ).toBe(true);
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();

    // 3. Loaded state
    await page.route(
      "**/api/v1/temples/tirumala-venkateswara*",
      async (route) => {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify(MOCK_TEMPLE_RESPONSE),
        });
      },
    );
    await page.route("**/api/v1/temples?*", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ items: [MOCK_TEMPLE_RESPONSE.data] }),
      });
    });
    await page.goto(`${ATLAS_PATH}?temple=tirumala-venkateswara`, {
      waitUntil: "domcontentloaded",
    });
    await expect(detailsTrigger).toBeVisible();
    await detailsTrigger.click();
    await expect(dialog).toBeVisible();
    await expect(dialog).toHaveAttribute("aria-modal", "true");
    await expect(dialog).toContainText("Sri Venkateswara Swamy Temple");
    await page.keyboard.press("Tab");
    expect(
      await dialog.evaluate((el) => el.contains(document.activeElement)),
    ).toBe(true);
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
  });
});

test.describe("Corrections temple search Combobox (WCAG 2.1.1 / 4.1.2)", () => {
  test("exposes combobox ARIA attributes and supports ArrowDown, ArrowUp, Enter, and Escape", async ({
    page,
  }) => {
    await page.route("**/api/v1/search*", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          results: [
            {
              id: "t-1",
              slug: "srisailam-mallikarjuna",
              kind: "temple",
              title: "Srisailam Mallikarjuna Swamy Temple",
              subtitle: "Nandyal, Andhra Pradesh",
            },
            {
              id: "t-2",
              slug: "srikalahasti-kalahasteeswara",
              kind: "temple",
              title: "Srikalahasteeswara Temple",
              subtitle: "Tirupati, Andhra Pradesh",
            },
            {
              id: "t-3",
              slug: "srirangam-ranganathaswamy",
              kind: "temple",
              title: "Srirangam Ranganathaswamy Temple",
              subtitle: "Tiruchirappalli, Tamil Nadu",
            },
          ],
        }),
      });
    });

    await page.goto("/corrections", { waitUntil: "domcontentloaded" });

    const combobox = page.locator("#temple-search-input");
    await expect(combobox).toBeVisible();
    await expect(combobox).toHaveAttribute("role", "combobox");
    await expect(combobox).toHaveAttribute("aria-expanded", "false");
    const controlsId = await combobox.getAttribute("aria-controls");
    expect(controlsId).toBeTruthy();

    await combobox.click();
    await combobox.fill("Sri");

    const listbox = page.locator(`#${controlsId}`);
    await expect(listbox).toBeVisible();
    await expect(listbox).toHaveAttribute("role", "listbox");
    await expect(combobox).toHaveAttribute("aria-expanded", "true");

    const options = listbox.getByRole("option");
    await expect(options).toHaveCount(3);

    // ArrowDown highlights first option
    await page.keyboard.press("ArrowDown");
    const firstId = await options.nth(0).getAttribute("id");
    await expect(combobox).toHaveAttribute("aria-activedescendant", firstId!);
    await expect(options.nth(0)).toHaveAttribute("aria-selected", "true");

    // ArrowDown moves to second option
    await page.keyboard.press("ArrowDown");
    const secondId = await options.nth(1).getAttribute("id");
    await expect(combobox).toHaveAttribute("aria-activedescendant", secondId!);
    await expect(options.nth(1)).toHaveAttribute("aria-selected", "true");

    // ArrowUp moves back to first option
    await page.keyboard.press("ArrowUp");
    await expect(combobox).toHaveAttribute("aria-activedescendant", firstId!);

    // Escape closes the listbox
    await page.keyboard.press("Escape");
    await expect(listbox).toBeHidden();
    await expect(combobox).toHaveAttribute("aria-expanded", "false");

    // ArrowDown re-opens at first option, Enter selects it
    await page.keyboard.press("ArrowDown");
    await expect(listbox).toBeVisible();
    await page.keyboard.press("Enter");
    await expect(listbox).toBeHidden();
    await expect(combobox).toHaveValue("Srisailam Mallikarjuna Swamy Temple");
  });
});
