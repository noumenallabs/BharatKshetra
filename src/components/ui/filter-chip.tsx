import type { ButtonHTMLAttributes, Ref } from "react";

export interface FilterChipProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  selected?: boolean;
  ref?: Ref<HTMLButtonElement>;
}

/**
 * Canonical Gazetteer filter chip primitive.
 * - Visual height: 34px, 4px radius, text-only.
 * - Touch target floor: 44px via expanded vertical hit area (`before:-inset-y-[5px]`).
 * - Unselected: 1px muted ink outline on raised parchment.
 * - Selected: uniform ink fill with paper text across all groups.
 * Spec: docs/design/gazetteer-for-pilgrims.md §5.9.
 */
export function FilterChip({
  selected = false,
  type = "button",
  className,
  ref,
  ...rest
}: FilterChipProps) {
  const classes = [
    "bk-focus-ring relative inline-flex h-[34px] items-center justify-center rounded-[4px] border px-3.5 text-[13px] font-semibold leading-none transition-colors duration-150 disabled:opacity-50 disabled:cursor-not-allowed",
    "before:content-[''] before:absolute before:-inset-y-[5px] before:inset-x-0",
    selected
      ? "border-text-primary bg-text-primary text-surface"
      : "border-text-muted bg-surface text-text-primary hover:border-border-strong hover:bg-surface-alt",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <button
      ref={ref}
      type={type}
      aria-pressed={selected}
      className={classes}
      {...rest}
    />
  );
}
