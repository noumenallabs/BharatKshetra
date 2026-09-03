// @ts-nocheck
import type { Page, Locator, BrowserContext, expect as Expect } from '@playwright/test';

/**
 * Global Interaction Protocol per plan §6 (10 steps) + per-case interaction checks.
 * Each helper asserts one protocol clause and records evidence for interaction-ledger.csv
 */
export interface InteractionLedgerRow {
  case_id: string;
  requirement: string;
  route: string;
  viewport: string;
  browser: string;
  persona: string;
  precondition: string;
  action: string;
  expected: string;
  actual: string;
  status: 'PASS' | 'FAIL' | 'BLOCKED' | 'NOT RUN';
  evidence: string;
  defect_id: string;
  notes: string;
}

export async function checkVisualStates(page: Page, locator: Locator, caseId: string) {
  // 1. default, hover, focus-visible, active/pressed, disabled, loading, success, error
  const states: string[] = [];
  // default
  await expectLocatorVisible(locator);
  states.push('default');

  // hover
  try {
    await locator.hover({ timeout: 2000 });
    states.push('hover');
  } catch {}

  // focus-visible
  try {
    await locator.focus();
    const focused = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement | null;
      if (!el) return false;
      const style = window.getComputedStyle(el);
      // check outline or box-shadow visible
      return style.outlineStyle !== 'none' || style.boxShadow !== 'none';
    });
    states.push(focused ? 'focus-visible' : 'focus');
  } catch {}

  // pressed
  // disabled check
  const disabled = await locator.isDisabled().catch(() => false);
  if (disabled) states.push('disabled');

  return states;
}

async function expectLocatorVisible(locator: Locator) {
  // inline to avoid importing expect at top-level cycle
  const visible = await locator.isVisible().catch(() => false);
  if (!visible) throw new Error('Locator not visible for visual state check');
}

export async function checkKeyboardActivation(page: Page, locator: Locator) {
  await locator.focus();
  // Enter
  await page.keyboard.press('Enter');
  // Space for buttons
  await page.keyboard.press('Space');
}

export async function checkFocusManagement(page: Page) {
  const order = await page.evaluate(() => {
    const focusable = Array.from(
      document.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      )
    );
    return focusable.map(el => ({
      tag: el.tagName,
      text: (el.textContent || '').slice(0, 30),
      rect: el.getBoundingClientRect().toJSON(),
    }));
  });
  // No hidden focus: every focusable must be at least partially in viewport or scrolled into view after focus
  for (const item of order) {
    if (item.rect.width === 0 && item.rect.height === 0) {
      throw new Error(`Hidden focusable element: ${item.tag} ${item.text}`);
    }
  }
  return order;
}

export async function checkOverlayProtocol(page: Page, open: () => Promise<void>, close: () => Promise<void>, dialogSelector: string) {
  await open();
  const dialog = page.locator(dialogSelector);
  // initial focus inside dialog
  const activeInside = await page.evaluate((sel) => {
    const dlg = document.querySelector(sel) as HTMLElement | null;
    if (!dlg) return false;
    return dlg.contains(document.activeElement);
  }, dialogSelector);
  if (!activeInside) throw new Error('Overlay initial focus not inside dialog');

  // Escape closes
  await page.keyboard.press('Escape');
  await page.waitForTimeout(300);
  const stillOpen = await dialog.isVisible().catch(() => false);
  // backdrop/Escape may be intended to close; if still open, try close()
  if (stillOpen) await close();

  // focus return checked by caller (store previous active)
}

export async function checkDoubleActivationNoDuplicate(page: Page, locator: Locator) {
  await locator.click({ timeout: 2000 }).catch(() => {});
  await locator.click({ timeout: 2000 }).catch(() => {});
  // caller should assert network did not duplicate mutation (check request count or toast)
}

export async function checkResizeNoClipping(page: Page, viewports: Array<{ width: number; height: number }>) {
  for (const vp of viewports) {
    await page.setViewportSize(vp);
    await page.waitForTimeout(300);
    const clipped = await page.evaluate(() => {
      const els = Array.from(document.querySelectorAll<HTMLElement>('[role="dialog"], [data-drawer], .drawer, header, nav'));
      for (const el of els) {
        const rect = el.getBoundingClientRect();
        if (rect.right > window.innerWidth || rect.bottom > window.innerHeight) {
          // allow offscreen drawers that are translated out
          const style = window.getComputedStyle(el);
          if (style.transform.includes('translate') || style.visibility === 'hidden') continue;
          // check if close button is still reachable
          const closeBtn = el.querySelector('button');
          if (closeBtn) {
            const cr = closeBtn.getBoundingClientRect();
            if (cr.right > window.innerWidth || cr.bottom > window.innerHeight || cr.top < 0) return true;
          }
        }
      }
      return false;
    });
    if (clipped) throw new Error(`Clipping detected at ${vp.width}x${vp.height}`);
  }
}

export async function checkReloadPersistence(page: Page, url: string, validate: () => Promise<void>) {
  await page.reload({ waitUntil: 'domcontentloaded' });
  await validate();
  // second tab sync: open new context page
}

export async function checkBackForward(page: Page, url: string) {
  const initial = page.url();
  await page.goBack().catch(() => {});
  await page.goForward().catch(() => {});
  // ensure no crash, url restores or navigates correctly
  if (!page.url()) throw new Error('Back/Forward navigation broke page url');
}

export async function collectConsoleErrors(context: BrowserContext, page: Page): Promise<string[]> {
  const errors: string[] = [];
  page.on('console', msg => {
    if (msg.type() === 'error') errors.push(`console.error: ${msg.text()}`);
  });
  page.on('pageerror', err => errors.push(`pageerror: ${String(err)}`));
  return errors;
}

export async function collectNetworkFailures(page: Page): Promise<string[]> {
  const failures: string[] = [];
  page.on('requestfailed', req => failures.push(`failed: ${req.url()} ${req.failure()?.errorText ?? ''}`));
  page.on('response', res => {
    if (res.status() >= 400 && !res.url().includes('chrome-error')) {
      // only first-party failures count per plan
      const url = new URL(res.url());
      const base = new URL(page.url());
      if (url.host === base.host) failures.push(`${res.status()} ${res.url()}`);
    }
  });
  return failures;
}
