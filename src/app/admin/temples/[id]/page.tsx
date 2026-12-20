"use client";

import React, { Suspense, use, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useAdmin } from "@/lib/admin/admin-context";
import { AdminCorrectionSubmission, AdminTemple } from "@/lib/admin/admin-data";
import {
  getCorrectionEditorTab,
  parseTempleEditorTab,
} from "@/lib/corrections-helpers";
import { TempleEditorForm } from "@/components/admin/TempleEditorForm";
import { InlineFeedbackBanner } from "@/components/feedback/InlineFeedbackBanner";
import { AdminModal } from "../../ui";
import { AlertTriangle, ArrowLeft } from "lucide-react";

function EditTemplePageContent({ idOrSlug }: { idOrSlug: string }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { temples, templesLoading, deleteTemple } = useAdmin();

  const rawTab = searchParams.get("tab");
  const requestedTab = rawTab ? parseTempleEditorTab(rawTab) : null;
  const correctionId = searchParams.get("correctionId");

  const [temple, setTemple] = useState<AdminTemple | null>(() => {
    const found = temples.find((t) => t.id === idOrSlug || t.slug === idOrSlug);
    return found ? JSON.parse(JSON.stringify(found)) : null;
  });
  const [fetchingRecord, setFetchingRecord] = useState(true);
  const [activeCorrection, setActiveCorrection] =
    useState<AdminCorrectionSubmission | null>(null);
  const [showArchiveModal, setShowArchiveModal] = useState(false);
  const [isArchiving, setIsArchiving] = useState(false);
  const [archiveError, setArchiveError] = useState<string | null>(null);

  // Always fetch the freshest hydrated admin record from the server so full reloads
  // and draft temples load all 6 tabs accurately.
  useEffect(() => {
    let cancelled = false;
    setFetchingRecord(true);
    (async () => {
      try {
        const res = await fetch(
          `/api/v1/admin/temples/${encodeURIComponent(idOrSlug)}`,
          {
            cache: "no-store",
            credentials: "include",
          },
        );
        if (res.ok) {
          const raw = await res.json();
          const td = raw?.data;
          if (!cancelled && td && td.id && td.slug) {
            setTemple(td);
            return;
          }
        }
        // Fallback to already-loaded context list if available
        const found = temples.find(
          (t) => t.id === idOrSlug || t.slug === idOrSlug,
        );
        if (!cancelled && found) {
          setTemple(JSON.parse(JSON.stringify(found)));
        }
      } catch {
        const found = temples.find(
          (t) => t.id === idOrSlug || t.slug === idOrSlug,
        );
        if (!cancelled && found) {
          setTemple(JSON.parse(JSON.stringify(found)));
        }
      } finally {
        if (!cancelled) setFetchingRecord(false);
      }
    })();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idOrSlug]);

  // Load the community correction being handed off if ?correctionId= is present
  useEffect(() => {
    if (!correctionId) {
      setActiveCorrection(null);
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(
          `/api/v1/admin/corrections/${encodeURIComponent(correctionId)}`,
          {
            cache: "no-store",
            credentials: "include",
          },
        );
        if (!res.ok) return;
        const json = await res.json();
        if (!cancelled && json?.success && json?.data) {
          setActiveCorrection(json.data);
        }
      } catch {
        // Ignore; user can still edit the temple
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [correctionId]);

  const initialTab =
    requestedTab ??
    (activeCorrection
      ? getCorrectionEditorTab(activeCorrection.category)
      : "general");

  const handleConfirmArchive = async () => {
    if (!temple || isArchiving) return;
    setIsArchiving(true);
    setArchiveError(null);
    try {
      const res = await deleteTemple(temple.slug || temple.id);
      if (!res.ok) {
        setArchiveError(res.error || "Failed to archive temple record.");
        return;
      }
      setShowArchiveModal(false);
      router.push("/admin/temples");
    } finally {
      setIsArchiving(false);
    }
  };

  if (!temple && (templesLoading || fetchingRecord)) {
    return (
      <div className="p-12 text-center text-sm text-text-muted">
        Loading temple record…
      </div>
    );
  }

  if (!temple) {
    return (
      <div className="p-12 text-center max-w-lg mx-auto">
        <h2 className="text-lg font-semibold text-text-primary mb-2">
          Temple Record Not Found
        </h2>
        <p className="text-[13px] text-text-muted mb-5">
          Could not find temple record for identifier <code>{idOrSlug}</code>.
        </p>
        <Link
          href="/admin/temples"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-sm bg-accent hover:bg-accent-strong text-surface text-[13px] font-semibold no-underline transition-colors"
        >
          <ArrowLeft size={15} />
          <span>Return to Temple Catalog</span>
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-[960px] space-y-5">
      <div className="flex items-center gap-3">
        <Link
          href={activeCorrection ? "/admin/corrections" : "/admin/temples"}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm bg-surface border border-border text-[13px] font-medium text-text-primary no-underline hover:bg-surface-alt transition-colors"
        >
          <ArrowLeft size={15} />
          <span>
            {activeCorrection ? "Back to Corrections" : "Back to Temples"}
          </span>
        </Link>
      </div>

      <TempleEditorForm
        mode="edit"
        layout="page"
        initialTemple={temple}
        initialTab={initialTab}
        activeCorrection={activeCorrection}
        onCancel={() =>
          router.push(
            activeCorrection ? "/admin/corrections" : "/admin/temples",
          )
        }
        onSaved={() =>
          router.push(
            activeCorrection ? "/admin/corrections" : "/admin/temples",
          )
        }
        onArchive={() => {
          setArchiveError(null);
          setShowArchiveModal(true);
        }}
      />

      <AdminModal
        open={showArchiveModal}
        onOpenChange={(open) => {
          if (!isArchiving) setShowArchiveModal(open);
        }}
        title="Archive this temple?"
        titleIcon={<AlertTriangle size={20} className="text-accent shrink-0" />}
        maxWidth={440}
        showCloseButton={!isArchiving}
      >
        <div className="p-6 space-y-4">
          <p className="m-0 text-[13px] leading-relaxed text-text-primary">
            <strong>&ldquo;{temple.name.en}&rdquo;</strong> will be archived and
            removed from the public atlas. You can restore it later by changing
            its status.
          </p>

          {archiveError && (
            <InlineFeedbackBanner
              variant="error"
              message={`Archive failed: ${archiveError}`}
              onDismiss={() => setArchiveError(null)}
            />
          )}

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              disabled={isArchiving}
              onClick={() => setShowArchiveModal(false)}
              className="px-3.5 py-2 rounded-sm bg-surface-alt border border-border text-[13px] text-text-primary cursor-pointer hover:bg-surface disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={isArchiving}
              onClick={() => void handleConfirmArchive()}
              className="px-4 py-2 rounded-sm bg-accent hover:bg-accent-strong text-surface border-0 text-[13px] font-semibold cursor-pointer disabled:opacity-50"
            >
              {isArchiving ? "Archiving…" : "Archive record"}
            </button>
          </div>
        </div>
      </AdminModal>
    </div>
  );
}

export default function EditTemplePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const resolvedParams = use(params);

  return (
    <Suspense
      fallback={
        <div className="p-12 text-center text-sm text-text-muted">
          Loading temple record…
        </div>
      }
    >
      <EditTemplePageContent idOrSlug={resolvedParams.id} />
    </Suspense>
  );
}
