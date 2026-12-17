import * as React from "react";
import styles from "./ui.module.css";

export type StatusBadgeVariant =
  "neutral" | "ink" | "unverified" | "correction" | "verified";
export type StatusBadgeShape = "pill" | "square";

const variantClass: Record<StatusBadgeVariant, string> = {
  neutral: styles.badgeNeutral,
  ink: styles.badgeInk,
  unverified: styles.badgeUnverified,
  correction: styles.badgeCorrection,
  verified: styles.badgeVerified,
};

export interface StatusBadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: StatusBadgeVariant;
  shape?: StatusBadgeShape;
}

export function StatusBadge({
  variant = "neutral",
  shape = "pill",
  className,
  ...props
}: StatusBadgeProps) {
  return (
    <span
      className={[
        styles.badge,
        variantClass[variant],
        shape === "square" ? styles.badgeSquare : "",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      {...props}
    />
  );
}
