"use client";

import React from "react";
import Link from "next/link";
import { useAdmin } from "@/lib/admin/admin-context";
import {
  Landmark,
  MapPin,
  Route,
  BookOpen,
  CheckSquare,
  Image as ImageIcon,
  Plus,
  AlertTriangle,
  ArrowRight,
  TrendingUp,
  Clock,
  CheckCircle2,
  FileEdit,
  ShieldCheck,
  Sparkles,
  ExternalLink,
} from "lucide-react";

export default function AdminDashboardPage() {
  const { stats, auditLogs, corrections, temples, districts, routes } = useAdmin();

  const primaryMetrics = [
    {
      label: "Total Temples",
      value: stats.totalTemples,
      subtext: `${stats.publishedTemples} published • ${stats.draftTemples} drafts`,
      icon: Landmark,
      iconClass: "text-accent",
      href: "/admin/temples",
    },
    {
      label: "AP Districts",
      value: stats.totalDistricts,
      subtext: "26 administrative districts",
      icon: MapPin,
      iconClass: "text-accent-brass",
      href: "/admin/districts",
    },
    {
      label: "Curated Circuits",
      value: stats.totalRoutes,
      subtext: "Pancharama & heritage trails",
      icon: Route,
      iconClass: "text-map-water",
      href: "/admin/routes",
    },
    {
      label: "Epigraphic Sources",
      value: stats.totalSources,
      subtext: "Primary citations & gazetteers",
      icon: BookOpen,
      iconClass: "text-status-verified",
      href: "/admin/sources",
    },
    {
      label: "Pending Corrections",
      value: stats.pendingCorrections,
      subtext: stats.pendingCorrections > 0 ? "Requires editorial triage" : "Queue clear",
      icon: CheckSquare,
      iconClass: stats.pendingCorrections > 0 ? "text-accent" : "text-status-verified",
      alert: stats.pendingCorrections > 0,
      href: "/admin/corrections",
    },
    {
      label: "Media Assets",
      value: stats.totalMedia,
      subtext: "Photographs & floor plans",
      icon: ImageIcon,
      iconClass: "text-ev-scholarship",
      href: "/admin/media",
    },
  ];

  const workflowQueues = [
    {
      label: "Published Records",
      count: stats.publishedTemples,
      desc: "Live on Public Atlas",
      href: "/admin/temples?status=published",
      badgeClass: "text-status-verified",
    },
    {
      label: "In Editorial Review",
      count: stats.reviewTemples,
      desc: "Awaiting fact-check sign-off",
      href: "/admin/temples?status=review",
      badgeClass: "text-accent-brass",
    },
    {
      label: "Needs Sources",
      count: stats.needsSourcesTemples,
      desc: "Missing epigraphical citations",
      href: "/admin/temples?status=needs_sources",
      badgeClass: "text-status-unverified",
    },
    {
      label: "Drafts in Progress",
      count: stats.draftTemples,
      desc: "Unpublished working drafts",
      href: "/admin/temples?status=draft",
      badgeClass: "text-text-muted",
    },
  ];

  // Publishing completion calculation
  const publishedPercent = stats.totalTemples > 0 ? Math.round((stats.publishedTemples / stats.totalTemples) * 100) : 0;
  const reviewPercent = stats.totalTemples > 0 ? Math.round((stats.reviewTemples / stats.totalTemples) * 100) : 0;
  const draftPercent = stats.totalTemples > 0 ? Math.round((stats.draftTemples / stats.totalTemples) * 100) : 0;

  return (
    <div className="max-w-[1200px]">
      {/* Page Title & Welcome */}
      <div className="flex justify-between items-start mb-7 flex-wrap gap-4">
        <div>
          <h1 className="font-telugu text-[30px] font-semibold text-text-primary mb-1.5 tracking-tight">
            Editorial Command Center
          </h1>
          <p className="text-text-muted text-sm m-0">
            Curate temples, review inscriptions, manage pilgrimage circuits, and moderate community corrections.
          </p>
        </div>

        {/* Quick Action Buttons */}
        <div className="flex gap-2.5 flex-wrap">
          <Link
            href="/admin/temples?action=new"
            className="flex items-center gap-1.5 px-4 py-2 bg-accent hover:bg-accent-strong text-surface rounded-sm text-[13px] font-semibold no-underline shadow-sm transition-colors"
          >
            <Plus size={16} />
            <span>New Temple Record</span>
          </Link>

          <Link
            href="/admin/routes"
            className="flex items-center gap-1.5 px-3.5 py-2 bg-surface text-text-primary border border-border rounded-sm text-[13px] font-semibold no-underline hover:bg-surface-alt transition-colors"
          >
            <Route size={16} className="text-map-water" />
            <span>Create Circuit</span>
          </Link>

          <Link
            href="/admin/sources"
            className="flex items-center gap-1.5 px-3.5 py-2 bg-surface text-text-primary border border-border rounded-sm text-[13px] font-semibold no-underline hover:bg-surface-alt transition-colors"
          >
            <BookOpen size={16} className="text-status-verified" />
            <span>Add Source</span>
          </Link>
        </div>
      </div>

      {/* Critical Alert Banner if Pending Corrections */}
      {stats.pendingCorrections > 0 && (
        <div className="mb-6 px-4.5 py-3.5 bg-accent-soft border border-accent/30 rounded-md flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-3">
            <AlertTriangle size={20} className="text-accent" />
            <div>
              <strong className="text-accent text-sm">
                {stats.pendingCorrections} Community Suggestions Awaiting Moderation
              </strong>
              <div className="text-text-muted text-xs">
                Visitors submitted corrections for temple epigraphy, sthala purana, and logistics.
              </div>
            </div>
          </div>
          <Link
            href="/admin/corrections"
            className="flex items-center gap-1.5 px-3 py-1.5 bg-accent hover:bg-accent-strong text-surface rounded-sm text-xs font-semibold no-underline transition-colors"
          >
            <span>Open Moderation Queue</span>
            <ArrowRight size={14} />
          </Link>
        </div>
      )}

      {/* Live Metrics Grid */}
      <div className="grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-4 mb-8">
        {primaryMetrics.map((metric) => {
          const Icon = metric.icon;
          return (
            <Link
              key={metric.label}
              href={metric.href}
              className="block px-5 py-4.5 bg-surface border border-border rounded-md no-underline text-inherit transition-all shadow-2xs hover:border-border-strong"
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-[13px] font-semibold text-text-muted">{metric.label}</span>
                <div className="w-8 h-8 rounded-sm bg-accent-soft flex items-center justify-center">
                  <Icon size={18} className={metric.iconClass} />
                </div>
              </div>

              <div
                className={`text-[28px] font-bold leading-none mb-1.5 ${
                  metric.alert ? "text-accent" : "text-text-primary"
                }`}
              >
                {metric.value}
              </div>
              <small className="text-text-muted text-xs">{metric.subtext}</small>
            </Link>
          );
        })}
      </div>

      {/* Two Column Layout: Publishing Workflow & District Summary */}
      <div className="grid grid-cols-[repeat(auto-fit,minmax(320px,1fr))] gap-6 mb-8">
        {/* Editorial Workflow Queues */}
        <div className="bg-surface border border-border rounded-md p-5">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-base font-bold m-0 flex items-center gap-2 text-text-primary">
              <ShieldCheck size={18} className="text-accent-brass" />
              <span>Editorial Status Breakdown</span>
            </h2>
            <Link
              href="/admin/temples"
              className="text-xs text-accent font-semibold no-underline hover:underline"
            >
              View Table →
            </Link>
          </div>

          {/* Visual Progress Bar */}
          <div className="mb-4">
            <div className="h-2.5 rounded-full bg-surface-alt flex overflow-hidden mb-2">
              <div
                className="bg-status-verified transition-[width] duration-300"
                style={{ width: `${publishedPercent}%` }}
                title={`Published: ${publishedPercent}%`}
              />
              <div
                className="bg-accent-brass transition-[width] duration-300"
                style={{ width: `${reviewPercent}%` }}
                title={`In Review: ${reviewPercent}%`}
              />
              <div
                className="bg-border-strong transition-[width] duration-300"
                style={{ width: `${draftPercent}%` }}
                title={`Drafts: ${draftPercent}%`}
              />
            </div>

            <div className="flex justify-between text-[11px] text-text-muted">
              <span>
                <strong className="text-status-verified">{publishedPercent}%</strong> Published
              </span>
              <span>
                <strong className="text-accent-brass">{reviewPercent}%</strong> In Review
              </span>
              <span>
                <strong className="text-text-secondary">{draftPercent}%</strong> Draft
              </span>
            </div>
          </div>

          {/* Queue Items */}
          <div className="flex flex-col gap-2">
            {workflowQueues.map((q) => (
              <Link
                key={q.label}
                href={q.href}
                className="flex items-center justify-between px-3.5 py-2.5 bg-surface-alt rounded-sm no-underline text-inherit border border-border hover:border-border-strong transition-colors"
              >
                <div>
                  <strong className="text-[13px] block text-text-primary">{q.label}</strong>
                  <span className="text-[11px] text-text-muted">{q.desc}</span>
                </div>
                <span
                  className={`text-sm font-bold px-2.5 py-0.5 bg-surface rounded-full border border-border ${q.badgeClass}`}
                >
                  {q.count}
                </span>
              </Link>
            ))}
          </div>
        </div>

        {/* District Coverage Spotlight */}
        <div className="bg-surface border border-border rounded-md p-5">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-base font-bold m-0 flex items-center gap-2 text-text-primary">
              <MapPin size={18} className="text-accent" />
              <span>Regional Coverage Snapshot</span>
            </h2>
            <Link
              href="/admin/districts"
              className="text-xs text-accent font-semibold no-underline hover:underline"
            >
              All 26 Districts →
            </Link>
          </div>

          <div className="flex flex-col gap-2.5">
            {[
              {
                region: "Coastal Andhra",
                count: "12 Districts",
                temples: "Srikakulam, Kakinada, Konaseema, Guntur, Bapatla, Nellore...",
                borderClass: "border-l-accent",
              },
              {
                region: "Rayalaseema",
                count: "8 Districts",
                temples: "Tirupati, YSR Kadapa, Nandyal, Kurnool, Anantapur, Sathya Sai...",
                borderClass: "border-l-accent-brass",
              },
              {
                region: "Uttarandhra",
                count: "6 Districts",
                temples: "Visakhapatnam, Vizianagaram, Parvathipuram, Alluri Sitarama Raju...",
                borderClass: "border-l-map-water",
              },
            ].map((reg) => (
              <div
                key={reg.region}
                className={`px-3.5 py-3 bg-surface-alt rounded-sm border border-border border-l-4 ${reg.borderClass}`}
              >
                <div className="flex justify-between mb-1">
                  <strong className="text-[13px] text-text-primary">{reg.region}</strong>
                  <span className="text-xs font-semibold text-text-muted">{reg.count}</span>
                </div>
                <div className="text-[11px] text-text-muted">{reg.temples}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Activity / Audit Stream */}
      <div className="bg-surface border border-border rounded-md p-5">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-base font-bold m-0 flex items-center gap-2 text-text-primary">
            <Clock size={18} className="text-accent-brass" />
            <span>Recent Editorial Activity</span>
          </h2>
          <Link
            href="/admin/audit"
            className="text-xs text-accent font-semibold no-underline hover:underline"
          >
            Full Audit Logs →
          </Link>
        </div>

        {auditLogs.length === 0 ? (
          <div className="p-6 text-center text-text-muted text-[13px]">
            No recent activity recorded.
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {auditLogs.slice(0, 5).map((log) => {
              const actionBgClasses: Record<string, string> = {
                CREATE: "bg-status-verified",
                UPDATE: "bg-accent-brass",
                DELETE: "bg-accent",
                PUBLISH: "bg-status-verified",
                UNPUBLISH: "bg-text-muted",
                APPROVE_CORRECTION: "bg-map-water",
                REJECT_CORRECTION: "bg-accent",
                STATUS_CHANGE: "bg-ev-scholarship",
              };

              return (
                <div
                  key={log.id}
                  className="flex items-center justify-between px-3.5 py-2.5 bg-surface-alt rounded-sm border border-border text-[13px] flex-wrap gap-2"
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`text-[10px] font-bold px-1.5 py-0.5 rounded-sm text-surface uppercase ${
                        actionBgClasses[log.action] ?? "bg-text-muted"
                      }`}
                    >
                      {log.action}
                    </span>
                    <strong className="text-text-primary">{log.entityName}</strong>
                    <span className="text-text-muted text-xs">— {log.summary}</span>
                  </div>

                  <div className="flex items-center gap-3 text-text-muted text-[11px]">
                    <span>{log.actor.name}</span>
                    <span>•</span>
                    <span suppressHydrationWarning>
                      {new Date(log.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
