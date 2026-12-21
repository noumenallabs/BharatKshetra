"use client";

import React, { useState, useMemo } from "react";
import { useAdmin } from "@/lib/admin/admin-context";
import { AdminCorrectionSubmission } from "@/lib/admin/admin-data";
import {
  AdminFilterBar,
  AdminModal,
  AdminPageHeader,
  Card,
  Field,
  fieldInputClass,
  fieldTextareaClass,
  filterSelectClass,
  Pill,
} from "../ui";
import { InlineFeedbackBanner } from "@/components/feedback/InlineFeedbackBanner";
import { CheckCircle2, FileDiff } from "lucide-react";

const statusPillClasses: Record<string, string> = {
  pending: "bg-accent-soft text-accent border-accent/30",
  in_review:
    "bg-status-unverified-wash text-accent-brass border-accent-brass/30",
  approved:
    "bg-status-verified-wash text-status-verified border-status-verified/30",
  rejected: "bg-surface-alt text-text-muted border-border-strong",
};

const triageActionBtnClass =
  "rounded-sm text-[13px] font-semibold cursor-pointer disabled:cursor-not-allowed disabled:opacity-60 transition-colors";

export default function AdminCorrectionsPage() {
  const {
    corrections,
    approveCorrection,
    rejectCorrection,
    markCorrectionInReview,
  } = useAdmin();

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedStatus, setSelectedStatus] = useState<string>("all");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");

  // Modal Triage States
  const [triagingItem, setTriagingItem] =
    useState<AdminCorrectionSubmission | null>(null);
  const [adminNotes, setAdminNotes] = useState("");
  const [rejectionReason, setRejectionReason] = useState("");
  const [rejectingMode, setRejectingMode] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [triageError, setTriageError] = useState<string | null>(null);

  const openTriageModal = (item: AdminCorrectionSubmission) => {
    setTriagingItem(item);
    setAdminNotes(item.adminNotes || "");
    setRejectionReason(item.rejectionReason || "");
    setRejectingMode(false);
    setTriageError(null);
  };

  const runTriageAction = async (
    action: () => Promise<{ ok: boolean; error?: string | null }>,
    fallbackError: string,
  ) => {
    if (!triagingItem || isSubmitting) return;
    setIsSubmitting(true);
    setTriageError(null);
    try {
      const res = await action();
      if (!res.ok) {
        setTriageError(res.error || fallbackError);
        return;
      }
      setTriagingItem(null);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleApprove = () =>
    runTriageAction(
      () => approveCorrection(triagingItem!.id, adminNotes),
      "Could not approve correction.",
    );

  const handleReject = async () => {
    if (!triagingItem || isSubmitting) return;
    if (!rejectionReason.trim()) {
      setTriageError(
        "Please provide a reason for rejecting this correction submission.",
      );
      return;
    }
    await runTriageAction(
      () => rejectCorrection(triagingItem.id, rejectionReason, adminNotes),
      "Could not reject correction.",
    );
  };

  const handleMarkReview = () =>
    runTriageAction(
      () => markCorrectionInReview(triagingItem!.id, adminNotes),
      "Could not update correction status.",
    );

  const filteredCorrections = useMemo(() => {
    return corrections.filter((c) => {
      const matchesSearch =
        searchQuery.trim() === "" ||
        c.templeName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.submittedBy.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.proposedChanges.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesStatus =
        selectedStatus === "all" || c.status === selectedStatus;
      const matchesCategory =
        selectedCategory === "all" || c.category === selectedCategory;

      return matchesSearch && matchesStatus && matchesCategory;
    });
  }, [corrections, searchQuery, selectedStatus, selectedCategory]);

  return (
    <div className="max-w-[1200px]">
      {/* Header */}
      <AdminPageHeader
        title="Community Corrections Workbench"
        subtitle="Triage, diff-inspect, and moderate public community submissions for temple lore, epigraphy, and logistics."
      />

      {/* Filter Row */}
      <AdminFilterBar
        searchValue={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder="Search temple, submitter, email, or proposed text..."
        trailing={
          <span>
            Showing <strong>{filteredCorrections.length}</strong> submissions
          </span>
        }
      >
        <select
          aria-label="Filter by Status"
          value={selectedStatus}
          onChange={(e) => setSelectedStatus(e.target.value)}
          className={filterSelectClass}
        >
          <option value="all">All Statuses</option>
          <option value="pending">Pending Triage</option>
          <option value="in_review">In Active Review</option>
          <option value="approved">Approved & Applied</option>
          <option value="rejected">Rejected</option>
        </select>

        <select
          aria-label="Filter by Category"
          value={selectedCategory}
          onChange={(e) => setSelectedCategory(e.target.value)}
          className={filterSelectClass}
        >
          <option value="all">All Categories</option>
          <option value="epigraphy">Epigraphy & Inscriptions</option>
          <option value="sthala_purana">Sthala Purana & Lore</option>
          <option value="logistics">Logistics & Timings</option>
          <option value="architecture">Architecture & Style</option>
          <option value="coordinates">Coordinates & Geo</option>
          <option value="missing_temple">Missing Temple Proposals</option>
          <option value="other">Other Details</option>
        </select>
      </AdminFilterBar>

      {/* Corrections Table */}
      {filteredCorrections.length === 0 ? (
        <Card padding="none" className="rounded-md p-12 text-center">
          <CheckCircle2
            size={36}
            className="mx-auto mb-3 text-status-verified"
          />
          <h2 className="m-0 mb-1.5 text-base font-semibold text-text-primary">
            Moderation queue is clean
          </h2>
          <p className="m-0 text-[13px] text-text-muted">
            No community suggestions match the active filters.
          </p>
        </Card>
      ) : (
        <Card padding="none" className="rounded-md overflow-hidden shadow-2xs">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-[13px]">
              <thead>
                <tr className="bg-surface-alt border-b border-border text-[11px] font-bold uppercase tracking-wider text-accent-brass">
                  <th className="py-3 px-3">Temple</th>
                  <th className="py-3 px-3">Category</th>
                  <th className="py-3 px-3">Submitter Info</th>
                  <th className="py-3 px-3">Proposed Change Preview</th>
                  <th className="py-3 px-3">Submitted Date</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredCorrections.map((item) => {
                  const statusClass =
                    statusPillClasses[item.status] || statusPillClasses.pending;

                  return (
                    <tr
                      key={item.id}
                      className="border-b border-surface-alt transition-colors hover:bg-surface-alt/50"
                    >
                      <td className="py-3 px-3">
                        <strong className="text-[13px] text-text-primary">
                          {item.templeName}
                        </strong>
                      </td>

                      <td className="py-3 px-3">
                        <Pill
                          variant="default"
                          className="rounded-sm border-0 capitalize"
                        >
                          {item.category.replace(/_/g, " ")}
                        </Pill>
                      </td>

                      <td className="py-3 px-3">
                        <div className="font-semibold text-text-primary">
                          {item.submittedBy}
                        </div>
                        <small className="text-[11px] text-text-muted">
                          {item.email}
                        </small>
                      </td>

                      <td className="py-3 px-3 max-w-[200px]">
                        <div className="truncate text-xs text-text-primary">
                          {item.proposedChanges}
                        </div>
                      </td>

                      <td
                        suppressHydrationWarning
                        className="py-3 px-3 text-xs text-text-muted whitespace-nowrap"
                      >
                        {new Date(item.createdAt).toLocaleDateString()}
                      </td>

                      <td className="py-3 px-3">
                        <Pill
                          variant="custom"
                          className={`font-bold uppercase whitespace-nowrap ${statusClass}`}
                        >
                          {item.status.replace(/_/g, " ")}
                        </Pill>
                      </td>

                      <td className="py-3 px-3 text-right">
                        <button
                          type="button"
                          onClick={() => openTriageModal(item)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 bg-accent hover:bg-accent-strong text-surface border-0 rounded-sm text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap"
                        >
                          <FileDiff size={13} />
                          <span>Triage & Diff</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Deep Triage / Diff Inspection Modal */}
      <AdminModal
        open={Boolean(triagingItem)}
        onOpenChange={(open) => {
          if (!open && !isSubmitting) setTriagingItem(null);
        }}
        title={
          triagingItem ? `Correction Triage: ${triagingItem.templeName}` : ""
        }
        titleIcon={<FileDiff size={20} className="text-accent" />}
        description={
          triagingItem
            ? `Category: ${triagingItem.category.replace(/_/g, " ")} • Submitted ${new Date(triagingItem.createdAt).toLocaleString()}`
            : undefined
        }
        maxWidth={820}
        showCloseButton={!isSubmitting}
      >
        {triagingItem && (
          <>
            <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-5">
              {triageError && (
                <InlineFeedbackBanner
                  variant="error"
                  message={triageError}
                  onDismiss={() => setTriageError(null)}
                />
              )}

              {/* Submitter & Citation Metadata */}
              <div className="px-4 py-3 bg-surface-alt rounded-sm border border-border grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-text-primary">
                <div>
                  <strong>Submitter:</strong> {triagingItem.submittedBy} (
                  {triagingItem.email})
                </div>
                <div>
                  <strong>Source Provided:</strong>{" "}
                  {triagingItem.sourceReferences || "None cited"}
                </div>
              </div>

              {/* Side-by-Side Diff View */}
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-accent-brass mb-2">
                  Side-by-Side Record Diff
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Current Record Data */}
                  <Card
                    padding="none"
                    className="rounded-sm p-3.5 flex flex-col"
                  >
                    <div className="text-[11px] font-bold uppercase text-text-muted mb-1.5">
                      Current Temple Record
                    </div>
                    <div className="text-[13px] leading-normal text-text-muted flex-1">
                      {triagingItem.currentValue ||
                        "(No prior value recorded or general suggestion)"}
                    </div>
                  </Card>

                  {/* Proposed Changes */}
                  <div className="bg-status-verified-wash/50 border border-status-verified/30 rounded-sm p-3.5 flex flex-col">
                    <div className="text-[11px] font-bold uppercase text-status-verified mb-1.5">
                      Proposed Community Amendment
                    </div>
                    <div className="text-[13px] leading-normal text-text-primary flex-1">
                      {triagingItem.proposedChanges}
                    </div>
                  </div>
                </div>
              </div>

              {/* Admin Notes */}
              <Field label="Editorial Review Notes (Internal)">
                <textarea
                  rows={2}
                  value={adminNotes}
                  onChange={(e) => setAdminNotes(e.target.value)}
                  placeholder="Verification details, consulted references, or decision justification..."
                  className={fieldTextareaClass}
                />
              </Field>

              {/* Rejection Prompt Box (if triggered) */}
              {rejectingMode && (
                <div className="p-3.5 bg-accent-soft border border-accent/30 rounded-sm">
                  <Field
                    label="Rejection Reason (Will be logged to audit)"
                    required
                  >
                    <input
                      type="text"
                      required
                      value={rejectionReason}
                      onChange={(e) => setRejectionReason(e.target.value)}
                      placeholder="e.g. Inconsistent with ASI epigraphical record Vol VI; citation unverified."
                      className={`${fieldInputClass} border-accent/40`}
                    />
                  </Field>
                </div>
              )}
            </div>

            {/* Modal Actions Footer */}
            <div className="px-6 py-4 bg-surface border-t border-border flex justify-between items-center flex-wrap gap-3">
              <button
                type="button"
                onClick={() => setTriagingItem(null)}
                className="px-4 py-2 bg-surface-alt border border-border rounded-sm text-[13px] text-text-primary cursor-pointer hover:border-border-strong"
              >
                Close
              </button>

              <div className="flex gap-2.5">
                {rejectingMode ? (
                  <>
                    <button
                      type="button"
                      onClick={() => setRejectingMode(false)}
                      className="px-3.5 py-2 bg-transparent border border-border rounded-sm text-[13px] text-text-primary cursor-pointer hover:bg-surface-alt"
                    >
                      Cancel Rejection
                    </button>
                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={() => void handleReject()}
                      className={`px-4.5 py-2 bg-accent hover:bg-accent-strong text-surface border-0 ${triageActionBtnClass}`}
                    >
                      {isSubmitting ? "Saving…" : "Confirm Rejection"}
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={() => setRejectingMode(true)}
                      className={`px-3.5 py-2 bg-accent-soft text-accent border border-accent/30 hover:bg-accent/15 ${triageActionBtnClass}`}
                    >
                      Reject Submission
                    </button>

                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={() => void handleMarkReview()}
                      className={`px-3.5 py-2 bg-status-unverified-wash text-accent-brass border border-accent-brass/30 hover:bg-accent-brass/15 ${triageActionBtnClass}`}
                    >
                      {isSubmitting ? "Saving…" : "Mark In Review"}
                    </button>

                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={() => void handleApprove()}
                      className={`px-5 py-2 bg-status-verified text-surface border-0 flex items-center gap-1.5 shadow-sm ${triageActionBtnClass}`}
                    >
                      <CheckCircle2 size={16} />
                      <span>
                        {isSubmitting ? "Saving…" : "Approve & Apply to Temple"}
                      </span>
                    </button>
                  </>
                )}
              </div>
            </div>
          </>
        )}
      </AdminModal>
    </div>
  );
}
