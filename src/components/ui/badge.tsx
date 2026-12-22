import type { HTMLAttributes } from "react";

export type BadgeVariant = "outline" | "unverified" | "correction";

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
}

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  // Source-attributed ("From records") or community pin ("Community pin").
  outline: "border-border-strong bg-surface text-text-primary",
  // Unverified, stale, expired, or disputed schedule hours.
  unverified:
    "border-status-unverified bg-status-unverified-wash text-text-primary",
  // Under correction (`correction_required`).
  correction: "border-accent bg-surface text-accent",
};

/**
 * Canonical Gazetteer status badge primitive.
 * Pill radius (`9999px`) reserved exclusively for status badges.
 * Spec: docs/design/gazetteer-for-pilgrims.md §3.5, §4.
 */
export function Badge({ variant = "outline", className, ...rest }: BadgeProps) {
  const classes = [
    "inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold leading-snug",
    VARIANT_CLASSES[variant],
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return <span className={classes} {...rest} />;
}
