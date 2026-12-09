"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLanguage } from "@/context/LanguageContext";
import { useSavedPlaces } from "@/context/SavedPlacesContext";
import { Glyph } from "@/components/glyphs/glyph";

const navLinks = [
  { href: "/", labelKey: "nav_atlas" },
  { href: "/circuits", labelKey: "nav_circuits" },
  { href: "/about", labelKey: "nav_about" },
  { href: "/methodology", labelKey: "nav_methodology" },
  { href: "/corrections", labelKey: "nav_corrections" },
] as const;

const controlClass =
  "items-center justify-center gap-2 min-h-[44px] px-3 text-sm whitespace-nowrap rounded-[3px] border border-bk-rule bg-bk-paper text-bk-ink-2 hover:text-bk-ink hover:border-bk-rule-strong transition-colors";

export function Navbar() {
  const pathname = usePathname();
  const { language, toggleLanguage, t } = useLanguage();
  const { savedTempleIds } = useSavedPlaces();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const savedCount = savedTempleIds.length;

  return (
    <nav
      className="sticky top-0 z-40 w-full h-16 md:h-[68px] bg-bk-sheet border-b border-bk-rule"
      aria-label="Main Navigation"
    >
      <div className="max-w-7xl h-full mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex h-full items-center justify-between gap-4">
          {/* Wordmark (same treatment as the atlas header) */}
          <Link
            href="/"
            className="flex shrink-0 items-baseline gap-2.5 text-bk-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bk-ink rounded-[3px]"
            aria-label="Bharat Kshetra Home"
          >
            <strong
              className="font-normal text-[22px] leading-none whitespace-nowrap"
              style={{
                fontFamily: language === "te" ? "var(--font-telugu)" : "var(--font-display)",
              }}
            >
              {language === "te" ? "భారత క్షేత్ర" : "Bharat Kshetra"}
            </strong>
            {language === "en" && (
              <small
                lang="hi"
                className="hidden sm:inline text-[13px] whitespace-nowrap text-bk-ink-2"
                style={{ fontFamily: "var(--font-native)" }}
              >
                भारत क्षेत्र
              </small>
            )}
          </Link>

          {/* Desktop Search Trigger (opens /search; Cmd/Ctrl+K opens the search modal) */}
          <div className="hidden md:flex flex-1 min-w-0 max-w-[340px] xl:max-w-[400px] mx-3">
            <Link
              href="/search"
              className="w-full h-10 flex items-center justify-between gap-2.5 px-3 text-sm rounded-[3px] border border-bk-rule bg-bk-paper text-bk-ink-3 hover:border-bk-rule-strong transition-colors"
              aria-label="Open search page"
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Glyph name="search" size={18} className="shrink-0" />
                <span className="truncate">
                  {t("nav_search_placeholder", "Search temples, deities, districts...")}
                </span>
              </span>
              <kbd className="hidden sm:inline-flex items-center px-1.5 py-0.5 text-xs rounded-[3px] border border-bk-rule text-bk-ink-3">
                /
              </kbd>
            </Link>
          </div>

          {/* Desktop Navigation Links */}
          <div className="hidden lg:flex items-center gap-4 xl:gap-5">
            {navLinks.map((link) => {
              const isActive = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={isActive ? "page" : undefined}
                  className={`inline-flex items-center min-h-[44px] whitespace-nowrap text-[15px] border-b-2 transition-colors hover:text-bk-ink ${
                    isActive
                      ? "font-semibold text-bk-ink border-bk-verm"
                      : "font-normal text-bk-ink-2 border-transparent"
                  }`}
                >
                  <span>{t(link.labelKey)}</span>
                </Link>
              );
            })}
          </div>

          {/* Actions: mobile search, language toggle, saved, mobile menu */}
          <div className="flex shrink-0 items-center gap-2">
            {/* Mobile Search Button */}
            <Link
              href="/search"
              className={`inline-flex md:hidden ${controlClass} min-w-[44px] px-0`}
              aria-label="Search"
            >
              <Glyph name="search" size={18} />
            </Link>

            {/* Language Toggle (EN / తెలుగు) */}
            <button
              type="button"
              onClick={toggleLanguage}
              className={`hidden sm:inline-flex ${controlClass}`}
              title="Toggle Language / భాష మార్చుకోండి"
              aria-label="Toggle language between English and Telugu"
            >
              <span className={language === "en" ? "font-semibold text-bk-ink" : ""}>EN</span>
              <span aria-hidden="true" className="text-bk-rule-strong">/</span>
              <span className={language === "te" ? "font-semibold text-bk-ink" : ""}>తెలుగు</span>
            </button>

            {/* Saved Places Link */}
            <Link
              href="/saved"
              className={`inline-flex ${controlClass}`}
              aria-label={`Saved temples (${savedCount})`}
            >
              <Glyph name="save" size={18} />
              <span className="hidden sm:inline">{t("nav_saved", "Saved")}</span>
              {savedCount > 0 && (
                <span className="text-bk-ink-3 tabular-nums" aria-hidden="true">
                  ({savedCount})
                </span>
              )}
            </Link>

            {/* Mobile Menu Button */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className={`inline-flex lg:hidden ${controlClass}`}
              aria-expanded={mobileMenuOpen}
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <Glyph name="close" size={18} /> : <span>Menu</span>}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="lg:hidden absolute left-0 right-0 top-full bg-bk-sheet border-b border-bk-rule px-4 pt-2 pb-4 flex flex-col">
          {navLinks.map((link) => {
            const isActive = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                aria-current={isActive ? "page" : undefined}
                className={`inline-flex items-center min-h-[44px] text-[15px] border-l-2 pl-3 transition-colors hover:text-bk-ink ${
                  isActive
                    ? "font-semibold text-bk-ink border-bk-verm"
                    : "font-normal text-bk-ink-2 border-transparent"
                }`}
              >
                <span>{t(link.labelKey)}</span>
              </Link>
            );
          })}
          <button
            type="button"
            onClick={() => {
              toggleLanguage();
              setMobileMenuOpen(false);
            }}
            className="self-start mt-2 inline-flex items-center gap-2 whitespace-nowrap min-h-[44px] px-3 text-sm rounded-[3px] border border-bk-rule bg-bk-paper text-bk-ink-2"
            aria-label="Toggle language between English and Telugu"
          >
            <span className={language === "en" ? "font-semibold text-bk-ink" : ""}>EN</span>
            <span aria-hidden="true" className="text-bk-rule-strong">/</span>
            <span className={language === "te" ? "font-semibold text-bk-ink" : ""}>తెలుగు</span>
          </button>
        </div>
      )}
    </nav>
  );
}
