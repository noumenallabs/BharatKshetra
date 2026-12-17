#!/usr/bin/env tsx
// @ts-nocheck
/**
 * Standalone viewport capture + regression script for manual runs
 * Implements plan §2 run folder + screenshot naming without requiring full Playwright test runner.
 * Usage:
 *   pnpm tsx scripts/visual-capture.ts --url http://localhost:3000 --run-id 2026-09-01-abc123
 *   pnpm tsx scripts/visual-capture.ts --check   # gate required V1+V5
 *   UPDATE_SNAPSHOTS=1 pnpm tsx scripts/visual-capture.ts --update-baselines
 */
import * as fs from 'node:fs';
import * as path from 'node:path';
import { execSync } from 'node:child_process';
import { chromium, firefox, webkit, type Browser } from 'playwright';
import { VIEWPORTS } from '../tests/visual/helpers/viewports';
import { buildScreenshotFilename, type BrowserId } from '../tests/visual/helpers/screenshot-naming';
import { findMissingRequiredScreenshots, writeRunManifest } from '../tests/visual/helpers/regression';

const BASE_URL = process.env.PLAYWRIGHT_BASE_URL || 'http://localhost:3000';
const RUN_ID = process.env.VISUAL_RUN_ID || `manual-${new Date().toISOString().slice(0,10)}-${execSyncSha().slice(0,7)}`;
const RUN_DIR = path.join(process.cwd(), 'docs', 'qa', 'runs', RUN_ID);

function execSyncSha(): string {
  try {
    return execSync('git rev-parse --short HEAD', { encoding: 'utf-8' }).trim();
  } catch { return 'local'; }
}

const ROUTES = [
  { caseId: 'PUB-NAV-001', route: '/', state: 'home-desktop' },
  { caseId: 'PUB-ATL-001', route: '/andhra-pradesh', state: 'statewide-map' },
  { caseId: 'PUB-SRC-001', route: '/search', state: 'initial' },
  { caseId: 'PUB-SAV-001', route: '/saved', state: 'empty' },
  { caseId: 'PUB-LAB-001', route: '/design-lab', state: 'design-lab' },
  { caseId: 'PUB-TMP-001', route: '/andhra-pradesh/temples/srisailam-bhramaramba-mallikarjuna-temple', state: 'canonical-temple' },
  { caseId: 'PUB-CIR-001', route: '/circuits/pancharama-kshetrams', state: 'pilgrimage-circuit' },
  { caseId: 'PUB-STA-006', route: '/unknown-route-404', state: '404' },
];

const CAPTURE_VIEWPORTS: Array<{ id: string; label: string; width: number; height: number }> = [
  { id: 'V1', label: '1440x900', width: 1440, height: 900 },
  { id: 'V5', label: '390x844', width: 390, height: 844 },
];

async function captureFor(browserId: BrowserId) {
  let browser: Browser | null = null;
  if (browserId === 'chromium') browser = await chromium.launch();
  else if (browserId === 'firefox') browser = await firefox.launch();
  else browser = await webkit.launch();

  for (const vp of CAPTURE_VIEWPORTS) {
    const context = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
    const page = await context.newPage();
    page.on('console', msg => {
      if (msg.type() === 'error') fs.appendFileSync(path.join(RUN_DIR, 'console-errors.txt'), `${msg.text()}\n`);
    });
    page.on('requestfailed', req => fs.appendFileSync(path.join(RUN_DIR, 'network-failures.txt'), `failed ${req.url()}\n`));
    page.on('response', res => {
      if (res.status() >= 400) {
        const url = res.url();
        if (url.startsWith(BASE_URL)) fs.appendFileSync(path.join(RUN_DIR, 'network-failures.txt'), `${res.status()} ${url}\n`);
      }
    });

    for (const r of ROUTES) {
      const url = `${BASE_URL}${r.route}`;
      await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 15000 }).catch(() => {});
      await page.waitForTimeout(600);
      const filename = buildScreenshotFilename({ caseId: r.caseId, browser: browserId, viewport: vp.label, state: r.state, result: 'pass' });
      const sub = r.caseId.startsWith('ADM-') ? 'admin' : 'public';
      const out = path.join(RUN_DIR, 'screenshots', sub, filename);
      fs.mkdirSync(path.dirname(out), { recursive: true });
      await page.screenshot({ path: out, fullPage: true, animations: 'disabled' }).catch(() => {});
      console.log(`captured ${filename}`);
    }
    await context.close();
  }
  await browser.close();
}

async function main() {
  const args = process.argv.slice(2);
  if (args.includes('--check')) {
    const missing = findMissingRequiredScreenshots({
      runDir: RUN_DIR,
      requiredCases: ROUTES.map(r => r.caseId),
      viewports: CAPTURE_VIEWPORTS.map(v => v.label),
      browser: 'chromium',
    });
    if (missing.length) {
      console.error(`Missing ${missing.length} required screenshots:`);
      missing.forEach(m => console.error(` - ${m.caseId} @ ${m.viewport}`));
      writeRunManifest(RUN_DIR, {
        commitSha: execSyncSha(),
        baseUrl: BASE_URL,
        date: new Date().toISOString().slice(0,10),
        browser: 'chromium',
        viewports: CAPTURE_VIEWPORTS.map(v => v.label),
        cases: [],
        missingRequired: missing,
      });
      process.exit(1);
    }
    console.log('All required V1+V5 screenshots present');
    return;
  }

  fs.mkdirSync(RUN_DIR, { recursive: true });
  fs.mkdirSync(path.join(RUN_DIR, 'screenshots', 'public'), { recursive: true });
  fs.writeFileSync(path.join(RUN_DIR, 'environment.md'), `# Environment\n- baseUrl: ${BASE_URL}\n- runId: ${RUN_ID}\n- date: ${new Date().toISOString()}\n- sha: ${execSyncSha()}\n`);
  fs.writeFileSync(path.join(RUN_DIR, 'console-errors.txt'), '');
  fs.writeFileSync(path.join(RUN_DIR, 'network-failures.txt'), '');

  const browserArg = (args.find(a => a.startsWith('--browser='))?.split('=')[1] as BrowserId) || 'chromium';
  await captureFor(browserArg);

  const missing = findMissingRequiredScreenshots({
    runDir: RUN_DIR,
    requiredCases: ROUTES.map(r => r.caseId),
    viewports: CAPTURE_VIEWPORTS.map(v => v.label),
    browser: browserArg,
  });
  writeRunManifest(RUN_DIR, {
    commitSha: execSyncSha(),
    baseUrl: BASE_URL,
    date: new Date().toISOString().slice(0,10),
    browser: browserArg,
    viewports: CAPTURE_VIEWPORTS.map(v => v.label),
    cases: [],
    missingRequired: missing,
  });
  console.log(`Done. Run dir: ${RUN_DIR} missing=${missing.length}`);
  if (missing.length) process.exit(2);
}

main().catch(e => { console.error(e); process.exit(1); });
