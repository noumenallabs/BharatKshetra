import * as fs from 'node:fs';
import * as path from 'node:path';
import { createHash } from 'node:crypto';

/**
 * Visual regression harness per plan §2 + §3 exit criteria
 * - Baseline stored under tests/visual/__screenshots__/  (committed)
 * - Current run under docs/qa/runs/<date-sha>/screenshots/
 * - Diff under docs/qa/runs/<date-sha>/screenshots/failures/
 * - Uses Playwright expect.toHaveScreenshot threshold but also provides manual pixel compare helper
 * - Enforces required screenshots exist at desktop (V1) and mobile (V5) for every distinct state
 */

export interface BaselineOptions {
  baselineDir: string; // e.g. tests/visual/__screenshots__
  runDir: string; // e.g. docs/qa/runs/2026-09-01-abc123
  updateBaselines: boolean;
  maxDiffPixelRatio: number; // 0.02 per playwright.config
  threshold: number; // 0.2
}

export interface RegressionResult {
  caseId: string;
  basename: string;
  status: 'pass' | 'fail' | 'new-baseline';
  diffPixelRatio?: number;
  baselinePath: string;
  actualPath: string;
  diffPath?: string;
}

export function ensureDir(dir: string) {
  fs.mkdirSync(dir, { recursive: true });
}

export function hashFile(filePath: string): string {
  const buf = fs.readFileSync(filePath);
  return createHash('sha256').update(buf).digest('hex').slice(0, 12);
}

export function baselinePathFor(baselineDir: string, filename: string): string {
  return path.join(baselineDir, filename);
}

export function actualPathFor(runDir: string, subdir: string, filename: string): string {
  return path.join(runDir, 'screenshots', subdir, filename);
}

export function diffPathFor(runDir: string, filename: string): string {
  return path.join(runDir, 'screenshots', 'failures', filename.replace('.png', '.diff.png'));
}

/**
 * Validate required screenshots exist: every case must have V1 and V5 per exit criteria.
 * Returns missing entries.
 */
export function findMissingRequiredScreenshots(opts: {
  runDir: string;
  requiredCases: string[]; // caseIds
  viewports: string[]; // e.g. ['1440x900','390x844']
  browser: string;
}): { caseId: string; viewport: string; missing: boolean }[] {
  const missing: { caseId: string; viewport: string; missing: boolean }[] = [];
  for (const caseId of opts.requiredCases) {
    for (const vp of opts.viewports) {
      const pattern = `${caseId}__${opts.browser}__${vp}__`;
      const sub = caseId.startsWith('ADM-') ? 'admin' : 'public';
      const dir = path.join(opts.runDir, 'screenshots', sub);
      let found = false;
      if (fs.existsSync(dir)) {
        const files = fs.readdirSync(dir);
        found = files.some(f => f.startsWith(pattern));
      }
      if (!found) missing.push({ caseId, viewport: vp, missing: true });
    }
  }
  return missing;
}

export interface RunManifest {
  commitSha: string;
  baseUrl: string;
  date: string;
  browser: string;
  viewports: string[];
  cases: RegressionResult[];
  missingRequired: ReturnType<typeof findMissingRequiredScreenshots>;
}

/**
 * Write run summary JSON + markdown index (screenshot-index.md per plan)
 */
export function writeRunManifest(runDir: string, manifest: RunManifest) {
  ensureDir(runDir);
  fs.writeFileSync(path.join(runDir, 'regression-results.json'), JSON.stringify(manifest, null, 2));
  const md: string[] = [];
  md.push(`# Screenshot Index — ${manifest.date} (${manifest.commitSha})`);
  md.push('');
  md.push(`Base URL: ${manifest.baseUrl} | Browser: ${manifest.browser} | Viewports: ${manifest.viewports.join(', ')}`);
  md.push('');
  md.push(`| Case | Viewport | Status | Baseline | Actual | Diff |`);
  md.push(`|---|---|---|---|---|---|`);
  for (const c of manifest.cases) {
    md.push(`| ${c.caseId} | ${c.basename} | ${c.status} | \`${path.basename(c.baselinePath)}\` | \`${path.basename(c.actualPath)}\` | ${c.diffPath ? path.basename(c.diffPath) : '-'} |`);
  }
  if (manifest.missingRequired.length) {
    md.push('');
    md.push(`## Missing Required (V1 + V5)`);
    for (const m of manifest.missingRequired) md.push(`- ${m.caseId} @ ${m.viewport} MISSING`);
  }
  fs.writeFileSync(path.join(runDir, 'screenshot-index.md'), md.join('\n'));
}

/**
 * Simple byte-identity check; for pixel diff rely on Playwright expect.
 * This helper is used by standalone capture script for quick regression gate.
 */
export function compareBaselineActual(baselinePath: string, actualPath: string): { identical: boolean; baselineHash: string; actualHash: string } {
  if (!fs.existsSync(baselinePath)) return { identical: false, baselineHash: 'missing', actualHash: fs.existsSync(actualPath) ? hashFile(actualPath) : 'missing' };
  if (!fs.existsSync(actualPath)) return { identical: false, baselineHash: hashFile(baselinePath), actualHash: 'missing' };
  const bh = hashFile(baselinePath);
  const ah = hashFile(actualPath);
  return { identical: bh === ah, baselineHash: bh, actualHash: ah };
}
