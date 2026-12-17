import * as React from "react";

function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ");
}

// ---------------------------------------------------------------------------
// Card — Gazetteer hairline frame using canonical semantic tokens
// ---------------------------------------------------------------------------

type CardPadding = "none" | "sm" | "md" | "lg";
type CardBorder = "lightSandalwood" | "sandalwood" | "paleSandalwood" | "default";
type CardAccent = "kumkum" | "agedBrass" | "sandalwood" | "none";

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  padding?: CardPadding;
  borderColor?: CardBorder;
  leftAccent?: CardAccent;
}

const paddingMap: Record<CardPadding, string> = {
  none: "p-0",
  sm: "p-3",
  md: "p-4 sm:p-5",
  lg: "p-6",
};

const borderMap: Record<CardBorder, string> = {
  lightSandalwood: "border-[var(--color-border)]",
  sandalwood: "border-[var(--color-border-muted)]",
  paleSandalwood: "border-[var(--color-border)]",
  default: "border-[var(--color-border)]",
};

const accentMap: Record<CardAccent, string> = {
  kumkum: "border-l-4 border-l-[var(--color-accent)]",
  agedBrass: "border-l-4 border-l-[var(--color-brass)]",
  sandalwood: "border-l-4 border-l-[var(--color-border-muted)]",
  none: "",
};

export function Card({
  children,
  className,
  padding = "md",
  borderColor = "default",
  leftAccent = "none",
  ...props
}: CardProps) {
  return (
    <div
      className={cn(
        "border bg-[var(--color-surface)]",
        borderMap[borderColor],
        leftAccent !== "none" ? accentMap[leftAccent] : "",
        paddingMap[padding],
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Field — label + control + hint/error, semantic token-aligned
// ---------------------------------------------------------------------------

export interface FieldProps {
  label: string;
  htmlFor?: string;
  hint?: string;
  error?: string;
  required?: boolean;
  className?: string;
  children: React.ReactNode;
  id?: string;
}

export function Field({
  label,
  htmlFor,
  hint,
  error,
  required,
  className,
  children,
  id,
}: FieldProps) {
  const labelId = htmlFor ?? id;
  return (
    <div className={cn("space-y-1.5", className)}>
      <label
        htmlFor={labelId}
        className="block text-xs font-bold tracking-tight text-[var(--color-text-primary)]"
      >
        {label}
        {required ? <span className="ml-1 text-[var(--color-accent)]">*</span> : null}
      </label>
      {children}
      {error ? (
        <p className="text-[11px] font-medium text-[var(--color-accent)]" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="text-[11px] leading-snug text-[var(--color-text-muted)]">{hint}</p>
      ) : null}
    </div>
  );
}

// Shared input class for admin forms — use inside <Field>
export const fieldInputClass =
  "w-full rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus:outline-none focus:ring-1 focus:ring-[var(--color-focus)] focus:border-[var(--color-focus)] transition-colors";

export const fieldSelectClass = fieldInputClass;
export const fieldTextareaClass = cn(fieldInputClass, "min-h-[80px] resize-y");

// ---------------------------------------------------------------------------
// Pill — badge / tag primitive using semantic tokens only
// ---------------------------------------------------------------------------

type PillVariant = "default" | "muted" | "accent" | "alert" | "success" | "warning" | "outline";
type PillSize = "sm" | "md";

export interface PillProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: PillVariant;
  size?: PillSize;
}

const pillVariantMap: Record<PillVariant, string> = {
  default:
    "bg-[var(--color-surface-alt)] text-[var(--color-text-muted)] border border-[var(--color-border)]",
  muted:
    "bg-[var(--color-surface)] text-[var(--color-text-muted)] border border-[var(--color-border)]",
  accent: "bg-[var(--color-accent)] text-[var(--color-text-inverse)] border border-transparent",
  alert: "bg-[var(--color-accent)] text-[var(--color-text-inverse)] border border-transparent",
  success:
    "bg-[var(--color-status-verified)] text-[var(--color-text-inverse)] border border-transparent",
  warning:
    "bg-[var(--color-status-unverified-wash)] text-[var(--color-text-primary)] border border-[var(--color-status-unverified)]",
  outline:
    "bg-transparent text-[var(--color-text-muted)] border border-[var(--color-border)]",
};

const pillSizeMap: Record<PillSize, string> = {
  sm: "px-2 py-0.5 text-[11px] font-semibold",
  md: "px-2.5 py-1 text-xs font-semibold",
};

export function Pill({
  children,
  className,
  variant = "default",
  size = "sm",
  ...props
}: PillProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center justify-center rounded-full leading-none whitespace-nowrap",
        pillVariantMap[variant],
        pillSizeMap[size],
        className,
      )}
      {...props}
    >
      {children}
    </span>
  );
}

// ---------------------------------------------------------------------------
// NotSavedNotice — says plainly that a section only edits this browser tab.
// ---------------------------------------------------------------------------

export function NotSavedNotice({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <p
      role="note"
      className={cn(
        "mt-2.5 mb-0 max-w-xl border border-l-4 border-[var(--color-border)] border-l-[var(--color-brass)] bg-[var(--color-surface-alt)] px-3 py-2 text-xs leading-relaxed text-[var(--color-text-primary)]",
        className,
      )}
    >
      {children}
    </p>
  );
}
