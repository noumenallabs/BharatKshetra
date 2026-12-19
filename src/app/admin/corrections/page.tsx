"use client";

import React, { useState, useMemo } from "react";
import { useAdmin } from "@/lib/admin/admin-context";
import { AdminCorrectionSubmission } from "@/lib/admin/admin-data";
import { AlertCircle, Search, CheckCircle2, X, FileDiff } from "lucide-react";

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

  const handleApprove = async () => {
    if (!triagingItem || isSubmitting) return;
    setIsSubmitting(true);
    setTriageError(null);
    try {
      const res = await approveCorrection(triagingItem.id, adminNotes);
      if (!res.ok) {
        setTriageError(res.error || "Could not approve correction.");
        return;
      }
      setTriagingItem(null);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReject = async () => {
    if (!triagingItem || isSubmitting) return;
    if (!rejectionReason.trim()) {
      setTriageError(
        "Please provide a reason for rejecting this correction submission.",
      );
      return;
    }
    setIsSubmitting(true);
    setTriageError(null);
    try {
      const res = await rejectCorrection(
        triagingItem.id,
        rejectionReason,
        adminNotes,
      );
      if (!res.ok) {
        setTriageError(res.error || "Could not reject correction.");
        return;
      }
      setTriagingItem(null);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleMarkReview = async () => {
    if (!triagingItem || isSubmitting) return;
    setIsSubmitting(true);
    setTriageError(null);
    try {
      const res = await markCorrectionInReview(triagingItem.id, adminNotes);
      if (!res.ok) {
        setTriageError(res.error || "Could not update correction status.");
        return;
      }
      setTriagingItem(null);
    } finally {
      setIsSubmitting(false);
    }
  };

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

  const statusPills: Record<
    string,
    { bg: string; text: string; border: string }
  > = {
    pending: {
      bg: "rgba(197, 40, 61, 0.1)",
      text: "var(--color-kumkum)",
      border: "rgba(197, 40, 61, 0.3)",
    },
    in_review: {
      bg: "rgba(183, 123, 54, 0.1)",
      text: "var(--color-aged-brass)",
      border: "rgba(183, 123, 54, 0.3)",
    },
    approved: {
      bg: "rgba(22, 163, 74, 0.1)",
      text: "#16a34a",
      border: "rgba(22, 163, 74, 0.3)",
    },
    rejected: {
      bg: "rgba(116, 95, 75, 0.1)",
      text: "var(--color-soft-stone)",
      border: "rgba(116, 95, 75, 0.3)",
    },
  };

  return (
    <div style={{ maxWidth: 1200 }}>
      {/* Header */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 24,
          flexWrap: "wrap",
          gap: 16,
        }}
      >
        <div>
          <h1
            style={{
              fontFamily: "var(--font-telugu), serif",
              fontSize: 28,
              fontWeight: 600,
              margin: "0 0 4px 0",
              color: "var(--color-black-stone)",
            }}
          >
            Community Corrections Workbench
          </h1>
          <p
            style={{
              color: "var(--color-soft-stone)",
              fontSize: 13,
              margin: 0,
            }}
          >
            Triage, diff-inspect, and moderate public community submissions for
            temple lore, epigraphy, and logistics.
          </p>
        </div>
      </div>

      {/* Filter Row */}
      <div
        style={{
          background: "var(--color-jasmine-raised)",
          border: "1px solid var(--color-light-sandalwood)",
          borderRadius: 8,
          padding: "14px 18px",
          marginBottom: 24,
          display: "flex",
          gap: 12,
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <div
          style={{
            display: "flex",
            gap: 12,
            flex: "1 1 320px",
            flexWrap: "wrap",
          }}
        >
          <div
            style={{
              flex: "1 1 240px",
              display: "flex",
              alignItems: "center",
              gap: 8,
              background: "var(--color-pale-sandalwood)",
              border: "1px solid var(--color-light-sandalwood)",
              borderRadius: 6,
              padding: "0 12px",
            }}
          >
            <Search size={16} color="var(--color-soft-stone)" />
            <input
              type="text"
              placeholder="Search temple, submitter, email, or proposed text..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{
                width: "100%",
                padding: "8px 0",
                background: "transparent",
                border: "none",
                outline: "none",
                fontSize: 13,
                color: "var(--color-black-stone)",
              }}
            />
          </div>

          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            style={{
              padding: "8px 12px",
              background: "var(--color-pale-sandalwood)",
              border: "1px solid var(--color-light-sandalwood)",
              borderRadius: 6,
              fontSize: 13,
              color: "var(--color-black-stone)",
              cursor: "pointer",
            }}
          >
            <option value="all">All Statuses</option>
            <option value="pending">Pending Triage</option>
            <option value="in_review">In Active Review</option>
            <option value="approved">Approved & Applied</option>
            <option value="rejected">Rejected</option>
          </select>

          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            style={{
              padding: "8px 12px",
              background: "var(--color-pale-sandalwood)",
              border: "1px solid var(--color-light-sandalwood)",
              borderRadius: 6,
              fontSize: 13,
              color: "var(--color-black-stone)",
              cursor: "pointer",
            }}
          >
            <option value="all">All Categories</option>
            <option value="epigraphy">Epigraphy & Inscriptions</option>
            <option value="sthala_purana">Sthala Purana & Lore</option>
            <option value="logistics">Logistics & Timings</option>
            <option value="architecture">Architecture & Style</option>
            <option value="coordinates">Coordinates & Geo</option>
          </select>
        </div>

        <div style={{ fontSize: 12, color: "var(--color-soft-stone)" }}>
          Showing <strong>{filteredCorrections.length}</strong> submissions
        </div>
      </div>

      {/* Corrections Table */}
      {filteredCorrections.length === 0 ? (
        <div
          style={{
            padding: 48,
            textAlign: "center",
            background: "var(--color-jasmine-raised)",
            border: "1px solid var(--color-light-sandalwood)",
            borderRadius: 8,
          }}
        >
          <CheckCircle2
            size={36}
            color="#16a34a"
            style={{ margin: "0 auto 12px" }}
          />
          <h3 style={{ fontSize: 16, margin: "0 0 6px 0" }}>
            Moderation queue is clean
          </h3>
          <p
            style={{
              color: "var(--color-soft-stone)",
              fontSize: 13,
              margin: 0,
            }}
          >
            No community suggestions match the active filters.
          </p>
        </div>
      ) : (
        <div
          style={{
            background: "var(--color-jasmine-raised)",
            border: "1px solid var(--color-light-sandalwood)",
            borderRadius: 8,
            overflow: "hidden",
            boxShadow: "0 1px 4px rgba(51, 40, 32, 0.05)",
          }}
        >
          <div style={{ overflowX: "auto" }}>
            <table
              style={{
                width: "100%",
                borderCollapse: "collapse",
                textAlign: "left",
                fontSize: 13,
              }}
            >
              <thead>
                <tr
                  style={{
                    background: "var(--color-pale-sandalwood)",
                    borderBottom: "1px solid var(--color-light-sandalwood)",
                    fontSize: 11,
                    fontWeight: 700,
                    textTransform: "uppercase",
                    letterSpacing: "0.06em",
                    color: "var(--color-aged-brass)",
                  }}
                >
                  <th style={{ padding: "12px 16px" }}>Temple</th>
                  <th style={{ padding: "12px 16px" }}>Category</th>
                  <th style={{ padding: "12px 16px" }}>Submitter Info</th>
                  <th style={{ padding: "12px 16px" }}>
                    Proposed Change Preview
                  </th>
                  <th style={{ padding: "12px 16px" }}>Submitted Date</th>
                  <th style={{ padding: "12px 16px" }}>Status</th>
                  <th style={{ padding: "12px 16px", textAlign: "right" }}>
                    Action
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredCorrections.map((item) => {
                  const statusStyle =
                    statusPills[item.status] || statusPills.pending;

                  return (
                    <tr
                      key={item.id}
                      style={{
                        borderBottom: "1px solid var(--color-pale-sandalwood)",
                        transition: "background 0.1s ease",
                      }}
                      onMouseEnter={(e) =>
                        (e.currentTarget.style.background =
                          "rgba(238, 216, 184, 0.2)")
                      }
                      onMouseLeave={(e) =>
                        (e.currentTarget.style.background = "transparent")
                      }
                    >
                      <td style={{ padding: "12px 16px" }}>
                        <strong
                          style={{
                            color: "var(--color-black-stone)",
                            fontSize: 13,
                          }}
                        >
                          {item.templeName}
                        </strong>
                      </td>

                      <td style={{ padding: "12px 16px" }}>
                        <span
                          style={{
                            display: "inline-block",
                            padding: "2px 8px",
                            borderRadius: 4,
                            background: "var(--color-pale-sandalwood)",
                            fontSize: 11,
                            fontWeight: 600,
                            color: "var(--color-soft-stone)",
                            textTransform: "capitalize",
                          }}
                        >
                          {item.category.replace(/_/g, " ")}
                        </span>
                      </td>

                      <td style={{ padding: "12px 16px" }}>
                        <div style={{ fontWeight: 600 }}>
                          {item.submittedBy}
                        </div>
                        <small
                          style={{
                            color: "var(--color-soft-stone)",
                            fontSize: 11,
                          }}
                        >
                          {item.email}
                        </small>
                      </td>

                      <td style={{ padding: "12px 16px", maxWidth: 280 }}>
                        <div
                          style={{
                            fontSize: 12,
                            color: "var(--color-black-stone)",
                            textOverflow: "ellipsis",
                            overflow: "hidden",
                            whiteSpace: "nowrap",
                          }}
                        >
                          {item.proposedChanges}
                        </div>
                      </td>

                      <td
                        suppressHydrationWarning
                        style={{
                          padding: "12px 16px",
                          fontSize: 12,
                          color: "var(--color-soft-stone)",
                        }}
                      >
                        {new Date(item.createdAt).toLocaleDateString()}
                      </td>

                      <td style={{ padding: "12px 16px" }}>
                        <span
                          style={{
                            display: "inline-block",
                            padding: "2px 8px",
                            borderRadius: 12,
                            fontSize: 11,
                            fontWeight: 700,
                            textTransform: "uppercase",
                            background: statusStyle.bg,
                            color: statusStyle.text,
                            border: `1px solid ${statusStyle.border}`,
                          }}
                        >
                          {item.status.replace(/_/g, " ")}
                        </span>
                      </td>

                      <td style={{ padding: "12px 16px", textAlign: "right" }}>
                        <button
                          onClick={() => openTriageModal(item)}
                          style={{
                            padding: "6px 12px",
                            background: "var(--color-kumkum)",
                            color: "#fff",
                            border: "none",
                            borderRadius: 4,
                            fontSize: 12,
                            fontWeight: 600,
                            cursor: "pointer",
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 4,
                          }}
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
      {triagingItem && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(51, 40, 32, 0.6)",
            backdropFilter: "blur(4px)",
            zIndex: 1000,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 16,
          }}
        >
          <div
            style={{
              width: "100%",
              maxWidth: 820,
              maxHeight: "90vh",
              background: "var(--color-jasmine-canvas)",
              borderRadius: 10,
              border: "1px solid var(--color-light-sandalwood)",
              boxShadow: "0 20px 50px rgba(0, 0, 0, 0.3)",
              display: "flex",
              flexDirection: "column",
              overflow: "hidden",
            }}
          >
            {/* Modal Header */}
            <div
              style={{
                padding: "16px 24px",
                background: "var(--color-jasmine-raised)",
                borderBottom: "1px solid var(--color-light-sandalwood)",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <div>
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
                  <FileDiff size={20} color="var(--color-kumkum)" />
                  <span>Correction Triage: {triagingItem.templeName}</span>
                </h2>
                <small
                  suppressHydrationWarning
                  style={{ color: "var(--color-soft-stone)", fontSize: 12 }}
                >
                  Category: {triagingItem.category.replace(/_/g, " ")} •
                  Submitted {new Date(triagingItem.createdAt).toLocaleString()}
                </small>
              </div>

              <button
                onClick={() => setTriagingItem(null)}
                style={{
                  background: "none",
                  border: "none",
                  cursor: "pointer",
                  padding: 4,
                  color: "var(--color-soft-stone)",
                }}
              >
                <X size={20} />
              </button>
            </div>

            <div
              style={{
                flex: 1,
                overflowY: "auto",
                padding: 24,
                display: "flex",
                flexDirection: "column",
                gap: 20,
              }}
            >
              {triageError && (
                <div
                  role="alert"
                  style={{
                    padding: "12px 14px",
                    background: "rgba(164, 35, 58, 0.09)",
                    border: "1px solid rgba(164, 35, 58, 0.4)",
                    borderRadius: 6,
                    color: "#7e1a2c",
                    fontSize: 13,
                    display: "flex",
                    alignItems: "flex-start",
                    gap: 8,
                  }}
                >
                  <AlertCircle
                    size={17}
                    style={{ flexShrink: 0, marginTop: 1 }}
                  />
                  <span>{triageError}</span>
                </div>
              )}

              {/* Submitter & Citation Metadata */}
              <div
                style={{
                  padding: "12px 16px",
                  background: "var(--color-pale-sandalwood)",
                  borderRadius: 6,
                  border: "1px solid var(--color-light-sandalwood)",
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: 12,
                  fontSize: 12,
                }}
              >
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
                <div
                  style={{
                    fontSize: 12,
                    fontWeight: 700,
                    textTransform: "uppercase",
                    letterSpacing: "0.05em",
                    color: "var(--color-aged-brass)",
                    marginBottom: 8,
                  }}
                >
                  Side-by-Side Record Diff
                </div>

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: 16,
                  }}
                >
                  {/* Current Record Data */}
                  <div
                    style={{
                      background: "var(--color-jasmine-raised)",
                      border: "1px solid var(--color-light-sandalwood)",
                      borderRadius: 6,
                      padding: 14,
                      display: "flex",
                      flexDirection: "column",
                    }}
                  >
                    <div
                      style={{
                        fontSize: 11,
                        fontWeight: 700,
                        color: "var(--color-soft-stone)",
                        marginBottom: 6,
                        textTransform: "uppercase",
                      }}
                    >
                      Current Temple Record
                    </div>
                    <div
                      style={{
                        fontSize: 13,
                        lineHeight: 1.5,
                        color: "var(--color-soft-stone)",
                        flex: 1,
                      }}
                    >
                      {triagingItem.currentValue ||
                        "(No prior value recorded or general suggestion)"}
                    </div>
                  </div>

                  {/* Proposed Changes */}
                  <div
                    style={{
                      background: "rgba(22, 163, 74, 0.05)",
                      border: "1px solid rgba(22, 163, 74, 0.3)",
                      borderRadius: 6,
                      padding: 14,
                      display: "flex",
                      flexDirection: "column",
                    }}
                  >
                    <div
                      style={{
                        fontSize: 11,
                        fontWeight: 700,
                        color: "#16a34a",
                        marginBottom: 6,
                        textTransform: "uppercase",
                      }}
                    >
                      Proposed Community Amendment
                    </div>
                    <div
                      style={{
                        fontSize: 13,
                        lineHeight: 1.5,
                        color: "var(--color-black-stone)",
                        flex: 1,
                      }}
                    >
                      {triagingItem.proposedChanges}
                    </div>
                  </div>
                </div>
              </div>

              {/* Admin Notes */}
              <div>
                <label
                  style={{
                    display: "block",
                    fontSize: 12,
                    fontWeight: 700,
                    marginBottom: 6,
                  }}
                >
                  Editorial Review Notes (Internal)
                </label>
                <textarea
                  rows={2}
                  value={adminNotes}
                  onChange={(e) => setAdminNotes(e.target.value)}
                  placeholder="Verification details, consulted references, or decision justification..."
                  style={{
                    width: "100%",
                    padding: "8px 12px",
                    borderRadius: 6,
                    border: "1px solid var(--color-light-sandalwood)",
                    background: "var(--color-jasmine-raised)",
                    fontSize: 13,
                  }}
                />
              </div>

              {/* Rejection Prompt Box (if triggered) */}
              {rejectingMode && (
                <div
                  style={{
                    padding: 14,
                    background: "rgba(197, 40, 61, 0.08)",
                    border: "1px solid rgba(197, 40, 61, 0.3)",
                    borderRadius: 6,
                  }}
                >
                  <label
                    style={{
                      display: "block",
                      fontSize: 12,
                      fontWeight: 700,
                      color: "var(--color-kumkum)",
                      marginBottom: 6,
                    }}
                  >
                    Rejection Reason (Will be logged to audit) *
                  </label>
                  <input
                    type="text"
                    required
                    value={rejectionReason}
                    onChange={(e) => setRejectionReason(e.target.value)}
                    placeholder="e.g. Inconsistent with ASI epigraphical record Vol VI; citation unverified."
                    style={{
                      width: "100%",
                      padding: "8px 12px",
                      borderRadius: 6,
                      border: "1px solid rgba(197, 40, 61, 0.4)",
                      background: "var(--color-jasmine-raised)",
                      fontSize: 13,
                    }}
                  />
                </div>
              )}
            </div>

            {/* Modal Actions Footer */}
            <div
              style={{
                padding: "16px 24px",
                background: "var(--color-jasmine-raised)",
                borderTop: "1px solid var(--color-light-sandalwood)",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: 12,
              }}
            >
              <button
                type="button"
                onClick={() => setTriagingItem(null)}
                style={{
                  padding: "8px 16px",
                  background: "var(--color-pale-sandalwood)",
                  border: "1px solid var(--color-light-sandalwood)",
                  borderRadius: 6,
                  fontSize: 13,
                  cursor: "pointer",
                }}
              >
                Close
              </button>

              <div style={{ display: "flex", gap: 10 }}>
                {rejectingMode ? (
                  <>
                    <button
                      type="button"
                      onClick={() => setRejectingMode(false)}
                      style={{
                        padding: "8px 14px",
                        background: "none",
                        border: "1px solid var(--color-light-sandalwood)",
                        borderRadius: 6,
                        fontSize: 13,
                        cursor: "pointer",
                      }}
                    >
                      Cancel Rejection
                    </button>
                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={() => void handleReject()}
                      style={{
                        padding: "8px 18px",
                        background: "var(--color-kumkum)",
                        color: "#fff",
                        border: "none",
                        borderRadius: 6,
                        fontSize: 13,
                        fontWeight: 600,
                        cursor: isSubmitting ? "not-allowed" : "pointer",
                        opacity: isSubmitting ? 0.6 : 1,
                      }}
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
                      style={{
                        padding: "8px 14px",
                        background: "rgba(197, 40, 61, 0.1)",
                        color: "var(--color-kumkum)",
                        border: "1px solid rgba(197, 40, 61, 0.3)",
                        borderRadius: 6,
                        fontSize: 13,
                        fontWeight: 600,
                        cursor: isSubmitting ? "not-allowed" : "pointer",
                        opacity: isSubmitting ? 0.6 : 1,
                      }}
                    >
                      Reject Submission
                    </button>

                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={() => void handleMarkReview()}
                      style={{
                        padding: "8px 14px",
                        background: "rgba(183, 123, 54, 0.1)",
                        color: "var(--color-aged-brass)",
                        border: "1px solid rgba(183, 123, 54, 0.3)",
                        borderRadius: 6,
                        fontSize: 13,
                        fontWeight: 600,
                        cursor: isSubmitting ? "not-allowed" : "pointer",
                        opacity: isSubmitting ? 0.6 : 1,
                      }}
                    >
                      {isSubmitting ? "Saving…" : "Mark In Review"}
                    </button>

                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={() => void handleApprove()}
                      style={{
                        padding: "8px 20px",
                        background: "#16a34a",
                        color: "#fff",
                        border: "none",
                        borderRadius: 6,
                        fontSize: 13,
                        fontWeight: 600,
                        cursor: isSubmitting ? "not-allowed" : "pointer",
                        opacity: isSubmitting ? 0.6 : 1,
                        display: "flex",
                        alignItems: "center",
                        gap: 6,
                        boxShadow: "0 2px 6px rgba(22, 163, 74, 0.2)",
                      }}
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
          </div>
        </div>
      )}
    </div>
  );
}
