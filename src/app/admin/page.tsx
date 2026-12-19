"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import { useAdmin } from "@/lib/admin/admin-context";
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  CheckSquare,
  Clock,
  Database,
  Globe,
  Landmark,
  Plus,
  RefreshCw,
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
      color: "var(--color-kumkum)",
      href: "/admin/temples",
    },
    {
      label: "Published Records",
      value: stats.publishedTemples.toLocaleString("en-IN"),
      subtext: "Live on the Bharat Kshetra Public Atlas",
      icon: CheckCircle2,
      color: "#15803d",
      href: "/admin/temples?status=published",
    },
    {
      label: "In Editorial Review",
      value: stats.reviewTemples.toLocaleString("en-IN"),
      subtext: "Awaiting citation and fact-check sign-off",
      icon: ShieldCheck,
      color: "var(--color-aged-brass)",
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
      color: stats.pendingCorrections > 0 ? "var(--color-kumkum)" : "#15803d",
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
      badgeColor: "#15803d",
    },
    {
      label: "In Editorial Review",
      count: stats.reviewTemples,
      desc: "Awaiting fact-check sign-off",
      href: "/admin/temples?status=review",
      badgeColor: "var(--color-aged-brass)",
    },
    {
      label: "Needs Sources",
      count: stats.needsSourcesTemples,
      desc: "Missing epigraphical citations",
      href: "/admin/temples?status=needs_sources",
      badgeColor: "#b45309",
    },
    {
      label: "Drafts in Progress",
      count: stats.draftTemples,
      desc: "Unpublished working drafts",
      href: "/admin/temples?status=draft",
      badgeColor: "var(--color-soft-stone)",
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
          <h1 className="m-0 mb-1.5 text-[30px] font-semibold tracking-tight text-[var(--color-black-stone)] [font-family:var(--font-telugu),serif]">
            Editorial Command Center
          </h1>
          <p className="m-0 text-sm text-[var(--color-soft-stone)]">
            Review temple records, verify epigraphical citations, triage
            community corrections, and monitor catalog ingest across India.
          </p>
        </div>

        {/* Persisted Quick Action Buttons */}
        <div className="flex gap-2.5 flex-wrap">
          <Link
            href="/admin/temples?action=new"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-md bg-[var(--color-kumkum)] !text-white text-[13px] font-semibold no-underline shadow-[0_2px_6px_rgba(164,35,58,0.2)] hover:bg-[#7e1a2c] transition-colors"
          >
            <Plus size={16} />
            <span>New Temple Record</span>
          </Link>

          <Link
            href="/admin/corrections"
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-md bg-[var(--color-jasmine-raised)] text-[var(--color-black-stone)] border border-[var(--color-light-sandalwood)] text-[13px] font-semibold no-underline hover:bg-[var(--color-pale-sandalwood)] transition-colors"
          >
            <CheckSquare size={15} className="text-[var(--color-kumkum)]" />
            <span>Corrections Queue</span>
          </Link>

          <Link
            href="/admin/ingest"
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-md bg-[var(--color-jasmine-raised)] text-[var(--color-black-stone)] border border-[var(--color-light-sandalwood)] text-[13px] font-semibold no-underline hover:bg-[var(--color-pale-sandalwood)] transition-colors"
          >
            <Database size={15} className="text-[var(--color-aged-brass)]" />
            <span>Catalog Ingest</span>
          </Link>
        </div>
      </div>

      {/* Inline Server Load Error Banner */}
      {templesError && (
        <div
          role="alert"
          className="p-4 rounded-md bg-[rgba(164,35,58,0.08)] border border-[rgba(164,35,58,0.35)] flex items-center justify-between gap-4 flex-wrap"
        >
          <div className="flex items-start gap-2.5 min-w-0">
            <AlertCircle
              size={18}
              className="text-[var(--color-kumkum)] shrink-0 mt-0.5"
            />
            <div className="text-[13px] text-[#7e1a2c]">
              <strong className="font-bold">
                Unable to load live catalog metrics:
              </strong>{" "}
              {templesError}
            </div>
          </div>
          <button
            type="button"
            onClick={() => refreshTemples("all", "")}
            disabled={templesLoading}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm bg-[var(--color-kumkum)] text-white border-0 text-xs font-semibold cursor-pointer hover:bg-[#7e1a2c] disabled:opacity-50"
          >
            <RefreshCw size={13} />
            <span>Retry</span>
          </button>
        </div>
      )}

      {/* Critical Alert Banner if Pending Corrections */}
      {stats.pendingCorrections > 0 && (
        <div className="p-4 rounded-lg bg-[rgba(164,35,58,0.08)] border border-[rgba(164,35,58,0.3)] flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-3">
            <AlertTriangle
              size={20}
              className="text-[var(--color-kumkum)] shrink-0"
            />
            <div>
              <strong className="text-[var(--color-kumkum)] text-sm block">
                {stats.pendingCorrections} Community Suggestions Awaiting
                Moderation
              </strong>
              <span className="text-xs text-[var(--color-soft-stone)]">
                Visitors submitted corrections for temple epigraphy, sthala
                purana, and logistics.
              </span>
            </div>
          </div>
          <Link
            href="/admin/corrections"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[var(--color-kumkum)] !text-white text-xs font-semibold no-underline hover:bg-[#7e1a2c]"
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
              className="block p-5 rounded-lg bg-[var(--color-jasmine-raised)] border border-[var(--color-light-sandalwood)] no-underline text-inherit shadow-[0_1px_3px_rgba(51,40,32,0.05)] hover:border-[var(--color-sandalwood)] transition-colors"
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-[13px] font-semibold text-[var(--color-soft-stone)]">
                  {metric.label}
                </span>
                <div className="w-8 h-8 rounded-md bg-[rgba(164,35,58,0.06)] flex items-center justify-center">
                  <Icon size={17} style={{ color: metric.color }} />
                </div>
              </div>

              <div
                className="text-[28px] font-bold leading-none mb-1.5"
                style={{
                  color: metric.alert
                    ? "var(--color-kumkum)"
                    : "var(--color-black-stone)",
                }}
              >
                {metric.value}
              </div>
              <small className="text-xs text-[var(--color-soft-stone)]">
                {metric.subtext}
              </small>
            </Link>
          );
        })}
      </div>

      {/* Two Column Layout: Publishing Workflow & Pan-India State Coverage */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Editorial Workflow Queues */}
        <section className="rounded-lg bg-[var(--color-jasmine-raised)] border border-[var(--color-light-sandalwood)] p-5">
          <div className="flex justify-between items-center mb-4">
            <h2 className="m-0 text-base font-bold flex items-center gap-2 text-[var(--color-black-stone)]">
              <ShieldCheck
                size={18}
                className="text-[var(--color-aged-brass)]"
              />
              <span>Editorial Status Breakdown</span>
            </h2>
            <Link
              href="/admin/temples"
              className="text-xs font-semibold text-[var(--color-kumkum)] no-underline hover:underline"
            >
              View Catalog →
            </Link>
          </div>

          {/* Visual Progress Bar */}
          <div className="mb-4">
            <div className="h-2.5 rounded-full bg-[var(--color-pale-sandalwood)] flex overflow-hidden mb-2">
              <div
                style={{ width: `${publishedPercent}%`, background: "#15803d" }}
                title={`Published: ${publishedPercent}%`}
              />
              <div
                style={{
                  width: `${reviewPercent}%`,
                  background: "var(--color-aged-brass)",
                }}
                title={`In Review: ${reviewPercent}%`}
              />
              <div
                style={{
                  width: `${draftPercent}%`,
                  background: "var(--color-sandalwood)",
                }}
                title={`Drafts: ${draftPercent}%`}
              />
            </div>

            <div className="flex justify-between text-[11px] text-[var(--color-soft-stone)]">
              <span>
                <strong className="text-[#15803d]">{publishedPercent}%</strong>{" "}
                Published
              </span>
              <span>
                <strong className="text-[var(--color-aged-brass)]">
                  {reviewPercent}%
                </strong>{" "}
                In Review
              </span>
              <span>
                <strong className="text-[var(--color-dark-sandalwood)]">
                  {draftPercent}%
                </strong>{" "}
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
                className="flex items-center justify-between px-3.5 py-2.5 rounded-md bg-[var(--color-pale-sandalwood)] border border-[var(--color-light-sandalwood)] no-underline text-inherit hover:border-[var(--color-sandalwood)] transition-colors"
              >
                <div>
                  <strong className="text-[13px] block text-[var(--color-black-stone)]">
                    {q.label}
                  </strong>
                  <span className="text-[11px] text-[var(--color-soft-stone)]">
                    {q.desc}
                  </span>
                </div>
                <span
                  className="text-sm font-bold px-2.5 py-0.5 rounded-full bg-[var(--color-jasmine-raised)] border border-[var(--color-light-sandalwood)]"
                  style={{ color: q.badgeColor }}
                >
                  {q.count.toLocaleString("en-IN")}
                </span>
              </Link>
            ))}
          </div>
        </section>

        {/* Pan-India State Coverage Snapshot */}
        <section className="rounded-lg bg-[var(--color-jasmine-raised)] border border-[var(--color-light-sandalwood)] p-5">
          <div className="flex justify-between items-center mb-4">
            <h2 className="m-0 text-base font-bold flex items-center gap-2 text-[var(--color-black-stone)]">
              <Globe size={18} className="text-[var(--color-kumkum)]" />
              <span>Pan-India Catalog Coverage</span>
            </h2>
            <span className="text-xs font-semibold text-[var(--color-soft-stone)]">
              {allStates.length > 0
                ? `${allStates.length} States & UTs`
                : "National Registry"}
            </span>
          </div>

          {stateCoverage.length === 0 ? (
            <div className="p-6 text-center rounded-md bg-[var(--color-pale-sandalwood)] border border-[var(--color-light-sandalwood)] text-[13px] text-[var(--color-soft-stone)]">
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
                  className="flex items-center justify-between px-3.5 py-2.5 rounded-md bg-[var(--color-pale-sandalwood)] border border-[var(--color-light-sandalwood)] border-l-4 border-l-[var(--color-kumkum)] no-underline text-inherit hover:border-[var(--color-sandalwood)] transition-colors"
                >
                  <div>
                    <strong className="text-[13px] capitalize text-[var(--color-black-stone)]">
                      {st.name}
                    </strong>
                    <div className="text-[11px] text-[var(--color-soft-stone)]">
                      {st.published} published in current review page
                    </div>
                  </div>
                  <span className="text-xs font-bold text-[var(--color-black-stone)] px-2.5 py-1 rounded-full bg-[var(--color-jasmine-raised)] border border-[var(--color-light-sandalwood)]">
                    {st.total} loaded
                  </span>
                </Link>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Recent Activity / Audit Stream */}
      <section className="rounded-lg bg-[var(--color-jasmine-raised)] border border-[var(--color-light-sandalwood)] p-5">
        <div className="flex justify-between items-center mb-4">
          <h2 className="m-0 text-base font-bold flex items-center gap-2 text-[var(--color-black-stone)]">
            <Clock size={18} className="text-[var(--color-aged-brass)]" />
            <span>Recent Editorial Activity</span>
          </h2>
          <Link
            href="/admin/audit"
            className="text-xs font-semibold text-[var(--color-kumkum)] no-underline hover:underline"
          >
            Full Audit Logs →
          </Link>
        </div>

        {auditLogs.length === 0 ? (
          <div className="p-6 text-center text-[13px] text-[var(--color-soft-stone)]">
            No recent activity recorded.
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {auditLogs.slice(0, 5).map((log) => {
              const actionColors: Record<string, string> = {
                CREATE: "#15803d",
                UPDATE: "var(--color-aged-brass)",
                DELETE: "var(--color-kumkum)",
                PUBLISH: "#15803d",
                UNPUBLISH: "var(--color-soft-stone)",
                APPROVE_CORRECTION: "#0284c7",
                REJECT_CORRECTION: "var(--color-kumkum)",
                STATUS_CHANGE: "#7c3aed",
              };

              return (
                <div
                  key={log.id}
                  className="flex items-center justify-between px-3.5 py-2.5 rounded-md bg-[var(--color-pale-sandalwood)] border border-[var(--color-light-sandalwood)] text-[13px] flex-wrap gap-2"
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      className="text-[10px] font-bold px-1.5 py-0.5 rounded text-white uppercase"
                      style={{
                        background:
                          actionColors[log.action] ?? "var(--color-soft-stone)",
                      }}
                    >
                      {log.action}
                    </span>
                    <strong className="text-[var(--color-black-stone)]">
                      {log.entityName}
                    </strong>
                    <span className="text-xs text-[var(--color-soft-stone)]">
                      — {log.summary}
                    </span>
                  </div>

                  <div className="flex items-center gap-3 text-[11px] text-[var(--color-soft-stone)]">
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
