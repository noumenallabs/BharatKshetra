"use client";

import {
  useLayoutEffect,
  useRef,
  type CSSProperties,
  type PointerEventHandler,
  type ReactNode,
} from "react";
import * as Dialog from "@radix-ui/react-dialog";
import * as VisuallyHidden from "@radix-ui/react-visually-hidden";

export const SheetDialogTitle = Dialog.Title;
export const SheetDialogDescription = Dialog.Description;
export const SheetDialogClose = Dialog.Close;

export interface SheetDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Accessible title announced to screen readers. When `visuallyHiddenTitle` is false, render `<SheetDialogTitle>` inside `children` instead. */
  title?: string;
  /** Optional accessible description rendered inside VisuallyHidden. */
  description?: string;
  /** Render `title` via `@radix-ui/react-visually-hidden` (default: true when `title` is provided). */
  visuallyHiddenTitle?: boolean;
  /** Class name applied to `Dialog.Content`. */
  contentClassName?: string;
  /** Class name applied to `Dialog.Overlay` (defaults to `"sheet-dialog-overlay"`). */
  overlayClassName?: string;
  /** Optional inline styles applied to `Dialog.Content`. */
  contentStyle?: CSSProperties;
  /** Optional pointer-down handler on `Dialog.Content`. */
  onPointerDown?: PointerEventHandler<HTMLDivElement>;
  /** Optional Radix open auto-focus handler. */
  onOpenAutoFocus?: (event: Event) => void;
  /** Optional Radix close auto-focus handler. */
  onCloseAutoFocus?: (event: Event) => void;
  children: ReactNode;
}

/**
 * Shared accessible modal sheet/drawer primitive backed by `@radix-ui/react-dialog`
 * and `@radix-ui/react-visually-hidden`.
 *
 * Guarantees `role="dialog"`, `aria-modal="true"`, focus trapping, Escape dismissal,
 * backdrop click dismissal, scroll locking, and focus restoration to the trigger.
 */
export function SheetDialog({
  open,
  onOpenChange,
  title,
  description,
  visuallyHiddenTitle = true,
  contentClassName,
  overlayClassName = "sheet-dialog-overlay",
  contentStyle,
  onPointerDown,
  onOpenAutoFocus,
  onCloseAutoFocus,
  children,
}: SheetDialogProps) {
  const describedByProps = description ? {} : { "aria-describedby": undefined };
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useLayoutEffect(() => {
    if (!open || typeof document === "undefined") return;
    const active = document.activeElement;
    if (active instanceof HTMLElement && active !== document.body) {
      previousFocusRef.current = active;
    }
  }, [open]);

  const handleCloseAutoFocus = (event: Event) => {
    onCloseAutoFocus?.(event);
    if (event.defaultPrevented) return;
    const target = previousFocusRef.current;
    previousFocusRef.current = null;
    if (target && target.isConnected) {
      event.preventDefault();
      target.focus();
    }
  };

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange} modal>
      <Dialog.Portal>
        <Dialog.Overlay className={overlayClassName} />
        <Dialog.Content
          aria-modal="true"
          className={contentClassName}
          style={contentStyle}
          onPointerDown={onPointerDown}
          onOpenAutoFocus={onOpenAutoFocus}
          onCloseAutoFocus={handleCloseAutoFocus}
          {...describedByProps}
        >
          {title && visuallyHiddenTitle ? (
            <VisuallyHidden.Root asChild>
              <Dialog.Title>{title}</Dialog.Title>
            </VisuallyHidden.Root>
          ) : null}
          {description ? (
            <VisuallyHidden.Root asChild>
              <Dialog.Description>{description}</Dialog.Description>
            </VisuallyHidden.Root>
          ) : null}
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
