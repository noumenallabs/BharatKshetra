"use client";

import React, { useState, useMemo } from "react";
import { useAdmin } from "@/lib/admin/admin-context";
import { AdminAuditEvent } from "@/lib/admin/admin-data";
import {
  History,
  Search,
  Download,
  Eye,
  X,
  FileCode,
} from "lucide-react";

export default function AdminAuditPage() {
  const { auditLogs } = useAdmin();

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedAction, setSelectedAction] = useState<string>("all");
  const [selectedEntityType, setSelectedEntityType] = useState<string>("all");

  const [inspectingLog, setInspectingLog] = useState<AdminAuditEvent | null>(null);

  const filteredLogs = useMemo(() => {
    return auditLogs.filter((log) => {
      const matchesSearch =
        searchQuery.trim() === "" ||
        log.entityName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        log.summary.toLowerCase().includes(searchQuery.toLowerCase()) ||
        log.actor.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        log.actor.email.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesAction = selectedAction === "all" || log.action === selectedAction;
      const matchesEntity = selectedEntityType === "all" || log.entityType === selectedEntityType;

      return matchesSearch && matchesAction && matchesEntity;
    });
  }, [auditLogs, searchQuery, selectedAction, selectedEntityType]);

  const handleExportJSON = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(auditLogs, null, 2));
    const downloadAnchor = document.createElement("a");
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `dvara-audit-log-${new Date().toISOString().slice(0, 10)}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  const actionPills: Record<string, { bg: string; text: string; border: string }> = {
    CREATE: { bg: "rgba(22, 163, 74, 0.1)", text: "#16a34a", border: "rgba(22, 163, 74, 0.3)" },
    UPDATE: { bg: "rgba(183, 123, 54, 0.1)", text: "var(--color-aged-brass)", border: "rgba(183, 123, 54, 0.3)" },
    DELETE: { bg: "rgba(197, 40, 61, 0.1)", text: "var(--color-kumkum)", border: "rgba(197, 40, 61, 0.3)" },
    PUBLISH: { bg: "rgba(22, 163, 74, 0.15)", text: "#16a34a", border: "rgba(22, 163, 74, 0.4)" },
    UNPUBLISH: { bg: "rgba(116, 95, 75, 0.1)", text: "var(--color-soft-stone)", border: "rgba(116, 95, 75, 0.3)" },
    APPROVE_CORRECTION: { bg: "rgba(2, 132, 199, 0.1)", text: "#0284c7", border: "rgba(2, 132, 199, 0.3)" },
    REJECT_CORRECTION: { bg: "rgba(197, 40, 61, 0.1)", text: "var(--color-kumkum)", border: "rgba(197, 40, 61, 0.3)" },
    STATUS_CHANGE: { bg: "rgba(124, 58, 237, 0.1)", text: "#7c3aed", border: "rgba(124, 58, 237, 0.3)" },
  };

  return (
    <div style={{ maxWidth: 1200 }}>
      {/* Header */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 24,
          flexWrap: "wrap",
          gap: 16,
        }}
      >
        <div>
          <h1
            style={{
              fontFamily: "var(--font-display)",
              fontSize: "var(--bk-text-h2)",
              lineHeight: "var(--bk-leading-h2)",
              fontWeight: 400,
              fontSynthesis: "none",
              margin: "0 0 4px 0",
              color: "var(--color-black-stone)",
            }}
          >
            Administrative Audit & Changelog
          </h1>
          <p style={{ color: "var(--color-soft-stone)", fontSize: 13, margin: 0 }}>
            Immutable chronological trace of all curation events, editorial reviews, publications, and schema changes.
          </p>
        </div>

        <button
          onClick={handleExportJSON}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            padding: "9px 16px",
            background: "var(--color-jasmine-raised)",
            color: "var(--color-black-stone)",
            border: "1px solid var(--color-light-sandalwood)",
            borderRadius: 6,
            fontSize: 13,
            fontWeight: 600,
            cursor: "pointer",
          }}
        >
          <Download size={15} />
          <span>Export Audit Trail (JSON)</span>
        </button>
      </div>

      {/* Filters */}
      <div
        style={{
          background: "var(--color-jasmine-raised)",
          border: "1px solid var(--color-light-sandalwood)",
          borderRadius: 8,
          padding: "14px 18px",
          marginBottom: 24,
          display: "flex",
          gap: 12,
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <div style={{ display: "flex", gap: 12, flex: "1 1 320px", flexWrap: "wrap" }}>
          <div
            style={{
              flex: "1 1 240px",
              display: "flex",
              alignItems: "center",
              gap: 8,
              background: "var(--color-pale-sandalwood)",
              border: "1px solid var(--color-light-sandalwood)",
              borderRadius: 6,
              padding: "0 12px",
            }}
          >
            <Search size={16} color="var(--color-soft-stone)" />
            <input
              type="text"
              placeholder="Search target entity, summary, actor..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{
                width: "100%",
                padding: "8px 0",
                background: "transparent",
                border: "none",
                outline: "none",
                fontSize: 13,
                color: "var(--color-black-stone)",
              }}
            />
          </div>

          <select
            value={selectedAction}
            onChange={(e) => setSelectedAction(e.target.value)}
            style={{
              padding: "8px 12px",
              background: "var(--color-pale-sandalwood)",
              border: "1px solid var(--color-light-sandalwood)",
              borderRadius: 6,
              fontSize: 13,
              color: "var(--color-black-stone)",
              cursor: "pointer",
            }}
          >
            <option value="all">All Actions</option>
            <option value="CREATE">CREATE</option>
            <option value="UPDATE">UPDATE</option>
            <option value="DELETE">DELETE</option>
            <option value="PUBLISH">PUBLISH</option>
            <option value="APPROVE_CORRECTION">APPROVE_CORRECTION</option>
            <option value="REJECT_CORRECTION">REJECT_CORRECTION</option>
            <option value="STATUS_CHANGE">STATUS_CHANGE</option>
          </select>

          <select
            value={selectedEntityType}
            onChange={(e) => setSelectedEntityType(e.target.value)}
            style={{
              padding: "8px 12px",
              background: "var(--color-pale-sandalwood)",
              border: "1px solid var(--color-light-sandalwood)",
              borderRadius: 6,
              fontSize: 13,
              color: "var(--color-black-stone)",
              cursor: "pointer",
            }}
          >
            <option value="all">All Entity Types</option>
            <option value="temple">Temple Record</option>
            <option value="district">District Record</option>
            <option value="route">Pilgrimage Route</option>
            <option value="source">Source Citation</option>
            <option value="correction">Correction Submission</option>
            <option value="media">Media Asset</option>
          </select>
        </div>

        <div style={{ fontSize: 12, color: "var(--color-soft-stone)" }}>
          Showing <strong>{filteredLogs.length}</strong> changelog events
        </div>
      </div>

      {/* Audit Changelog Table */}
      <div
        style={{
          background: "var(--color-jasmine-raised)",
          border: "1px solid var(--color-light-sandalwood)",
          borderRadius: 8,
          overflow: "hidden",
          boxShadow: "0 1px 4px rgba(51, 40, 32, 0.05)",
        }}
      >
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left", fontSize: 13 }}>
            <thead>
              <tr
                style={{
                  background: "var(--color-pale-sandalwood)",
                  borderBottom: "1px solid var(--color-light-sandalwood)",
                  fontSize: 11,
                  fontWeight: 700,
                  textTransform: "uppercase",
                  letterSpacing: "0.06em",
                  color: "var(--color-aged-brass)",
                }}
              >
                <th style={{ padding: "12px 16px", width: 150 }}>Timestamp</th>
                <th style={{ padding: "12px 16px" }}>Actor</th>
                <th style={{ padding: "12px 16px" }}>Action</th>
                <th style={{ padding: "12px 16px" }}>Entity</th>
                <th style={{ padding: "12px 16px" }}>Summary Description</th>
                <th style={{ padding: "12px 16px", textAlign: "right" }}>Payload</th>
              </tr>
            </thead>
            <tbody>
              {filteredLogs.map((log) => {
                const actionStyle = actionPills[log.action] || actionPills.UPDATE;

                return (
                  <tr
                    key={log.id}
                    style={{
                      borderBottom: "1px solid var(--color-pale-sandalwood)",
                      transition: "background 0.1s ease",
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.background = "rgba(238, 216, 184, 0.2)")}
                    onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
                  >
                    {/* Timestamp */}
                    <td suppressHydrationWarning style={{ padding: "12px 16px", color: "var(--color-soft-stone)", fontSize: 12 }}>
                      <div style={{ fontWeight: 600, color: "var(--color-black-stone)" }}>
                        {new Date(log.timestamp).toLocaleDateString()}
                      </div>
                      <div>{new Date(log.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</div>
                    </td>

                    {/* Actor */}
                    <td style={{ padding: "12px 16px" }}>
                      <div style={{ fontWeight: 600 }}>{log.actor.name}</div>
                      <small style={{ color: "var(--color-soft-stone)", fontSize: 11 }}>{log.actor.email}</small>
                    </td>

                    {/* Action Pill */}
                    <td style={{ padding: "12px 16px" }}>
                      <span
                        style={{
                          display: "inline-block",
                          padding: "2px 8px",
                          borderRadius: 4,
                          fontSize: 11,
                          fontWeight: 700,
                          background: actionStyle.bg,
                          color: actionStyle.text,
                          border: `1px solid ${actionStyle.border}`,
                        }}
                      >
                        {log.action}
                      </span>
                    </td>

                    {/* Entity */}
                    <td style={{ padding: "12px 16px" }}>
                      <strong style={{ color: "var(--color-black-stone)" }}>{log.entityName}</strong>
                      <div style={{ fontSize: 11, color: "var(--color-soft-stone)", textTransform: "capitalize" }}>
                        Type: {log.entityType}
                      </div>
                    </td>

                    {/* Summary */}
                    <td style={{ padding: "12px 16px", color: "var(--color-soft-stone)" }}>
                      {log.summary}
                    </td>

                    {/* Details button */}
                    <td style={{ padding: "12px 16px", textAlign: "right" }}>
                      <button
                        onClick={() => setInspectingLog(log)}
                        style={{
                          padding: "5px 10px",
                          background: "var(--color-pale-sandalwood)",
                          border: "1px solid var(--color-light-sandalwood)",
                          borderRadius: 4,
                          color: "var(--color-black-stone)",
                          cursor: "pointer",
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 4,
                          fontSize: 12,
                          fontWeight: 600,
                        }}
                      >
                        <FileCode size={13} color="var(--color-aged-brass)" />
                        <span>Diff / JSON</span>
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* JSON Payload Diff Modal */}
      {inspectingLog && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(51, 40, 32, 0.6)",
            backdropFilter: "blur(4px)",
            zIndex: 1000,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 16,
          }}
        >
          <div
            style={{
              width: "100%",
              maxWidth: 700,
              maxHeight: "85vh",
              background: "var(--color-jasmine-canvas)",
              borderRadius: 10,
              border: "1px solid var(--color-light-sandalwood)",
              boxShadow: "0 20px 50px rgba(0, 0, 0, 0.3)",
              display: "flex",
              flexDirection: "column",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                padding: "16px 24px",
                background: "var(--color-jasmine-raised)",
                borderBottom: "1px solid var(--color-light-sandalwood)",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <div>
                <h2 style={{ margin: 0, fontSize: 16, fontWeight: 700, display: "flex", alignItems: "center", gap: 8 }}>
                  <FileCode size={18} color="var(--color-kumkum)" />
                  <span>Audit Event Payload: {inspectingLog.id}</span>
                </h2>
                <small style={{ color: "var(--color-soft-stone)", fontSize: 12 }}>
                  {inspectingLog.action} on {inspectingLog.entityType}: {inspectingLog.entityName}
                </small>
              </div>

              <button
                onClick={() => setInspectingLog(null)}
                style={{ background: "none", border: "none", cursor: "pointer", padding: 4, color: "var(--color-soft-stone)" }}
              >
                <X size={20} />
              </button>
            </div>

            <div style={{ flex: 1, overflowY: "auto", padding: 20 }}>
              <div style={{ marginBottom: 16, fontSize: 13, lineHeight: 1.5 }}>
                <div>
                  <strong>Summary:</strong> {inspectingLog.summary}
                </div>
                <div>
                  <strong>Actor:</strong> {inspectingLog.actor.name} ({inspectingLog.actor.email})
                </div>
                <div>
                  <strong>Timestamp:</strong> {new Date(inspectingLog.timestamp).toISOString()}
                </div>
              </div>

              <div style={{ fontSize: 12, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em", color: "var(--color-aged-brass)", marginBottom: 6 }}>
                Raw Audit Event Snapshot
              </div>

              <pre
                style={{
                  background: "#1e1e1e",
                  color: "#d4d4d4",
                  padding: 16,
                  borderRadius: 6,
                  fontSize: 12,
                  fontFamily: "var(--font-mono)",
                  overflowX: "auto",
                  lineHeight: 1.4,
                  margin: 0,
                }}
              >
                {JSON.stringify(inspectingLog, null, 2)}
              </pre>
            </div>

            <div
              style={{
                padding: "12px 24px",
                background: "var(--color-jasmine-raised)",
                borderTop: "1px solid var(--color-light-sandalwood)",
                display: "flex",
                justifyContent: "flex-end",
              }}
            >
              <button
                onClick={() => setInspectingLog(null)}
                style={{
                  padding: "6px 16px",
                  background: "var(--color-pale-sandalwood)",
                  border: "1px solid var(--color-light-sandalwood)",
                  borderRadius: 6,
                  fontSize: 13,
                  cursor: "pointer",
                }}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
