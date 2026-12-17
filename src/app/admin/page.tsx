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
      color: "var(--color-accent)",
      href: "/admin/temples",
    },
    {
      label: "AP Districts",
      value: stats.totalDistricts,
      subtext: "26 administrative districts",
      icon: MapPin,
      color: "var(--color-brass)",
      href: "/admin/districts",
    },
    {
      label: "Curated Circuits",
      value: stats.totalRoutes,
      subtext: "Pancharama & heritage trails",
      icon: Route,
      color: "var(--color-ev-inscription)",
      href: "/admin/routes",
    },
    {
      label: "Epigraphic Sources",
      value: stats.totalSources,
      subtext: "Primary citations & gazetteers",
      icon: BookOpen,
      color: "var(--color-status-verified)",
      href: "/admin/sources",
    },
    {
      label: "Pending Corrections",
      value: stats.pendingCorrections,
      subtext: stats.pendingCorrections > 0 ? "Requires editorial triage" : "Queue clear",
      icon: CheckSquare,
      color: stats.pendingCorrections > 0 ? "var(--color-accent)" : "var(--color-status-verified)",
      alert: stats.pendingCorrections > 0,
      href: "/admin/corrections",
    },
    {
      label: "Media Assets",
      value: stats.totalMedia,
      subtext: "Photographs & floor plans",
      icon: ImageIcon,
      color: "var(--color-ev-inscription)",
      href: "/admin/media",
    },
  ];

  const workflowQueues = [
    {
      label: "Published Records",
      count: stats.publishedTemples,
      desc: "Live on Public Atlas",
      href: "/admin/temples?status=published",
      badgeColor: "var(--color-status-verified)",
    },
    {
      label: "In Editorial Review",
      count: stats.reviewTemples,
      desc: "Awaiting fact-check sign-off",
      href: "/admin/temples?status=review",
      badgeColor: "var(--color-brass)",
    },
    {
      label: "Needs Sources",
      count: stats.needsSourcesTemples,
      desc: "Missing epigraphical citations",
      href: "/admin/temples?status=needs_sources",
      badgeColor: "var(--color-brass)",
    },
    {
      label: "Drafts in Progress",
      count: stats.draftTemples,
      desc: "Unpublished working drafts",
      href: "/admin/temples?status=draft",
      badgeColor: "var(--color-text-muted)",
    },
  ];

  // Publishing completion calculation
  const publishedPercent = stats.totalTemples > 0 ? Math.round((stats.publishedTemples / stats.totalTemples) * 100) : 0;
  const reviewPercent = stats.totalTemples > 0 ? Math.round((stats.reviewTemples / stats.totalTemples) * 100) : 0;
  const draftPercent = stats.totalTemples > 0 ? Math.round((stats.draftTemples / stats.totalTemples) * 100) : 0;

  return (
    <div style={{ maxWidth: 1200 }}>
      {/* Page Title & Welcome */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          marginBottom: 28,
          flexWrap: "wrap",
          gap: 16,
        }}
      >
        <div>
          <h1
            style={{
              fontFamily: "var(--font-telugu), serif",
              fontSize: 30,
              fontWeight: 600,
              color: "var(--color-text-primary)",
              margin: "0 0 6px 0",
              letterSpacing: "-0.01em",
            }}
          >
            Editorial Command Center
          </h1>
          <p style={{ color: "var(--color-text-muted)", fontSize: 14, margin: 0 }}>
            Curate temples, review inscriptions, manage pilgrimage circuits, and moderate community corrections.
          </p>
        </div>

        {/* Quick Action Buttons */}
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <Link
            href="/admin/temples?action=new"
            style={{
              display: "flex",
              alignItems: "center",
              gap: 6,
              padding: "9px 16px",
              background: "var(--color-accent)",
              color: "var(--color-text-inverse)",
              borderRadius: 6,
              fontSize: 13,
              fontWeight: 600,
              textDecoration: "none",
              boxShadow: "0 2px 6px rgba(197, 40, 61, 0.2)",
            }}
          >
            <Plus size={16} />
            <span>New Temple Record</span>
          </Link>

          <Link
            href="/admin/routes"
            style={{
              display: "flex",
              alignItems: "center",
              gap: 6,
              padding: "9px 14px",
              background: "var(--color-surface)",
              color: "var(--color-text-primary)",
              border: "1px solid var(--color-border)",
              borderRadius: 6,
              fontSize: 13,
              fontWeight: 600,
              textDecoration: "none",
            }}
          >
            <Route size={16} color="var(--color-ev-inscription)" />
            <span>Create Circuit</span>
          </Link>

          <Link
            href="/admin/sources"
            style={{
              display: "flex",
              alignItems: "center",
              gap: 6,
              padding: "9px 14px",
              background: "var(--color-surface)",
              color: "var(--color-text-primary)",
              border: "1px solid var(--color-border)",
              borderRadius: 6,
              fontSize: 13,
              fontWeight: 600,
              textDecoration: "none",
            }}
          >
            <BookOpen size={16} color="var(--color-status-verified)" />
            <span>Add Source</span>
          </Link>
        </div>
      </div>

      {/* Critical Alert Banner if Pending Corrections */}
      {stats.pendingCorrections > 0 && (
        <div
          style={{
            marginBottom: 24,
            padding: "14px 18px",
            background: "rgba(197, 40, 61, 0.08)",
            border: "1px solid rgba(197, 40, 61, 0.3)",
            borderRadius: 8,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 12,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <AlertTriangle size={20} color="var(--color-accent)" />
            <div>
              <strong style={{ color: "var(--color-accent)", fontSize: 14 }}>
                {stats.pendingCorrections} Community Suggestions Awaiting Moderation
              </strong>
              <div style={{ color: "var(--color-text-muted)", fontSize: 12 }}>
                Visitors submitted corrections for temple epigraphy, sthala purana, and logistics.
              </div>
            </div>
          </div>
          <Link
            href="/admin/corrections"
            style={{
              display: "flex",
              alignItems: "center",
              gap: 6,
              padding: "6px 12px",
              background: "var(--color-accent)",
              color: "var(--color-text-inverse)",
              borderRadius: 6,
              fontSize: 12,
              fontWeight: 600,
              textDecoration: "none",
            }}
          >
            <span>Open Moderation Queue</span>
            <ArrowRight size={14} />
          </Link>
        </div>
      )}

      {/* Live Metrics Grid */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))",
          gap: 16,
          marginBottom: 32,
        }}
      >
        {primaryMetrics.map((metric) => {
          const Icon = metric.icon;
          return (
            <Link
              key={metric.label}
              href={metric.href}
              style={{
                display: "block",
                padding: "18px 20px",
                background: "var(--color-surface)",
                border: "1px solid var(--color-border)",
                borderRadius: 8,
                textDecoration: "none",
                color: "inherit",
                transition: "all 0.15s ease",
                boxShadow: "0 1px 3px rgba(51, 40, 32, 0.05)",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
                <span style={{ fontSize: 13, fontWeight: 600, color: "var(--color-text-muted)" }}>{metric.label}</span>
                <div
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 6,
                    background: `rgba(197, 40, 61, 0.06)`,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Icon size={18} color={metric.color} />
                </div>
              </div>

              <div
                style={{
                  fontSize: 28,
                  fontWeight: 700,
                  color: metric.alert ? "var(--color-accent)" : "var(--color-text-primary)",
                  lineHeight: 1,
                  marginBottom: 6,
                }}
              >
                {metric.value}
              </div>
              <small style={{ color: "var(--color-text-muted)", fontSize: 12 }}>{metric.subtext}</small>
            </Link>
          );
        })}
      </div>

      {/* Two Column Layout: Publishing Workflow & District Summary */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
          gap: 24,
          marginBottom: 32,
        }}
      >
        {/* Editorial Workflow Queues */}
        <div
          style={{
            background: "var(--color-surface)",
            border: "1px solid var(--color-border)",
            borderRadius: 8,
            padding: 20,
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
            <h2 style={{ fontSize: 16, fontWeight: 700, margin: 0, display: "flex", alignItems: "center", gap: 8 }}>
              <ShieldCheck size={18} color="var(--color-brass)" />
              <span>Editorial Status Breakdown</span>
            </h2>
            <Link
              href="/admin/temples"
              style={{ fontSize: 12, color: "var(--color-accent)", fontWeight: 600, textDecoration: "none" }}
            >
              View Table →
            </Link>
          </div>

          {/* Visual Progress Bar */}
          <div style={{ marginBottom: 16 }}>
            <div
              style={{
                height: 10,
                borderRadius: 5,
                background: "var(--color-surface-alt)",
                display: "flex",
                overflow: "hidden",
                marginBottom: 8,
              }}
            >
              <div
                style={{
                  width: `${publishedPercent}%`,
                  background: "var(--color-status-verified)",
                  transition: "width 0.3s ease",
                }}
                title={`Published: ${publishedPercent}%`}
              />
              <div
                style={{
                  width: `${reviewPercent}%`,
                  background: "var(--color-brass)",
                  transition: "width 0.3s ease",
                }}
                title={`In Review: ${reviewPercent}%`}
              />
              <div
                style={{
                  width: `${draftPercent}%`,
                  background: "var(--color-border-muted)",
                  transition: "width 0.3s ease",
                }}
                title={`Drafts: ${draftPercent}%`}
              />
            </div>

            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: "var(--color-text-muted)" }}>
              <span>
                <strong style={{ color: "var(--color-status-verified)" }}>{publishedPercent}%</strong> Published
              </span>
              <span>
                <strong style={{ color: "var(--color-brass)" }}>{reviewPercent}%</strong> In Review
              </span>
              <span>
                <strong style={{ color: "var(--color-brass)" }}>{draftPercent}%</strong> Draft
              </span>
            </div>
          </div>

          {/* Queue Items */}
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {workflowQueues.map((q) => (
              <Link
                key={q.label}
                href={q.href}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  padding: "10px 14px",
                  background: "var(--color-surface-alt)",
                  borderRadius: 6,
                  textDecoration: "none",
                  color: "inherit",
                  border: "1px solid var(--color-border)",
                }}
              >
                <div>
                  <strong style={{ fontSize: 13, display: "block" }}>{q.label}</strong>
                  <span style={{ fontSize: 11, color: "var(--color-text-muted)" }}>{q.desc}</span>
                </div>
                <span
                  style={{
                    fontSize: 14,
                    fontWeight: 700,
                    color: q.badgeColor,
                    padding: "2px 10px",
                    background: "var(--color-surface)",
                    borderRadius: 12,
                    border: "1px solid var(--color-border)",
                  }}
                >
                  {q.count}
                </span>
              </Link>
            ))}
          </div>
        </div>

        {/* District Coverage Spotlight */}
        <div
          style={{
            background: "var(--color-surface)",
            border: "1px solid var(--color-border)",
            borderRadius: 8,
            padding: 20,
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
            <h2 style={{ fontSize: 16, fontWeight: 700, margin: 0, display: "flex", alignItems: "center", gap: 8 }}>
              <MapPin size={18} color="var(--color-accent)" />
              <span>Regional Coverage Snapshot</span>
            </h2>
            <Link
              href="/admin/districts"
              style={{ fontSize: 12, color: "var(--color-accent)", fontWeight: 600, textDecoration: "none" }}
            >
              All 26 Districts →
            </Link>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {[
              {
                region: "Coastal Andhra",
                count: "12 Districts",
                temples: "Srikakulam, Kakinada, Konaseema, Guntur, Bapatla, Nellore...",
                color: "var(--color-accent)",
              },
              {
                region: "Rayalaseema",
                count: "8 Districts",
                temples: "Tirupati, YSR Kadapa, Nandyal, Kurnool, Anantapur, Sathya Sai...",
                color: "var(--color-brass)",
              },
              {
                region: "Uttarandhra",
                count: "6 Districts",
                temples: "Visakhapatnam, Vizianagaram, Parvathipuram, Alluri Sitarama Raju...",
                color: "var(--color-ev-inscription)",
              },
            ].map((reg) => (
              <div
                key={reg.region}
                style={{
                  padding: "12px 14px",
                  background: "var(--color-surface-alt)",
                  borderRadius: 6,
                  border: "1px solid var(--color-border)",
                  borderLeft: `4px solid ${reg.color}`,
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                  <strong style={{ fontSize: 13 }}>{reg.region}</strong>
                  <span style={{ fontSize: 12, fontWeight: 600, color: "var(--color-text-muted)" }}>{reg.count}</span>
                </div>
                <div style={{ fontSize: 11, color: "var(--color-text-muted)" }}>{reg.temples}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Activity / Audit Stream */}
      <div
        style={{
          background: "var(--color-surface)",
          border: "1px solid var(--color-border)",
          borderRadius: 8,
          padding: 20,
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
          <h2 style={{ fontSize: 16, fontWeight: 700, margin: 0, display: "flex", alignItems: "center", gap: 8 }}>
            <Clock size={18} color="var(--color-brass)" />
            <span>Recent Editorial Activity</span>
          </h2>
          <Link
            href="/admin/audit"
            style={{ fontSize: 12, color: "var(--color-accent)", fontWeight: 600, textDecoration: "none" }}
          >
            Full Audit Logs →
          </Link>
        </div>

        {auditLogs.length === 0 ? (
          <div style={{ padding: 24, textAlign: "center", color: "var(--color-text-muted)", fontSize: 13 }}>
            No recent activity recorded.
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {auditLogs.slice(0, 5).map((log) => {
              const actionColors: Record<string, string> = {
                CREATE: "var(--color-status-verified)",
                UPDATE: "var(--color-brass)",
                DELETE: "var(--color-accent)",
                PUBLISH: "var(--color-status-verified)",
                UNPUBLISH: "var(--color-text-muted)",
                APPROVE_CORRECTION: "var(--color-ev-inscription)",
                REJECT_CORRECTION: "var(--color-accent)",
                STATUS_CHANGE: "var(--color-ev-inscription)",
              };

              return (
                <div
                  key={log.id}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    padding: "10px 14px",
                    background: "var(--color-surface-alt)",
                    borderRadius: 6,
                    border: "1px solid var(--color-border)",
                    fontSize: 13,
                    flexWrap: "wrap",
                    gap: 8,
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <span
                      style={{
                        fontSize: 10,
                        fontWeight: 700,
                        padding: "2px 6px",
                        borderRadius: 4,
                        background: actionColors[log.action] ?? "var(--color-text-muted)",
                        color: "var(--color-text-inverse)",
                        textTransform: "uppercase",
                      }}
                    >
                      {log.action}
                    </span>
                    <strong style={{ color: "var(--color-text-primary)" }}>{log.entityName}</strong>
                    <span style={{ color: "var(--color-text-muted)", fontSize: 12 }}>— {log.summary}</span>
                  </div>

                  <div style={{ display: "flex", alignItems: "center", gap: 12, color: "var(--color-text-muted)", fontSize: 11 }}>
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
