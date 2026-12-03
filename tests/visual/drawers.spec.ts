// @ts-nocheck
import { test, expect } from '@playwright/test';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { buildScreenshotFilename, type BrowserId } from './helpers/screenshot-naming';
import { VIEWPORTS } from './helpers/viewports';

const BASE_URL = process.env.PLAYWRIGHT_BASE_URL || 'http://localhost:3000';
const RUN_ID = process.env.VISUAL_RUN_ID || `manual-${new Date().toISOString().slice(0, 10)}-local`;
const RUN_DIR = path.join(process.cwd(), 'docs', 'qa', 'runs', RUN_ID);

function browserIdFromProject(projectName: string): BrowserId {
  if (projectName.includes('firefox')) return 'firefox';
  if (projectName.includes('webkit')) return 'webkit';
  return 'chromium';
}

test.describe('Drawer visual & interaction regression', () => {
  test.beforeAll(() => {
    fs.mkdirSync(path.join(RUN_DIR, 'screenshots', 'drawers'), { recursive: true });
    fs.mkdirSync(path.join(RUN_DIR, 'screenshots', 'responsive'), { recursive: true });
  });

  const testViewports = [
    { label: '1440x900', width: 1440, height: 900 },
    { label: '390x844', width: 390, height: 844 },
  ];

  for (const vp of testViewports) {
    test(`Temple drawer tabs (overview, history, speciality, visit) @ ${vp.label}`, async ({ page }, testInfo) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      const browser = browserIdFromProject(testInfo.project.name);

      // Open directly via deep link or select district to show temple rail
      await page.goto(`${BASE_URL}/andhra-pradesh?district=tirupati&temple=tirumala-venkateswara`, { waitUntil: 'domcontentloaded', timeout: 20000 });
      await page.waitForTimeout(1000);

      const drawer = page.locator('aside.drawer, .drawer');
      await expect(drawer).toBeVisible({ timeout: 5000 });

      const tabs = [
        { id: 'drawer-tab-overview', name: 'overview', panel: 'drawer-panel-overview' },
        { id: 'drawer-tab-history', name: 'history', panel: 'drawer-panel-history' },
        { id: 'drawer-tab-speciality', name: 'speciality', panel: 'drawer-panel-speciality' },
        { id: 'drawer-tab-visit', name: 'visit', panel: 'drawer-panel-visit' },
      ];

      for (const t of tabs) {
        const tabBtn = page.locator(`#${t.id}`);
        if (await tabBtn.isVisible().catch(() => false)) {
          await tabBtn.click();
          await page.waitForTimeout(300);

          const panel = page.locator(`#${t.panel}`);
          await expect(panel).toBeVisible();

          // On visit tab, explicitly verify facts layout and absence of icon collision
          if (t.name === 'visit') {
            const factsGrid = panel.locator('.facts');
            if (await factsGrid.isVisible().catch(() => false)) {
              const factElements = panel.locator('.fact');
              const count = await factElements.count();
              expect(count).toBeGreaterThan(0);

              const firstFact = factElements.first();
              const svg = firstFact.locator('svg').first();
              const content = firstFact.locator('.fact-content, strong, small').first();

              if ((await svg.isVisible()) && (await content.isVisible())) {
                const svgBox = await svg.boundingBox();
                const contentBox = await content.boundingBox();
                if (svgBox && contentBox) {
                  expect(contentBox.x).toBeGreaterThanOrEqual(svgBox.x + svgBox.width - 2);
                }
              }
            }
          }

          // Capture screenshot
          const filename = buildScreenshotFilename({
            caseId: 'PUB-TMP-015',
            browser,
            viewport: vp.label,
            state: `drawer-${t.name}`,
            result: 'pass',
          });
          const outPath = path.join(RUN_DIR, 'screenshots', 'drawers', filename);
          await page.screenshot({ path: outPath, animations: 'disabled' });
          await testInfo.attach(filename, { path: outPath, contentType: 'image/png' });
        }
      }
    });

    test(`Filters and Saved sheets @ ${vp.label}`, async ({ page }, testInfo) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      const browser = browserIdFromProject(testInfo.project.name);

      await page.goto(`${BASE_URL}/andhra-pradesh`, { waitUntil: 'domcontentloaded', timeout: 20000 });
      await page.waitForTimeout(1000);

      // Open filters sheet
      const filterBtn = page.locator('button[aria-label*="filter" i], button:has-text("Filters")').first();
      if (await filterBtn.isVisible().catch(() => false)) {
        await filterBtn.click();
        await page.waitForTimeout(400);

        const filterSheet = page.locator('aside.sheet.open, .sheet.open').first();
        await expect(filterSheet).toBeVisible({ timeout: 3000 });

        const filename = buildScreenshotFilename({
          caseId: 'PUB-ATL-014',
          browser,
          viewport: vp.label,
          state: 'sheet-filters-open',
          result: 'pass',
        });
        const outPath = path.join(RUN_DIR, 'screenshots', 'drawers', filename);
        await page.screenshot({ path: outPath, animations: 'disabled' });
        await testInfo.attach(filename, { path: outPath, contentType: 'image/png' });

        const closeBtn = filterSheet.locator('button[aria-label*="close" i], button').first();
        if (await closeBtn.isVisible()) await closeBtn.click();
        await page.waitForTimeout(300);
      }

      // Open saved sheet
      const savedBtn = page.locator('button[aria-label*="saved" i], button:has-text("Saved")').first();
      if (await savedBtn.isVisible().catch(() => false)) {
        await savedBtn.click();
        await page.waitForTimeout(400);

        const savedSheet = page.locator('.saved-sheet.open, aside.saved-sheet').first();
        await expect(savedSheet).toBeVisible({ timeout: 3000 });

        const filename = buildScreenshotFilename({
          caseId: 'PUB-SAV-002',
          browser,
          viewport: vp.label,
          state: 'sheet-saved-open',
          result: 'pass',
        });
        const outPath = path.join(RUN_DIR, 'screenshots', 'drawers', filename);
        await page.screenshot({ path: outPath, animations: 'disabled' });
        await testInfo.attach(filename, { path: outPath, contentType: 'image/png' });
      }
    });
  }
});
