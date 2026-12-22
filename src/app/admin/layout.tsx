"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { TeluguText } from "@/components/ui/telugu-text";
import { usePathname } from "next/navigation";
import { AdminProvider, useAdmin } from "@/lib/admin/admin-context";
import { Card, Pill } from "./ui";
import {
  LayoutDashboard,
  Landmark,
  CheckSquare,
  History,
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
  const menuToggleRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!mobileMenuOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMobileMenuOpen(false);
        menuToggleRef.current?.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [mobileMenuOpen]);

  const navItems = [
    { label: "Dashboard", href: "/admin", icon: LayoutDashboard, badge: null },
    {
      label: "Temples",
      href: "/admin/temples",
      icon: Landmark,
      badge: stats.totalTemples > 0 ? stats.totalTemples : null,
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
    { label: "Ingest", href: "/admin/ingest", icon: Database, badge: null },
    { label: "Audit Logs", href: "/admin/audit", icon: History, badge: null },
  ];

  const pathSegments = pathname.split("/").filter(Boolean);
  const breadcrumbNameMap: Record<string, string> = {
    admin: "Admin",
    temples: "Temples",
    new: "New Record",
    corrections: "Corrections Queue",
    ingest: "Ingest",
    audit: "Audit Logs",
  };

  return (
    <div className="min-h-screen bg-canvas text-text-primary flex flex-col font-sans">
      {/* Header */}
      <header className="min-h-16 py-2 bg-surface border-b border-border flex items-center justify-between gap-4 px-6 sticky top-0 z-40">
        <div className="flex items-center gap-4">
          <button
            ref={menuToggleRef}
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden bg-transparent border border-border rounded-[4px] p-1.5 flex items-center text-text-primary hover:bg-surface-alt transition-colors"
            aria-label="Toggle navigation menu"
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>

          <Link
            href="/admin"
            className="flex items-center gap-2.5 no-underline shrink-0"
          >
            <TeluguText
              as="div"
              className="w-[34px] h-[34px] bg-accent rounded-[4px] flex items-center justify-center text-surface font-bold text-[18px]"
            >
              ద్వా
            </TeluguText>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-[18px] text-text-primary">
                  <TeluguText>ద్వార</TeluguText> Dvara
                </span>
                <span className="bg-accent-soft text-accent text-[10px] font-bold px-1.5 py-0.5 rounded-[4px] uppercase tracking-widest">
                  Workbench
                </span>
              </div>
              <small className="block leading-tight text-text-muted text-[11px] whitespace-nowrap">
                Bharat Kshetra Temple &amp; Epigraphy Registry
              </small>
            </div>
          </Link>
        </div>

        <div className="flex items-center gap-4">
          <div className="hidden lg:flex items-center gap-4 px-3.5 py-1.5 bg-surface-alt rounded-full text-xs border border-border">
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-status-verified inline-block" />
              <span className="font-semibold">System Live</span>
            </div>
            <span className="text-border-strong">|</span>
            <span suppressHydrationWarning>
              <strong>{stats.publishedTemples.toLocaleString("en-IN")}</strong>{" "}
              / {stats.totalTemples.toLocaleString("en-IN")} Published
            </span>
          </div>

          <Link
            href="/"
            target="_blank"
            className="flex items-center gap-1.5 px-3.5 py-1.5 bg-accent text-surface rounded-[4px] text-[13px] font-semibold no-underline hover:bg-accent-strong transition-colors"
          >
            <span>View Public Atlas</span>
            <ExternalLink size={14} />
          </Link>
        </div>
      </header>

      {/* Main Layout Area */}
      <div className="flex flex-1 relative">
        {/* Mobile Drawer Backdrop */}
        {mobileMenuOpen && (
          <div
            aria-hidden="true"
            onClick={() => setMobileMenuOpen(false)}
            className="fixed inset-0 z-[45] bg-text-primary/40 md:hidden"
          />
        )}

        {/* Sidebar Navigation */}
        <aside
          className={`w-[260px] bg-surface border-r border-border shrink-0 flex flex-col justify-between ${
            mobileMenuOpen
              ? "fixed inset-y-0 left-0 z-50 flex md:static md:inset-auto md:z-auto"
              : "hidden md:flex"
          }`}
        >
          <div className="py-4">
            <div className="px-4 pb-3 border-b border-border mb-2 flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-accent-brass">
                Editorial Workspace
              </span>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  menuToggleRef.current?.focus();
                }}
                className="md:hidden bg-transparent border border-border rounded-[4px] p-1 flex items-center justify-center text-text-primary hover:bg-surface-alt transition-colors"
                aria-label="Close navigation menu"
              >
                <X size={18} />
              </button>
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
                    className={`flex items-center justify-between px-3.5 py-2.5 rounded-[4px] text-[13.5px] no-underline transition-colors border-l-[3px] ${
                      isActive
                        ? "font-semibold text-accent bg-accent-soft border-l-accent"
                        : "font-medium text-text-primary bg-transparent border-l-transparent hover:bg-surface-alt"
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon
                        size={18}
                        className={isActive ? "text-accent" : "text-text-muted"}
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
          <div className="p-4 border-t border-border bg-surface-alt">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full bg-accent-brass text-surface flex items-center justify-center font-bold text-[13px]">
                EA
              </div>
              <div className="flex-1 min-w-0">
                <strong className="block text-[13px] truncate">
                  Editorial Admin
                </strong>
                <span className="text-[11px] text-text-muted">
                  Heritage Lead Curator
                </span>
              </div>
              <Shield size={16} className="text-accent-brass shrink-0" />
            </div>
          </div>
        </aside>

        {/* Content Area with Breadcrumbs */}
        <main
          id="main"
          tabIndex={-1}
          className="outline-none flex-1 px-6 sm:px-8 py-6 pb-12 overflow-y-auto min-w-0"
        >
          {/* Breadcrumbs Row */}
          <div className="flex items-center gap-2 text-xs text-text-muted mb-5 flex-wrap">
            <Link
              href="/admin"
              className="text-inherit no-underline hover:text-accent hover:underline"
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
                    className="text-border-strong shrink-0"
                  />
                  {isLast ? (
                    <span className="text-accent font-semibold">{name}</span>
                  ) : (
                    <Link
                      href={href}
                      className="text-inherit no-underline hover:text-accent hover:underline"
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
      <div
        role="status"
        aria-live="polite"
        aria-atomic="false"
        className="fixed bottom-6 right-6 z-[9999] flex flex-col gap-2.5 max-w-[380px] w-[calc(100vw-32px)] sm:w-auto"
      >
        {toasts.map((toast) => {
          const accent: "kumkum" | "agedBrass" | "sandalwood" =
            toast.type === "success"
              ? "sandalwood"
              : toast.type === "error"
                ? "kumkum"
                : "agedBrass";
          const isSuccess = toast.type === "success";
          const isError = toast.type === "error";
          return (
            <Card
              key={toast.id}
              role={isError ? "alert" : undefined}
              padding="sm"
              borderColor="lightSandalwood"
              leftAccent={
                isSuccess
                  ? "sandalwood"
                  : accent === "kumkum"
                    ? "kumkum"
                    : "agedBrass"
              }
              className={`flex items-start gap-3 px-4 py-3 rounded-[4px] ${
                isSuccess ? "!border-l-status-verified" : ""
              }`}
            >
              {toast.type === "success" ? (
                <CheckCircle2
                  size={18}
                  className="text-status-verified mt-0.5 shrink-0"
                />
              ) : toast.type === "error" ? (
                <AlertCircle
                  size={18}
                  className="text-accent mt-0.5 shrink-0"
                />
              ) : (
                <Info size={18} className="text-accent-brass mt-0.5 shrink-0" />
              )}

              <div className="flex-1 text-[13px] leading-[1.4]">
                {toast.message}
              </div>

              <button
                type="button"
                onClick={() => removeToast(toast.id)}
                className="bg-transparent border-0 text-text-muted p-0 hover:text-text-primary transition-colors"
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
