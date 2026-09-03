/**
 * Screenshot naming per plan §2
 * <case-id>__<browser>__<viewport>__<state>__<result>.png
 * Example: PUB-ATL-014__chromium__390x844__filters-open__pass.png
 */
export type BrowserId = 'chromium' | 'firefox' | 'webkit';
export type TestResult = 'pass' | 'fail' | 'blocked';

export interface ScreenshotNameParts {
  caseId: string; // e.g. PUB-ATL-014
  browser: BrowserId;
  viewport: string; // e.g. 390x844
  state: string; // slugified visible state
  result: TestResult;
}

const CASE_ID_RE = /^[A-Z]+-[A-Z]+-\d+[A-Z0-9-]*$/;
const VIEWPORT_RE = /^\d+x\d+$/;

export function buildScreenshotFilename(parts: ScreenshotNameParts): string {
  if (!CASE_ID_RE.test(parts.caseId)) throw new Error(`Invalid caseId: ${parts.caseId}`);
  if (!VIEWPORT_RE.test(parts.viewport)) throw new Error(`Invalid viewport: ${parts.viewport}`);
  const safeState = slugifyState(parts.state);
  return `${parts.caseId}__${parts.browser}__${parts.viewport}__${safeState}__${parts.result}.png`;
}

export function parseScreenshotFilename(filename: string): ScreenshotNameParts | null {
  const m = filename.match(/^(.+)__(chromium|firefox|webkit)__(\d+x\d+)__(.+)__(pass|fail|blocked)\.png$/);
  if (!m) return null;
  return { caseId: m[1], browser: m[2] as BrowserId, viewport: m[3], state: m[4], result: m[5] as TestResult };
}

export function slugifyState(state: string): string {
  return state
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80) || 'default';
}

export function screenshotSubdir(caseId: string): string {
  if (caseId.startsWith('PUB-')) return 'public';
  if (caseId.startsWith('ADM-')) return 'admin';
  if (caseId.startsWith('A11Y') || caseId.includes('ACCESS')) return 'accessibility';
  if (caseId.startsWith('G0-') || caseId.startsWith('PUB-NAV') || caseId.startsWith('PUB-ATL')) return 'responsive';
  return 'public';
}

/**
 * Run folder per plan §2: docs/qa/runs/YYYY-MM-DD-<short-sha>/screenshots/<subdir>/<file>
 */
export function buildRunScreenshotPath(opts: {
  runDir: string;
  parts: ScreenshotNameParts;
}): string {
  const file = buildScreenshotFilename(opts.parts);
  const sub = screenshotSubdir(opts.parts.caseId);
  return `${opts.runDir}/screenshots/${sub}/${file}`;
}
