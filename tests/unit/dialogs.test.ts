import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";

const ROOT = process.cwd();

function readSrc(relPath: string): string {
  return readFileSync(path.join(ROOT, relPath), "utf8");
}

describe("Accessibility: Radix Dialog primitives and ARIA semantics", () => {
  it("exports SheetDialog and AdminModal built on @radix-ui/react-dialog and @radix-ui/react-visually-hidden", () => {
    const sheetDialogSrc = readSrc("src/components/ui/sheet-dialog.tsx");
    assert.match(sheetDialogSrc, /@radix-ui\/react-dialog/);
    assert.match(sheetDialogSrc, /@radix-ui\/react-visually-hidden/);
    assert.match(sheetDialogSrc, /export function SheetDialog/);
    assert.match(sheetDialogSrc, /<Dialog\.Title/);

    const dialogSrc = readSrc("src/components/ui/dialog.tsx");
    assert.match(dialogSrc, /@radix-ui\/react-dialog/);
    assert.match(dialogSrc, /@radix-ui\/react-visually-hidden/);
    assert.match(dialogSrc, /export function AdminModal/);
    assert.match(dialogSrc, /<Dialog\.Title/);

    const adminUiSrc = readSrc("src/app/admin/ui.tsx");
    assert.match(adminUiSrc, /AdminModal/);
  });

  it("migrates FiltersSheet and SavedSheet to SheetDialog and removes manual mobile-scrim in AtlasShell", () => {
    const filtersSrc = readSrc("src/components/atlas/filters-sheet.tsx");
    assert.match(filtersSrc, /<SheetDialog\b/);
    assert.match(filtersSrc, /<SheetDialogTitle\b/);
    assert.doesNotMatch(filtersSrc, /<aside\b/);

    const savedSrc = readSrc("src/components/atlas/saved-sheet.tsx");
    assert.match(savedSrc, /<SheetDialog\b/);
    assert.match(savedSrc, /<SheetDialogTitle\b/);
    assert.doesNotMatch(savedSrc, /<aside\b/);

    const shellSrc = readSrc("src/components/atlas/atlas-shell.tsx");
    assert.doesNotMatch(shellSrc, /className="mobile-scrim"/);
    assert.doesNotMatch(shellSrc, /hasOpenMobileSheet/);
  });

  it("uses a single persistent SheetDialog in TempleDrawer with Close button in loading state and aria-pressed on Save", () => {
    const drawerSrc = readSrc("src/components/atlas/temple-drawer.tsx");
    const sheetDialogMatches = drawerSrc.match(/<SheetDialog\b/g) ?? [];
    assert.equal(
      sheetDialogMatches.length,
      1,
      "TempleDrawer must share one persistent SheetDialog container across loading, error, and loaded states",
    );
    assert.match(drawerSrc, /aria-pressed=\{isSaved\}/);
    // Loading branch includes a Close button
    const loadingStart = drawerSrc.indexOf("{loading ? (");
    const errorStart = drawerSrc.indexOf(") : fetchError || !temple ? (");
    assert.ok(loadingStart !== -1 && errorStart > loadingStart);
    const loadingBlock = drawerSrc.slice(loadingStart, errorStart);
    assert.match(loadingBlock, /className=\{styles\.closeBtn\}/);
    assert.match(loadingBlock, /onClick=\{handleClose\}/);
  });

  it("migrates all 12 admin modals across 8 admin pages to AdminModal, ConfirmDialog, or ArchiveTempleModal with zero custom position: fixed overlays", () => {
    const adminModalPages: Array<{ file: string; expectedCount: number }> = [
      { file: "src/app/admin/media/page.tsx", expectedCount: 3 },
      { file: "src/app/admin/temples/page.tsx", expectedCount: 1 },
      { file: "src/app/admin/audit/page.tsx", expectedCount: 1 },
      { file: "src/app/admin/corrections/page.tsx", expectedCount: 1 },
      { file: "src/app/admin/districts/page.tsx", expectedCount: 1 },
      { file: "src/app/admin/routes/page.tsx", expectedCount: 2 },
      { file: "src/app/admin/sources/page.tsx", expectedCount: 2 },
      { file: "src/app/admin/temples/[id]/page.tsx", expectedCount: 1 },
    ];

    const archiveModalSrc = readSrc(
      "src/components/admin/ArchiveTempleModal.tsx",
    );
    assert.doesNotMatch(archiveModalSrc, /position:\s*["']fixed["']/);
    assert.match(archiveModalSrc, /<AdminModal\b/);

    let totalModals = 0;
    for (const { file, expectedCount } of adminModalPages) {
      const src = readSrc(file);
      assert.doesNotMatch(
        src,
        /position:\s*["']fixed["']/,
        `${file} must not render custom position: "fixed" modals`,
      );
      const modalMatches =
        src.match(/<(?:AdminModal|ConfirmDialog|ArchiveTempleModal)\b/g) ?? [];
      assert.equal(
        modalMatches.length,
        expectedCount,
        `${file} should render ${expectedCount} AdminModal/ConfirmDialog/ArchiveTempleModal(s), found ${modalMatches.length}`,
      );
      totalModals += modalMatches.length;
    }
    assert.equal(totalModals, 12);
  });

  it("uses a semantic button for admin/media preview trigger and includes a visible Close button in preview modal", () => {
    const mediaSrc = readSrc("src/app/admin/media/page.tsx");
    assert.doesNotMatch(
      mediaSrc,
      /<div[^>]*onClick=\{\(\) => setPreviewingMedia/,
    );
    assert.match(
      mediaSrc,
      /<button[\s\S]*?type="button"[\s\S]*?onClick=\{\(\) => setPreviewingMedia\(item\)\}/,
    );
    assert.match(mediaSrc, /(?:closeLabel|aria-label)="Close preview"/);
  });

  it("exposes aria-expanded on admin mobile menu toggle, supports close button/backdrop/Escape dismissal, and live region semantics on admin toasts", () => {
    const layoutSrc = readSrc("src/app/admin/layout.tsx");
    assert.match(layoutSrc, /aria-expanded=\{mobileMenuOpen\}/);
    assert.match(layoutSrc, /ref=\{menuToggleRef\}/);
    assert.match(
      layoutSrc,
      /<button[\s\S]*?type="button"[\s\S]*?aria-label="Close navigation menu"[\s\S]*?<X\b/,
    );
    assert.match(
      layoutSrc,
      /aria-hidden="true"[\s\S]*?onClick=\{\(\) => setMobileMenuOpen\(false\)\}[\s\S]*?fixed inset-0 z-\[45\][\s\S]*?md:hidden/,
    );
    assert.match(layoutSrc, /addEventListener\("keydown",\s*handleKeyDown\)/);
    assert.match(layoutSrc, /event\.key === "Escape"/);
    assert.match(layoutSrc, /menuToggleRef\.current\?\.focus\(\)/);
    assert.match(layoutSrc, /role="status"/);
    assert.match(layoutSrc, /aria-live="polite"/);
    assert.match(layoutSrc, /role=\{isError \? "alert" : undefined\}/);
  });
});
