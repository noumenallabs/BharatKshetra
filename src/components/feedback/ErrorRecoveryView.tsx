"use client";

import React from "react";
import Link from "next/link";

export interface ErrorRecoveryViewProps {
  kicker?: string;
  heading: string;
  headingTe?: string;
  description: string;
  onRetry: () => void;
  retryLabel?: string;
  primaryLinkHref?: string;
  primaryLinkLabel?: string;
  secondaryLinkHref?: string;
  secondaryLinkLabel?: string;
  compact?: boolean;
}

/**
 * Shared Gazetteer recovery screen for App Router error boundaries.
 * Never renders raw error messages, stack traces, or internal codes.
 * Uses at most one kumkum mark (the primary recovery link) per view.
 */
export function ErrorRecoveryView({
  kicker = "Page error",
  heading,
  headingTe,
  description,
  onRetry,
  retryLabel = "Try again",
  primaryLinkHref = "/",
  primaryLinkLabel = "Back to the atlas",
  secondaryLinkHref,
  secondaryLinkLabel,
  compact = false,
}: ErrorRecoveryViewProps) {
  return (
    <section
      role="alert"
      aria-live="assertive"
      className={
        compact
          ? "w-full max-w-[680px] rounded-none p-6 sm:p-8"
          : "mx-auto flex w-full max-w-[680px] flex-col gap-5 px-5 py-16 sm:py-24"
      }
      style={
        compact
          ? {
              backgroundColor: "var(--color-surface)",
              border: "1px solid var(--color-border-strong)",
              color: "var(--color-text-primary)",
            }
          : { color: "var(--color-text-primary)" }
      }
    >
      <div className="flex flex-col gap-4">
        <p
          className="m-0 text-xs font-semibold uppercase tracking-[0.08em]"
          style={{ color: "var(--color-text-muted)" }}
        >
          {kicker}
        </p>

        <h1 className="font-display m-0 text-[28px] leading-[1.15] font-normal sm:text-[32px] sm:leading-[1.1]">
          {heading}
        </h1>

        {headingTe ? (
          <p
            lang="te"
            className="m-0 text-lg"
            style={{ color: "var(--color-text-muted)" }}
          >
            {headingTe}
          </p>
        ) : null}

        <p
          className="m-0 text-[15px] leading-normal"
          style={{ color: "var(--color-text-muted)" }}
        >
          {description}
        </p>

        <div className="mt-2 flex flex-wrap items-center gap-4">
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex min-h-[44px] items-center justify-center rounded-sm px-5 text-[15px] font-semibold sm:min-h-[48px]"
            style={{
              backgroundColor: "var(--color-text-primary)",
              color: "var(--color-canvas)",
              border: "1.5px solid var(--color-text-primary)",
            }}
          >
            {retryLabel}
          </button>

          <Link
            href={primaryLinkHref}
            className="inline-flex min-h-[44px] items-center text-[15px] font-medium hover:underline focus-visible:underline"
            style={{ color: "var(--color-accent)" }}
          >
            {primaryLinkLabel}
          </Link>

          {secondaryLinkHref && secondaryLinkLabel ? (
            <Link
              href={secondaryLinkHref}
              className="inline-flex min-h-[44px] items-center text-[15px] font-medium hover:underline focus-visible:underline"
              style={{ color: "var(--color-text-muted)" }}
            >
              {secondaryLinkLabel}
            </Link>
          ) : null}
        </div>
      </div>
    </section>
  );
}
