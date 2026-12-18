"use client";

import Link from "next/link";
import { RefreshCw } from "lucide-react";

export interface InlineErrorSecondaryAction {
  label: string;
  onClick?: () => void;
  href?: string;
}

export interface InlineErrorStateProps {
  title: string;
  description?: string;
  locale?: "en" | "te";
  onRetry?: () => void;
  isRetrying?: boolean;
  retryLabel?: string;
  secondaryAction?: InlineErrorSecondaryAction;
  compact?: boolean;
  className?: string;
}

/**
 * Shared Gazetteer inline error panel with accessible alert semantics
 * (`role="alert"`) and an inline retry action.
 */
export function InlineErrorState({
  title,
  description,
  locale = "en",
  onRetry,
  isRetrying = false,
  retryLabel,
  secondaryAction,
  compact = false,
  className = "",
}: InlineErrorStateProps) {
  const resolvedRetryLabel =
    retryLabel ??
    (isRetrying
      ? locale === "te"
        ? "మళ్లీ ప్రయత్నిస్తోంది…"
        : "Trying again…"
      : locale === "te"
        ? "మళ్లీ ప్రయత్నించండి"
        : "Try again");

  return (
    <div
      role="alert"
      className={`rounded-sm ${compact ? "p-4" : "p-6"} ${className}`.trim()}
      style={{
        background: "var(--color-surface)",
        border: "1px solid var(--color-border)",
        color: "var(--color-text-primary)",
      }}
    >
      <p
        className="text-[11px] font-semibold uppercase tracking-[0.08em]"
        style={{ color: "var(--color-accent)", margin: "0 0 6px" }}
      >
        {locale === "te" ? "తాత్కాలిక అంతరాయం" : "Temporary issue"}
      </p>
      <h3
        className={
          compact ? "text-[15px] font-semibold" : "text-[17px] font-semibold"
        }
        style={{
          color: "var(--color-text-primary)",
          margin: description ? "0 0 6px" : "0 0 14px",
          lineHeight: 1.35,
        }}
      >
        {title}
      </h3>
      {description && (
        <p
          className={compact ? "text-[13px]" : "text-[14px]"}
          style={{
            color: "var(--color-text-muted)",
            margin: "0 0 16px",
            lineHeight: 1.55,
          }}
        >
          {description}
        </p>
      )}
      {(onRetry || secondaryAction) && (
        <div className="flex flex-wrap items-center gap-3">
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              disabled={isRetrying}
              className="inline-flex items-center gap-2 rounded-sm px-4 py-2 text-[13px] font-semibold transition-opacity disabled:opacity-70"
              style={{
                background: "var(--color-accent)",
                color: "var(--color-surface)",
                border: "1px solid var(--color-accent)",
              }}
            >
              <RefreshCw
                size={14}
                aria-hidden="true"
                className={isRetrying ? "animate-spin" : undefined}
              />
              <span>{resolvedRetryLabel}</span>
            </button>
          )}
          {secondaryAction &&
            (secondaryAction.href ? (
              <Link
                href={secondaryAction.href}
                className="text-[13px] font-medium hover:underline focus-visible:underline"
                style={{ color: "var(--color-accent)" }}
              >
                {secondaryAction.label}
              </Link>
            ) : (
              <button
                type="button"
                onClick={secondaryAction.onClick}
                className="bg-transparent border-0 p-0 text-[13px] font-medium hover:underline focus-visible:underline"
                style={{ color: "var(--color-accent)" }}
              >
                {secondaryAction.label}
              </button>
            ))}
        </div>
      )}
    </div>
  );
}
