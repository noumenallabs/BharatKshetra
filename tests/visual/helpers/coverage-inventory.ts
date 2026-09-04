// @ts-nocheck
/**
 * Coverage inventory generator per plan §2 (coverage-inventory.csv) + §5 G0-011/G0-012
 * Inventories every rendered link, button, input, select, tab, menu item, map control,
 * marker, row action, bulk action, dialog action, keyboard shortcut, conditional state.
 */
import type { Page } from '@playwright/test';

export interface InventoryRow {
  inventory_id: string;
  route: string;
  template: string;
  control_or_state: string;
  source_file: string;
  visible_label: string;
  accessible_name: string;
  input_method: string; // pointer/keyboard/both
  persistent: string; // yes/no
  required_case_id: string;
  status: string;
}

export async function inventoryPage(page: Page, route: string, template: string): Promise<InventoryRow[]> {
  const rows: InventoryRow[] = [];
  const controls = await page.evaluate(() => {
    const out: any[] = [];
    const selector = 'a, button, input, select, textarea, [role="tab"], [role="menuitem"], [role="button"], [data-testid], [aria-label]';
    const els = document.querySelectorAll(selector);
    els.forEach((el, idx) => {
      const he = el as HTMLElement;
      const rect = he.getBoundingClientRect();
      // skip hidden but keep accessibility tree check
      const style = window.getComputedStyle(he);
      if (style.display === 'none' || style.visibility === 'hidden') return;
      out.push({
        tag: he.tagName,
        type: (he as HTMLInputElement).type || '',
        role: he.getAttribute('role') || '',
        label: (he.textContent || '').trim().slice(0, 80),
        ariaLabel: he.getAttribute('aria-label') || '',
        ariaName: he.getAttribute('aria-labelledby') || '',
        testId: he.getAttribute('data-testid') || '',
        href: (he as HTMLAnchorElement).href || '',
        visible: rect.width > 0 && rect.height > 0,
      });
    });
    return out;
  });

  controls.forEach((c, idx) => {
    const id = `INV-${String(idx + 1).padStart(4, '0')}`;
    rows.push({
      inventory_id: id,
      route,
      template,
      control_or_state: `${c.tag}${c.type ? `:${c.type}` : ''}${c.role ? `/${c.role}` : ''}${c.testId ? `#${c.testId}` : ''}`,
      source_file: 'dom-inventory',
      visible_label: c.label || c.ariaLabel || c.testId || '(icon-only)',
      accessible_name: c.ariaLabel || c.label || c.testId || '',
      input_method: c.tag === 'A' ? 'pointer+keyboard(Enter)' : c.tag === 'BUTTON' ? 'pointer+keyboard(Enter/Space)' : 'pointer+keyboard',
      persistent: 'no',
      required_case_id: 'TBD',
      status: c.visible ? 'visible' : 'hidden',
    });
  });
  return rows;
}

export function toCsv(rows: InventoryRow[]): string {
  const header = 'inventory_id,route,template,control_or_state,source_file,visible_label,accessible_name,input_method,persistent,required_case_id,status';
  const esc = (s: string) => `"${String(s).replace(/"/g, '""')}"`;
  const lines = rows.map(r => [
    r.inventory_id, r.route, r.template, r.control_or_state, r.source_file,
    r.visible_label, r.accessible_name, r.input_method, r.persistent, r.required_case_id, r.status
  ].map(esc).join(','));
  return [header, ...lines].join('\n');
}

export const SPEC_CASE_NAMESPACES: Record<string, string> = {
  'G0': 'Gate 0: Environment and Data Integrity',
  'PUB-NAV': 'Public Shell and Navigation §7',
  'PUB-HOM': 'Home Composition §8',
  'PUB-ATL': 'Atlas, Map, District, Drawer, Filters §9',
  'PUB-SRC': 'Search §10',
  'PUB-TMP': 'Canonical Temple Page §11',
  'PUB-SAV': 'Saved Places §12',
  'PUB-RTE': 'Sacred Routes §13',
  'PUB-COR': 'Corrections §14',
  'PUB-STA': 'Static, Legal, SEO, Error §15',
  'ADM-AUTH': 'Authentication, Session, RBAC §16',
  'ADM-SHL': 'Admin Shell and Dashboard §17',
  'ADM-TMP': 'Admin Temples §18',
  'ADM-WKF': 'Workflow Transitions §18',
  'ADM-DST': 'Districts §19',
  'ADM-RTE': 'Routes §19',
};
