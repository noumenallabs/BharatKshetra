import Link from "next/link";
import type { ReactNode } from "react";
import { Button, buttonClassName } from "./button";

export interface EmptyStateProps {
  title?: ReactNode;
  message: ReactNode;
  actionLabel?: string;
  onAction?: () => void;
  actionHref?: string;
  actionIcon?: ReactNode;
  icon?: ReactNode;
  align?: "inline" | "center";
  className?: string;
}

/**
 * Canonical Gazetteer empty state primitive: plain guidance sentence with one
 * primary ink-filled action.
 * Spec: docs/design/gazetteer-for-pilgrims.md §5.10.
 */
export function EmptyState({
  title,
  message,
  actionLabel,
  onAction,
  actionHref,
  actionIcon,
  icon,
  align = "inline",
  className,
}: EmptyStateProps) {
  const actionElement =
    actionLabel && actionHref ? (
      <Link
        href={actionHref}
        className={buttonClassName({
          variant: "primary",
          className: "shrink-0 no-underline",
        })}
      >
        {actionIcon}
        <span>{actionLabel}</span>
      </Link>
    ) : actionLabel && onAction ? (
      <Button variant="primary" onClick={onAction} className="shrink-0">
        {actionIcon}
        <span>{actionLabel}</span>
      </Button>
    ) : null;

  if (align === "center") {
    return (
      <div
        className={[
          "border border-border bg-surface px-6 py-12 text-center",
          className,
        ]
          .filter(Boolean)
          .join(" ")}
      >
        {icon ? <div className="mb-3 flex justify-center">{icon}</div> : null}
        {title ? (
          <h2 className="m-0 mb-2 font-display text-xl font-normal text-text-primary">
            {title}
          </h2>
        ) : null}
        <p className="mx-auto m-0 max-w-[460px] text-sm leading-relaxed text-text-muted">
          {message}
        </p>
        {actionElement ? (
          <div className="mt-5 flex justify-center">{actionElement}</div>
        ) : null}
      </div>
    );
  }

  return (
    <div
      className={[
        "flex flex-col items-start justify-between gap-4 rounded-[4px] border border-border bg-surface p-5 sm:flex-row sm:items-center",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <div className="min-w-0">
        {title ? (
          <h3 className="m-0 mb-1 text-sm font-semibold text-text-primary">
            {title}
          </h3>
        ) : null}
        <p className="m-0 text-sm leading-relaxed text-text-muted">{message}</p>
      </div>
      {actionElement}
    </div>
  );
}
