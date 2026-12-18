"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  RefreshCw,
  X,
} from "lucide-react";

type ConnectorState = {
  stateSlug: string | null;
  updatedAt: string | null;
  processed: number | null;
  failed: number | null;
  cursor: string | null;
};

type Connector = {
  id: string;
  schedule: { cron: string };
  sourceQuality: string;
  licenseAllowlist: string[];
  status: string;
  lastWatermark: string | null;
  states?: ConnectorState[];
};

type ImportJob = {
  id: string;
  connector: string;
  external_id?: string | null;
  watermark?: string | null;
  status: string;
};

function formatScheduleLabel(cron: string): string {
  if (!cron) return "Manual";
  if (cron.includes("0 2 * * 0") || cron.includes("* * 0"))
    return "Weekly (Sunday)";
  if (cron.includes("* * *")) return "Daily";
  return `Scheduled (${cron})`;
}

export default function IngestPage() {
  const [connectors, setConnectors] = useState<Connector[]>([]);
  const [jobs, setJobs] = useState<ImportJob[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [runningConnector, setRunningConnector] = useState<string | null>(null);
  const [confirmSweepOpen, setConfirmSweepOpen] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const [ingestRes, importsRes] = await Promise.all([
        fetch("/api/v1/admin/ingest", { credentials: "include" }),
        fetch("/api/v1/admin/imports", { credentials: "include" }),
      ]);

      const ingestJson = await ingestRes.json().catch(() => null);
      const importsJson = await importsRes.json().catch(() => null);

      const errors: string[] = [];
      if (!ingestRes.ok) {
        errors.push(
          ingestJson?.error?.message ||
            `Could not load data sources (HTTP ${ingestRes.status})`,
        );
      } else {
        setConnectors(Array.isArray(ingestJson?.data) ? ingestJson.data : []);
      }

      if (!importsRes.ok) {
        errors.push(
          importsJson?.error?.message ||
            `Could not load recent import runs (HTTP ${importsRes.status})`,
        );
      } else {
        setJobs(Array.isArray(importsJson?.data) ? importsJson.data : []);
      }

      if (errors.length > 0) {
        setLoadError(errors.join(" · "));
      }
    } catch (err) {
      setLoadError(
        err instanceof Error && err.message
          ? `Could not connect to the ingest service: ${err.message}`
          : "Could not connect to the ingest service.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const triggerSync = async (connectorId?: string) => {
    const label = connectorId || "all active data sources";
    setRunningConnector(connectorId || "__all__");
    setFeedback(null);
    try {
      const res = await fetch("/api/v1/admin/ingest", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(connectorId ? { connector: connectorId } : {}),
      });
      const j = await res.json().catch(() => null);
      if (!res.ok) {
        setFeedback({
          type: "error",
          message:
            j?.error?.message ||
            `Failed to queue sync for ${label} (HTTP ${res.status}).`,
        });
        return;
      }
      const jobId = j?.data?.jobId ? ` (Run ID: ${j.data.jobId})` : "";
      setFeedback({
        type: "success",
        message: `Queued draft import for ${label}${jobId}. New records will appear as unpublished drafts.`,
      });
      setConfirmSweepOpen(false);
      void loadData();
    } catch (err) {
      setFeedback({
        type: "error",
        message:
          err instanceof Error && err.message
            ? `Could not queue sync: ${err.message}`
            : "Network error — could not queue sync.",
      });
    } finally {
      setRunningConnector(null);
    }
  };

  return (
    <div className="max-w-[980px] space-y-6">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="m-0 mb-1.5 text-[26px] font-semibold text-[var(--color-black-stone)] [font-family:var(--font-telugu),serif]">
            Catalog Ingest &amp; Data Sources
          </h1>
          <p className="m-0 text-[13px] text-[var(--color-soft-stone)]">
            External heritage data sources propose draft temple records.
            Publishing remains human-reviewed, and repeat runs safely skip
            unchanged records.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadData()}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-sm bg-[var(--color-jasmine-raised)] border border-[var(--color-light-sandalwood)] text-xs font-semibold text-[var(--color-black-stone)] cursor-pointer hover:bg-[var(--color-pale-sandalwood)] disabled:opacity-50"
        >
          <RefreshCw size={13} />
          <span>{loading ? "Refreshing…" : "Refresh Status"}</span>
        </button>
      </div>

      {/* Inline Load Error Banner */}
      {loadError && (
        <div
          role="alert"
          className="p-3.5 rounded-md bg-[rgba(164,35,58,0.08)] border border-[rgba(164,35,58,0.35)] flex items-center justify-between gap-3 flex-wrap"
        >
          <div className="flex items-start gap-2.5 text-[13px] text-[#7e1a2c]">
            <AlertCircle
              size={18}
              className="text-[var(--color-kumkum)] shrink-0 mt-0.5"
            />
            <span>
              <strong>Failed to load ingest status:</strong> {loadError}
            </span>
          </div>
          <button
            type="button"
            onClick={() => void loadData()}
            className="px-3 py-1.5 rounded-sm bg-[var(--color-kumkum)] text-white border-0 text-xs font-semibold cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {/* Inline Action Feedback Banner */}
      {feedback && (
        <div
          role={feedback.type === "error" ? "alert" : "status"}
          className={`p-3.5 rounded-md border flex items-start justify-between gap-3 ${
            feedback.type === "error"
              ? "bg-[rgba(164,35,58,0.08)] border-[rgba(164,35,58,0.35)] text-[#7e1a2c]"
              : "bg-[rgba(22,163,74,0.08)] border-[rgba(22,163,74,0.35)] text-[#166534]"
          }`}
        >
          <div className="flex items-start gap-2.5 text-[13px]">
            {feedback.type === "error" ? (
              <AlertCircle
                size={18}
                className="text-[var(--color-kumkum)] shrink-0 mt-0.5"
              />
            ) : (
              <CheckCircle2
                size={18}
                className="text-emerald-700 shrink-0 mt-0.5"
              />
            )}
            <span>{feedback.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            aria-label="Dismiss message"
            className="bg-transparent border-0 p-0 text-current opacity-70 hover:opacity-100 cursor-pointer"
          >
            <X size={15} />
          </button>
        </div>
      )}

      {/* Connectors List */}
      <div className="grid gap-3">
        {connectors.length === 0 && !loading && !loadError && (
          <div className="p-8 text-center rounded-lg border border-[var(--color-light-sandalwood)] bg-[var(--color-jasmine-raised)] text-[13px] text-[var(--color-soft-stone)]">
            No external data sources are configured.
          </div>
        )}

        {connectors.map((c) => {
          const isRejected = c.status === "rejected";
          const isRunning = runningConnector === c.id;
          return (
            <div
              key={c.id}
              className="rounded-lg border border-[var(--color-light-sandalwood)] bg-[var(--color-jasmine-raised)] p-4 flex justify-between items-start gap-4 flex-wrap"
            >
              <div className="flex-1 min-w-[240px]">
                <div className="flex items-center gap-2 flex-wrap">
                  <strong className="text-sm text-[var(--color-black-stone)]">
                    {c.id}
                  </strong>
                  <span
                    className={`text-[11px] font-semibold px-2 py-0.5 rounded-sm ${
                      isRejected
                        ? "bg-red-100 text-red-800"
                        : "bg-[var(--color-pale-sandalwood)] text-[var(--color-black-stone)]"
                    }`}
                  >
                    {isRejected ? "Disabled (License Rejected)" : c.status}
                  </span>
                </div>

                <div className="text-xs text-[var(--color-soft-stone)] mt-1.5">
                  Source tier:{" "}
                  <strong className="text-[var(--color-black-stone)]">
                    {c.sourceQuality}
                  </strong>{" "}
                  · Schedule: {formatScheduleLabel(c.schedule?.cron)} ·
                  Licenses: {c.licenseAllowlist.join(", ") || "None approved"} ·
                  Last sync:{" "}
                  {c.lastWatermark
                    ? new Date(c.lastWatermark).toLocaleString()
                    : "Not yet synced"}
                </div>

                {(c.states || []).length > 0 && (
                  <div className="overflow-x-auto mt-3">
                    <table className="w-full text-xs border-collapse">
                      <thead>
                        <tr className="text-left text-[var(--color-soft-stone)] border-b border-[var(--color-light-sandalwood)]">
                          <th className="py-1.5 pr-3 font-semibold">State</th>
                          <th className="py-1.5 px-3 font-semibold">
                            Records Processed
                          </th>
                          <th className="py-1.5 px-3 font-semibold">
                            Progress Marker
                          </th>
                          <th className="py-1.5 pl-3 font-semibold">
                            Last Updated
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {c.states!.map((s) => (
                          <tr
                            key={s.stateSlug || "national"}
                            className="border-t border-[var(--color-pale-sandalwood)]"
                          >
                            <td className="py-1.5 pr-3 font-semibold capitalize">
                              {s.stateSlug
                                ? s.stateSlug.replace(/-/g, " ")
                                : "All India"}
                            </td>
                            <td className="py-1.5 px-3">
                              {s.processed == null
                                ? "—"
                                : `${s.processed} imported${s.failed ? `, ${s.failed} skipped` : ""}`}
                            </td>
                            <td className="py-1.5 px-3 text-[var(--color-soft-stone)]">
                              {s.cursor || "—"}
                            </td>
                            <td className="py-1.5 pl-3 text-[var(--color-soft-stone)]">
                              {s.updatedAt
                                ? new Date(s.updatedAt).toLocaleString()
                                : "—"}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => void triggerSync(c.id)}
                disabled={isRejected || runningConnector !== null}
                className={`px-3.5 py-2 rounded-md text-xs font-semibold border whitespace-nowrap transition-colors ${
                  isRejected
                    ? "bg-stone-100 text-stone-400 border-stone-200 cursor-not-allowed"
                    : "bg-[var(--color-kumkum)] text-white border-transparent cursor-pointer hover:bg-[#7e1a2c] disabled:opacity-50"
                }`}
              >
                {isRejected
                  ? "Disabled"
                  : isRunning
                    ? "Queuing…"
                    : "Run Import"}
              </button>
            </div>
          );
        })}
      </div>

      {/* Recent Import Runs */}
      <section className="space-y-2.5">
        <h2 className="m-0 text-base font-bold text-[var(--color-black-stone)]">
          Recent Import Runs
        </h2>
        <div className="rounded-lg border border-[var(--color-light-sandalwood)] bg-[var(--color-jasmine-raised)] overflow-x-auto">
          <table className="w-full text-xs border-collapse text-left">
            <thead>
              <tr className="bg-[var(--color-pale-sandalwood)] border-b border-[var(--color-light-sandalwood)] text-[var(--color-aged-brass)] uppercase tracking-wider text-[11px]">
                <th className="py-2.5 px-3.5">Data Source</th>
                <th className="py-2.5 px-3.5">Record / Batch</th>
                <th className="py-2.5 px-3.5">Status</th>
                <th className="py-2.5 px-3.5">Sync Checkpoint</th>
              </tr>
            </thead>
            <tbody>
              {jobs.slice(0, 20).map((j) => (
                <tr
                  key={j.id}
                  className="border-t border-[var(--color-pale-sandalwood)]"
                >
                  <td className="py-2.5 px-3.5 font-medium">{j.connector}</td>
                  <td className="py-2.5 px-3.5 max-w-[240px] truncate text-[var(--color-soft-stone)]">
                    {j.external_id || j.watermark || "—"}
                  </td>
                  <td className="py-2.5 px-3.5 capitalize">{j.status}</td>
                  <td className="py-2.5 px-3.5 text-[var(--color-soft-stone)]">
                    {j.watermark || "—"}
                  </td>
                </tr>
              ))}
              {jobs.length === 0 && (
                <tr>
                  <td
                    colSpan={4}
                    className="py-4 px-3.5 text-[var(--color-soft-stone)]"
                  >
                    No import runs recorded yet — start a source import above or
                    wait for the next scheduled run.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Bulk Sweep with Explicit Confirmation */}
      <div className="pt-2 space-y-3">
        {confirmSweepOpen ? (
          <div
            role="alertdialog"
            aria-labelledby="confirm-sweep-title"
            className="p-4 rounded-lg border border-[rgba(164,35,58,0.35)] bg-[rgba(164,35,58,0.06)] space-y-3"
          >
            <div className="flex items-start gap-2.5">
              <AlertTriangle
                size={18}
                className="text-[var(--color-kumkum)] shrink-0 mt-0.5"
              />
              <div className="space-y-1">
                <h3
                  id="confirm-sweep-title"
                  className="m-0 text-sm font-bold text-[var(--color-black-stone)]"
                >
                  Run full weekly sweep across all active data sources?
                </h3>
                <p className="m-0 text-xs text-[var(--color-soft-stone)] leading-relaxed">
                  This queues background import runs for every approved
                  connector at once. Imported records enter as unpublished
                  drafts and will not alter published pages automatically.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                disabled={runningConnector !== null}
                onClick={() => void triggerSync()}
                className="px-4 py-2 rounded-md bg-[var(--color-kumkum)] text-white border-0 text-xs font-semibold cursor-pointer hover:bg-[#7e1a2c] disabled:opacity-50"
              >
                {runningConnector === "__all__"
                  ? "Queuing Sweep…"
                  : "Confirm Weekly Sweep"}
              </button>
              <button
                type="button"
                disabled={runningConnector !== null}
                onClick={() => setConfirmSweepOpen(false)}
                className="px-3.5 py-2 rounded-md bg-[var(--color-jasmine-raised)] border border-[var(--color-light-sandalwood)] text-xs font-semibold text-[var(--color-black-stone)] cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-3 flex-wrap">
            <button
              type="button"
              disabled={runningConnector !== null}
              onClick={() => setConfirmSweepOpen(true)}
              className="px-4 py-2 rounded-md border border-[var(--color-light-sandalwood)] bg-[var(--color-jasmine-raised)] text-[13px] font-semibold text-[var(--color-black-stone)] cursor-pointer hover:bg-[var(--color-pale-sandalwood)] disabled:opacity-50"
            >
              Run Weekly Sweep (All Sources)
            </button>
            <Link
              href="/admin"
              className="px-3 py-2 text-[13px] font-semibold text-[var(--color-kumkum)] no-underline hover:underline"
            >
              Back to Dashboard
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
