"use client";

import React, { useState, useEffect, useCallback } from "react";
import { AlertCircle, Check, Clock, Search } from "lucide-react";
import {
  CORRECTION_CATEGORY_LABELS,
  CORRECTION_CATEGORY_LABELS_TE,
  type CorrectionCategory,
  type CorrectionStatus,
  type RecentSubmissionItem,
  formatShortReferenceId,
  formatWaitDuration,
  isValidCorrectionId,
  parseCorrectionCategory,
  parseRetryAfterSeconds,
} from "@/lib/corrections-helpers";
import { TRACK_STATUS_COPY } from "./copy";

export interface TrackedSubmissionStatus {
  id: string;
  status: CorrectionStatus;
  templeName: string;
  category: string;
  submittedAt: string;
  reviewedAt: string | null;
}

interface TrackStatusPanelProps {
  language: "en" | "te";
  initialReferenceId?: string;
  recentSubmissions: RecentSubmissionItem[];
  onClearHistory: () => void;
}

function formatDateLabel(iso: string, language: "en" | "te"): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  return parsed.toLocaleDateString(language === "te" ? "te-IN" : "en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function getCategoryLabel(category: string, language: "en" | "te"): string {
  const parsed: CorrectionCategory = parseCorrectionCategory(category, "other");
  return language === "te"
    ? CORRECTION_CATEGORY_LABELS_TE[parsed]
    : CORRECTION_CATEGORY_LABELS[parsed];
}

function getStatusPillStyles(status: CorrectionStatus): React.CSSProperties {
  switch (status) {
    case "approved":
      return {
        backgroundColor: "var(--color-status-verified-wash)",
        color: "var(--color-status-verified)",
        borderColor: "var(--color-status-verified)",
      };
    case "in_review":
      return {
        backgroundColor: "var(--color-accent-soft)",
        color: "var(--color-accent)",
        borderColor: "var(--color-accent)",
      };
    case "rejected":
      return {
        backgroundColor: "var(--color-surface-alt)",
        color: "var(--color-text-muted)",
        borderColor: "var(--color-border-hover)",
      };
    case "pending":
    default:
      return {
        backgroundColor: "var(--color-status-unverified-wash)",
        color: "var(--color-accent-brass)",
        borderColor: "var(--color-status-unverified)",
      };
  }
}

export function TrackStatusPanel({
  language,
  initialReferenceId = "",
  recentSubmissions,
  onClearHistory,
}: TrackStatusPanelProps) {
  const copy = TRACK_STATUS_COPY[language];
  const langAttr = language === "te" ? "te" : undefined;

  const [referenceInput, setReferenceInput] = useState(initialReferenceId);
  const [loading, setLoading] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);
  const [retryAfterSec, setRetryAfterSec] = useState(0);
  const [result, setResult] = useState<TrackedSubmissionStatus | null>(null);
  const [knownStatuses, setKnownStatuses] = useState<
    Record<string, CorrectionStatus>
  >({});

  const lookupStatus = useCallback(
    async (rawId: string) => {
      const trimmed = rawId.trim();
      setErrorText(null);

      if (!trimmed) {
        setErrorText(copy.emptyIdError);
        return;
      }

      if (!isValidCorrectionId(trimmed)) {
        setResult(null);
        setErrorText(copy.invalidIdError);
        return;
      }

      setLoading(true);
      try {
        const res = await fetch(
          `/api/v1/corrections/${encodeURIComponent(trimmed)}`,
          {
            method: "GET",
            headers: { Accept: "application/json" },
            cache: "no-store",
          },
        );
        const data = await res.json().catch(() => ({}));

        if (res.status === 429) {
          const waitSec = parseRetryAfterSeconds(
            res.headers.get("Retry-After"),
          );
          setRetryAfterSec(waitSec);
          setErrorText(data?.error?.message || copy.rateLimited);
          return;
        }

        if (res.status === 404) {
          setResult(null);
          setErrorText(copy.notFound);
          return;
        }

        if (res.status === 400) {
          setResult(null);
          setErrorText(data?.error?.message || copy.invalidFormat);
          return;
        }

        if (res.ok && data?.id) {
          const next: TrackedSubmissionStatus = {
            id: String(data.id),
            status: data.status as CorrectionStatus,
            templeName: String(data.templeName || "Temple Submission"),
            category: String(data.category || "other"),
            submittedAt: String(data.submittedAt || ""),
            reviewedAt: data.reviewedAt ? String(data.reviewedAt) : null,
          };
          setResult(next);
          setKnownStatuses((prev) => ({ ...prev, [next.id]: next.status }));
          setRetryAfterSec(0);
        } else {
          setResult(null);
          setErrorText(data?.error?.message || copy.genericError);
        }
      } catch {
        setErrorText(copy.networkError);
      } finally {
        setLoading(false);
      }
    },
    [copy],
  );

  useEffect(() => {
    const trimmed = initialReferenceId.trim();
    if (!trimmed) return;
    const timer = window.setTimeout(() => {
      setReferenceInput(trimmed);
      void lookupStatus(trimmed);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [initialReferenceId, lookupStatus]);

  useEffect(() => {
    if (retryAfterSec <= 0) return;
    const timer = window.setInterval(() => {
      setRetryAfterSec((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [retryAfterSec]);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    void lookupStatus(referenceInput);
  };

  const handleSelectRecent = (item: RecentSubmissionItem) => {
    setReferenceInput(item.id);
    void lookupStatus(item.id);
  };

  const step1Done =
    result !== null &&
    (result.status === "in_review" ||
      result.status === "approved" ||
      result.status === "rejected");
  const step1Active = result !== null && result.status === "pending";

  const step2Done =
    result !== null &&
    (result.status === "approved" || result.status === "rejected");
  const step2Active = result !== null && result.status === "in_review";

  const step3Final =
    result !== null &&
    (result.status === "approved" || result.status === "rejected");

  const decisionLabel =
    result?.status === "approved"
      ? copy.statuses.approved
      : result?.status === "rejected"
        ? copy.statuses.rejected
        : copy.decisionUpcoming;

  const reviewedDateLabel = result?.reviewedAt
    ? formatDateLabel(result.reviewedAt, language)
    : null;
  const statusNote = result ? copy.notes[result.status](reviewedDateLabel) : "";

  return (
    <div
      id="tabpanel-track"
      role="tabpanel"
      aria-labelledby="tab-track"
      data-testid="track-status-panel"
      className="p-6 sm:p-8"
    >
      {/* Lookup Form Row */}
      <form onSubmit={handleSubmit} noValidate className="mb-6">
        <label
          htmlFor="archival-ref-id"
          lang={langAttr}
          className="block text-xs font-bold uppercase tracking-wider mb-2"
          style={{ color: "var(--color-text-primary)" }}
        >
          {copy.refIdLabel}
        </label>
        <div className="flex flex-col sm:flex-row gap-3">
          <input
            id="archival-ref-id"
            data-testid="status-lookup-input"
            type="text"
            value={referenceInput}
            onChange={(e) => {
              setReferenceInput(e.target.value);
              if (errorText) setErrorText(null);
            }}
            placeholder="01947c2e-8a11-7d2f-b34a-9f12c0e5a811"
            className="flex-1 min-h-[44px] px-3.5 py-2.5 text-sm rounded-sm border bg-transparent"
            style={{
              fontFamily: "var(--font-mono)",
              borderColor: errorText
                ? "var(--color-accent)"
                : "var(--color-border)",
              color: "var(--color-text-primary)",
            }}
          />
          <button
            type="submit"
            data-testid="status-lookup-submit"
            disabled={loading || retryAfterSec > 0}
            className="min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-sm transition-opacity hover:opacity-90 disabled:opacity-50 shrink-0"
            style={{
              backgroundColor: "var(--color-accent)",
              color: "var(--color-surface)",
            }}
          >
            <Search size={15} aria-hidden="true" />
            <span lang={langAttr}>
              {loading
                ? copy.checkingButton
                : retryAfterSec > 0
                  ? formatWaitDuration(retryAfterSec)
                  : copy.checkButton}
            </span>
          </button>
        </div>
      </form>

      {/* Rate limit or validation/not-found error banner */}
      {retryAfterSec > 0 && (
        <div
          role="alert"
          lang={langAttr}
          className="mb-6 p-4 rounded-sm border flex items-start gap-3 text-sm leading-relaxed"
          style={{
            backgroundColor: "var(--color-status-unverified-wash)",
            borderColor: "var(--color-status-unverified)",
            color: "var(--color-text-primary)",
          }}
        >
          <Clock
            size={18}
            className="shrink-0 mt-0.5"
            style={{ color: "var(--color-ev-tradition)" }}
            aria-hidden="true"
          />
          <p>{copy.rateLimitBanner(formatWaitDuration(retryAfterSec))}</p>
        </div>
      )}

      {errorText && retryAfterSec === 0 && (
        <div
          role="alert"
          lang={langAttr}
          data-testid="status-lookup-error"
          className="mb-6 p-4 rounded-sm border flex items-start gap-3 text-sm leading-relaxed"
          style={{
            backgroundColor: "var(--color-accent-soft)",
            borderColor: "var(--color-accent)",
            color: "var(--color-text-primary)",
          }}
        >
          <AlertCircle
            size={18}
            className="shrink-0 mt-0.5"
            style={{ color: "var(--color-accent)" }}
            aria-hidden="true"
          />
          <p>{errorText}</p>
        </div>
      )}

      {/* Structured Result Panel on Sunken Parchment Surface */}
      {result && (
        <div
          data-testid="status-result-card"
          className="rounded-sm border p-6 mb-7"
          style={{
            backgroundColor: "var(--color-surface-alt)",
            borderColor: "var(--color-border)",
          }}
        >
          {/* Temple Title & Metadata */}
          <div className="mb-6 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
            <div>
              <h2
                data-testid="status-result-temple"
                className="text-xl sm:text-2xl font-normal mb-1"
                style={{
                  fontFamily: "var(--font-display)",
                  color: "var(--color-text-primary)",
                }}
              >
                {result.templeName}
              </h2>
              <p
                lang={langAttr}
                className="text-xs sm:text-sm"
                style={{ color: "var(--color-text-muted)" }}
              >
                {getCategoryLabel(result.category, language)} ·{" "}
                {copy.submittedPrefix}{" "}
                {formatDateLabel(result.submittedAt, language)}
              </p>
            </div>
            <span
              data-testid="status-result-badge"
              lang={langAttr}
              className="inline-flex items-center px-2.5 py-1 rounded-xs text-xs font-semibold border shrink-0 w-fit"
              style={getStatusPillStyles(result.status)}
            >
              {copy.statuses[result.status]}
            </span>
          </div>

          {/* Horizontal 3-Step Editorial Progress Bar */}
          <div
            data-testid="editorial-progress-stepper"
            aria-label={copy.stepperLabel}
            className="mb-6"
          >
            <ol className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-0">
              {/* Step 1: Pending */}
              <li className="flex items-center gap-2.5 shrink-0">
                <span
                  className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-semibold shrink-0 border-2"
                  style={
                    step1Done
                      ? {
                          backgroundColor: "var(--color-accent)",
                          borderColor: "var(--color-accent)",
                          color: "var(--color-surface)",
                        }
                      : step1Active
                        ? {
                            backgroundColor: "var(--color-surface)",
                            borderColor: "var(--color-accent)",
                            color: "var(--color-accent)",
                          }
                        : {
                            backgroundColor: "var(--color-surface)",
                            borderColor: "var(--color-border-hover)",
                            color: "var(--color-text-muted)",
                          }
                  }
                >
                  {step1Done ? <Check size={14} aria-hidden="true" /> : "1"}
                </span>
                <span
                  lang={langAttr}
                  className="text-xs font-semibold"
                  style={{
                    color: step1Active
                      ? "var(--color-accent)"
                      : "var(--color-text-primary)",
                  }}
                >
                  {copy.statuses.pending}
                </span>
              </li>

              {/* Connector 1 */}
              <li
                aria-hidden="true"
                className="hidden sm:block flex-1 h-px mx-3"
                style={{
                  backgroundColor: step1Done
                    ? "var(--color-accent)"
                    : "var(--color-border-hover)",
                }}
              />

              {/* Step 2: In Review */}
              <li className="flex items-center gap-2.5 shrink-0">
                <span
                  className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-semibold shrink-0 border-2"
                  style={
                    step2Done
                      ? {
                          backgroundColor: "var(--color-accent)",
                          borderColor: "var(--color-accent)",
                          color: "var(--color-surface)",
                        }
                      : step2Active
                        ? {
                            backgroundColor: "var(--color-surface)",
                            borderColor: "var(--color-accent)",
                            color: "var(--color-accent)",
                          }
                        : {
                            backgroundColor: "var(--color-surface)",
                            borderColor: "var(--color-border-hover)",
                            color: "var(--color-text-muted)",
                          }
                  }
                >
                  {step2Done ? <Check size={14} aria-hidden="true" /> : "2"}
                </span>
                <span
                  lang={langAttr}
                  className="text-xs font-semibold"
                  style={{
                    color: step2Active
                      ? "var(--color-accent)"
                      : step2Done
                        ? "var(--color-text-primary)"
                        : "var(--color-text-muted)",
                  }}
                >
                  {copy.statuses.in_review}
                </span>
              </li>

              {/* Connector 2 */}
              <li
                aria-hidden="true"
                className="hidden sm:block flex-1 h-px mx-3"
                style={{
                  backgroundColor: step2Done
                    ? result.status === "approved"
                      ? "var(--color-status-verified)"
                      : "var(--color-border-hover)"
                    : "var(--color-border)",
                }}
              />

              {/* Step 3: Decision (Approved or Rejected) */}
              <li className="flex items-center gap-2.5 shrink-0">
                <span
                  className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-semibold shrink-0 border-2"
                  style={
                    step3Final && result.status === "approved"
                      ? {
                          backgroundColor: "var(--color-status-verified)",
                          borderColor: "var(--color-status-verified)",
                          color: "var(--color-surface)",
                        }
                      : step3Final && result.status === "rejected"
                        ? {
                            backgroundColor: "var(--color-text-muted)",
                            borderColor: "var(--color-text-muted)",
                            color: "var(--color-surface)",
                          }
                        : {
                            backgroundColor: "var(--color-surface)",
                            borderColor: "var(--color-border)",
                            color: "var(--color-text-muted)",
                          }
                  }
                >
                  {step3Final && result.status === "approved" ? (
                    <Check size={14} aria-hidden="true" />
                  ) : (
                    "3"
                  )}
                </span>
                <span
                  lang={langAttr}
                  className="text-xs font-semibold"
                  style={{
                    color:
                      step3Final && result.status === "approved"
                        ? "var(--color-status-verified)"
                        : step3Final
                          ? "var(--color-text-primary)"
                          : "var(--color-text-muted)",
                  }}
                >
                  {decisionLabel}
                </span>
              </li>
            </ol>
          </div>

          {/* Calm Status Note */}
          <p
            data-testid="status-result-note"
            lang={langAttr}
            className="text-xs sm:text-sm leading-relaxed border-t pt-4"
            style={{
              color: "var(--color-text-muted)",
              borderColor: "var(--color-border)",
            }}
          >
            {statusNote}
          </p>
        </div>
      )}

      {/* Hairline Divider */}
      <hr
        className="border-t my-7"
        style={{ borderColor: "var(--color-border)" }}
      />

      {/* Recent Submissions Section */}
      <div data-testid="recent-submissions-section">
        <div className="flex items-center justify-between gap-2 mb-3">
          <h3
            lang={langAttr}
            className="text-xs font-bold uppercase tracking-wider"
            style={{ color: "var(--color-text-primary)" }}
          >
            {copy.recentTitle}
          </h3>
          {recentSubmissions.length > 0 && (
            <button
              type="button"
              data-testid="clear-recent-submissions"
              onClick={onClearHistory}
              className="min-h-[44px] inline-flex items-center px-2 text-xs font-medium transition-opacity hover:opacity-80"
              style={{ color: "var(--color-text-muted)" }}
            >
              <span lang={langAttr}>{copy.clearHistory}</span>
            </button>
          )}
        </div>

        {recentSubmissions.length === 0 ? (
          <div
            data-testid="recent-submissions-empty"
            lang={langAttr}
            className="rounded-sm border p-5 text-sm"
            style={{
              backgroundColor: "var(--color-surface-alt)",
              borderColor: "var(--color-border)",
              color: "var(--color-text-muted)",
            }}
          >
            {copy.emptyHistory}
          </div>
        ) : (
          <div
            className="divide-y rounded-sm border overflow-hidden"
            style={{
              backgroundColor: "var(--color-surface)",
              borderColor: "var(--color-border)",
            }}
          >
            {recentSubmissions.map((item) => {
              const liveStatus = knownStatuses[item.id];
              const isSelected = result?.id === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  data-testid="recent-submission-row"
                  onClick={() => handleSelectRecent(item)}
                  className="w-full min-h-[48px] px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-left transition-colors hover:bg-[var(--color-surface-alt)]"
                  style={{
                    borderColor: "var(--color-border)",
                    backgroundColor: isSelected
                      ? "var(--color-surface-alt)"
                      : "transparent",
                  }}
                >
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm min-w-0">
                    <span
                      className="font-medium truncate"
                      style={{ color: "var(--color-text-primary)" }}
                    >
                      {item.templeName}
                    </span>
                    <span style={{ color: "var(--color-text-muted)" }}>·</span>
                    <span
                      className="text-xs tabular-nums"
                      style={{
                        fontFamily: "var(--font-mono)",
                        color: "var(--color-text-muted)",
                      }}
                    >
                      {formatShortReferenceId(item.id)}
                    </span>
                  </div>
                  <span
                    lang={langAttr}
                    className="inline-flex items-center px-2 py-0.5 rounded-xs text-xs font-medium border shrink-0 w-fit"
                    style={
                      liveStatus
                        ? getStatusPillStyles(liveStatus)
                        : {
                            backgroundColor: "var(--color-surface-alt)",
                            color: "var(--color-text-muted)",
                            borderColor: "var(--color-border)",
                          }
                    }
                  >
                    {liveStatus
                      ? copy.statuses[liveStatus]
                      : formatDateLabel(item.submittedAt, language)}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
