import AxeBuilder from "@axe-core/playwright";
import {
  test,
  expect,
  type APIRequestContext,
  type BrowserContext,
  type Page,
} from "@playwright/test";

const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const BLOCKING_IMPACTS = new Set(["serious", "critical"]);

interface AxeViolation {
  id: string;
  impact?: string | null;
  help: string;
  nodes: Array<{ target: unknown }>;
}

function formatViolations(route: string, violations: AxeViolation[]): string {
  return violations
    .map((v) => {
      const selectors = v.nodes
        .map((n) =>
          Array.isArray(n.target) ? n.target.join(" ") : String(n.target),
        )
        .join(", ");
      return `[${route}] ${v.id} (${v.impact ?? "unknown"}): ${v.help} -> ${selectors}`;
    })
    .join("\n");
}

async function firstTemplePath(request: APIRequestContext): Promise<string> {
  const res = await request.get("/api/v1/temples?limit=1");
  expect(res.ok(), "public temples API responds").toBeTruthy();
  const { items } = (await res.json()) as {
    items: Array<{ canonicalUrl: string }>;
  };
  expect(items.length, "at least one published temple").toBeGreaterThan(0);
  return items[0].canonicalUrl;
}

async function addAdminPreviewCookie(
  context: BrowserContext,
  baseURL: string,
): Promise<void> {
  const url = new URL(baseURL);
  await context.addCookies([
    {
      name: "bharatkshetra.session-token",
      value: "a11y-audit-session",
      domain: url.hostname,
      path: "/",
      httpOnly: false,
      secure: url.protocol === "https:",
      sameSite: "Lax",
    },
  ]);
}

async function assertSingleMainAndSkipLink(
  page: Page,
  route: string,
  options: { isAdmin?: boolean } = {},
): Promise<void> {
  await expect(
    page.locator("main"),
    `${route}: exactly one top-level <main> landmark`,
  ).toHaveCount(1);
  await expect(
    page.locator("main main"),
    `${route}: zero nested <main> landmarks`,
  ).toHaveCount(0);

  const main = page.locator("main").first();
  await expect(main, `${route}: main has id="main"`).toHaveAttribute(
    "id",
    "main",
  );
  await expect(main, `${route}: main has tabIndex=-1`).toHaveAttribute(
    "tabindex",
    "-1",
  );

  if (options.isAdmin) {
    await expect(
      page.locator("header"),
      `${route}: admin header exists`,
    ).toHaveCount(1);
    await expect(
      page.locator("aside"),
      `${route}: admin aside exists`,
    ).toHaveCount(1);
    await expect(
      page.locator("main header"),
      `${route}: admin header is outside <main>`,
    ).toHaveCount(0);
    await expect(
      page.locator("main aside"),
      `${route}: admin aside is outside <main>`,
    ).toHaveCount(0);
  }

  const skipLink = page.locator('a.skip-link[href="#main"]');
  await expect(
    skipLink,
    `${route}: skip-to-main-content link exists`,
  ).toHaveCount(1);

  await skipLink.focus();
  await skipLink.press("Enter");
  await expect
    .poll(() => page.evaluate(() => document.activeElement?.id ?? ""), {
      message: `${route}: activating skip link focuses #main`,
    })
    .toBe("main");
}

async function assertSequentialHeadings(
  page: Page,
  route: string,
): Promise<void> {
  const headings = await page.evaluate(() => {
    const nodes = Array.from(
      document.querySelectorAll<HTMLElement>("h1, h2, h3, h4, h5, h6"),
    );
    return nodes
      .filter((el) => {
        const style = window.getComputedStyle(el);
        if (style.display === "none" || style.visibility === "hidden") {
          return false;
        }
        if (el.closest('[aria-hidden="true"]')) {
          return false;
        }
        return true;
      })
      .map((el) => ({
        level: Number(el.tagName.slice(1)),
        text: (el.textContent ?? "").trim().replace(/\s+/g, " "),
      }));
  });

  expect(
    headings.length,
    `${route}: renders at least one visible heading`,
  ).toBeGreaterThan(0);

  const skips: string[] = [];
  for (let i = 1; i < headings.length; i++) {
    const prev = headings[i - 1];
    const curr = headings[i];
    if (curr.level > prev.level + 1) {
      skips.push(
        `h${prev.level} ("${prev.text}") -> h${curr.level} ("${curr.text}")`,
      );
    }
  }

  expect(
    skips,
    `${route}: skipped heading levels detected: ${skips.join("; ")}`,
  ).toEqual([]);
}

async function runAxeAudit(
  page: Page,
  route: string,
  options: { exclude?: string[] } = {},
): Promise<void> {
  let builder = new AxeBuilder({ page }).withTags(WCAG_TAGS);
  for (const selector of options.exclude ?? []) {
    builder = builder.exclude(selector);
  }
  const results = await builder.analyze();
  const blocking = results.violations.filter((v) =>
    BLOCKING_IMPACTS.has(v.impact ?? ""),
  );
  expect(
    blocking,
    `WCAG 2.2 AA violations found:\n${formatViolations(route, blocking)}`,
  ).toEqual([]);
}

test.describe("public routes WCAG 2.2 AA & structure", () => {
  test("/ (atlas home)", async ({ page }) => {
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await expect(page.locator("main#main")).toBeVisible();
    await assertSingleMainAndSkipLink(page, "/");
    await assertSequentialHeadings(page, "/");
    await runAxeAudit(page, "/", {
      exclude: [".maplibregl-canvas", ".maplibregl-control-container"],
    });
  });

  test("temple dossier page", async ({ page, request }) => {
    const templePath = await firstTemplePath(request);
    await page.goto(templePath, { waitUntil: "domcontentloaded" });
    await expect(page.locator("h1")).toBeVisible();
    await assertSingleMainAndSkipLink(page, templePath);
    await assertSequentialHeadings(page, templePath);
    await runAxeAudit(page, templePath);
  });

  test("/search (all three empty states)", async ({ page }) => {
    await page.goto("/search", { waitUntil: "domcontentloaded" });
    await expect(page.locator("h1")).toBeVisible();

    // Empty state 1: initial prompt ("Start typing to explore")
    await expect(
      page.getByRole("heading", { level: 2, name: "Start typing to explore" }),
    ).toBeVisible();
    await assertSingleMainAndSkipLink(page, "/search (initial empty)");
    await assertSequentialHeadings(page, "/search (initial empty)");
    await runAxeAudit(page, "/search (initial empty)");

    // Empty state 2: filtered with no query ("No results with these filters")
    await page.getByRole("button", { name: "Routes", exact: true }).click();
    await page
      .getByRole("button", { name: "Forest Setting", exact: true })
      .click();
    await expect(
      page.getByRole("heading", {
        level: 2,
        name: "No results with these filters",
      }),
    ).toBeVisible();
    await assertSequentialHeadings(page, "/search (filtered empty)");
    await runAxeAudit(page, "/search (filtered empty)");

    // Empty state 3: non-matching query ("No matches for ...")
    const searchInput = page.locator('input[type="text"]').first();
    await searchInput.fill("zzzznoresultsmatching999");
    await expect(
      page.getByRole("heading", {
        level: 2,
        name: /No matches for/,
      }),
    ).toBeVisible();
    await assertSequentialHeadings(page, "/search (no matches)");
    await runAxeAudit(page, "/search (no matches)");
  });

  test("/corrections", async ({ page }) => {
    await page.goto("/corrections", { waitUntil: "domcontentloaded" });
    await expect(page.locator("h1")).toBeVisible();
    await assertSingleMainAndSkipLink(page, "/corrections");
    await assertSequentialHeadings(page, "/corrections");
    await runAxeAudit(page, "/corrections");
  });

  test("/methodology", async ({ page }) => {
    await page.goto("/methodology", { waitUntil: "domcontentloaded" });
    await expect(page.locator("h1")).toBeVisible();
    await assertSingleMainAndSkipLink(page, "/methodology");
    await assertSequentialHeadings(page, "/methodology");
    await runAxeAudit(page, "/methodology");
  });

  test("/saved loading skeletons respect prefers-reduced-motion: reduce", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });

    // Hold temple detail fetches open so loading skeletons remain rendered during inspection.
    const routePattern = "**/api/v1/temples/*";
    let releasePending: (() => void) | null = null;
    const pendingGate = new Promise<void>((resolve) => {
      releasePending = resolve;
    });
    await page.route(routePattern, async (route) => {
      await pendingGate;
      await route.abort().catch(() => {});
    });

    try {
      await page.goto("/saved?ids=reduced-motion-skeleton-check", {
        waitUntil: "domcontentloaded",
      });

      const skeletons = page.locator(".saved-skeleton-shimmer");
      await expect(skeletons.first()).toBeVisible();

      const inspection = await page.evaluate(() => {
        const probe = document.createElement("div");
        probe.style.backgroundColor = "var(--bk-paper-sunk)";
        document.body.appendChild(probe);
        const expectedBg = window.getComputedStyle(probe).backgroundColor;
        probe.remove();

        const shimmerNodes = Array.from(
          document.querySelectorAll<HTMLElement>(".saved-skeleton-shimmer"),
        );
        const shimmerStates = shimmerNodes.map((el) => {
          const style = window.getComputedStyle(el);
          return {
            animationName: style.animationName,
            animationIterationCount: style.animationIterationCount,
            backgroundImage: style.backgroundImage,
            backgroundColor: style.backgroundColor,
          };
        });

        const infiniteAnimations = Array.from(
          document.querySelectorAll<HTMLElement>("*"),
        )
          .filter((el) => {
            const style = window.getComputedStyle(el);
            return (
              style.animationName !== "none" &&
              style.animationIterationCount === "infinite"
            );
          })
          .map((el) => el.className || el.tagName);

        return { expectedBg, shimmerStates, infiniteAnimations };
      });

      expect(inspection.shimmerStates.length).toBeGreaterThan(0);
      for (const state of inspection.shimmerStates) {
        expect(state.animationName).toBe("none");
        expect(state.animationIterationCount).not.toBe("infinite");
        expect(state.backgroundImage).toBe("none");
        expect(state.backgroundColor).toBe(inspection.expectedBg);
      }
      expect(inspection.infiniteAnimations).toEqual([]);
    } finally {
      releasePending?.();
      await page.unroute(routePattern);
    }
  });
});

test.describe("admin routes WCAG 2.2 AA & structure", () => {
  const adminRoutes = ["/admin", "/admin/temples", "/admin/corrections"];

  for (const route of adminRoutes) {
    test(route, async ({ page, context, baseURL }) => {
      await addAdminPreviewCookie(context, baseURL ?? "http://localhost:3000");
      await page.goto(route, { waitUntil: "domcontentloaded" });
      await expect(page.locator("main#main")).toBeVisible();
      await assertSingleMainAndSkipLink(page, route, { isAdmin: true });
      await assertSequentialHeadings(page, route);
      await runAxeAudit(page, route);
    });
  }
});
