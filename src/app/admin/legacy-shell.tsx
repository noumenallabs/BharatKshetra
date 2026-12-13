"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AdminProvider, useAdmin } from "@/lib/admin/admin-context";
import { Card, Pill } from "./ui";
import {
  LayoutDashboard,
  Landmark,
  MapPin,
  Route,
  BookOpen,
  CheckSquare,
  History,
  Image as ImageIcon,
  ExternalLink,
  Shield,
  Menu,
  X,
  CheckCircle2,
  AlertCircle,
  Info,
  ChevronRight,
  Database,
} from "lucide-react";

function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { stats, toasts, removeToast } = useAdmin();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems = [
    { label: "Dashboard", href: "/admin", icon: LayoutDashboard, badge: null },
    {
      label: "Temples",
      href: "/admin/temples",
      icon: Landmark,
      badge: stats.totalTemples,
    },
    {
      label: "Districts",
      href: "/admin/districts",
      icon: MapPin,
      badge: stats.totalDistricts,
    },
    {
      label: "Routes & Circuits",
      href: "/admin/routes",
      icon: Route,
      badge: stats.totalRoutes,
    },
    {
      label: "Sources & Inscriptions",
      href: "/admin/sources",
      icon: BookOpen,
      badge: stats.totalSources,
    },
    {
      label: "Corrections Queue",
      href: "/admin/corrections",
      icon: CheckSquare,
      badge:
        stats.pendingCorrections > 0
          ? `${stats.pendingCorrections} pending`
          : null,
      alert: stats.pendingCorrections > 0,
    },
    {
      label: "Media Library",
      href: "/admin/media",
      icon: ImageIcon,
      badge: stats.totalMedia,
    },
    { label: "Ingest", href: "/admin/ingest", icon: Database, badge: null },
    { label: "Audit Logs", href: "/admin/audit", icon: History, badge: null },
  ];

  const pathSegments = pathname.split("/").filter(Boolean);
  const breadcrumbNameMap: Record<string, string> = {
    admin: "Admin",
    temples: "Temples",
    new: "New Record",
    districts: "Districts",
    routes: "Pilgrimage Circuits",
    sources: "Sources & Epigraphy",
    corrections: "Corrections Triage",
    media: "Media Asset Library",
    audit: "Audit Logs",
  };

  return (
    <div className="min-h-screen bg-[var(--color-jasmine-canvas)] text-[var(--color-black-stone)] flex flex-col [font-family:var(--font-sans)]">
      {/* Header */}
      <header className="min-h-16 py-2 bg-[var(--color-jasmine-raised)] border-b border-[var(--color-light-sandalwood)] flex items-center justify-between gap-4 px-6 sticky top-0 z-40">
        <div className="flex items-center gap-4">
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden bg-transparent border border-[var(--color-light-sandalwood)] rounded-sm p-1.5 flex items-center text-[var(--color-black-stone)] hover:bg-[var(--color-pale-sandalwood)] transition-colors"
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>

          <Link
            href="/admin"
            className="flex items-center gap-2.5 no-underline shrink-0"
          >
            <div className="w-[34px] h-[34px] bg-[var(--color-kumkum)] rounded-md flex items-center justify-center text-white font-bold text-[18px] shadow-[0_2px_8px_rgba(197,40,61,0.25)]">
              ద్వా
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-[18px] tracking-[0.02em] text-[var(--color-black-stone)] [font-family:var(--font-telugu)]">
                  Bharat Kshetra
                </span>
                <span className="bg-[rgba(197,40,61,0.1)] text-[var(--color-kumkum)] text-[10px] font-bold px-1.5 py-0.5 rounded uppercase tracking-widest">
                  Workbench
                </span>
              </div>
              <small className="block leading-tight text-[var(--color-soft-stone)] text-[11px] whitespace-nowrap">
                Andhra Pradesh Temple &amp; Epigraphy Registry
              </small>
            </div>
          </Link>
        </div>

        <div className="flex items-center gap-4">
          <div className="hidden lg:flex items-center gap-4 px-3.5 py-1.5 bg-[var(--color-pale-sandalwood)] rounded-full text-xs border border-[var(--color-light-sandalwood)]">
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-600 inline-block" />
              <span className="font-semibold">System Live</span>
            </div>
            <span className="text-[var(--color-sandalwood)]">|</span>
            <span suppressHydrationWarning>
              <strong>{stats.publishedTemples}</strong> / {stats.totalTemples}{" "}
              Published
            </span>
            <span className="text-[var(--color-sandalwood)]">|</span>
            <span suppressHydrationWarning>
              <strong>{stats.totalDistricts}</strong> Districts
            </span>
          </div>

          <Link
            href="/"
            target="_blank"
            className="flex items-center gap-1.5 px-3.5 py-1.5 bg-[var(--color-kumkum)] text-white rounded-md text-[13px] font-semibold no-underline shadow-[0_2px_6px_rgba(197,40,61,0.2)] hover:bg-[#b02335] transition-colors"
          >
            <span>View Public Atlas</span>
            <ExternalLink size={14} />
          </Link>
        </div>
      </header>

      {/* Main Layout Area */}
      <div className="flex flex-1 relative">
        {/* Sidebar Navigation */}
        <aside
          className={`w-[260px] bg-[var(--color-jasmine-raised)] border-r border-[var(--color-light-sandalwood)] shrink-0 flex flex-col justify-between ${
            mobileMenuOpen
              ? "fixed inset-y-0 left-0 z-50 shadow-2xl flex"
              : "hidden md:flex"
          }`}
        >
          <div className="py-4">
            <div className="px-4 pb-3 border-b border-[var(--color-pale-sandalwood)] mb-2">
              <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-[var(--color-aged-brass)]">
                Editorial Workspace
              </span>
            </div>

            <nav className="flex flex-col gap-0.5 px-2">
              {navItems.map((item) => {
                const isActive =
                  pathname === item.href ||
                  (item.href !== "/admin" && pathname.startsWith(item.href));
                const Icon = item.icon;

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex items-center justify-between px-3.5 py-2.5 rounded-md text-[13.5px] no-underline transition-all border-l-[3px] ${
                      isActive
                        ? "font-semibold text-[var(--color-kumkum)] bg-[rgba(197,40,61,0.08)] border-l-[var(--color-kumkum)]"
                        : "font-medium text-[var(--color-black-stone)] bg-transparent border-l-transparent hover:bg-[var(--color-pale-sandalwood)]"
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon
                        size={18}
                        className={
                          isActive
                            ? "text-[var(--color-kumkum)]"
                            : "text-[var(--color-soft-stone)]"
                        }
                      />
                      <span>{item.label}</span>
                    </span>

                    {item.badge !== null && item.badge !== undefined && (
                      <Pill
                        variant={item.alert ? "alert" : "default"}
                        size="sm"
                      >
                        {item.badge}
                      </Pill>
                    )}
                  </Link>
                );
              })}
            </nav>
          </div>

          {/* Sidebar Footer User Profile */}
          <div className="p-4 border-t border-[var(--color-light-sandalwood)] bg-[var(--color-pale-sandalwood)]">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full bg-[var(--color-aged-brass)] text-white flex items-center justify-center font-bold text-[13px]">
                EA
              </div>
              <div className="flex-1 min-w-0">
                <strong className="block text-[13px] truncate">
                  Editorial Admin
                </strong>
                <span className="text-[11px] text-[var(--color-soft-stone)]">
                  Heritage Lead Curator
                </span>
              </div>
              <Shield
                size={16}
                className="text-[var(--color-aged-brass)] shrink-0"
              />
            </div>
          </div>
        </aside>

        {/* Content Area with Breadcrumbs */}
        <main className="flex-1 px-6 sm:px-8 py-6 pb-12 overflow-y-auto min-w-0">
          {/* Breadcrumbs Row */}
          <div className="flex items-center gap-2 text-xs text-[var(--color-soft-stone)] mb-5 flex-wrap">
            <Link
              href="/admin"
              className="text-inherit no-underline hover:text-[var(--color-kumkum)] hover:underline"
            >
              Admin
            </Link>
            {pathSegments.slice(1).map((seg, idx) => {
              const href = "/" + pathSegments.slice(0, idx + 2).join("/");
              const isLast = idx === pathSegments.slice(1).length - 1;
              const name = breadcrumbNameMap[seg] || seg;

              return (
                <React.Fragment key={href}>
                  <ChevronRight
                    size={14}
                    className="text-[var(--color-sandalwood)] shrink-0"
                  />
                  {isLast ? (
                    <span className="text-[var(--color-kumkum)] font-semibold">
                      {name}
                    </span>
                  ) : (
                    <Link
                      href={href}
                      className="text-inherit no-underline hover:text-[var(--color-kumkum)] hover:underline"
                    >
                      {name}
                    </Link>
                  )}
                </React.Fragment>
              );
            })}
          </div>

          {children}
        </main>
      </div>

      {/* Global Action Toasts Notification Container */}
      <div className="fixed bottom-6 right-6 z-[9999] flex flex-col gap-2.5 max-w-[380px] w-[calc(100vw-32px)] sm:w-auto">
        {toasts.map((toast) => {
          const accent: "kumkum" | "agedBrass" | "sandalwood" =
            toast.type === "success"
              ? "sandalwood"
              : toast.type === "error"
                ? "kumkum"
                : "agedBrass";
          // Map success to green left border via override class — use Card then tweak via className
          const isSuccess = toast.type === "success";
          return (
            <Card
              key={toast.id}
              padding="sm"
              borderColor="lightSandalwood"
              leftAccent={
                isSuccess
                  ? "sandalwood"
                  : accent === "kumkum"
                    ? "kumkum"
                    : "agedBrass"
              }
              className={`flex items-start gap-3 px-4 py-3 shadow-[0_8px_24px_rgba(51,40,32,0.15)] rounded-lg animate-[slideIn_0.2s_ease-out] ${
                isSuccess ? "!border-l-emerald-600" : ""
              }`}
            >
              {toast.type === "success" ? (
                <CheckCircle2
                  size={18}
                  className="text-emerald-600 mt-0.5 shrink-0"
                />
              ) : toast.type === "error" ? (
                <AlertCircle
                  size={18}
                  className="text-[var(--color-kumkum)] mt-0.5 shrink-0"
                />
              ) : (
                <Info
                  size={18}
                  className="text-[var(--color-aged-brass)] mt-0.5 shrink-0"
                />
              )}

              <div className="flex-1 text-[13px] leading-[1.4]">
                {toast.message}
              </div>

              <button
                onClick={() => removeToast(toast.id)}
                className="bg-transparent border-0 text-[var(--color-soft-stone)] p-0 hover:text-[var(--color-black-stone)] transition-colors"
                aria-label="Dismiss toast"
              >
                <X size={14} />
              </button>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AdminProvider>
      <AdminShell>{children}</AdminShell>
    </AdminProvider>
  );
}
