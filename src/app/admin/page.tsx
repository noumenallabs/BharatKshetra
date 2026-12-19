"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import { useAdmin } from "@/lib/admin/admin-context";
import { InlineFeedbackBanner } from "@/components/feedback/InlineFeedbackBanner";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  CheckSquare,
  Clock,
  Database,
  Globe,
  Landmark,
  Plus,
  ShieldCheck,
} from "lucide-react";

export default function AdminDashboardPage() {
  const {
    stats,
    auditLogs,
    temples,
    allStates,
    templesError,
    templesLoading,
    refreshTemples,
  } = useAdmin();

  const primaryMetrics = [
    {
      label: "Total Temples",
      value: stats.totalTemples.toLocaleString("en-IN"),
      subtext: `${stats.publishedTemples.toLocaleString("en-IN")} published • ${stats.draftTemples.toLocaleString("en-IN")} loaded drafts`,
      icon: Landmark,
      iconClass: "text-accent",
      href: "/admin/temples",
    },
    {
      label: "Published Records",
      value: stats.publishedTemples.toLocaleString("en-IN"),
      subtext: "Live on the Bharat Kshetra Public Atlas",
      icon: CheckCircle2,
      iconClass: "text-status-verified",
      href: "/admin/temples?status=published",
    },
    {
      label: "In Editorial Review",
      value: stats.reviewTemples.toLocaleString("en-IN"),
      subtext: "Awaiting citation and fact-check sign-off",
      icon: ShieldCheck,
      iconClass: "text-accent-brass",
      href: "/admin/temples?status=review",
    },
    {
      label: "Pending Corrections",
      value: stats.pendingCorrections.toLocaleString("en-IN"),
      subtext:
        stats.pendingCorrections > 0
          ? "Requires editorial triage"
          : "Queue clear",
      icon: CheckSquare,
      iconClass:
        stats.pendingCorrections > 0 ? "text-accent" : "text-status-verified",
      alert: stats.pendingCorrections > 0,
      href: "/admin/corrections",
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

  // Pan-India state coverage summary derived from loaded catalog and states list
  const stateCoverage = useMemo(() => {
    const counts = new Map<string, { total: number; published: number }>();
    for (const t of temples) {
      const key = t.stateSlug || "unassigned";
      const cur = counts.get(key) || { total: 0, published: 0 };
      cur.total += 1;
      if (t.status === "published") cur.published += 1;
      counts.set(key, cur);
    }

    const nameBySlug = new Map(allStates.map((s) => [s.slug, s.name]));
    return Array.from(counts.entries())
      .map(([slug, c]) => ({
        slug,
        name: nameBySlug.get(slug) || slug.replace(/-/g, " "),
        total: c.total,
        published: c.published,
      }))
      .sort((a, b) => b.total - a.total)
      .slice(0, 6);
  }, [temples, allStates]);

  const publishedPercent =
    stats.totalTemples > 0
      ? Math.round((stats.publishedTemples / stats.totalTemples) * 100)
      : 0;
  const reviewPercent =
    stats.totalTemples > 0
      ? Math.round((stats.reviewTemples / stats.totalTemples) * 100)
      : 0;
  const draftPercent =
    stats.totalTemples > 0
      ? Math.round((stats.draftTemples / stats.totalTemples) * 100)
      : 0;

  return (
    <div className="max-w-[1200px] space-y-7">
      {/* Page Title & Quick Actions */}
      <div className="flex justify-between items-start flex-wrap gap-4">
        <div>
          <h1 className="m-0 mb-1.5 text-[30px] font-normal tracking-tight text-text-primary font-telugu">
            Editorial Command Center
          </h1>
          <p className="m-0 text-sm text-text-muted">
            Review temple records, verify epigraphical citations, triage
            community corrections, and monitor catalog ingest across India.
          </p>
        </div>

        {/* Persisted Quick Action Buttons */}
        <div className="flex gap-2.5 flex-wrap">
          <Link
            href="/admin/temples?action=new"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-sm bg-accent hover:bg-accent-strong text-surface text-[13px] font-semibold no-underline shadow-sm transition-colors"
          >
            <Plus size={16} />
            <span>New Temple Record</span>
          </Link>

          <Link
            href="/admin/corrections"
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-sm bg-surface text-text-primary border border-border text-[13px] font-semibold no-underline hover:bg-surface-alt transition-colors"
          >
            <CheckSquare size={15} className="text-accent" />
            <span>Corrections Queue</span>
          </Link>

          <Link
            href="/admin/ingest"
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-sm bg-surface text-text-primary border border-border text-[13px] font-semibold no-underline hover:bg-surface-alt transition-colors"
          >
            <Database size={15} className="text-accent-brass" />
            <span>Catalog Ingest</span>
          </Link>
        </div>
      </div>

      {/* Inline Server Load Error Banner */}
      {templesError && (
        <InlineFeedbackBanner
          variant="error"
          message={`Unable to load live catalog metrics: ${templesError}`}
          actionLabel={templesLoading ? "Retrying…" : "Retry"}
          onAction={() => refreshTemples("all", "")}
        />
      )}

      {/* Critical Alert Banner if Pending Corrections */}
      {stats.pendingCorrections > 0 && (
        <div className="p-4 rounded-md bg-accent-soft border border-accent/30 flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-3">
            <AlertTriangle size={20} className="text-accent shrink-0" />
            <div>
              <strong className="text-accent text-sm block">
                {stats.pendingCorrections} Community Suggestions Awaiting
                Moderation
              </strong>
              <span className="text-xs text-text-muted">
                Visitors submitted corrections for temple epigraphy, sthala
                purana, and logistics.
              </span>
            </div>
          </div>
          <Link
            href="/admin/corrections"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm bg-accent hover:bg-accent-strong text-surface text-xs font-semibold no-underline transition-colors"
          >
            <span>Open Moderation Queue</span>
            <ArrowRight size={14} />
          </Link>
        </div>
      )}

      {/* Live Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {primaryMetrics.map((metric) => {
          const Icon = metric.icon;
          return (
            <Link
              key={metric.label}
              href={metric.href}
              className="block p-5 rounded-md bg-surface border border-border no-underline text-inherit shadow-2xs hover:border-border-strong transition-colors"
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-[13px] font-semibold text-text-muted">
                  {metric.label}
                </span>
                <div className="w-8 h-8 rounded-sm bg-accent-soft flex items-center justify-center">
                  <Icon size={17} className={metric.iconClass} />
                </div>
              </div>

              <div
                className={`text-[28px] font-bold leading-none mb-1.5 ${
                  metric.alert ? "text-accent" : "text-text-primary"
                }`}
              >
                {metric.value}
              </div>
              <small className="text-xs text-text-muted">
                {metric.subtext}
              </small>
            </Link>
          );
        })}
      </div>

      {/* Two Column Layout: Publishing Workflow & Pan-India State Coverage */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Editorial Workflow Queues */}
        <section className="rounded-md bg-surface border border-border p-5">
          <div className="flex justify-between items-center mb-4">
            <h2 className="m-0 text-base font-bold flex items-center gap-2 text-text-primary">
              <ShieldCheck size={18} className="text-accent-brass" />
              <span>Editorial Status Breakdown</span>
            </h2>
            <Link
              href="/admin/temples"
              className="text-xs font-semibold text-accent no-underline hover:underline"
            >
              View Catalog →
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
                <strong className="text-status-verified">
                  {publishedPercent}%
                </strong>{" "}
                Published
              </span>
              <span>
                <strong className="text-accent-brass">{reviewPercent}%</strong>{" "}
                In Review
              </span>
              <span>
                <strong className="text-text-secondary">{draftPercent}%</strong>{" "}
                Draft
              </span>
            </div>
          </div>

          {/* Queue Items */}
          <div className="flex flex-col gap-2">
            {workflowQueues.map((q) => (
              <Link
                key={q.label}
                href={q.href}
                className="flex items-center justify-between px-3.5 py-2.5 rounded-sm bg-surface-alt border border-border no-underline text-inherit hover:border-border-strong transition-colors"
              >
                <div>
                  <strong className="text-[13px] block text-text-primary">
                    {q.label}
                  </strong>
                  <span className="text-[11px] text-text-muted">{q.desc}</span>
                </div>
                <span
                  className={`text-sm font-bold px-2.5 py-0.5 rounded-full bg-surface border border-border ${q.badgeClass}`}
                >
                  {q.count.toLocaleString("en-IN")}
                </span>
              </Link>
            ))}
          </div>
        </section>

        {/* Pan-India State Coverage Snapshot */}
        <section className="rounded-md bg-surface border border-border p-5">
          <div className="flex justify-between items-center mb-4">
            <h2 className="m-0 text-base font-bold flex items-center gap-2 text-text-primary">
              <Globe size={18} className="text-accent" />
              <span>Pan-India Catalog Coverage</span>
            </h2>
            <span className="text-xs font-semibold text-text-muted">
              {allStates.length > 0
                ? `${allStates.length} States & UTs`
                : "National Registry"}
            </span>
          </div>

          {stateCoverage.length === 0 ? (
            <div className="p-6 text-center rounded-sm bg-surface-alt border border-border text-[13px] text-text-muted">
              {templesLoading
                ? "Loading regional catalog breakdown…"
                : "No state coverage data loaded yet."}
            </div>
          ) : (
            <div className="flex flex-col gap-2.5">
              {stateCoverage.map((st) => (
                <Link
                  key={st.slug}
                  href="/admin/temples"
                  className="flex items-center justify-between px-3.5 py-2.5 rounded-sm bg-surface-alt border border-border border-l-4 border-l-accent no-underline text-inherit hover:border-border-strong transition-colors"
                >
                  <div>
                    <strong className="text-[13px] capitalize text-text-primary">
                      {st.name}
                    </strong>
                    <div className="text-[11px] text-text-muted">
                      {st.published} published in current review page
                    </div>
                  </div>
                  <span className="text-xs font-bold text-text-primary px-2.5 py-1 rounded-full bg-surface border border-border">
                    {st.total} loaded
                  </span>
                </Link>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Recent Activity / Audit Stream */}
      <section className="rounded-md bg-surface border border-border p-5">
        <div className="flex justify-between items-center mb-4">
          <h2 className="m-0 text-base font-bold flex items-center gap-2 text-text-primary">
            <Clock size={18} className="text-accent-brass" />
            <span>Recent Editorial Activity</span>
          </h2>
          <Link
            href="/admin/audit"
            className="text-xs font-semibold text-accent no-underline hover:underline"
          >
            Full Audit Logs →
          </Link>
        </div>

        {auditLogs.length === 0 ? (
          <div className="p-6 text-center text-[13px] text-text-muted">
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
                  className="flex items-center justify-between px-3.5 py-2.5 rounded-sm bg-surface-alt border border-border text-[13px] flex-wrap gap-2"
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`text-[10px] font-bold px-1.5 py-0.5 rounded-sm text-surface uppercase ${
                        actionBgClasses[log.action] ?? "bg-text-muted"
                      }`}
                    >
                      {log.action}
                    </span>
                    <strong className="text-text-primary">
                      {log.entityName}
                    </strong>
                    <span className="text-xs text-text-muted">
                      — {log.summary}
                    </span>
                  </div>

                  <div className="flex items-center gap-3 text-[11px] text-text-muted">
                    <span>{log.actor.name}</span>
                    <span>•</span>
                    <span suppressHydrationWarning>
                      {new Date(log.timestamp).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
