// @ts-nocheck
import { test, expect } from '@playwright/test';
import * as fs from 'node:fs';
import * as path from 'node:path';

const RUN_ID = process.env.VISUAL_RUN_ID || `manual-${new Date().toISOString().slice(0,10)}-local`;
const RUN_DIR = path.join(process.cwd(), 'docs', 'qa', 'runs', RUN_ID, 'screenshots', 'admin');

test.describe('Admin temple table', () => {
  test('ADM-TBL-001 table top @ 1440x900', async ({ page }) => {
    fs.mkdirSync(RUN_DIR, { recursive: true });
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/admin/temples', { waitUntil: 'networkidle' });
    await page.waitForTimeout(1500);
    await page.screenshot({ path: path.join(RUN_DIR, 'ADM-TBL-001__chromium__1440x900__top.png'), fullPage: false });
  });
  test('ADM-TBL-002 table scrolled @ 1440x900', async ({ page }) => {
    fs.mkdirSync(RUN_DIR, { recursive: true });
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/admin/temples', { waitUntil: 'networkidle' });
    await page.waitForTimeout(1500);
    await page.mouse.wheel(0, 1200);
    await page.waitForTimeout(800);
    await page.screenshot({ path: path.join(RUN_DIR, 'ADM-TBL-002__chromium__1440x900__scrolled.png'), fullPage: false });
  });
  test('ADM-TBL-003 table @ 390x844', async ({ page }) => {
    fs.mkdirSync(RUN_DIR, { recursive: true });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/admin/temples', { waitUntil: 'networkidle' });
    await page.waitForTimeout(1500);
    await page.screenshot({ path: path.join(RUN_DIR, 'ADM-TBL-003__chromium__390x844__top.png'), fullPage: false });
  });
});
