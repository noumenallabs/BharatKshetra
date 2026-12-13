import AxeBuilder from "@axe-core/playwright";
import { test, expect } from "@playwright/test";

test("a missing place reports its status in an accessible, dismissible dialog", async ({
  page,
}) => {
  await page.route("https://tiles.openfreemap.org/**", (route) =>
    route.abort(),
  );
  await page.goto("/?place=missing-atlas-test-place");
  const dialog = page.getByRole("dialog");
  await expect(
    dialog.getByText("This place is no longer listed."),
  ).toBeVisible();
  await expect(dialog.getByRole("button", { name: "Close" })).toBeFocused();
  await expect(dialog.getByRole("link")).toHaveCount(0);
  const results = await new AxeBuilder({ page })
    .include("[data-place-drawer]")
    .analyze();
  expect(results.violations).toEqual([]);
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(page).not.toHaveURL(/place=/);
});
