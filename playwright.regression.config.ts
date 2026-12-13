import { defineConfig, devices } from "@playwright/test";

/**
 * Behavioural end-to-end regression suite (tests/regression).
 *
 * Every test pins down a bug that has actually shipped or nearly shipped, so it
 * cannot quietly come back. Unlike the screenshot harness in playwright.config.ts,
 * these assert behaviour and do not depend on pixel baselines.
 *
 * Local (starts `pnpm dev` unless one is already running; needs a seeded DB):
 *   pnpm test:regression
 * Against a deployment:
 *   PLAYWRIGHT_BASE_URL=https://bharat-kshetra.vercel.app pnpm test:regression
 */
const baseURL = process.env.PLAYWRIGHT_BASE_URL || "http://localhost:3000";
const isLocal = /localhost|127\.0\.0\.1/.test(baseURL);
// Point at a pre-installed Chromium when the bundled one is absent (e.g. sandboxes).
const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || undefined;
// Playwright's API request client ignores HTTPS_PROXY; pass it explicitly for remote targets.
const proxyServer = !isLocal ? process.env.HTTPS_PROXY || process.env.https_proxy : undefined;

export default defineConfig({
  testDir: "tests/regression",
  testMatch: "**/*.spec.ts",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : 2,
  timeout: 90_000,
  expect: { timeout: 20_000 },
  reporter: [["list"], ["html", { open: "never", outputFolder: "playwright-report/regression" }]],
  use: {
    baseURL,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    actionTimeout: 15_000,
    navigationTimeout: 60_000,
    launchOptions: executablePath ? { executablePath } : {},
    proxy: proxyServer ? { server: proxyServer, bypass: "localhost,127.0.0.1" } : undefined,
  },
  outputDir: "test-results/regression",
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } } },
    {
      name: "mobile",
      use: { ...devices["Desktop Chrome"], viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true },
    },
  ],
  webServer: isLocal && !process.env.CI
    ? { command: "pnpm dev", url: "http://localhost:3000", reuseExistingServer: true, timeout: 120_000 }
    : undefined,
});
