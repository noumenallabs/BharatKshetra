"use client";

import * as React from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { VisuallyHidden } from "@radix-ui/react-visually-hidden";
import { X } from "lucide-react";

export {
  SheetDialog,
  SheetDialogTitle,
  SheetDialogDescription,
  SheetDialogClose,
  type SheetDialogProps,
} from "./sheet-dialog";

/**
 * Captures the element that held focus before a controlled Radix Dialog opens
 * (when no Dialog.Trigger is used) and restores focus to it on close.
 */
function useControlledFocusReturn(open: boolean) {
  const triggerRef = React.useRef<HTMLElement | null>(null);
  const wasOpenRef = React.useRef(false);

  React.useLayoutEffect(() => {
    if (open && !wasOpenRef.current) {
      const active = document.activeElement;
      if (active instanceof HTMLElement && active !== document.body) {
        triggerRef.current = active;
      }
    } else if (!open && wasOpenRef.current) {
      const trigger = triggerRef.current;
      triggerRef.current = null;
      if (trigger && trigger.isConnected) {
        trigger.focus();
        requestAnimationFrame(() => {
          if (trigger.isConnected && document.activeElement !== trigger) {
            trigger.focus();
          }
        });
      }
    }
    wasOpenRef.current = open;
  }, [open]);

  const handleCloseAutoFocus = React.useCallback((event: Event) => {
    const trigger = triggerRef.current;
    if (trigger && trigger.isConnected) {
      event.preventDefault();
      trigger.focus();
    }
  }, []);

  return { handleCloseAutoFocus };
}

export const AdminModalTitle = Dialog.Title;
export const AdminModalDescription = Dialog.Description;
export const AdminModalClose = Dialog.Close;

export interface AdminModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Accessible dialog title. Rendered in the header unless hideHeader is true. */
  title: React.ReactNode;
  /** Optional icon rendered alongside the title in the standard header. */
  titleIcon?: React.ReactNode;
  /** Optional subtitle rendered below the title in the standard header. */
  description?: React.ReactNode;
  /** Max width of the modal card (default: 680). */
  maxWidth?: number | string;
  /** Hide the default header chrome (still renders a VisuallyHidden Dialog.Title). */
  hideHeader?: boolean;
  /** Show the close (X) button in the default header (default: true). */
  showCloseButton?: boolean;
  /** Custom aria-label for the default close button. */
  closeLabel?: string;
  /** Optional style overrides for the backdrop overlay. */
  overlayStyle?: React.CSSProperties;
  /** Optional style overrides for the dialog content container. */
  contentStyle?: React.CSSProperties;
  /** Optional className for the dialog content container. */
  contentClassName?: string;
  children: React.ReactNode;
}

/**
 * Shared accessible admin modal primitive built on Radix UI Dialog.
 * Provides role="dialog", aria-modal="true", aria-labelledby, focus trapping,
 * Escape dismissal, backdrop dismissal, and focus return to the trigger.
 */
export function AdminModal({
  open,
  onOpenChange,
  title,
  titleIcon,
  description,
  maxWidth = 680,
  hideHeader = false,
  showCloseButton = true,
  closeLabel = "Close dialog",
  overlayStyle,
  contentStyle,
  contentClassName,
  children,
}: AdminModalProps) {
  const { handleCloseAutoFocus } = useControlledFocusReturn(open);

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(51, 40, 32, 0.6)",
            backdropFilter: "blur(4px)",
            zIndex: 1000,
            ...overlayStyle,
          }}
        />
        <Dialog.Content
          aria-modal="true"
          {...(description ? {} : { "aria-describedby": undefined })}
          onCloseAutoFocus={handleCloseAutoFocus}
          className={contentClassName}
          style={{
            position: "fixed",
            top: "50%",
            left: "50%",
            transform: "translate(-50%, -50%)",
            zIndex: 1001,
            width: "calc(100% - 32px)",
            maxWidth,
            maxHeight: "90vh",
            background: "var(--color-canvas)",
            borderRadius: "var(--radius-md)",
            border: "1px solid var(--color-border)",
            display: "flex",
            flexDirection: "column",
            overflow: "hidden",
            outline: "none",
            ...contentStyle,
          }}
        >
          {hideHeader ? (
            <VisuallyHidden asChild>
              <Dialog.Title>{title}</Dialog.Title>
            </VisuallyHidden>
          ) : (
            <div
              style={{
                padding: "16px 24px",
                background: "var(--color-surface)",
                borderBottom: "1px solid var(--color-border)",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 12,
                flexShrink: 0,
              }}
            >
              <div>
                <Dialog.Title asChild>
                  <h2
                    style={{
                      margin: 0,
                      fontSize: 18,
                      fontWeight: 700,
                      display: "flex",
                      alignItems: "center",
                      gap: 8,
                    }}
                  >
                    {titleIcon}
                    <span>{title}</span>
                  </h2>
                </Dialog.Title>
                {description ? (
                  <Dialog.Description asChild>
                    <small
                      suppressHydrationWarning
                      style={{
                        color: "var(--color-text-secondary)",
                        fontSize: 12,
                        display: "block",
                      }}
                    >
                      {description}
                    </small>
                  </Dialog.Description>
                ) : null}
              </div>

              {showCloseButton ? (
                <Dialog.Close asChild>
                  <button
                    type="button"
                    aria-label={closeLabel}
                    style={{
                      background: "none",
                      border: "none",
                      cursor: "pointer",
                      padding: 4,
                      color: "var(--color-text-secondary)",
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <X size={20} />
                  </button>
                </Dialog.Close>
              ) : null}
            </div>
          )}

          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
