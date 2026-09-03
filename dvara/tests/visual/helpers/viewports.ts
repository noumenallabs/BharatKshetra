/**
 * Viewport registry per manual plan §4
 * V1 1440x900 desktop full
 * V2 1280x800 dense laptop
 * V3 1024x768 tablet landscape
 * V4 768x1024 tablet portrait
 * V5 390x844 primary mobile
 * V6 360x800 narrow mobile
 * V7 320x568 minimum reflow
 */
export type ViewportId = 'V1' | 'V2' | 'V3' | 'V4' | 'V5' | 'V6' | 'V7' | 'V1-200pct';

export interface Viewport {
  id: ViewportId;
  label: string;
  width: number;
  height: number;
  deviceScaleFactor?: number;
  isMobile: boolean;
  requiredScope: string;
}

export const VIEWPORTS: Viewport[] = [
  { id: 'V1', label: '1440x900', width: 1440, height: 900, isMobile: false, requiredScope: 'Full desktop plan' },
  { id: 'V2', label: '1280x800', width: 1280, height: 800, isMobile: false, requiredScope: 'Dense laptop and admin tables/forms' },
  { id: 'V3', label: '1024x768', width: 1024, height: 768, isMobile: false, requiredScope: 'Tablet landscape and breakpoint boundaries' },
  { id: 'V4', label: '768x1024', width: 768, height: 1024, isMobile: true, requiredScope: 'Tablet portrait' },
  { id: 'V5', label: '390x844', width: 390, height: 844, isMobile: true, requiredScope: 'Primary mobile' },
  { id: 'V6', label: '360x800', width: 360, height: 800, isMobile: true, requiredScope: 'Narrow mobile' },
  { id: 'V7', label: '320x568', width: 320, height: 568, isMobile: true, requiredScope: 'Minimum supported reflow stress' },
  { id: 'V1-200pct', label: '1440x900@2x', width: 1440, height: 900, deviceScaleFactor: 2, isMobile: false, requiredScope: '200% zoom stress' },
];

export const MOBILE_VIEWPORTS = VIEWPORTS.filter(v => v.isMobile);
export const DESKTOP_VIEWPORTS = VIEWPORTS.filter(v => !v.isMobile);
export const REQUIRED_VIEWPORTS_FOR_FULL = ['V1','V5'] as const;

export function parseViewportFromProject(projectName: string): Viewport | undefined {
  const match = projectName.match(/V\d(?:-\d+ pct)?|V5|V6|V7/);
  if (!match) return undefined;
  // fallback map project suffix
  for (const vp of VIEWPORTS) {
    if (projectName.includes(vp.label) || projectName.includes(vp.id)) return vp;
  }
  return VIEWPORTS[0];
}
