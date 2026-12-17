import { defineConfig, devices } from '@playwright/test';

const chromiumExecutable = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || undefined;

/**
 * Dvara Visual QA Playwright Config
 * Implements docs/qa/2026-09-01-dvara-manual-visual-test-plan.md §4 (browsers, viewports) + §2 (screenshot naming)
 * - Browsers: B1 chromium (full), B2 firefox, B3 webkit
 * - Viewports V1..V7 + zoom variants
 * - Screenshot naming: <case-id>__<browser>__<viewport>__<state>__<result>.png
 * - Base run folder: docs/qa/runs/YYYY-MM-DD-<sha>/screenshots/
 */
export default defineConfig({
  testDir: 'tests',
  testMatch: '**/*.spec.ts',
  // Behavioural regression suite has its own config (playwright.regression.config.ts).
  testIgnore: ['regression/**'],
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : 1,
  timeout: 60_000,
  expect: {
    toHaveScreenshot: {
      maxDiffPixelRatio: 0.02,
      threshold: 0.2,
      animations: 'disabled',
    },
    timeout: 10_000,
  },
  reporter: [
    ['list'],
    ['html', { open: 'never', outputFolder: 'playwright-report' }],
    ['json', { outputFile: 'playwright-report/results.json' }],
  ],
  use: {
    baseURL: process.env.PLAYWRIGHT_BASE_URL || 'http://localhost:3000',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    actionTimeout: 10_000,
  },
  outputDir: 'test-results',
  snapshotPathTemplate: 'tests/visual/__screenshots__/{arg}{ext}',
  projects: [
    // B1 chromium - full plan
    {
      name: 'B1-chromium-V1-1440x900',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1440, height: 900 },
        ...(chromiumExecutable ? { launchOptions: { executablePath: chromiumExecutable } } : {}),
      },
    },
    {
      name: 'B1-chromium-V2-1280x800',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } },
    },
    {
      name: 'B1-chromium-V3-1024x768',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1024, height: 768 } },
    },
    {
      name: 'B1-chromium-V4-768x1024',
      use: { ...devices['Desktop Chrome'], viewport: { width: 768, height: 1024 } },
    },
    {
      name: 'B1-chromium-V5-390x844',
      use: {
        ...devices['iPhone 12'],
        browserName: 'chromium',
        viewport: { width: 390, height: 844 },
        ...(chromiumExecutable ? { launchOptions: { executablePath: chromiumExecutable } } : {}),
      },
    },
    {
      name: 'B1-chromium-V6-360x800',
      use: { ...devices['Desktop Chrome'], viewport: { width: 360, height: 800 } },
    },
    {
      name: 'B1-chromium-V7-320x568',
      use: { ...devices['iPhone SE'], viewport: { width: 320, height: 568 } },
    },
    // Zoom variant: V1 at 200%
    {
      name: 'B1-chromium-V1-200pct',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 },
    },
    // B2 firefox - public journeys + admin + responsive + a11y
    {
      name: 'B2-firefox-V1',
      use: { ...devices['Desktop Firefox'], viewport: { width: 1440, height: 900 } },
    },
    {
      name: 'B2-firefox-V5',
      use: { ...devices['Desktop Firefox'], viewport: { width: 390, height: 844 } },
    },
    // B3 webkit/safari
    {
      name: 'B3-webkit-V1',
      use: { ...devices['Desktop Safari'], viewport: { width: 1440, height: 900 } },
    },
    {
      name: 'B3-webkit-V5',
      use: { ...devices['iPhone 12'], viewport: { width: 390, height: 844 } },
    },
  ],
  webServer: process.env.CI ? undefined : {
    command: 'pnpm dev',
    url: 'http://localhost:3000',
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
});
