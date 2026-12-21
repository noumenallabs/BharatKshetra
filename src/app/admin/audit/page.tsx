"use client";

import React, { useState, useMemo } from "react";
import { useAdmin } from "@/lib/admin/admin-context";
import {
  AdminFilterBar,
  AdminModal,
  AdminPageHeader,
  Card,
  filterSelectClass,
  Pill,
} from "@/app/admin/ui";
import { AdminAuditEvent } from "@/lib/admin/admin-data";
import { Download, FileCode } from "lucide-react";

export default function AdminAuditPage() {
  const { auditLogs } = useAdmin();

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedAction, setSelectedAction] = useState<string>("all");
  const [selectedEntityType, setSelectedEntityType] = useState<string>("all");

  const [inspectingLog, setInspectingLog] = useState<AdminAuditEvent | null>(
    null,
  );

  const filteredLogs = useMemo(() => {
    return auditLogs.filter((log) => {
      const matchesSearch =
        searchQuery.trim() === "" ||
        log.entityName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        log.summary.toLowerCase().includes(searchQuery.toLowerCase()) ||
        log.actor.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        log.actor.email.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesAction =
        selectedAction === "all" || log.action === selectedAction;
      const matchesEntity =
        selectedEntityType === "all" || log.entityType === selectedEntityType;

      return matchesSearch && matchesAction && matchesEntity;
    });
  }, [auditLogs, searchQuery, selectedAction, selectedEntityType]);

  const handleExportJSON = () => {
    const dataStr =
      "data:text/json;charset=utf-8," +
      encodeURIComponent(JSON.stringify(auditLogs, null, 2));
    const downloadAnchor = document.createElement("a");
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute(
      "download",
      `dvara-audit-log-${new Date().toISOString().slice(0, 10)}.json`,
    );
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  const actionPillClasses: Record<string, string> = {
    CREATE:
      "bg-status-verified-wash text-status-verified border-status-verified/30",
    UPDATE:
      "bg-status-unverified-wash text-accent-brass border-accent-brass/30",
    DELETE: "bg-accent-soft text-accent border-accent/30",
    PUBLISH:
      "bg-status-verified-wash text-status-verified border-status-verified/40",
    UNPUBLISH: "bg-surface-alt text-text-muted border-border-strong",
    APPROVE_CORRECTION: "bg-surface-alt text-map-water border-map-water/30",
    REJECT_CORRECTION: "bg-accent-soft text-accent border-accent/30",
    STATUS_CHANGE:
      "bg-surface-alt text-ev-scholarship border-ev-scholarship/30",
  };

  return (
    <div className="max-w-[1200px]">
      {/* Header */}
      <AdminPageHeader
        title="Administrative Audit & Changelog"
        subtitle="Immutable chronological trace of all curation events, editorial reviews, publications, and schema changes."
        action={
          <button
            onClick={handleExportJSON}
            className="flex items-center gap-2 px-4 py-2 bg-surface text-text-primary border border-border rounded-sm text-[13px] font-semibold cursor-pointer hover:bg-surface-alt transition-colors"
          >
            <Download size={15} />
            <span>Export Audit Trail (JSON)</span>
          </button>
        }
      />

      {/* Filters */}
      <AdminFilterBar
        searchValue={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder="Search target entity, summary, actor..."
        trailing={
          <span>
            Showing <strong>{filteredLogs.length}</strong> changelog events
          </span>
        }
      >
        <select
          value={selectedAction}
          onChange={(e) => setSelectedAction(e.target.value)}
          className={filterSelectClass}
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
          className={filterSelectClass}
        >
          <option value="all">All Entity Types</option>
          <option value="temple">Temple Record</option>
          <option value="district">District Record</option>
          <option value="route">Pilgrimage Route</option>
          <option value="source">Source Citation</option>
          <option value="correction">Correction Submission</option>
          <option value="media">Media Asset</option>
        </select>
      </AdminFilterBar>

      {/* Audit Changelog Table */}
      <Card padding="none" className="rounded-md overflow-hidden shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-[13px]">
            <thead>
              <tr className="bg-surface-alt border-b border-border text-[11px] font-bold uppercase tracking-wider text-accent-brass">
                <th className="py-3 px-4 w-[150px]">Timestamp</th>
                <th className="py-3 px-4">Actor</th>
                <th className="py-3 px-4">Action</th>
                <th className="py-3 px-4">Entity</th>
                <th className="py-3 px-4">Summary Description</th>
                <th className="py-3 px-4 text-right">Payload</th>
              </tr>
            </thead>
            <tbody>
              {filteredLogs.map((log) => {
                const actionClass =
                  actionPillClasses[log.action] || actionPillClasses.UPDATE;

                return (
                  <tr
                    key={log.id}
                    className="border-b border-surface-alt transition-colors hover:bg-surface-alt/50"
                  >
                    {/* Timestamp */}
                    <td
                      suppressHydrationWarning
                      className="py-3 px-4 text-text-muted text-xs"
                    >
                      <div className="font-semibold text-text-primary">
                        {new Date(log.timestamp).toLocaleDateString()}
                      </div>
                      <div>
                        {new Date(log.timestamp).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </div>
                    </td>

                    {/* Actor */}
                    <td className="py-3 px-4">
                      <div className="font-semibold text-text-primary">
                        {log.actor.name}
                      </div>
                      <small className="text-text-muted text-[11px]">
                        {log.actor.email}
                      </small>
                    </td>

                    {/* Action Pill */}
                    <td className="py-3 px-4">
                      <Pill
                        variant="custom"
                        className={`rounded-sm font-bold ${actionClass}`}
                      >
                        {log.action}
                      </Pill>
                    </td>

                    {/* Entity */}
                    <td className="py-3 px-4">
                      <strong className="text-text-primary">
                        {log.entityName}
                      </strong>
                      <div className="text-[11px] text-text-muted capitalize">
                        Type: {log.entityType}
                      </div>
                    </td>

                    {/* Summary */}
                    <td className="py-3 px-4 text-text-muted">{log.summary}</td>

                    {/* Details button */}
                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => setInspectingLog(log)}
                        className="px-2.5 py-1 bg-surface-alt border border-border rounded-sm text-text-primary cursor-pointer inline-flex items-center gap-1 text-xs font-semibold hover:border-border-strong transition-colors"
                      >
                        <FileCode size={13} className="text-accent-brass" />
                        <span>Diff / JSON</span>
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      {/* JSON Payload Diff Modal */}
      <AdminModal
        open={Boolean(inspectingLog)}
        onOpenChange={(open) => {
          if (!open) setInspectingLog(null);
        }}
        title={
          inspectingLog
            ? `Audit Event Payload: ${inspectingLog.id}`
            : "Audit Event Payload"
        }
        titleIcon={<FileCode size={18} className="text-accent" />}
        description={
          inspectingLog
            ? `${inspectingLog.action} on ${inspectingLog.entityType}: ${inspectingLog.entityName}`
            : undefined
        }
        maxWidth={700}
        contentStyle={{ maxHeight: "85vh" }}
      >
        {inspectingLog && (
          <>
            <div className="flex-1 overflow-y-auto p-5">
              <div className="mb-4 text-[13px] leading-relaxed text-text-primary">
                <div>
                  <strong>Summary:</strong> {inspectingLog.summary}
                </div>
                <div>
                  <strong>Actor:</strong> {inspectingLog.actor.name} (
                  {inspectingLog.actor.email})
                </div>
                <div>
                  <strong>Timestamp:</strong>{" "}
                  {new Date(inspectingLog.timestamp).toISOString()}
                </div>
              </div>

              <div className="text-xs font-bold uppercase tracking-wider text-accent-brass mb-1.5">
                Raw Audit Event Snapshot
              </div>

              <pre className="bg-text-primary text-surface p-4 rounded-sm text-xs font-mono overflow-x-auto leading-snug m-0">
                {JSON.stringify(inspectingLog, null, 2)}
              </pre>
            </div>

            <div className="px-6 py-3 bg-surface border-t border-border flex justify-end">
              <button
                type="button"
                onClick={() => setInspectingLog(null)}
                className="px-4 py-1.5 bg-surface-alt border border-border rounded-sm text-[13px] text-text-primary cursor-pointer hover:border-border-strong"
              >
                Close
              </button>
            </div>
          </>
        )}
      </AdminModal>
    </div>
  );
}
