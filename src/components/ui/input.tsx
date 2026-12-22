import type { InputHTMLAttributes, ReactNode, Ref } from "react";

export type InputSize = "md" | "lg";

/**
 * Canonical Gazetteer input styling: 1.5px ink border, 4px radius, raised paper fill,
 * 44px minimum touch target floor, and 2px kumkum focus ring via global `:focus-visible`.
 * Spec: docs/design/gazetteer-for-pilgrims.md §3.5, §5.2.
 */
export const GAZETTEER_INPUT_CLASS =
  "bk-focus-ring w-full min-h-[var(--touch-target-min)] rounded-[4px] border-[1.5px] border-border-strong bg-surface text-base text-text-primary placeholder:text-text-muted transition-colors duration-150 disabled:opacity-50 disabled:cursor-not-allowed";

const INPUT_SIZE_CLASSES: Record<InputSize, string> = {
  md: "h-11 px-3.5 py-2",
  lg: "h-12 px-4 py-2.5",
};

export interface InputProps extends Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "size"
> {
  size?: InputSize;
  leadingIcon?: ReactNode;
  trailingSlot?: ReactNode;
  wrapperClassName?: string;
  ref?: Ref<HTMLInputElement>;
}

/**
 * Canonical Gazetteer text input primitive with optional leading icon and trailing slot.
 */
export function Input({
  size = "md",
  leadingIcon,
  trailingSlot,
  wrapperClassName,
  className,
  ref,
  ...rest
}: InputProps) {
  const inputClasses = [
    GAZETTEER_INPUT_CLASS,
    INPUT_SIZE_CLASSES[size],
    leadingIcon ? "pl-10" : undefined,
    trailingSlot ? "pr-11" : undefined,
    className,
  ]
    .filter(Boolean)
    .join(" ");

  if (!leadingIcon && !trailingSlot) {
    return <input ref={ref} className={inputClasses} {...rest} />;
  }

  return (
    <div
      className={["relative flex items-center", wrapperClassName]
        .filter(Boolean)
        .join(" ")}
    >
      {leadingIcon ? (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-3.5 inline-flex items-center text-text-muted"
        >
          {leadingIcon}
        </span>
      ) : null}
      <input ref={ref} className={inputClasses} {...rest} />
      {trailingSlot ? (
        <span className="absolute right-1.5 inline-flex items-center">
          {trailingSlot}
        </span>
      ) : null}
    </div>
  );
}
