import * as React from "react";

function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ");
}

// ---------------------------------------------------------------------------
// Card — Tailwind primitive using globals.css vars
// Mirrors public Tailwind tokens; keeps admin visually unified with canvas.
// Usage: <Card borderColor="lightSandalwood" leftAccent="kumkum" padding="md">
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
  lightSandalwood: "border-[var(--color-light-sandalwood)]",
  sandalwood: "border-[var(--color-sandalwood)]",
  paleSandalwood: "border-[var(--color-pale-sandalwood)]",
  default: "border-[var(--color-light-sandalwood)]",
};

const accentMap: Record<CardAccent, string> = {
  kumkum: "border-l-4 border-l-[var(--color-kumkum)]",
  agedBrass: "border-l-4 border-l-[var(--color-aged-brass)]",
  sandalwood: "border-l-4 border-l-[var(--color-sandalwood)]",
  none: "",
};

export function Card({
  children,
  className,
  padding = "md",
  borderColor = "lightSandalwood",
  leftAccent = "none",
  ...props
}: CardProps) {
  return (
    <div
      className={cn(
        "rounded-sm border bg-[var(--color-jasmine-raised)] shadow-[0_1px_3px_rgba(51,40,32,0.05)]",
        borderMap[borderColor],
        leftAccent !== "none" ? accentMap[leftAccent] : "",
        paddingMap[padding],
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Field — label + control + hint/error, token-aligned
// Replaces repeated <label style> + <input style borderColor> clusters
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
        className="block text-xs font-bold tracking-tight text-[var(--color-black-stone)]"
      >
        {label}
        {required ? <span className="ml-1 text-[var(--color-kumkum)]">*</span> : null}
      </label>
      {children}
      {error ? (
        <p className="text-[11px] font-medium text-[var(--color-kumkum)]" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="text-[11px] leading-snug text-[var(--color-soft-stone)]">{hint}</p>
      ) : null}
    </div>
  );
}

// Shared input class for admin forms — use inside <Field>
export const fieldInputClass =
  "w-full rounded-sm border border-[var(--color-light-sandalwood)] bg-[var(--color-jasmine-raised)] px-3 py-2 text-sm text-[var(--color-black-stone)] placeholder:text-[var(--color-soft-stone)] focus:outline-none focus:ring-1 focus:ring-[var(--color-kumkum)] focus:border-[var(--color-kumkum)] transition-colors";

export const fieldSelectClass = fieldInputClass;
export const fieldTextareaClass = cn(fieldInputClass, "min-h-[80px] resize-y");

// ---------------------------------------------------------------------------
// Pill — badge / tag primitive
// Variants map to globals.css palette; keeps 300+ inline pill styles unified.
// ---------------------------------------------------------------------------

type PillVariant = "default" | "muted" | "accent" | "alert" | "success" | "warning" | "outline";
type PillSize = "sm" | "md";

export interface PillProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: PillVariant;
  size?: PillSize;
}

const pillVariantMap: Record<PillVariant, string> = {
  default:
    "bg-[var(--color-pale-sandalwood)] text-[var(--color-soft-stone)] border border-[var(--color-light-sandalwood)]",
  muted:
    "bg-[var(--color-jasmine-raised)] text-[var(--color-soft-stone)] border border-[var(--color-light-sandalwood)]",
  accent: "bg-[var(--color-kumkum)] text-white border border-transparent",
  alert: "bg-[var(--color-kumkum)] text-white border border-transparent",
  success: "bg-emerald-600 text-white border border-transparent",
  warning:
    "bg-[var(--color-aged-brass)] text-white border border-transparent",
  outline:
    "bg-transparent text-[var(--color-soft-stone)] border border-[var(--color-light-sandalwood)]",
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
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
}

// ---------------------------------------------------------------------------
// NotSavedNotice — says plainly that a section only edits this browser tab.
// Usage: <NotSavedNotice>District edits aren't saved to the server yet.</NotSavedNotice>
// ---------------------------------------------------------------------------

export function NotSavedNotice({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <p
      role="note"
      className={cn(
        "mt-2.5 mb-0 max-w-xl rounded-xs border border-l-4 border-[var(--color-light-sandalwood)] border-l-[var(--color-aged-brass)] bg-[var(--color-pale-sandalwood)] px-3 py-2 text-xs leading-relaxed text-[var(--color-black-stone)]",
        className,
      )}
    >
      {children}
    </p>
  );
}

export {
  AdminModal,
  AdminModalClose,
  AdminModalDescription,
  AdminModalTitle,
  type AdminModalProps,
} from "@/components/ui/dialog";
