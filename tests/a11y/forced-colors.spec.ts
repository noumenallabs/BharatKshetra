import {
  test,
  expect,
  type APIRequestContext,
  type Locator,
} from "@playwright/test";

test.use({
  forcedColors: "active",
  contextOptions: { forcedColors: "active" },
});

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ forcedColors: "active" });
});

interface ComputedStyleSnapshot {
  backgroundColor: string;
  color: string;
  borderTopWidth: string;
  borderRightWidth: string;
  borderBottomWidth: string;
  borderLeftWidth: string;
  borderTopStyle: string;
  borderRightStyle: string;
  borderBottomStyle: string;
  borderLeftStyle: string;
  borderTopColor: string;
  borderBottomColor: string;
  outlineStyle: string;
  outlineWidth: string;
  outlineColor: string;
}

function parsePx(value: string): number {
  const parsed = Number.parseFloat(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

async function readStyleSnapshot(
  locator: Locator,
): Promise<ComputedStyleSnapshot> {
  return locator.evaluate((el) => {
    const s = window.getComputedStyle(el);
    return {
      backgroundColor: s.backgroundColor,
      color: s.color,
      borderTopWidth: s.borderTopWidth,
      borderRightWidth: s.borderRightWidth,
      borderBottomWidth: s.borderBottomWidth,
      borderLeftWidth: s.borderLeftWidth,
      borderTopStyle: s.borderTopStyle,
      borderRightStyle: s.borderRightStyle,
      borderBottomStyle: s.borderBottomStyle,
      borderLeftStyle: s.borderLeftStyle,
      borderTopColor: s.borderTopColor,
      borderBottomColor: s.borderBottomColor,
      outlineStyle: s.outlineStyle,
      outlineWidth: s.outlineWidth,
      outlineColor: s.outlineColor,
    };
  });
}

function hasAllVisibleBorders(style: ComputedStyleSnapshot): boolean {
  return (
    parsePx(style.borderTopWidth) > 0 &&
    parsePx(style.borderRightWidth) > 0 &&
    parsePx(style.borderBottomWidth) > 0 &&
    parsePx(style.borderLeftWidth) > 0 &&
    style.borderTopStyle !== "none" &&
    style.borderRightStyle !== "none" &&
    style.borderBottomStyle !== "none" &&
    style.borderLeftStyle !== "none"
  );
}

function hasStateStyleDelta(
  active: ComputedStyleSnapshot,
  inactive: ComputedStyleSnapshot,
): boolean {
  return (
    active.backgroundColor !== inactive.backgroundColor ||
    active.color !== inactive.color ||
    active.borderBottomColor !== inactive.borderBottomColor ||
    active.borderTopColor !== inactive.borderTopColor ||
    active.outlineStyle !== inactive.outlineStyle ||
    active.outlineWidth !== inactive.outlineWidth ||
    active.outlineColor !== inactive.outlineColor
  );
}

async function firstTemplePath(request: APIRequestContext): Promise<string> {
  const res = await request.get("/api/v1/temples?limit=1");
  expect(res.ok(), "public temples API responds").toBeTruthy();
  const { items } = (await res.json()) as {
    items: Array<{ canonicalUrl: string }>;
  };
  expect(items.length, "at least one published temple").toBeGreaterThan(0);
  return items[0].canonicalUrl;
}

test.describe("forced-colors interactive-state contract", () => {
  test("/ (atlas home) — language switch, omnibox focus, filters, and sheet handle", async ({
    page,
  }, testInfo) => {
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await expect(page.locator("main#main")).toBeVisible();
    expect(
      await page.evaluate(
        () => window.matchMedia("(forced-colors: active)").matches,
      ),
      "browser context emulates forced-colors: active",
    ).toBe(true);

    // 1. Language switch: active (aria-pressed="true") vs inactive
    const langGroup = page.getByRole("group", { name: "Language" });
    const enBtn = langGroup.locator('button[lang="en"]');
    const teBtn = langGroup.locator('button[lang="te"]');
    await expect(enBtn).toHaveAttribute("aria-pressed", "true");
    await expect(teBtn).toHaveAttribute("aria-pressed", "false");

    const enStyle = await readStyleSnapshot(enBtn);
    const teStyle = await readStyleSnapshot(teBtn);
    expect(
      parsePx(enStyle.borderBottomWidth),
      "active language option renders a non-zero bottom border",
    ).toBeGreaterThan(0);
    expect(
      enStyle.borderBottomStyle,
      "active language option border style is visible",
    ).not.toBe("none");
    expect(
      hasStateStyleDelta(enStyle, teStyle),
      "active language option is visually distinct from inactive option in forced-colors",
    ).toBe(true);

    // 2. Omnibox focus: focused input shows a visible system-color outline
    const omniboxInput = page.locator('input[role="combobox"]').first();
    await expect(omniboxInput).toBeVisible();
    const fieldWrap = omniboxInput.locator("..");
    const unfocusedField = await readStyleSnapshot(fieldWrap);

    await omniboxInput.focus();
    const focusedInput = await readStyleSnapshot(omniboxInput);
    const focusedField = await readStyleSnapshot(fieldWrap);

    expect(
      focusedInput.outlineStyle,
      "focused omnibox input renders a visible outline style",
    ).not.toBe("none");
    expect(
      parsePx(focusedInput.outlineWidth),
      "focused omnibox input renders a non-zero outline width",
    ).toBeGreaterThan(0);
    expect(
      focusedField.borderTopColor !== unfocusedField.borderTopColor ||
        focusedInput.outlineStyle !== "none",
      "focused omnibox displays a visible focus indicator in forced-colors",
    ).toBe(true);

    // 3. Filters toggle & Filters Done CTA
    const filtersToggle = page.locator('button[aria-label^="Filters"]').first();
    await expect(filtersToggle).toBeVisible();
    await expect(filtersToggle).toHaveAttribute("aria-expanded", "false");
    const collapsedFilters = await readStyleSnapshot(filtersToggle);

    await filtersToggle.click();
    await expect(filtersToggle).toHaveAttribute("aria-expanded", "true");
    const expandedFilters = await readStyleSnapshot(filtersToggle);

    expect(
      parsePx(expandedFilters.borderBottomWidth),
      "expanded Filters toggle renders a non-zero bottom border",
    ).toBeGreaterThan(0);
    expect(
      hasStateStyleDelta(expandedFilters, collapsedFilters),
      "expanded Filters toggle differs visually from collapsed state in forced-colors",
    ).toBe(true);

    // Filters Done CTA ("Show temples") is rendered on mobile sheets; on desktop, filters apply immediately.
    if (testInfo.project.name === "mobile") {
      const filtersDone = page.getByRole("button", { name: "Show temples" });
      await expect(filtersDone).toBeVisible();
      const doneStyle = await readStyleSnapshot(filtersDone);
      expect(
        hasAllVisibleBorders(doneStyle),
        "Filters Done CTA preserves a visible border boundary in forced-colors",
      ).toBe(true);
    }

    const closeFilters = page.getByRole("button", { name: "Close filters" });
    await closeFilters.focus();
    await closeFilters.press("Enter");
    await expect(filtersToggle).toHaveAttribute("aria-expanded", "false");

    // 4. Mobile-only controls: explore sheet drag handle & bottom tab bar active tab
    if (testInfo.project.name === "mobile") {
      const handlePill = page.locator("[data-handle] span").first();
      await expect(handlePill).toBeVisible();
      const handleStyle = await readStyleSnapshot(handlePill);
      expect(
        hasAllVisibleBorders(handleStyle),
        "explore sheet drag handle preserves a visible border in forced-colors",
      ).toBe(true);

      const sectionsNav = page.locator('nav[aria-label="Sections"]');
      const activeTab = sectionsNav.locator('[aria-current="page"]').first();
      const inactiveTab = sectionsNav.getByRole("link", { name: "Circuits" });
      await expect(activeTab).toBeVisible();
      await expect(inactiveTab).toBeVisible();

      const activeTabStyle = await readStyleSnapshot(activeTab);
      const inactiveTabStyle = await readStyleSnapshot(inactiveTab);
      expect(
        parsePx(activeTabStyle.borderTopWidth),
        "active mobile tab renders a non-zero top border",
      ).toBeGreaterThan(0);
      expect(
        hasStateStyleDelta(activeTabStyle, inactiveTabStyle),
        "active mobile tab is visually distinct from inactive tab in forced-colors",
      ).toBe(true);
    }
  });

  test("/search — filter chips and empty-state CTA", async ({ page }) => {
    await page.goto("/search", { waitUntil: "domcontentloaded" });
    await expect(page.locator("h1")).toBeVisible();

    const allChip = page.getByRole("button", {
      name: /All Results/,
    });
    const templesChip = page.getByRole("button", {
      name: "Temples",
      exact: true,
    });
    await expect(allChip).toHaveAttribute("aria-pressed", "true");
    await expect(templesChip).toHaveAttribute("aria-pressed", "false");

    const activeTypeStyle = await readStyleSnapshot(allChip);
    const inactiveTypeStyle = await readStyleSnapshot(templesChip);
    expect(
      hasAllVisibleBorders(activeTypeStyle),
      "active search type chip has visible borders in forced-colors",
    ).toBe(true);
    expect(
      hasAllVisibleBorders(inactiveTypeStyle),
      "inactive search type chip has visible borders in forced-colors",
    ).toBe(true);
    expect(
      hasStateStyleDelta(activeTypeStyle, inactiveTypeStyle),
      "active search type chip differs from inactive chip in forced-colors",
    ).toBe(true);

    // Toggle setting filter chip and verify pressed vs unpressed delta
    const forestChip = page.getByRole("button", {
      name: /Forest Setting/,
    });
    await expect(forestChip).toHaveAttribute("aria-pressed", "false");
    const unpressedSettingStyle = await readStyleSnapshot(forestChip);

    await forestChip.click();
    await expect(forestChip).toHaveAttribute("aria-pressed", "true");
    const pressedSettingStyle = await readStyleSnapshot(forestChip);

    expect(
      hasAllVisibleBorders(pressedSettingStyle),
      "pressed setting filter chip has visible borders in forced-colors",
    ).toBe(true);
    expect(
      hasStateStyleDelta(pressedSettingStyle, unpressedSettingStyle),
      "pressed setting filter chip differs from unpressed state in forced-colors",
    ).toBe(true);

    // Select Routes + Forest Setting to deterministically reach the filtered empty state
    await page.getByRole("button", { name: "Routes", exact: true }).click();
    await expect(
      page.getByRole("heading", {
        level: 2,
        name: "No results with these filters",
      }),
    ).toBeVisible();

    // Empty-state Clear filters CTA retains a visible border boundary
    const clearFiltersBtn = page.getByRole("button", {
      name: "Clear filters",
    });
    await expect(clearFiltersBtn).toBeVisible();
    const clearBtnStyle = await readStyleSnapshot(clearFiltersBtn);
    expect(
      hasAllVisibleBorders(clearBtnStyle),
      "Clear filters CTA preserves a visible border in forced-colors",
    ).toBe(true);
  });

  test("temple detail route — primary Directions CTA boundary and focus ring", async ({
    page,
    request,
  }) => {
    const templePath = await firstTemplePath(request);
    await page.goto(templePath, { waitUntil: "domcontentloaded" });
    await expect(page.locator("h1")).toBeVisible();

    const directionsCta = page.getByRole("link", { name: "Directions" });
    await expect(directionsCta).toBeVisible();

    const ctaStyle = await readStyleSnapshot(directionsCta);
    expect(
      hasAllVisibleBorders(ctaStyle),
      "temple Directions CTA preserves a visible border boundary in forced-colors",
    ).toBe(true);

    // Engage keyboard focus modality so :focus-visible activates deterministically
    await page.keyboard.press("Tab");
    await directionsCta.focus();
    const focusedCtaStyle = await readStyleSnapshot(directionsCta);
    expect(
      focusedCtaStyle.outlineStyle,
      "focused Directions CTA renders a visible outline style",
    ).not.toBe("none");
    expect(
      parsePx(focusedCtaStyle.outlineWidth),
      "focused Directions CTA renders a non-zero outline width",
    ).toBeGreaterThan(0);
  });
});
