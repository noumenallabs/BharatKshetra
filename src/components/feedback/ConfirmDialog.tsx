"use client";

import React from "react";
import * as Dialog from "@radix-ui/react-dialog";

export interface ConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  titleTe?: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: "primary" | "destructive";
  onConfirm: () => void;
}

/**
 * Shared Gazetteer confirmation dialog built on @radix-ui/react-dialog.
 * Traps keyboard focus, closes on Escape or backdrop click, and uses
 * flat Gazetteer semantic tokens (no shadows, square frame, 44px targets).
 */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  titleTe,
  description,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  variant = "primary",
  onConfirm,
}: ConfirmDialogProps) {
  const handleConfirm = () => {
    onConfirm();
    onOpenChange(false);
  };

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay
          className="fixed inset-0 z-[400]"
          style={{ backgroundColor: "rgba(36, 32, 27, 0.55)" }}
        />
        <Dialog.Content
          className="fixed top-1/2 left-1/2 z-[401] w-[calc(100vw-32px)] max-w-[440px] -translate-x-1/2 -translate-y-1/2 rounded-none p-6 focus:outline-none"
          style={{
            backgroundColor: "var(--color-surface)",
            border: "1px solid var(--color-border-strong)",
            color: "var(--color-text-primary)",
          }}
        >
          <Dialog.Title
            className="font-display m-0 text-[22px] leading-[1.25] font-normal"
            style={{ color: "var(--color-text-primary)" }}
          >
            {title}
          </Dialog.Title>

          {titleTe ? (
            <p
              lang="te"
              className="mt-1 mb-0 text-[15px]"
              style={{ color: "var(--color-text-muted)" }}
            >
              {titleTe}
            </p>
          ) : null}

          <Dialog.Description
            className="mt-3 mb-6 text-[15px] leading-normal"
            style={{ color: "var(--color-text-muted)" }}
          >
            {description}
          </Dialog.Description>

          <div className="flex flex-wrap items-center justify-end gap-3">
            <Dialog.Close asChild>
              <button
                type="button"
                className="inline-flex min-h-[44px] items-center justify-center rounded-sm px-4 text-[14px] font-semibold"
                style={{
                  backgroundColor: "transparent",
                  border: "1.5px solid var(--color-border-strong)",
                  color: "var(--color-text-primary)",
                }}
              >
                {cancelLabel}
              </button>
            </Dialog.Close>

            <button
              type="button"
              onClick={handleConfirm}
              className="inline-flex min-h-[44px] items-center justify-center rounded-sm px-5 text-[14px] font-semibold"
              style={
                variant === "destructive"
                  ? {
                      backgroundColor: "transparent",
                      border: "1.5px solid var(--color-accent)",
                      color: "var(--color-accent)",
                    }
                  : {
                      backgroundColor: "var(--color-text-primary)",
                      border: "1.5px solid var(--color-text-primary)",
                      color: "var(--color-canvas)",
                    }
              }
            >
              {confirmLabel}
            </button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
