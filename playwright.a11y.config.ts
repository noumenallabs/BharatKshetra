import { defineConfig, devices } from "@playwright/test";

/**
 * WCAG 2.2 Level A & AA accessibility suite (tests/a11y).
 *
 * Audits core public routes, temple dossiers, and admin routes using
 * @axe-core/playwright alongside landmark, skip-link, and heading assertions
 * across desktop and mobile viewports.
 *
 * Local (starts `pnpm dev` unless one is already running; needs a seeded DB):
 *   pnpm test:a11y
 * Against a running server or deployment:
 *   PLAYWRIGHT_BASE_URL=http://localhost:3000 pnpm test:a11y
 */
const baseURL = process.env.PLAYWRIGHT_BASE_URL || "http://localhost:3000";
const isLocal = /localhost|127\.0\.0\.1/.test(baseURL);
const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || undefined;
const proxyServer = !isLocal
  ? process.env.HTTPS_PROXY || process.env.https_proxy
  : undefined;

export default defineConfig({
  testDir: "tests/a11y",
  testMatch: "**/*.spec.ts",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: 2,
  timeout: 90_000,
  expect: { timeout: 20_000 },
  reporter: [
    ["list"],
    ["html", { open: "never", outputFolder: "playwright-report/a11y" }],
  ],
  use: {
    baseURL,
    bypassCSP: true,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    actionTimeout: 15_000,
    navigationTimeout: 60_000,
    launchOptions: executablePath ? { executablePath } : {},
    proxy: proxyServer
      ? { server: proxyServer, bypass: "localhost,127.0.0.1" }
      : undefined,
  },
  outputDir: "test-results/a11y",
  projects: [
    {
      name: "desktop",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 1440, height: 900 },
      },
    },
    {
      name: "mobile",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 390, height: 844 },
        isMobile: true,
        hasTouch: true,
      },
    },
  ],
  webServer:
    isLocal && !process.env.CI
      ? {
          command: "pnpm dev",
          url: "http://localhost:3000",
          reuseExistingServer: true,
          timeout: 120_000,
        }
      : undefined,
});
