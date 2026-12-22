"use client";

import { useOptionalLanguage } from "@/context/LanguageContext";
import {
  formatLiveStatusLabel,
  isOpenNow,
  type ScheduleExceptionInput,
  type ScheduleWindowInput,
} from "@/lib/visit/freshness";
import { useMinuteClock } from "./use-minute-clock";
import styles from "./live-status-pill.module.css";

export interface LiveStatusPillProps {
  verificationStatus?: string | null;
  expiresAt?: string | null;
  windows?: readonly ScheduleWindowInput[] | null;
  exceptions?: readonly ScheduleExceptionInput[] | null;
  evidenceTier?: string | null;
  timezone?: string | null;
  locale?: "en" | "te";
  variant?: "full" | "compact";
  /** Render a neutral/caution pill when status is unknown (stale, disputed, expired, unverified). Defaults to true. */
  showUnknown?: boolean;
  /** When true, omit plain unverified pills and only render stale/disputed/expired ("Confirm locally"). */
  onlyCautionWhenUnknown?: boolean;
  className?: string;
  now?: Date;
}

export function LiveStatusPill({
  verificationStatus,
  expiresAt,
  windows,
  exceptions,
  evidenceTier,
  timezone,
  locale: propLocale,
  variant = "full",
  showUnknown = true,
  onlyCautionWhenUnknown = false,
  className,
  now: overrideNow,
}: LiveStatusPillProps) {
  const { language } = useOptionalLanguage();
  const locale = propLocale ?? language;
  const now = useMinuteClock(overrideNow);

  const status = isOpenNow({
    verificationStatus,
    expiresAt,
    windows,
    exceptions,
    evidenceTier,
    timezone,
    now,
  });

  if (status.state === "unknown") {
    if (!showUnknown) return null;
    const isCaution =
      status.reason === "stale" ||
      status.reason === "disputed" ||
      status.reason === "expired";
    if (onlyCautionWhenUnknown && !isCaution) return null;
  }

  const label = formatLiveStatusLabel(status, locale, variant);
  const stateClass =
    status.state === "open"
      ? styles.open
      : status.state === "opens_soon"
        ? styles.opensSoon
        : status.state === "closed"
          ? styles.closed
          : status.reason === "stale" ||
              status.reason === "disputed" ||
              status.reason === "expired"
            ? styles.caution
            : styles.unverified;

  return (
    <span
      className={[
        styles.pill,
        variant === "compact" ? styles.compact : "",
        stateClass,
        className ?? "",
      ]
        .filter(Boolean)
        .join(" ")}
      data-live-status={status.state}
      data-live-reason={status.reason}
      lang={locale === "te" ? "te" : undefined}
      suppressHydrationWarning
    >
      {label}
    </span>
  );
}
