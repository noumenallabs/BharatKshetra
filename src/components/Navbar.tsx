"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLanguage } from "@/context/LanguageContext";
import { useSavedPlaces } from "@/context/SavedPlacesContext";
import {
  Search,
  Bookmark,
  Landmark,
  Compass,
  Map as MapIcon,
  BookOpen,
  HelpCircle,
  FileCheck,
  ShieldCheck,
  Menu,
  X,
  Languages,
} from "lucide-react";

export function Navbar() {
  const pathname = usePathname();
  const { language, toggleLanguage, t } = useLanguage();
  const { savedTempleIds } = useSavedPlaces();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navLinks = [
    { href: "/", labelKey: "nav_atlas", icon: MapIcon },
    { href: "/andhra-pradesh", labelKey: "nav_districts", icon: Compass },
    { href: "/circuits", labelKey: "nav_circuits", icon: Landmark },
    { href: "/about", labelKey: "nav_about", icon: BookOpen },
    { href: "/methodology", labelKey: "nav_methodology", icon: FileCheck },
    { href: "/corrections", labelKey: "nav_corrections", icon: HelpCircle },
    { href: "/admin", labelKey: "nav_admin", icon: ShieldCheck },
  ];

  return (
    <nav
      className="sticky top-0 z-40 w-full border-b backdrop-blur-md transition-colors"
      style={{
        backgroundColor: "rgba(255, 250, 243, 0.94)",
        borderColor: "var(--color-light-sandalwood)",
      }}
      aria-label="Main Navigation"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 md:h-18">
          {/* Logo Brand */}
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="flex items-center gap-2.5 group focus-visible:ring-2 focus-visible:ring-red-600 rounded-sm"
              aria-label="Bharat Kshetra Home"
            >
              <div
                className="w-9 h-9 rounded-sm flex items-center justify-center border shadow-xs transition-transform group-hover:scale-105"
                style={{
                  backgroundColor: "var(--color-pale-sandalwood)",
                  borderColor: "var(--color-sandalwood)",
                  borderLeft: "3px solid var(--color-kumkum)",
                }}
              >
                <Landmark size={20} style={{ color: "var(--color-kumkum)" }} />
              </div>
              <div className="flex flex-col">
                <span
                  className="text-xl font-bold tracking-tight leading-none"
                  style={{
                    color: "var(--color-black-stone)",
                    fontFamily: language === "te" ? "var(--font-telugu)" : "var(--font-sans)",
                  }}
                >
                  {language === "te" ? "భారత క్షేత్ర" : "Bharat Kshetra"}
                </span>
                <span
                  className="text-[11px] font-medium tracking-wide uppercase mt-0.5"
                  style={{ color: "var(--color-soft-stone)" }}
                >
                  {language === "te" ? "పవిత్ర భౌగోళిక జీవన పటం" : "Living Temple Atlas"}
                </span>
              </div>
            </Link>
          </div>

          {/* Desktop Search Trigger */}
          <div className="hidden md:flex flex-1 max-w-md mx-6">
            <Link
              href="/search"
              className="w-full flex items-center justify-between px-3.5 py-2 text-sm rounded-md border transition-all shadow-2xs hover:border-[var(--color-sandalwood)]"
              style={{
                backgroundColor: "var(--color-jasmine-canvas)",
                borderColor: "var(--color-light-sandalwood)",
                color: "var(--color-soft-stone)",
              }}
              aria-label="Open search page"
            >
              <span className="flex items-center gap-2.5 truncate">
                <Search size={16} style={{ color: "var(--color-aged-brass)" }} />
                <span className="text-xs sm:text-sm truncate">
                  {t("nav_search_placeholder", "Search temples, deities, districts...")}
                </span>
              </span>
              <kbd
                className="hidden sm:inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[10px] font-mono rounded border uppercase"
                style={{
                  backgroundColor: "var(--color-jasmine-raised)",
                  borderColor: "var(--color-light-sandalwood)",
                  color: "var(--color-black-stone)",
                }}
              >
                /
              </kbd>
            </Link>
          </div>

          {/* Desktop Navigation Links */}
          <div className="hidden lg:flex items-center gap-1 xl:gap-2">
            {navLinks.slice(0, 6).map((link) => {
              const isActive = pathname === link.href;
              const Icon = link.icon;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 text-xs xl:text-sm font-medium rounded-sm transition-colors ${
                    isActive
                      ? "font-semibold shadow-2xs"
                      : "hover:bg-[var(--color-pale-sandalwood)]"
                  }`}
                  style={{
                    color: isActive ? "var(--color-kumkum)" : "var(--color-black-stone)",
                    backgroundColor: isActive ? "var(--color-pale-sandalwood)" : "transparent",
                  }}
                >
                  <Icon size={15} style={{ color: isActive ? "var(--color-kumkum)" : "var(--color-aged-brass)" }} />
                  <span>{t(link.labelKey)}</span>
                </Link>
              );
            })}
          </div>

          {/* Action Buttons: Language Toggle, Saved Drawer, Admin, Mobile Toggle */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Mobile Search Button */}
            <Link
              href="/search"
              className="md:hidden p-2 rounded-sm border hover:bg-[var(--color-pale-sandalwood)] transition-colors"
              style={{
                borderColor: "var(--color-light-sandalwood)",
                color: "var(--color-black-stone)",
              }}
              aria-label="Search"
            >
              <Search size={18} />
            </Link>

            {/* Language Toggle (EN / తె) */}
            <button
              type="button"
              onClick={toggleLanguage}
              className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-sm border transition-all hover:scale-102 active:scale-98"
              style={{
                backgroundColor: "var(--color-jasmine-canvas)",
                borderColor: "var(--color-sandalwood)",
                color: "var(--color-black-stone)",
              }}
              title="Toggle Language / భాష మార్చుకోండి"
              aria-label="Toggle language between English and Telugu"
            >
              <Languages size={14} style={{ color: "var(--color-kumkum)" }} />
              <span className={language === "en" ? "font-bold text-[var(--color-kumkum)]" : "text-[var(--color-soft-stone)]"}>
                EN
              </span>
              <span style={{ color: "var(--color-light-sandalwood)" }}>/</span>
              <span className={language === "te" ? "font-bold text-[var(--color-kumkum)]" : "text-[var(--color-soft-stone)]"}>
                తెలుగు
              </span>
            </button>

            {/* Saved Places Link */}
            <Link
              href="/saved"
              className="relative flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-sm border transition-all hover:shadow-xs active:scale-98"
              style={{
                backgroundColor: savedTempleIds.length > 0 ? "var(--color-pale-sandalwood)" : "var(--color-jasmine-canvas)",
                borderColor: savedTempleIds.length > 0 ? "var(--color-aged-brass)" : "var(--color-light-sandalwood)",
                color: "var(--color-black-stone)",
              }}
              aria-label={`Saved temples (${savedTempleIds.length})`}
            >
              <Bookmark
                size={15}
                style={{
                  color: savedTempleIds.length > 0 ? "var(--color-kumkum)" : "var(--color-soft-stone)",
                  fill: savedTempleIds.length > 0 ? "var(--color-kumkum)" : "none",
                }}
              />
              <span className="hidden sm:inline">{t("nav_saved", "Saved")}</span>
              {savedTempleIds.length > 0 && (
                <span
                  className="w-4.5 h-4.5 text-[10px] font-bold rounded-full flex items-center justify-center text-white"
                  style={{ backgroundColor: "var(--color-kumkum)" }}
                >
                  {savedTempleIds.length}
                </span>
              )}
            </Link>

            {/* Admin link badge */}
            <Link
              href="/admin"
              className="hidden xl:inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded-sm border border-dashed transition-colors hover:border-[var(--color-aged-brass)]"
              style={{
                borderColor: "var(--color-sandalwood)",
                color: "var(--color-soft-stone)",
              }}
            >
              <ShieldCheck size={13} style={{ color: "var(--color-aged-brass)" }} />
              <span>Admin</span>
            </Link>

            {/* Mobile Hamburger Menu Button */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-2 rounded-sm border transition-colors hover:bg-[var(--color-pale-sandalwood)]"
              style={{
                borderColor: "var(--color-light-sandalwood)",
                color: "var(--color-black-stone)",
              }}
              aria-expanded={mobileMenuOpen}
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div
          className="lg:hidden border-t px-4 pt-3 pb-6 space-y-2 shadow-lg animate-in slide-in-from-top-2 duration-200"
          style={{
            backgroundColor: "var(--color-jasmine-raised)",
            borderColor: "var(--color-light-sandalwood)",
          }}
        >
          {navLinks.map((link) => {
            const isActive = pathname === link.href;
            const Icon = link.icon;
            return (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-sm text-sm font-medium transition-colors ${
                  isActive
                    ? "font-semibold"
                    : "hover:bg-[var(--color-pale-sandalwood)]"
                }`}
                style={{
                  color: isActive ? "var(--color-kumkum)" : "var(--color-black-stone)",
                  backgroundColor: isActive ? "var(--color-pale-sandalwood)" : "transparent",
                }}
              >
                <Icon size={18} style={{ color: isActive ? "var(--color-kumkum)" : "var(--color-aged-brass)" }} />
                <span>{t(link.labelKey)}</span>
              </Link>
            );
          })}
        </div>
      )}
    </nav>
  );
}
