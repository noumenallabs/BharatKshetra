import type { ButtonHTMLAttributes, Ref } from "react";

export type ButtonVariant = "primary" | "secondary" | "link" | "destructive";
export type ButtonSize = "md" | "lg";

export interface ButtonStyleOptions {
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
}

const BASE_CLASSES =
  "bk-focus-ring inline-flex items-center justify-center gap-2 font-semibold transition-colors duration-150 disabled:opacity-50 disabled:cursor-not-allowed";

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  // Primary: ink fill, raised paper text, 4px radius. Never kumkum fill.
  primary:
    "rounded-[4px] border-[1.5px] border-text-primary bg-text-primary text-surface hover:opacity-90",
  // Secondary: 1.5px ink outline, transparent fill.
  secondary:
    "rounded-[4px] border-[1.5px] border-border-strong bg-transparent text-text-primary hover:bg-surface-alt",
  // Text link: kumkum, no underline at rest, underline on hover and focus.
  link: "rounded-[4px] border-0 bg-transparent text-accent no-underline hover:text-accent-strong hover:underline focus-visible:underline underline-offset-4 px-1",
  // Destructive (admin only): kumkum outline, transparent fill.
  destructive:
    "rounded-[4px] border-[1.5px] border-accent bg-transparent text-accent hover:bg-accent-soft",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  md: "min-h-[var(--touch-target-min)] px-4 py-2 text-[14px] leading-5",
  lg: "min-h-[48px] px-5 py-2.5 text-[15px] leading-5",
};

const LINK_SIZE_CLASSES: Record<ButtonSize, string> = {
  md: "min-h-[var(--touch-target-min)] py-2 text-[14px] leading-5",
  lg: "min-h-[48px] py-2.5 text-[15px] leading-5",
};

/**
 * Computes canonical Gazetteer button classes for `<button>` or `<Link>` elements.
 * Spec: docs/design/gazetteer-for-pilgrims.md §5.8.
 */
export function buttonClassName({
  variant = "primary",
  size = "md",
  className,
}: ButtonStyleOptions = {}): string {
  const sizeClass =
    variant === "link" ? LINK_SIZE_CLASSES[size] : SIZE_CLASSES[size];
  return [BASE_CLASSES, VARIANT_CLASSES[variant], sizeClass, className]
    .filter(Boolean)
    .join(" ");
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  ref?: Ref<HTMLButtonElement>;
}

/**
 * Canonical Gazetteer button primitive.
 * - `primary`: ink fill with paper text (never kumkum fill)
 * - `secondary`: 1.5px ink outline with transparent fill
 * - `link`: kumkum text link, underlined on hover/focus
 * - `destructive`: admin-only 1.5px kumkum outline
 */
export function Button({
  variant = "primary",
  size = "md",
  type = "button",
  className,
  ref,
  ...rest
}: ButtonProps) {
  return (
    <button
      ref={ref}
      type={type}
      className={buttonClassName({ variant, size, className })}
      {...rest}
    />
  );
}
