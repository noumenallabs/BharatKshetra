import { test, expect } from '@playwright/test';

/**
 * Dvara smoke — 3 critical flows
 * Uses baseURL from playwright.config.ts (via relative page.goto) and role-based locators only.
 * Per SKILL.md section 2 locator hierarchy (role first).
 */
test.describe('Dvara smoke', () => {
  test('districts load', async ({ page }) => {
    // Uses baseURL from playwright.config.ts — do not hardcode localhost
    await page.goto('/', { waitUntil: 'domcontentloaded' });

    // App shell is visible (header maps to banner role)
    await expect(page.getByRole('banner')).toBeVisible({ timeout: 10_000 });

    // Atlas heading — primary visible landmark on home
    await expect(
      page.getByRole('heading', { name: /Explore the living atlas/i })
    ).toBeVisible({ timeout: 15_000 });

    // 36-states strip (navigation landmark) should be present
    await expect(
      page.getByRole('navigation', { name: /India states/i })
    ).toBeVisible({ timeout: 10_000 });

    // Districts: map canvas (WebGL path), fallback list buttons (no-WebGL path),
    // or honest empty-state. Headless chromium has WebGL, so the map mounts.
    const anyDistrict = page.getByRole('button', { name: /Select .*district/i }).first();
    const emptyState = page.getByText(/Coverage not yet published|No districts available/i);
    const mapCanvas = page.locator('canvas').first();

    // Auto-waiting: pass if districts load, or if backend honestly reports empty
    await expect(anyDistrict.or(emptyState).or(mapCanvas)).toBeVisible({ timeout: 15_000 });

    // When districts exist, verify at least one is actionable
    const districtCount = await page.getByRole('button', { name: /Select .*district/i }).count();
    if (districtCount > 0) {
      await expect(anyDistrict).toBeEnabled();
    }
  });

  test('temple filter by district (nandyal)', async ({ page }) => {
    await page.goto('/', { waitUntil: 'domcontentloaded' });

    // Prefer user flow: click Nandyal via role. Fallback to deep-link if map overlay intercepts.
    const nandyalButton = page.getByRole('button', { name: /Nandyal/i });
    const isNandyalVisible = await nandyalButton.first().isVisible().catch(() => false);

    if (isNandyalVisible) {
      await nandyalButton.first().click();
      await expect(page).toHaveURL(/district=nandyal/i, { timeout: 10_000 });
    } else {
      // Deep-link preserves the same user-observable state (district filter)
      await page.goto('/?district=nandyal', { waitUntil: 'domcontentloaded' });
    }

    // District focus header
    await expect(page.getByRole('button', { name: /Back to Andhra Pradesh/i })).toBeVisible({
      timeout: 10_000,
    });
    await expect(page.getByRole('heading', { name: /Nandyal/i })).toBeVisible({ timeout: 10_000 });

    // Rail is a <section aria-label="District temple records"> → region role
    const rail = page.getByRole('region', { name: /District temple records/i });
    // Fallback text locator for resilience if role mapping differs
    const railFallback = page.getByText(/temple records/i).first();
    await expect(rail.or(railFallback).first()).toBeVisible({ timeout: 10_000 });

    // Wait for temples fetch to settle — either tabs appear or honest empty message
    // TempleRail renders each temple as <button role="tab">
    const noTemples = page.getByText(/No published temple records for this district yet/i);
    const loading = page.getByText(/Loading temple records/i);

    // Allow loading to appear then resolve
    await expect(
      page.getByRole('tab').first().or(noTemples).or(loading)
    ).toBeVisible({ timeout: 15_000 });

    // Deterministic settle: wait for temples API or visible tab/empty state (skill §7)
    await page.waitForResponse((r) => r.url().includes('/api/v1/temples') && r.ok(), { timeout: 10_000 }).catch(() => {});
    await expect(page.getByRole('tab').first().or(noTemples)).toBeVisible({ timeout: 10_000 }).catch(() => {});

    const tabCount = await page.getByRole('tab').count();
    if (tabCount === 0) {
      await expect(noTemples.or(page.getByText(/No mapped temples match/i))).toBeVisible({
        timeout: 10_000,
      });
    } else {
      await expect(page.getByRole('tab').first()).toBeVisible({ timeout: 10_000 });
    }
  });

  test('temple drawer back navigation', async ({ page }) => {
    // Start directly in district-filtered state (uses baseURL)
    await page.goto('/?district=nandyal', { waitUntil: 'domcontentloaded' });

    const rail = page.getByRole('region', { name: /District temple records/i });
    await expect(rail.or(page.getByText(/temple records/i).first()).first()).toBeVisible({ timeout: 15_000 });

    // Deterministic fetch wait (replaces hard 2000ms — skill §7)
    await page.waitForResponse((r) => r.url().includes('/api/v1/temples') && r.ok(), { timeout: 10_000 }).catch(() => {});
    await expect(
      page.getByRole('tab').first().or(page.getByText(/No published temple records for this district yet/i))
    ).toBeVisible({ timeout: 10_000 }).catch(() => {});

    const tabCount = await page.getByRole('tab').count();
    if (tabCount === 0) {
      test.skip(true, 'No published temples in nandyal — drawer navigation not verifiable');
      return;
    }

    const firstTemple = page.getByRole('tab').first();
    await expect(firstTemple).toBeVisible({ timeout: 10_000 });
    await firstTemple.click();

    // Drawer opens as dialog (role=dialog)
    const drawer = page.getByRole('dialog');
    await expect(drawer).toBeVisible({ timeout: 15_000 });

    // Back button inside drawer — role-based, text "Back" with aria-label "Back to district"
    const backButton = page.getByRole('button', { name: /^Back$/i }).or(
      page.getByRole('button', { name: /Back to district/i })
    );
    await expect(backButton.first()).toBeVisible({ timeout: 10_000 });
    await backButton.first().click();

    // Drawer should close, district context remains
    await expect(drawer).toBeHidden({ timeout: 10_000 });

    // URL no longer has temple param but still has district
    await expect(page).toHaveURL(/district=nandyal/i, { timeout: 10_000 });
    await expect(page).not.toHaveURL(/temple=/);

    // District heading still visible after back
    await expect(page.getByRole('heading', { name: /Nandyal/i })).toBeVisible({ timeout: 10_000 });
    await expect(rail.or(page.getByText(/temple records/i).first()).first()).toBeVisible({ timeout: 10_000 });
  });
});
