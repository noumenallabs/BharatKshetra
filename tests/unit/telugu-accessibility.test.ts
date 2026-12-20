import { describe, it, afterEach } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { ESLint } from "eslint";
import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { TeluguText } from "../../src/components/ui/telugu-text";
import {
  LanguageProvider,
  useLanguage,
} from "../../src/context/LanguageContext";

const originalWindow = globalThis.window;
const originalDocument = globalThis.document;
const originalLocalStorage = globalThis.localStorage;

function setupBrowserEnv({
  search = "",
  cookie = "",
  stored = {},
}: {
  search?: string;
  cookie?: string;
  stored?: Record<string, string>;
}) {
  const store = new Map<string, string>(Object.entries(stored));
  const doc = {
    cookie,
    documentElement: { lang: "en" },
  };
  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: { location: { search } },
  });
  Object.defineProperty(globalThis, "document", {
    configurable: true,
    value: doc,
  });
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => {
        store.set(k, v);
      },
    },
  });
  return { doc, store };
}

afterEach(() => {
  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: originalWindow,
  });
  Object.defineProperty(globalThis, "document", {
    configurable: true,
    value: originalDocument,
  });
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: originalLocalStorage,
  });
});

describe("TeluguText primitive", () => {
  it('renders an inline span with lang="te" by default without extra wrappers', () => {
    const html = renderToStaticMarkup(
      createElement(TeluguText, { className: "sample" }, "భారత క్షేత్ర"),
    );
    assert.equal(html, '<span lang="te" class="sample">భారత క్షేత్ర</span>');
  });

  it('supports block elements (p, div, li) directly with lang="te"', () => {
    const pHtml = renderToStaticMarkup(
      createElement(TeluguText, { as: "p" }, "జీవించే ఆలయ పటం"),
    );
    const divHtml = renderToStaticMarkup(
      createElement(TeluguText, { as: "div" }, "ద్వా"),
    );
    const liHtml = renderToStaticMarkup(
      createElement(TeluguText, { as: "li" }, "యాత్రలు"),
    );
    assert.equal(pHtml, '<p lang="te">జీవించే ఆలయ పటం</p>');
    assert.equal(divHtml, '<div lang="te">ద్వా</div>');
    assert.equal(liHtml, '<li lang="te">యాత్రలు</li>');
  });
});

describe("LanguageProvider document.documentElement.lang synchronization", () => {
  it("resolves initial Telugu locale from ?lang=te query parameter", () => {
    setupBrowserEnv({ search: "?lang=te" });
    let resolved = "";
    function Probe() {
      const { language } = useLanguage();
      resolved = language;
      return createElement("span", null, language);
    }
    renderToStaticMarkup(
      createElement(LanguageProvider, null, createElement(Probe)),
    );
    assert.equal(resolved, "te");
  });

  it("resolves initial Telugu locale from bharatkshetra.locale cookie", () => {
    setupBrowserEnv({ cookie: "bharatkshetra.locale=te" });
    let resolved = "";
    function Probe() {
      const { language } = useLanguage();
      resolved = language;
      return createElement("span", null, language);
    }
    renderToStaticMarkup(
      createElement(LanguageProvider, null, createElement(Probe)),
    );
    assert.equal(resolved, "te");
  });

  it("resolves initial Telugu locale from localStorage", () => {
    setupBrowserEnv({ stored: { "bharatkshetra.locale": "te" } });
    let resolved = "";
    function Probe() {
      const { language } = useLanguage();
      resolved = language;
      return createElement("span", null, language);
    }
    renderToStaticMarkup(
      createElement(LanguageProvider, null, createElement(Probe)),
    );
    assert.equal(resolved, "te");
  });

  it("updates document.documentElement.lang immediately on setLanguage", () => {
    const { doc, store } = setupBrowserEnv({});
    let setLanguageFn: ((lang: "en" | "te") => void) | undefined;
    function Probe() {
      const { setLanguage } = useLanguage();
      setLanguageFn = setLanguage;
      return null;
    }
    renderToStaticMarkup(
      createElement(LanguageProvider, null, createElement(Probe)),
    );
    assert.ok(setLanguageFn);
    assert.equal(doc.documentElement.lang, "en");

    setLanguageFn("te");
    assert.equal(doc.documentElement.lang, "te");
    assert.equal(store.get("bharatkshetra.locale"), "te");

    setLanguageFn("en");
    assert.equal(doc.documentElement.lang, "en");
    assert.equal(store.get("bharatkshetra.locale"), "en");
  });

  it("calls router.refresh() when setLanguage or toggleLanguage changes the locale cookie", () => {
    const { doc } = setupBrowserEnv({});
    let refreshCount = 0;
    const mockRouter = {
      back: () => {},
      forward: () => {},
      prefetch: () => {},
      push: () => {},
      replace: () => {},
      refresh: () => {
        refreshCount += 1;
      },
    } as unknown as React.ContextType<typeof AppRouterContext>;

    let setLanguageFn: ((lang: "en" | "te") => void) | undefined;
    let toggleLanguageFn: (() => void) | undefined;
    function Probe() {
      const { setLanguage, toggleLanguage } = useLanguage();
      setLanguageFn = setLanguage;
      toggleLanguageFn = toggleLanguage;
      return null;
    }

    renderToStaticMarkup(
      createElement(
        AppRouterContext.Provider,
        { value: mockRouter },
        createElement(LanguageProvider, null, createElement(Probe)),
      ),
    );

    assert.ok(setLanguageFn);
    assert.ok(toggleLanguageFn);

    // No-op when setting same language ("en")
    setLanguageFn("en");
    assert.equal(refreshCount, 0);

    // Switching to "te" writes cookie and triggers router.refresh()
    setLanguageFn("te");
    assert.equal(refreshCount, 1);
    assert.match(doc.cookie, /bharatkshetra\.locale=te/);

    // Toggling back to "en" writes cookie and triggers router.refresh()
    toggleLanguageFn();
    assert.equal(refreshCount, 2);
    assert.match(doc.cookie, /bharatkshetra\.locale=en/);
  });
});

describe("SiteHeader .wordmark WCAG 2.2 SC 2.5.3 compliance", () => {
  it("does not override .wordmark with a conflicting English-only aria-label", () => {
    const headerSource = readFileSync(
      resolve(process.cwd(), "src/components/site/site-header.tsx"),
      "utf8",
    );
    assert.doesNotMatch(headerSource, /aria-label="Bharat Kshetra, home"/);
    assert.match(
      headerSource,
      /<Link href="\/" className=\{styles\.wordmark\}>/,
    );
    assert.match(
      headerSource,
      /<TeluguText className=\{styles\.wordmarkLocal\}>/,
    );
  });
});

describe("bharatkshetra/require-telugu-lang ESLint guard", () => {
  it("flags untagged Telugu Unicode literals in TSX and allows TeluguText / lang=te", async () => {
    const eslint = new ESLint({ cwd: process.cwd() });

    const [badResult] = await eslint.lintText(
      `export function Bad() { return <span>భారత క్షేత్ర</span>; }\n`,
      { filePath: "src/components/test-bad.tsx" },
    );
    assert.ok(
      badResult.messages.some(
        (m) =>
          m.ruleId === "bharatkshetra/require-telugu-lang" && m.severity === 2,
      ),
      "Expected bharatkshetra/require-telugu-lang error for untagged Telugu JSXText",
    );

    const [badTernary] = await eslint.lintText(
      `export function BadTernary({ te }: { te: boolean }) { return <span>{te ? "పటం" : "Map"}</span>; }\n`,
      { filePath: "src/components/test-bad-ternary.tsx" },
    );
    assert.ok(
      badTernary.messages.some(
        (m) =>
          m.ruleId === "bharatkshetra/require-telugu-lang" && m.severity === 2,
      ),
      "Expected bharatkshetra/require-telugu-lang error for untagged Telugu string literal",
    );

    const [goodResult] = await eslint.lintText(
      `import { TeluguText } from "@/components/ui/telugu-text";\nexport function Good({ te }: { te: boolean }) {\n  return (\n    <div>\n      <TeluguText>భారత క్షేత్ర</TeluguText>\n      <span lang="te">పటం</span>\n      <button type="button" lang={te ? "te" : undefined} aria-label={te ? "మూసివేయి" : "Close"}>X</button>\n    </div>\n  );\n}\n`,
      { filePath: "src/components/test-good.tsx" },
    );
    assert.equal(
      goodResult.messages.filter(
        (m) => m.ruleId === "bharatkshetra/require-telugu-lang",
      ).length,
      0,
      "Expected zero require-telugu-lang errors for properly tagged Telugu markup",
    );
  });
});
