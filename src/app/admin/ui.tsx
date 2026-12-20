"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft, Save, Search, X } from "lucide-react";
import { InlineFeedbackBanner } from "@/components/feedback/InlineFeedbackBanner";

function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ");
}

// ---------------------------------------------------------------------------
// Card — Tailwind primitive using globals.css vars
// Mirrors public Tailwind tokens; keeps admin visually unified with canvas.
// Usage: <Card borderColor="lightSandalwood" leftAccent="kumkum" padding="md">
// ---------------------------------------------------------------------------

type CardPadding = "none" | "sm" | "md" | "lg";
type CardBorder =
  "lightSandalwood" | "sandalwood" | "paleSandalwood" | "default";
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
  lightSandalwood: "border-border",
  sandalwood: "border-border-strong",
  paleSandalwood: "border-border",
  default: "border-border",
};

const accentMap: Record<CardAccent, string> = {
  kumkum: "border-l-4 border-l-accent",
  agedBrass: "border-l-4 border-l-accent-brass",
  sandalwood: "border-l-4 border-l-border-strong",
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
        "rounded-[4px] border bg-surface",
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
        className="block text-xs font-bold tracking-tight text-text-primary"
      >
        {label}
        {required ? <span className="ml-1 text-accent">*</span> : null}
      </label>
      {children}
      {error ? (
        <p className="text-[11px] font-medium text-accent" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="text-[11px] leading-snug text-text-muted">{hint}</p>
      ) : null}
    </div>
  );
}

// Shared input class for admin forms — use inside <Field>
export const fieldInputClass =
  "w-full rounded-[4px] border border-border bg-surface px-3 py-2 text-sm text-text-primary placeholder:text-text-muted focus:border-accent transition-colors";

export const fieldSelectClass = fieldInputClass;
export const fieldTextareaClass = cn(fieldInputClass, "min-h-[80px] resize-y");

// ---------------------------------------------------------------------------
// Pill — badge / tag primitive
// Variants map to globals.css palette; keeps 300+ inline pill styles unified.
// ---------------------------------------------------------------------------

type PillVariant =
  | "default"
  | "muted"
  | "accent"
  | "alert"
  | "success"
  | "warning"
  | "outline"
  | "custom";
type PillSize = "sm" | "md";

export interface PillProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: PillVariant;
  size?: PillSize;
}

const pillVariantMap: Record<PillVariant, string> = {
  default: "bg-surface-alt text-text-muted border border-border",
  muted: "bg-surface text-text-muted border border-border",
  accent: "bg-accent text-surface border border-transparent",
  alert: "bg-accent text-surface border border-transparent",
  success: "bg-status-verified text-surface border border-transparent",
  warning: "bg-accent-brass text-surface border border-transparent",
  outline: "bg-transparent text-text-muted border border-border",
  custom: "border",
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
// Usage: <NotSavedNotice>District edits aren't saved to the server yet.</NotSavedNotice>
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
        "mt-2.5 mb-0 max-w-xl rounded-[4px] border border-l-4 border-border border-l-accent-brass bg-surface-alt px-3 py-2 text-xs leading-relaxed text-text-primary",
        className,
      )}
    >
      {children}
    </p>
  );
}

// ---------------------------------------------------------------------------
// AdminPageHeader — shared page heading, subtitle, optional notice & CTA slot
// ---------------------------------------------------------------------------

export const adminPrimaryButtonClass =
  "flex items-center gap-2 px-4.5 py-2 bg-accent hover:bg-accent-strong text-surface border-0 rounded-sm text-[13px] font-semibold cursor-pointer shadow-sm transition-colors";

export interface AdminPageHeaderProps {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  notice?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}

export function AdminPageHeader({
  title,
  subtitle,
  notice,
  action,
  className,
}: AdminPageHeaderProps) {
  return (
    <div
      className={cn(
        "flex justify-between items-center mb-6 flex-wrap gap-4",
        className,
      )}
    >
      <div>
        <h1 className="font-telugu text-[28px] font-normal mb-1 text-text-primary">
          {title}
        </h1>
        {subtitle ? (
          <p className="text-text-muted text-[13px] m-0">{subtitle}</p>
        ) : null}
        {notice}
      </div>
      {action}
    </div>
  );
}

// ---------------------------------------------------------------------------
// AdminFilterBar — shared search + filter select toolbar
// ---------------------------------------------------------------------------

export const filterSelectClass =
  "px-3 py-2 bg-surface-alt border border-border rounded-sm text-[13px] text-text-primary cursor-pointer";

export interface AdminFilterBarProps {
  searchValue: string;
  onSearchChange: (value: string) => void;
  searchPlaceholder: string;
  clearable?: boolean;
  children?: React.ReactNode;
  trailing?: React.ReactNode;
  className?: string;
}

export function AdminFilterBar({
  searchValue,
  onSearchChange,
  searchPlaceholder,
  clearable = false,
  children,
  trailing,
  className,
}: AdminFilterBarProps) {
  return (
    <Card
      padding="none"
      className={cn(
        "rounded-md px-4.5 py-3.5 mb-6 flex gap-3 flex-wrap items-center justify-between",
        className,
      )}
    >
      <div className="flex gap-3 flex-[1_1_320px] flex-wrap">
        <div className="flex-[1_1_240px] flex items-center gap-2 bg-surface-alt border border-border rounded-sm px-3">
          <Search size={16} className="text-text-muted shrink-0" />
          <input
            type="text"
            placeholder={searchPlaceholder}
            value={searchValue}
            onChange={(e) => onSearchChange(e.target.value)}
            className="w-full py-2 bg-transparent border-0 outline-none text-[13px] text-text-primary"
          />
          {clearable && searchValue ? (
            <button
              type="button"
              onClick={() => onSearchChange("")}
              aria-label="Clear search"
              className="bg-transparent border-0 cursor-pointer text-text-muted hover:text-text-primary"
            >
              <X size={14} />
            </button>
          ) : null}
        </div>
        {children}
      </div>

      {trailing ? (
        <div className="flex items-center gap-3 text-xs text-text-muted">
          {trailing}
        </div>
      ) : null}
    </Card>
  );
}

// ---------------------------------------------------------------------------
// AdminModalForm & AdminModalFormFooter — standardized modal <form> layout
// ---------------------------------------------------------------------------

export interface AdminModalFormFooterProps {
  onCancel: () => void;
  cancelLabel?: string;
  submitLabel: string;
  submitIcon?: React.ReactNode;
  isSubmitting?: boolean;
  className?: string;
}

export function AdminModalFormFooter({
  onCancel,
  cancelLabel = "Cancel",
  submitLabel,
  submitIcon = <Save size={15} />,
  isSubmitting = false,
  className,
}: AdminModalFormFooterProps) {
  return (
    <div
      className={cn(
        "mt-4 pt-4 border-t border-border flex justify-end gap-2.5",
        className,
      )}
    >
      <button
        type="button"
        disabled={isSubmitting}
        onClick={onCancel}
        className="px-4 py-2 bg-surface-alt border border-border rounded-sm text-[13px] text-text-primary cursor-pointer hover:border-border-strong disabled:opacity-50"
      >
        {cancelLabel}
      </button>

      <button
        type="submit"
        disabled={isSubmitting}
        className="px-5 py-2 bg-accent hover:bg-accent-strong text-surface border-0 rounded-sm text-[13px] font-semibold cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
      >
        {submitIcon}
        <span>{submitLabel}</span>
      </button>
    </div>
  );
}

export interface AdminModalFormProps {
  onSubmit: (e: React.FormEvent<HTMLFormElement>) => void;
  noValidate?: boolean;
  error?: string | null;
  onDismissError?: () => void;
  onCancel: () => void;
  cancelLabel?: string;
  submitLabel: string;
  submitIcon?: React.ReactNode;
  isSubmitting?: boolean;
  children: React.ReactNode;
  className?: string;
}

export function AdminModalForm({
  onSubmit,
  noValidate,
  error,
  onDismissError,
  onCancel,
  cancelLabel,
  submitLabel,
  submitIcon,
  isSubmitting,
  children,
  className,
}: AdminModalFormProps) {
  return (
    <form
      onSubmit={onSubmit}
      noValidate={noValidate}
      className={cn(
        "flex-1 overflow-y-auto p-6 flex flex-col gap-4",
        className,
      )}
    >
      {error ? (
        <InlineFeedbackBanner
          variant="error"
          message={error}
          onDismiss={onDismissError}
        />
      ) : null}
      {children}
      <AdminModalFormFooter
        onCancel={onCancel}
        cancelLabel={cancelLabel}
        submitLabel={submitLabel}
        submitIcon={submitIcon}
        isSubmitting={isSubmitting}
      />
    </form>
  );
}

// ---------------------------------------------------------------------------
// AdminBackPageShell — shared back-navigation page container
// ---------------------------------------------------------------------------

export interface AdminBackPageShellProps {
  backHref: string;
  backLabel: string;
  children: React.ReactNode;
  className?: string;
}

export function AdminBackPageShell({
  backHref,
  backLabel,
  children,
  className,
}: AdminBackPageShellProps) {
  return (
    <div className={cn("max-w-[960px] space-y-5", className)}>
      <div className="flex items-center gap-3">
        <Link
          href={backHref}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm bg-surface border border-border text-[13px] font-medium text-text-primary no-underline hover:bg-surface-alt transition-colors"
        >
          <ArrowLeft size={15} />
          <span>{backLabel}</span>
        </Link>
      </div>
      {children}
    </div>
  );
}

export {
  AdminModal,
  AdminModalClose,
  AdminModalDescription,
  AdminModalTitle,
  type AdminModalProps,
} from "@/components/ui/dialog";
