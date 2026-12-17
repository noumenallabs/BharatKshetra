"use client";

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

  const label = {
    atlas: te ? "పటం" : "Atlas",
    circuits: te ? "యాత్రలు" : "Circuits",
    saved: te ? "దాచినవి" : "Saved",
  };

  return (
    <header
      className={`${styles.header} ${variant === "atlas" ? styles.headerAtlas : ""}`}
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

      <Omnibox {...omnibox} />

      <span className={styles.spacer} aria-hidden="true" />

      <div className={styles.right}>
        <nav
          className={styles.nav}
          aria-label={te ? "ప్రధాన విభాగాలు" : "Main"}
        >
          <Link
            href="/"
            lang={te ? "te" : undefined}
            className={styles.navLink}
            aria-current={section === "atlas" ? "page" : undefined}
          >
            {label.atlas}
          </Link>
          <Link
            href="/circuits"
            lang={te ? "te" : undefined}
            className={styles.navLink}
            aria-current={section === "circuits" ? "page" : undefined}
          >
            {label.circuits}
          </Link>
          {onSavedClick ? (
            <button
              type="button"
              lang={te ? "te" : undefined}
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
              lang={te ? "te" : undefined}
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
        <span lang={te ? "te" : undefined}>{te ? "పటం" : "Map"}</span>
      </Link>
      {onNearMe ? (
        <button type="button" className={styles.tab} onClick={onNearMe}>
          <Glyph name="locate" size={22} />
          <span lang={te ? "te" : undefined}>{te ? "సమీపంలో" : "Near me"}</span>
        </button>
      ) : (
        <Link href="/#near-me" className={styles.tab}>
          <Glyph name="locate" size={22} />
          <span lang={te ? "te" : undefined}>{te ? "సమీపంలో" : "Near me"}</span>
        </Link>
      )}
      <Link
        href="/circuits"
        className={styles.tab}
        aria-current={section === "circuits" ? "page" : undefined}
      >
        <Glyph name="route" size={22} />
        <span lang={te ? "te" : undefined}>{te ? "యాత్రలు" : "Circuits"}</span>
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
          <span lang={te ? "te" : undefined}>{te ? "దాచినవి" : "Saved"}</span>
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
          <span lang={te ? "te" : undefined}>{te ? "దాచినవి" : "Saved"}</span>
        </Link>
      )}
    </nav>
  );
}

/** Keeps a text page's last lines clear of the phone tab bar. */
export function SiteTabsSpacer() {
  return <div className={styles.tabsSpacer} aria-hidden="true" />;
}
