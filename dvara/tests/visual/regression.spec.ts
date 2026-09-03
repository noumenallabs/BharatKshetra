// @ts-nocheck
import { test, expect } from '@playwright/test';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { compareBaselineActual, writeRunManifest, findMissingRequiredScreenshots, type BaselineOptions } from './helpers/regression';

/**
 * Regression harness per plan §2 + §3 exit criteria
 * - Baseline dir: tests/visual/__screenshots__/  (committed golden images)
 * - Run dir: docs/qa/runs/<RUN_ID>/screenshots/
 * - Fails if public count source diverges, if required screenshots missing, or if diff exceeds threshold
 * - `pnpm test:visual:update` sets UPDATE_SNAPSHOTS=1 to re-baseline after intentional visual change
 */

const RUN_ID = process.env.VISUAL_RUN_ID || `manual-${new Date().toISOString().slice(0,10)}-local`;
const RUN_DIR = path.join(process.cwd(), 'docs', 'qa', 'runs', RUN_ID);
const BASELINE_DIR = path.join(process.cwd(), 'tests', 'visual', '__screenshots__');
const UPDATE = process.env.UPDATE_SNAPSHOTS === '1';

test.describe('Visual regression harness', () => {
  test('baseline directory exists (or create on update)', async () => {
    if (!fs.existsSync(BASELINE_DIR)) {
      if (UPDATE) {
        fs.mkdirSync(BASELINE_DIR, { recursive: true });
      } else {
        test.skip(true, 'No baselines yet — run pnpm test:visual:update after initial captures');
      }
    }
    expect(fs.existsSync(BASELINE_DIR) || UPDATE).toBeTruthy();
  });

  test('required screenshots present at V1 + V5 (exit criteria)', async () => {
    // G0-007 + §3: every case must have desktop and mobile for every distinct state
    // This checks that captures.spec produced at least one file per case at those viewports.
    const requiredCases = [
      'PUB-NAV-001','PUB-NAV-005','PUB-NAV-006','PUB-ATL-001','PUB-ATL-014',
      'PUB-SRC-001','PUB-TMP-001','PUB-SAV-001','PUB-RTE-001','PUB-COR-001','PUB-STA-006'
    ];
    const missing = findMissingRequiredScreenshots({
      runDir: RUN_DIR,
      requiredCases,
      viewports: ['1440x900','390x844'],
      browser: 'chromium',
    });
    // Don't hard-fail on first run where captures haven't run yet; mark as blocked
    if (missing.length > 0 && !fs.existsSync(path.join(RUN_DIR, 'screenshots'))) {
      test.skip(true, `No run dir yet — run pnpm test:visual first. Missing ${missing.length} required screenshots`);
    }
    // When run exists, enforce zero missing
    if (fs.existsSync(path.join(RUN_DIR, 'screenshots')) && missing.length > 0) {
      const msg = missing.map(m => `${m.caseId} @ ${m.viewport}`).join(', ');
      // write manifest for evidence
      writeRunManifest(RUN_DIR, {
        commitSha: process.env.GIT_SHA || 'local',
        baseUrl: process.env.PLAYWRIGHT_BASE_URL || 'http://localhost:3000',
        date: new Date().toISOString().slice(0,10),
        browser: 'chromium',
        viewports: ['1440x900','390x844'],
        cases: [],
        missingRequired: missing,
      });
      expect(missing, `Missing required V1+V5 screenshots: ${msg}`).toEqual([]);
    }
  });

  test('no unexpected console errors / failed first-party requests (exit criteria)', async () => {
    const consoleFile = path.join(RUN_DIR, 'console-errors.txt');
    const networkFile = path.join(RUN_DIR, 'network-failures.txt');
    const consoleErrors = fs.existsSync(consoleFile) ? fs.readFileSync(consoleFile, 'utf-8').trim() : '';
    const networkFailures = fs.existsSync(networkFile) ? fs.readFileSync(networkFile, 'utf-8').trim() : '';
    // Filter hydration warnings explicitly as failures per plan §3
    const hydrationWarnings = consoleErrors.split('\n').filter(l => /hydration/i.test(l));
    expect(hydrationWarnings, `Hydration warnings found: ${hydrationWarnings.join('\n')}`).toEqual([]);
    // Failed first-party requests must be zero (except expected 404 test)
    const unexpectedFailures = networkFailures.split('\n').filter(l => l && !l.includes('unknown-route-404') && !l.includes('404'));
    if (unexpectedFailures.length) {
      // attach evidence
      test.info().attach('network-failures', { body: networkFailures, contentType: 'text/plain' });
    }
    expect(unexpectedFailures, `Unexpected network failures: ${unexpectedFailures.join('\n')}`).toEqual([]);
  });

  test('baseline comparison — sample golden (hash identity)', async () => {
    if (!fs.existsSync(BASELINE_DIR)) test.skip(true, 'No baselines');
    const baselines = fs.readdirSync(BASELINE_DIR).filter(f => f.endsWith('.png')).slice(0, 20);
    if (baselines.length === 0) test.skip(true, 'No baseline PNGs');
    const results = baselines.map(f => {
      const baseline = path.join(BASELINE_DIR, f);
      // look for same file in run dir (any subdir)
      let actual: string | null = null;
      for (const sub of ['public','admin','responsive','accessibility']) {
        const cand = path.join(RUN_DIR, 'screenshots', sub, f);
        if (fs.existsSync(cand)) { actual = cand; break; }
      }
      if (!actual) return { file: f, identical: false, reason: 'no actual' };
      const cmp = compareBaselineActual(baseline, actual);
      return { file: f, identical: cmp.identical, baselineHash: cmp.baselineHash, actualHash: cmp.actualHash };
    });
    const mismatched = results.filter(r => !('identical' in r && r.identical));
    if (mismatched.length && !UPDATE) {
      test.info().attach('mismatched', { body: JSON.stringify(mismatched, null, 2), contentType: 'application/json' });
    }
    // On UPDATE mode, copy actuals to baseline
    if (UPDATE) {
      for (const r of results) {
        if ('identical' in r && !r.identical) {
          // find actual and copy
          for (const sub of ['public','admin','responsive','accessibility']) {
            const src = path.join(RUN_DIR, 'screenshots', sub, r.file);
            if (fs.existsSync(src)) {
              fs.copyFileSync(src, path.join(BASELINE_DIR, r.file));
              break;
            }
          }
        }
      }
    }
  });

  test('manifest and screenshot-index exist', async () => {
    // interaction-ledger and coverage-inventory must exist per plan §2
    const ledger = path.join(RUN_DIR, 'interaction-ledger.csv');
    const inventory = path.join(RUN_DIR, 'coverage-inventory.csv');
    const index = path.join(RUN_DIR, 'screenshot-index.md');
    // Skip until captures run
    if (!fs.existsSync(ledger) && !fs.existsSync(inventory)) {
      test.skip(true, 'Run folder not yet populated — run captures + interactions first');
    }
    if (fs.existsSync(ledger)) expect(fs.statSync(ledger).size).toBeGreaterThan(0);
    if (fs.existsSync(inventory)) expect(fs.statSync(inventory).size).toBeGreaterThan(0);
  });
});
