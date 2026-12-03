// @ts-nocheck
import { test, expect } from '@playwright/test';
// Regression guard for the admin table scroll complaint: the table body must
// scroll inside its container (vertical, desktop) and the identity column
// must stay pinned during horizontal scroll (mobile).
test('desktop wheel over table scrolls rows', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/admin/temples', { waitUntil: 'networkidle' });
  await page.waitForTimeout(1500);
  const box = await page.locator('.admin-records-scroll').boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.wheel(0, 1500);
  await page.waitForTimeout(800);
  const top = await page.evaluate(() => document.querySelector('.admin-records-scroll').scrollTop);
  expect(top).toBeGreaterThan(0);
});
test('mobile identity column pins on horizontal scroll', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/admin/temples', { waitUntil: 'networkidle' });
  await page.waitForTimeout(1500);
  await page.evaluate(() => {
    const el = document.querySelector('.admin-records-scroll');
    if (el) el.scrollLeft = 600;
  });
  await page.waitForTimeout(600);
  const pinned = await page.evaluate(() => {
    const cell = document.querySelector('.admin-records-table tbody .col-identity');
    if (!cell) return false;
    const r = cell.getBoundingClientRect();
    const scroller = document.querySelector('.admin-records-scroll').getBoundingClientRect();
    return Math.abs(r.left - scroller.left) < 4;
  });
  expect(pinned).toBe(true);
});
