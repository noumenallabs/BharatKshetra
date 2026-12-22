"use client";

import React from "react";
import { AlertCircle, Info, X } from "lucide-react";

export interface InlineFeedbackBannerProps {
  variant: "error" | "status" | "warning" | "info";
  message: string;
  title?: string;
  actionLabel?: string;
  onAction?: () => void;
  onRetry?: () => void;
  retryLabel?: string;
  secondaryAction?: React.ReactNode;
  onDismiss?: () => void;
  className?: string;
}

/**
 * Shared Gazetteer inline feedback banner.
 * Uses role="alert" for errors and role="status" for status/warning updates.
 */
export function InlineFeedbackBanner({
  variant,
  message,
  title,
  actionLabel,
  onAction,
  onRetry,
  retryLabel = "Try again",
  secondaryAction,
  onDismiss,
  className = "",
}: InlineFeedbackBannerProps) {
  const isError = variant === "error";
  const isWarning = variant === "warning";
  const resolvedAction = onAction ?? onRetry;
  const resolvedActionLabel = actionLabel ?? retryLabel;

  const borderColor = isWarning
    ? "var(--color-status-unverified)"
    : "var(--color-border)";
  const accentBarColor = isError
    ? "var(--color-accent)"
    : isWarning
      ? "var(--color-status-unverified)"
      : "var(--color-border-strong)";
  const backgroundColor = isWarning
    ? "var(--color-status-unverified-wash)"
    : "var(--color-surface)";
  const iconColor = isError
    ? "var(--color-accent)"
    : "var(--color-text-primary)";

  return (
    <div
      role={isError ? "alert" : "status"}
      aria-live={isError ? "assertive" : "polite"}
      aria-atomic="true"
      className={`flex items-start justify-between gap-3 rounded-none px-4 py-3 ${className}`}
      style={{
        backgroundColor,
        border: `1px solid ${borderColor}`,
        borderLeft: `4px solid ${accentBarColor}`,
        color: "var(--color-text-primary)",
      }}
    >
      <div className="flex min-w-0 flex-1 items-start gap-2.5">
        {isError ? (
          <AlertCircle
            size={18}
            aria-hidden="true"
            className="mt-0.5 shrink-0"
            style={{ color: iconColor }}
          />
        ) : (
          <Info
            size={18}
            aria-hidden="true"
            className="mt-0.5 shrink-0"
            style={{ color: iconColor }}
          />
        )}
        <div className="min-w-0 flex-1 text-[14px] leading-[1.45]">
          {title ? (
            <p
              className="m-0 font-semibold"
              style={{ color: "var(--color-text-primary)" }}
            >
              {title}
            </p>
          ) : null}
          <p className="m-0" style={{ color: "var(--color-text-primary)" }}>
            {message}
          </p>
          {secondaryAction ? (
            <div className="mt-4 flex flex-wrap items-center gap-4">
              {resolvedAction ? (
                <button
                  type="button"
                  onClick={resolvedAction}
                  className="inline-flex min-h-[44px] items-center justify-center rounded-none border px-3.5 py-1.5 text-[13px] font-semibold bg-surface text-text-primary cursor-pointer transition-colors hover:bg-text-primary hover:text-surface"
                  style={{ borderColor: "var(--color-border-strong)" }}
                >
                  {resolvedActionLabel}
                </button>
              ) : null}
              {secondaryAction}
            </div>
          ) : null}
        </div>
      </div>

      {(!secondaryAction && resolvedAction) || onDismiss ? (
        <div className="flex shrink-0 items-center gap-2">
          {!secondaryAction && resolvedAction ? (
            <button
              type="button"
              onClick={resolvedAction}
              className="inline-flex min-h-[44px] items-center justify-center rounded-sm border px-3 py-1.5 text-[13px] font-semibold bg-surface text-text-primary cursor-pointer"
              style={{ borderColor: "var(--color-border-strong)" }}
            >
              {resolvedActionLabel}
            </button>
          ) : null}

          {onDismiss ? (
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Dismiss message"
              className="-mt-1.5 -mr-2 inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-sm bg-transparent border-0"
              style={{ color: "var(--color-text-muted)" }}
            >
              <X size={16} aria-hidden="true" />
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
