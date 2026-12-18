"use client";

import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLanguage } from "@/context/LanguageContext";
import { useSavedPlaces } from "@/context/SavedPlacesContext";
import { Glyph } from "@/components/glyphs/glyph";
import { Omnibox, type OmniboxProps } from "./omnibox";
import { isAtlasPath } from "./atlas-paths";
import styles from "./site.module.css";

type Section = "atlas" | "circuits" | "saved" | null;

function sectionFor(pathname: string): Section {
  if (isAtlasPath(pathname)) return "atlas";
  if (
    pathname === "/circuits" ||
    pathname.startsWith("/circuits/") ||
    /^\/[^/]+\/routes\//.test(pathname)
  )
    return "circuits";
  if (pathname === "/saved") return "saved";
  return null;
}

/** `EN | తె`, on every page (spec 12). Persists in a cookie through the language context. */
export function LanguageSwitch() {
  const { language, setLanguage } = useLanguage();
  return (
    <div className={styles.lang} role="group" aria-label="Language">
      <button
        type="button"
        lang="en"
        className={styles.langOption}
        aria-pressed={language === "en"}
        onClick={() => setLanguage("en")}
      >
        EN
      </button>
      <button
        type="button"
        lang="te"
        className={styles.langOption}
        aria-pressed={language === "te"}
        aria-label="తెలుగు"
        onClick={() => setLanguage("te")}
      >
        తె
      </button>
    </div>
  );
}

export interface SiteHeaderProps {
  /** `atlas` floats the omnibox over the map on phones. */
  variant?: "page" | "atlas";
  omnibox?: OmniboxProps;
  /** On the atlas, Saved opens the saved sheet in place instead of going to /saved. */
  onSavedClick?: () => void;
  savedOpen?: boolean;
}

/**
 * The one header for every public page (spec 4.3): wordmark, omnibox, then Atlas, Circuits,
 * Saved with its count, then the language switch. The current section carries the kumkum underline.
 */
export function SiteHeader({
  variant = "page",
  omnibox,
  onSavedClick,
  savedOpen = false,
}: SiteHeaderProps) {
  const pathname = usePathname() || "/";
  const { language } = useLanguage();
  const { savedTempleIds } = useSavedPlaces();
  const te = language === "te";
  const section = sectionFor(pathname);
  const savedCount = savedTempleIds.length;
  const isAtlas = variant === "atlas";

  const [searchOpen, setSearchOpen] = useState(false);
  const [infoOpen, setInfoOpen] = useState(false);

  const headerRef = useRef<HTMLElement>(null);
  const searchButtonRef = useRef<HTMLButtonElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const infoWrapRef = useRef<HTMLDivElement>(null);
  const infoButtonRef = useRef<HTMLButtonElement>(null);
  const infoMenuRef = useRef<HTMLDivElement>(null);

  const mobileSearchId = useId();
  const infoMenuId = useId();

  const closeSearch = useCallback((returnFocus = false) => {
    setSearchOpen(false);
    if (returnFocus) {
      requestAnimationFrame(() => searchButtonRef.current?.focus());
    }
  }, []);

  const closeInfo = useCallback((returnFocus = false) => {
    setInfoOpen(false);
    if (returnFocus) {
      requestAnimationFrame(() => infoButtonRef.current?.focus());
    }
  }, []);

  // Close overlays when the route changes.
  useEffect(() => {
    setSearchOpen(false);
    setInfoOpen(false);
  }, [pathname]);

  // Focus the search input as soon as the mobile search overlay opens.
  useEffect(() => {
    if (!searchOpen || isAtlas) return;
    const frame = requestAnimationFrame(() => {
      searchInputRef.current?.focus();
    });
    return () => cancelAnimationFrame(frame);
  }, [searchOpen, isAtlas]);

  // Dismiss mobile search or Info menu on outside tap/click or Escape.
  useEffect(() => {
    if (!searchOpen && !infoOpen) return;

    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node | null;
      if (!target) return;
      if (
        infoOpen &&
        infoWrapRef.current &&
        !infoWrapRef.current.contains(target)
      ) {
        setInfoOpen(false);
      }
      if (
        searchOpen &&
        headerRef.current &&
        !headerRef.current.contains(target)
      ) {
        setSearchOpen(false);
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (infoOpen) {
        e.preventDefault();
        closeInfo(true);
      } else if (searchOpen) {
        e.preventDefault();
        closeSearch(true);
      }
    };

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [searchOpen, infoOpen, closeInfo, closeSearch]);

  const onInfoMenuKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    const items = Array.from(
      infoMenuRef.current?.querySelectorAll<HTMLAnchorElement>(
        '[role="menuitem"]',
      ) ?? [],
    );
    if (items.length === 0) return;
    const currentIndex = items.indexOf(
      document.activeElement as HTMLAnchorElement,
    );

    if (e.key === "ArrowDown") {
      e.preventDefault();
      items[(currentIndex + 1 + items.length) % items.length]?.focus();
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      items[(currentIndex - 1 + items.length) % items.length]?.focus();
    } else if (e.key === "Home") {
      e.preventDefault();
      items[0]?.focus();
    } else if (e.key === "End") {
      e.preventDefault();
      items[items.length - 1]?.focus();
    }
  };

  const label = {
    atlas: te ? "పటం" : "Atlas",
    circuits: te ? "యాత్రలు" : "Circuits",
    saved: te ? "దాచినవి" : "Saved",
    search: te ? "వెతకండి" : "Search",
    closeSearch: te ? "శోధన మూసివేయండి" : "Close search",
    infoMenu: te ? "మరిన్ని వివరాలు" : "More options",
    methodology: te ? "సాక్ష్యాల వర్గీకరణ పద్ధతి" : "Evidence Methodology",
    about: te ? "భారత క్షేత్ర గురించి" : "About Bharat Kshetra",
    corrections: te ? "సవరణను సమర్పించండి" : "Submit a Correction",
  };

  const infoLinks = [
    { href: "/methodology", text: label.methodology, accent: false },
    { href: "/about", text: label.about, accent: false },
    { href: "/corrections", text: label.corrections, accent: true },
  ];

  return (
    <header
      ref={headerRef}
      className={`${styles.header} ${isAtlas ? styles.headerAtlas : ""} ${!isAtlas && searchOpen ? styles.headerSearchOpen : ""}`}
    >
      <Link
        href="/"
        className={styles.wordmark}
        aria-label="Bharat Kshetra, home"
      >
        {te ? (
          <span lang="te" className={styles.wordmarkName}>
            భారత క్షేత్ర
          </span>
        ) : (
          <>
            <span className={styles.wordmarkName}>Bharat Kshetra</span>
            <span lang="te" className={styles.wordmarkLocal} aria-hidden="true">
              భారత క్షేత్ర
            </span>
          </>
        )}
      </Link>

      <div id={mobileSearchId} className={styles.searchWrap}>
        <Omnibox
          {...omnibox}
          inputRef={omnibox?.inputRef ?? searchInputRef}
          onEscape={
            !isAtlas && searchOpen ? () => closeSearch(true) : omnibox?.onEscape
          }
          onNavigate={() => {
            omnibox?.onNavigate?.();
            setSearchOpen(false);
          }}
        />
        {!isAtlas && (
          <button
            type="button"
            className={styles.searchClose}
            aria-label={label.closeSearch}
            onClick={() => closeSearch(true)}
          >
            <Glyph name="close" size={18} />
          </button>
        )}
      </div>

      <span className={styles.spacer} aria-hidden="true" />

      <div className={styles.right}>
        <nav
          className={styles.nav}
          aria-label={te ? "ప్రధాన విభాగాలు" : "Main"}
        >
          <Link
            href="/"
            className={styles.navLink}
            aria-current={section === "atlas" ? "page" : undefined}
          >
            {label.atlas}
          </Link>
          <Link
            href="/circuits"
            className={styles.navLink}
            aria-current={section === "circuits" ? "page" : undefined}
          >
            {label.circuits}
          </Link>
          {onSavedClick ? (
            <button
              type="button"
              className={styles.navLink}
              aria-pressed={savedOpen}
              onClick={onSavedClick}
            >
              {label.saved}
              {savedCount > 0 ? (
                <span className={styles.count}>{savedCount}</span>
              ) : null}
            </button>
          ) : (
            <Link
              href="/saved"
              className={styles.navLink}
              aria-current={section === "saved" ? "page" : undefined}
            >
              {label.saved}
              {savedCount > 0 ? (
                <span className={styles.count}>{savedCount}</span>
              ) : null}
            </Link>
          )}
        </nav>

        {!isAtlas && (
          <button
            ref={searchButtonRef}
            type="button"
            className={styles.searchToggle}
            aria-label={label.search}
            aria-expanded={searchOpen}
            aria-controls={mobileSearchId}
            onClick={() => {
              setInfoOpen(false);
              setSearchOpen(true);
            }}
          >
            <Glyph name="search" size={19} />
          </button>
        )}

        <div className={styles.infoWrap} ref={infoWrapRef}>
          <button
            ref={infoButtonRef}
            type="button"
            className={styles.infoButton}
            aria-label={label.infoMenu}
            aria-expanded={infoOpen}
            aria-controls={infoMenuId}
            aria-haspopup="menu"
            onClick={() => {
              setSearchOpen(false);
              setInfoOpen((open) => !open);
            }}
          >
            <Glyph name="more-vertical" size={19} />
          </button>
          {infoOpen && (
            <div
              ref={infoMenuRef}
              id={infoMenuId}
              className={styles.infoMenu}
              role="menu"
              aria-label={label.infoMenu}
              onKeyDown={onInfoMenuKeyDown}
            >
              {infoLinks.map((item, idx) => (
                <div key={item.href}>
                  {idx > 0 && (
                    <div className={styles.infoDivider} role="separator" />
                  )}
                  <Link
                    href={item.href}
                    role="menuitem"
                    className={`${styles.infoItem} ${item.accent ? styles.infoItemAccent : ""}`}
                    onClick={() => setInfoOpen(false)}
                  >
                    {item.text}
                  </Link>
                </div>
              ))}
            </div>
          )}
        </div>

        <LanguageSwitch />
      </div>
    </header>
  );
}

export interface SiteTabsProps {
  /** On the atlas the tabs act in place; elsewhere they are links. */
  onNearMe?: () => void;
  onSavedClick?: () => void;
  savedOpen?: boolean;
  hidden?: boolean;
}

/** Phone bottom tabs (spec 8.2): Map, Near me, Circuits, Saved. Hidden on wider screens. */
export function SiteTabs({
  onNearMe,
  onSavedClick,
  savedOpen = false,
  hidden = false,
}: SiteTabsProps) {
  const pathname = usePathname() || "/";
  const { language } = useLanguage();
  const { savedTempleIds } = useSavedPlaces();
  const te = language === "te";
  const section = sectionFor(pathname);
  const savedCount = savedTempleIds.length;
  const onAtlas = section === "atlas";

  return (
    <nav
      className={`${styles.tabs} ${hidden ? styles.tabsHidden : ""}`}
      aria-label={te ? "విభాగాలు" : "Sections"}
    >
      <Link
        href="/"
        className={styles.tab}
        aria-current={onAtlas && !savedOpen ? "page" : undefined}
      >
        <Glyph name="map" size={22} />
        <span>{te ? "పటం" : "Map"}</span>
      </Link>
      {onNearMe ? (
        <button type="button" className={styles.tab} onClick={onNearMe}>
          <Glyph name="locate" size={22} />
          <span>{te ? "సమీపంలో" : "Near me"}</span>
        </button>
      ) : (
        <Link href="/#near-me" className={styles.tab}>
          <Glyph name="locate" size={22} />
          <span>{te ? "సమీపంలో" : "Near me"}</span>
        </Link>
      )}
      <Link
        href="/circuits"
        className={styles.tab}
        aria-current={section === "circuits" ? "page" : undefined}
      >
        <Glyph name="route" size={22} />
        <span>{te ? "యాత్రలు" : "Circuits"}</span>
      </Link>
      {onSavedClick ? (
        <button
          type="button"
          className={styles.tab}
          aria-pressed={savedOpen}
          onClick={onSavedClick}
        >
          <Glyph name="save" size={22} />
          {savedCount > 0 ? (
            <i className={styles.tabBadge}>{savedCount}</i>
          ) : null}
          <span>{te ? "దాచినవి" : "Saved"}</span>
        </button>
      ) : (
        <Link
          href="/saved"
          className={styles.tab}
          aria-current={section === "saved" ? "page" : undefined}
        >
          <Glyph name="save" size={22} />
          {savedCount > 0 ? (
            <i className={styles.tabBadge}>{savedCount}</i>
          ) : null}
          <span>{te ? "దాచినవి" : "Saved"}</span>
        </Link>
      )}
    </nav>
  );
}

/** Keeps a text page's last lines clear of the phone tab bar. */
export function SiteTabsSpacer() {
  return <div className={styles.tabsSpacer} aria-hidden="true" />;
}
