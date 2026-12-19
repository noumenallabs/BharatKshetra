"use client";

import React, { useState, useMemo } from "react";
import { useAdmin } from "@/lib/admin/admin-context";
import { AdminModal } from "@/app/admin/ui";
import { AdminCorrectionSubmission } from "@/lib/admin/admin-data";
import { InlineFeedbackBanner } from "@/components/feedback/InlineFeedbackBanner";
import {
  Search,
  CheckCircle2,
  Eye,
  FileDiff,
} from "lucide-react";

export default function AdminCorrectionsPage() {
  const { corrections, temples, approveCorrection, rejectCorrection, markCorrectionInReview } = useAdmin();

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedStatus, setSelectedStatus] = useState<string>("all");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");

  // Modal Triage States
  const [triagingItem, setTriagingItem] = useState<AdminCorrectionSubmission | null>(null);
  const [adminNotes, setAdminNotes] = useState("");
  const [rejectionReason, setRejectionReason] = useState("");
  const [rejectingMode, setRejectingMode] = useState(false);
  const [rejectionError, setRejectionError] = useState<string | null>(null);

  const openTriageModal = (item: AdminCorrectionSubmission) => {
    setTriagingItem(item);
    setAdminNotes(item.adminNotes || "");
    setRejectionReason(item.rejectionReason || "");
    setRejectingMode(false);
    setRejectionError(null);
  };

  const handleApprove = () => {
    if (!triagingItem) return;
    approveCorrection(triagingItem.id, adminNotes);
    setTriagingItem(null);
  };

  const handleReject = () => {
    if (!triagingItem) return;
    if (!rejectionReason.trim()) {
      setRejectionError("Please provide a reason for rejecting this correction submission.");
      return;
    }
    setRejectionError(null);
    rejectCorrection(triagingItem.id, rejectionReason, adminNotes);
    setTriagingItem(null);
  };

  const handleMarkReview = () => {
    if (!triagingItem) return;
    markCorrectionInReview(triagingItem.id, adminNotes);
    setTriagingItem(null);
  };

  const filteredCorrections = useMemo(() => {
    return corrections.filter((c) => {
      const matchesSearch =
        searchQuery.trim() === "" ||
        c.templeName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.submittedBy.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.proposedChanges.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesStatus = selectedStatus === "all" || c.status === selectedStatus;
      const matchesCategory = selectedCategory === "all" || c.category === selectedCategory;

      return matchesSearch && matchesStatus && matchesCategory;
    });
  }, [corrections, searchQuery, selectedStatus, selectedCategory]);

  const statusPillClasses: Record<string, string> = {
    pending: "bg-accent-soft text-accent border-accent/30",
    in_review: "bg-status-unverified-wash text-accent-brass border-accent-brass/30",
    approved: "bg-status-verified-wash text-status-verified border-status-verified/30",
    rejected: "bg-surface-alt text-text-muted border-border-strong",
  };

  return (
    <div className="max-w-[1200px]">
      {/* Header */}
      <div className="flex justify-between items-center mb-6 flex-wrap gap-4">
        <div>
          <h1 className="font-telugu text-[28px] font-normal mb-1 text-text-primary">
            Community Corrections Workbench
          </h1>
          <p className="text-text-muted text-[13px] m-0">
            Triage, diff-inspect, and moderate public community submissions for temple lore, epigraphy, and logistics.
          </p>
        </div>
      </div>

      {/* Filter Row */}
      <div className="bg-surface border border-border rounded-md px-4.5 py-3.5 mb-6 flex gap-3 flex-wrap items-center justify-between">
        <div className="flex gap-3 flex-[1_1_320px] flex-wrap">
          <div className="flex-[1_1_240px] flex items-center gap-2 bg-surface-alt border border-border rounded-sm px-3">
            <Search size={16} className="text-text-muted shrink-0" />
            <input
              type="text"
              placeholder="Search temple, submitter, email, or proposed text..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full py-2 bg-transparent border-0 outline-none text-[13px] text-text-primary"
            />
          </div>

          <select
            aria-label="Filter by status"
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="px-3 py-2 bg-surface-alt border border-border rounded-sm text-[13px] text-text-primary cursor-pointer"
          >
            <option value="all">All Statuses</option>
            <option value="pending">Pending Triage</option>
            <option value="in_review">In Active Review</option>
            <option value="approved">Approved & Applied</option>
            <option value="rejected">Rejected</option>
          </select>

          <select
            aria-label="Filter by category"
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="px-3 py-2 bg-surface-alt border border-border rounded-sm text-[13px] text-text-primary cursor-pointer"
          >
            <option value="all">All Categories</option>
            <option value="epigraphy">Epigraphy & Inscriptions</option>
            <option value="sthala_purana">Sthala Purana & Lore</option>
            <option value="logistics">Logistics & Timings</option>
            <option value="architecture">Architecture & Style</option>
            <option value="coordinates">Coordinates & Geo</option>
          </select>
        </div>

        <div className="text-xs text-text-muted">
          Showing <strong>{filteredCorrections.length}</strong> submissions
        </div>
      </div>

      {/* Corrections Table */}
      {filteredCorrections.length === 0 ? (
        <div className="p-12 text-center bg-surface border border-border rounded-md">
          <CheckCircle2 size={36} className="text-status-verified mx-auto mb-3" />
          <h3 className="text-base font-semibold mb-1.5 text-text-primary">Moderation queue is clean</h3>
          <p className="text-text-muted text-[13px] m-0">
            No community suggestions match the active filters.
          </p>
        </div>
      ) : (
        <div className="bg-surface border border-border rounded-md overflow-hidden shadow-2xs">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-[13px]">
              <thead>
                <tr className="bg-surface-alt border-b border-border text-[11px] font-bold uppercase tracking-wider text-accent-brass">
                  <th className="py-3 px-4">Temple</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Submitter Info</th>
                  <th className="py-3 px-4">Proposed Change Preview</th>
                  <th className="py-3 px-4">Submitted Date</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredCorrections.map((item) => {
                  const statusClass = statusPillClasses[item.status] || statusPillClasses.pending;

                  return (
                    <tr
                      key={item.id}
                      className="border-b border-surface-alt transition-colors hover:bg-surface-alt/50"
                    >
                      <td className="py-3 px-4">
                        <strong className="text-text-primary text-[13px]">{item.templeName}</strong>
                      </td>

                      <td className="py-3 px-4">
                        <span className="inline-block px-2 py-0.5 rounded-sm bg-surface-alt text-[11px] font-semibold text-text-muted capitalize">
                          {item.category.replace(/_/g, " ")}
                        </span>
                      </td>

                      <td className="py-3 px-4">
                        <div className="font-semibold text-text-primary">{item.submittedBy}</div>
                        <small className="text-text-muted text-[11px]">{item.email}</small>
                      </td>

                      <td className="py-3 px-4 max-w-[280px]">
                        <div className="text-xs text-text-primary truncate">
                          {item.proposedChanges}
                        </div>
                      </td>

                      <td suppressHydrationWarning className="py-3 px-4 text-xs text-text-muted">
                        {new Date(item.createdAt).toLocaleDateString()}
                      </td>

                      <td className="py-3 px-4">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-full text-[11px] font-bold uppercase border ${statusClass}`}
                        >
                          {item.status.replace(/_/g, " ")}
                        </span>
                      </td>

                      <td className="py-3 px-4 text-right">
                        <button
                          onClick={() => openTriageModal(item)}
                          className="px-3 py-1.5 bg-accent hover:bg-accent-strong text-surface border-0 rounded-sm text-xs font-semibold cursor-pointer inline-flex items-center gap-1 transition-colors"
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
        </div>
      )}

      {/* Deep Triage / Diff Inspection Modal */}
      <AdminModal
        open={Boolean(triagingItem)}
        onOpenChange={(open) => {
          if (!open) setTriagingItem(null);
        }}
        title={
          triagingItem
            ? `Correction Triage: ${triagingItem.templeName}`
            : "Correction Triage"
        }
        titleIcon={<FileDiff size={20} className="text-accent" />}
        description={
          triagingItem
            ? `Category: ${triagingItem.category.replace(/_/g, " ")} • Submitted ${new Date(triagingItem.createdAt).toLocaleString()}`
            : undefined
        }
        maxWidth={820}
      >
        {triagingItem && (
          <>
            <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-5">
              {/* Submitter & Citation Metadata */}
              <div className="px-4 py-3 bg-surface-alt rounded-sm border border-border grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-text-primary">
                <div>
                  <strong>Submitter:</strong> {triagingItem.submittedBy} ({triagingItem.email})
                </div>
                <div>
                  <strong>Source Provided:</strong> {triagingItem.sourceReferences || "None cited"}
                </div>
              </div>

              {/* Side-by-Side Diff View */}
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-accent-brass mb-2">
                  Side-by-Side Record Diff
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Current Record Data */}
                  <div className="bg-surface border border-border rounded-sm p-3.5 flex flex-col">
                    <div className="text-[11px] font-bold text-text-muted mb-1.5 uppercase">
                      Current Temple Record
                    </div>
                    <div className="text-[13px] leading-relaxed text-text-muted flex-1">
                      {triagingItem.currentValue || "(No prior value recorded or general suggestion)"}
                    </div>
                  </div>

                  {/* Proposed Changes */}
                  <div className="bg-status-verified-wash border border-status-verified/30 rounded-sm p-3.5 flex flex-col">
                    <div className="text-[11px] font-bold text-status-verified mb-1.5 uppercase">
                      Proposed Community Amendment
                    </div>
                    <div className="text-[13px] leading-relaxed text-text-primary flex-1">
                      {triagingItem.proposedChanges}
                    </div>
                  </div>
                </div>
              </div>

              {/* Admin Notes */}
              <div>
                <label className="block text-xs font-bold mb-1.5 text-text-primary">
                  Editorial Review Notes (Internal)
                </label>
                <textarea
                  rows={2}
                  value={adminNotes}
                  onChange={(e) => setAdminNotes(e.target.value)}
                  placeholder="Verification details, consulted references, or decision justification..."
                  className="w-full px-3 py-2 rounded-sm border border-border bg-surface text-text-primary text-[13px]"
                />
              </div>

              {/* Rejection Prompt Box (if triggered) */}
              {rejectingMode && (
                <div className="p-3.5 bg-accent-soft border border-accent/30 rounded-sm space-y-2.5">
                  {rejectionError && (
                    <InlineFeedbackBanner
                      variant="error"
                      message={rejectionError}
                      onDismiss={() => setRejectionError(null)}
                    />
                  )}
                  <label className="block text-xs font-bold text-accent">
                    Rejection Reason (Will be logged to audit) *
                  </label>
                  <input
                    type="text"
                    required
                    value={rejectionReason}
                    onChange={(e) => {
                      setRejectionReason(e.target.value);
                      if (rejectionError) setRejectionError(null);
                    }}
                    placeholder="e.g. Inconsistent with ASI epigraphical record Vol VI; citation unverified."
                    className="w-full px-3 py-2 rounded-sm border border-accent/40 bg-surface text-text-primary text-[13px]"
                  />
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
                      onClick={handleReject}
                      className="px-4.5 py-2 bg-accent hover:bg-accent-strong text-surface border-0 rounded-sm text-[13px] font-semibold cursor-pointer"
                    >
                      Confirm Rejection
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => setRejectingMode(true)}
                      className="px-3.5 py-2 bg-accent-soft text-accent border border-accent/30 rounded-sm text-[13px] font-semibold cursor-pointer hover:bg-accent/15"
                    >
                      Reject Submission
                    </button>

                    <button
                      type="button"
                      onClick={handleMarkReview}
                      className="px-3.5 py-2 bg-status-unverified-wash text-accent-brass border border-accent-brass/30 rounded-sm text-[13px] font-semibold cursor-pointer"
                    >
                      Mark In Review
                    </button>

                    <button
                      type="button"
                      onClick={handleApprove}
                      className="px-5 py-2 bg-status-verified text-surface border-0 rounded-sm text-[13px] font-semibold cursor-pointer flex items-center gap-1.5 shadow-sm hover:opacity-95"
                    >
                      <CheckCircle2 size={16} />
                      <span>Approve & Apply to Temple</span>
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
