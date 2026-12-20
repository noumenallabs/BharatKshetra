"use client";

import React from "react";
import { AlertTriangle } from "lucide-react";
import { AdminModal } from "@/app/admin/ui";
import { InlineFeedbackBanner } from "@/components/feedback/InlineFeedbackBanner";

export interface ArchiveTempleModalProps {
  open: boolean;
  templeName: string | null | undefined;
  description?: React.ReactNode;
  isArchiving: boolean;
  error: string | null;
  onDismissError: () => void;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void | Promise<void>;
}

/**
 * Shared async archive confirmation modal for temple records.
 * Kept separate from ConfirmDialog because archiving keeps the dialog open
 * while the mutation runs (`isArchiving`) and renders inline errors if it fails.
 */
export function ArchiveTempleModal({
  open,
  templeName,
  description,
  isArchiving,
  error,
  onDismissError,
  onOpenChange,
  onConfirm,
}: ArchiveTempleModalProps) {
  return (
    <AdminModal
      open={open}
      onOpenChange={(nextOpen) => {
        if (!isArchiving) onOpenChange(nextOpen);
      }}
      title="Archive this temple?"
      titleIcon={<AlertTriangle size={20} className="text-accent shrink-0" />}
      maxWidth={440}
      showCloseButton={!isArchiving}
    >
      {templeName ? (
        <div className="p-6 space-y-4">
          <p className="m-0 text-[13px] leading-relaxed text-text-primary">
            {description ?? (
              <>
                <strong>&ldquo;{templeName}&rdquo;</strong> will be archived and
                removed from the public atlas. You can restore it later by
                changing its status.
              </>
            )}
          </p>

          {error && (
            <InlineFeedbackBanner
              variant="error"
              message={`Archive failed: ${error}`}
              onDismiss={onDismissError}
            />
          )}

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              disabled={isArchiving}
              onClick={() => onOpenChange(false)}
              className="px-3.5 py-2 rounded-sm bg-surface-alt border border-border text-[13px] text-text-primary cursor-pointer hover:bg-surface disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={isArchiving}
              onClick={() => void onConfirm()}
              className="px-4 py-2 rounded-sm bg-accent hover:bg-accent-strong text-surface border-0 text-[13px] font-semibold cursor-pointer disabled:opacity-50"
            >
              {isArchiving ? "Archiving…" : "Archive record"}
            </button>
          </div>
        </div>
      ) : null}
    </AdminModal>
  );
}
