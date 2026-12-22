"use client";

import { Challenge } from "./challenge";
import { CORRECTIONS_TABS_COPY } from "./copy";
import { TrackStatusPanel } from "./track-status-panel";
import {
  MissingTempleForm,
  type MissingTempleReceiptPayload,
} from "./missing-temple-form";
import React, { useState, useEffect, use, useSyncExternalStore } from "react";
import Link from "next/link";
import { useLanguage } from "@/context/LanguageContext";
import {
  MessageSquarePlus,
  Send,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  BookOpen,
  Copy,
  Check,
  Clock,
  Search,
} from "lucide-react";
import { Combobox } from "@/components/ui/combobox";
import {
  CORRECTION_CATEGORY_LABELS,
  type CorrectionCategory,
  type RecentSubmissionItem,
  clearCorrectionDraft,
  clearRecentSubmissions,
  formatWaitDuration,
  getCorrectionDraftKey,
  loadCorrectionDraft,
  loadRecentSubmissions,
  parseCorrectionCategory,
  parseRetryAfterSeconds,
  saveCorrectionDraft,
  saveRecentSubmission,
} from "@/lib/corrections-helpers";

type WorkspaceTab = "correction" | "missing" | "track";

interface CorrectionsPageProps {
  searchParams?: Promise<{
    templeId?: string;
    temple?: string;
    category?: string;
    tab?: string;
    ref?: string;
  }>;
}

const emptySubscribe = () => () => {};

interface TempleSuggestion {
  id: string;
  slug: string;
  stateSlug?: string;
  name: string;
  district: string;
}

interface SubmissionReceipt {
  id: string;
  requestId: string;
  templeName: string;
  templeHref: string | null;
  category: CorrectionCategory;
  submittedBy: string;
  proposedChanges: string;
  sourceReferences?: string;
}

type FieldErrors = Partial<
  Record<
    | "templeName"
    | "submittedBy"
    | "email"
    | "category"
    | "proposedChanges"
    | "sourceReferences"
    | "captchaToken",
    string
  >
>;

function CorrectionsPage({ searchParams }: CorrectionsPageProps) {
  const resolvedParams = searchParams ? use(searchParams) : undefined;
  const initialTempleId =
    resolvedParams?.templeId || resolvedParams?.temple || "";
  const initialTempleSlug = resolvedParams?.temple || "";
  const initialCategory = parseCorrectionCategory(
    resolvedParams?.category,
    "sthala_purana",
  );
  const initialTab: WorkspaceTab =
    resolvedParams?.tab === "missing"
      ? "missing"
      : resolvedParams?.tab === "track" || resolvedParams?.ref
        ? "track"
        : "correction";
  const draftKey = getCorrectionDraftKey(initialTempleId || initialTempleSlug);

  const { language } = useLanguage();
  const [activeTab, setActiveTab] = useState<WorkspaceTab>(initialTab);
  const [trackedRefId, setTrackedRefId] = useState(resolvedParams?.ref || "");
  const [recentSubmissions, setRecentSubmissions] = useState<
    RecentSubmissionItem[]
  >([]);
  const [templeId, setTempleId] = useState(initialTempleId);
  const [templeSlug, setTempleSlug] = useState(initialTempleSlug);
  const [templeStateSlug, setTempleStateSlug] = useState("");
  const [templeName, setTempleName] = useState("");
  const [suggestions, setSuggestions] = useState<TempleSuggestion[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [searchingTemples, setSearchingTemples] = useState(false);

  const [submittedBy, setSubmittedBy] = useState("");
  const [email, setEmail] = useState("");
  const [category, setCategory] = useState<CorrectionCategory>(initialCategory);
  const [proposedChanges, setProposedChanges] = useState("");
  const [sourceReferences, setSourceReferences] = useState("");
  const [consentGiven, setConsentGiven] = useState(false);
  const [attempt, setAttempt] = useState(0);

  const isHydrated = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );
  const [hydratedDraftKey, setHydratedDraftKey] = useState<string | null>(null);
  const [hadSavedDraft, setHadSavedDraft] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [retryAfterSec, setRetryAfterSec] = useState<number>(0);
  const [statusMessage, setStatusMessage] = useState<{
    type: "error" | "rate_limit";
    text: string;
  } | null>(null);
  const [receipt, setReceipt] = useState<SubmissionReceipt | null>(null);
  const [copiedRef, setCopiedRef] = useState(false);

  // Restore draft from sessionStorage and recent submissions from localStorage once post-hydration
  if (isHydrated && hydratedDraftKey !== draftKey) {
    setHydratedDraftKey(draftKey);
    const storage =
      typeof window !== "undefined" ? window.sessionStorage : null;
    const saved = loadCorrectionDraft(storage, draftKey);
    if (saved) {
      setHadSavedDraft(true);
      if (saved.templeId) setTempleId(saved.templeId);
      if (saved.templeName) setTempleName(saved.templeName);
      if (saved.templeSlug) setTempleSlug(saved.templeSlug);
      if (saved.templeStateSlug) setTempleStateSlug(saved.templeStateSlug);
      if (saved.submittedBy) setSubmittedBy(saved.submittedBy);
      if (saved.email) setEmail(saved.email);
      if (saved.category) setCategory(saved.category);
      if (saved.proposedChanges) setProposedChanges(saved.proposedChanges);
      if (saved.sourceReferences) setSourceReferences(saved.sourceReferences);
    }
    const local = typeof window !== "undefined" ? window.localStorage : null;
    setRecentSubmissions(loadRecentSubmissions(local));
  }

  const draftHydrated = isHydrated && hydratedDraftKey === draftKey;

  // Auto-save form inputs to sessionStorage (excluding spam challenge tokens)
  useEffect(() => {
    if (!draftHydrated || receipt) return;
    const hasUserInput = Boolean(
      submittedBy.trim() ||
      email.trim() ||
      proposedChanges.trim() ||
      sourceReferences.trim() ||
      hadSavedDraft ||
      (!initialTempleId && templeName.trim()),
    );
    if (!hasUserInput) return;
    const storage =
      typeof window !== "undefined" ? window.sessionStorage : null;
    saveCorrectionDraft(storage, draftKey, {
      templeId,
      templeName,
      templeSlug,
      templeStateSlug,
      submittedBy,
      email,
      category,
      proposedChanges,
      sourceReferences,
    });
  }, [
    draftHydrated,
    hadSavedDraft,
    receipt,
    draftKey,
    initialTempleId,
    templeId,
    templeName,
    templeSlug,
    templeStateSlug,
    submittedBy,
    email,
    category,
    proposedChanges,
    sourceReferences,
  ]);

  // Live 1-second countdown for HTTP 429 Retry-After
  useEffect(() => {
    if (retryAfterSec <= 0) return;
    const timer = window.setInterval(() => {
      setRetryAfterSec((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [retryAfterSec]);

  // Resolve pre-linked templeId on mount
  useEffect(() => {
    if (!initialTempleId) return;
    fetch(`/api/v1/temples/${encodeURIComponent(initialTempleId)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        const raw = j?.data || j;
        if (raw) {
          const name =
            raw.name?.primary || raw.name_en || raw.name?.en || initialTempleId;
          setTempleName((prev) => prev || name);
          setTempleId((prev) => prev || raw.id || raw.slug || initialTempleId);
          if (raw.slug) setTempleSlug((prev) => prev || String(raw.slug));
          const resolvedState = raw.state?.slug || raw.stateSlug || "";
          if (resolvedState)
            setTempleStateSlug((prev) => prev || String(resolvedState));
        }
      })
      .catch(() => {});
  }, [initialTempleId]);

  // Debounced live search
  useEffect(() => {
    const q = templeName.trim();
    if (q.length < 2 || !showSuggestions) {
      return;
    }
    const ctrl = new AbortController();
    const timer = setTimeout(() => {
      setSearchingTemples(true);
      fetch(
        `/api/v1/search?q=${encodeURIComponent(q)}&limit=8&locale=${language}`,
        {
          signal: ctrl.signal,
        },
      )
        .then((r) => (r.ok ? r.json() : null))
        .then((j) => {
          const items = (j?.data || j?.results || []) as Array<
            Record<string, unknown>
          >;
          const mapped: TempleSuggestion[] = items
            .filter(
              (it) =>
                String(it.kind || it.type || "").toLowerCase() !== "district",
            )
            .slice(0, 8)
            .map((t) => ({
              id: String(t.id || t.slug || ""),
              slug: String(t.slug || t.id || ""),
              stateSlug: t.stateSlug ? String(t.stateSlug) : undefined,
              name: String(t.title || t.name || t.slug || ""),
              district: String(t.districtName || t.subtitle || ""),
            }));
          setSuggestions(mapped);
        })
        .catch(() => {})
        .finally(() => setSearchingTemples(false));
    }, 250);
    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [templeName, showSuggestions, language]);

  const clearFieldError = (field: keyof FieldErrors) => {
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const handleCopyReferenceId = async (refId: string) => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(refId);
      }
    } catch {
      // Clipboard may be unavailable in restricted contexts; still provide confirmation state
    }
    setCopiedRef(true);
    window.setTimeout(() => setCopiedRef(false), 2000);
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setStatusMessage(null);

    const clientErrors: FieldErrors = {};
    if (!templeName.trim()) {
      clientErrors.templeName = "Please enter or select a temple name.";
    }
    if (!submittedBy.trim()) {
      clientErrors.submittedBy = "Please provide your name.";
    }
    if (!email.trim() || !email.includes("@")) {
      clientErrors.email = "Please enter a valid email address.";
    }
    if (proposedChanges.trim().length < 10) {
      clientErrors.proposedChanges =
        "Please provide detailed proposed changes (at least 10 characters).";
    }

    if (Object.keys(clientErrors).length > 0) {
      setFieldErrors(clientErrors);
      setStatusMessage({
        type: "error",
        text: "Please review the highlighted fields before submitting.",
      });
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);

    try {
      const payload = {
        templeId: templeId || undefined,
        templeSlug: templeSlug || templeId || undefined,
        consentGiven,
        captchaToken:
          new FormData(e.currentTarget).get("cf-turnstile-response") ||
          undefined,
        templeName: templeName.trim(),
        submittedBy: submittedBy.trim(),
        email: email.trim(),
        category,
        proposedChanges: proposedChanges.trim(),
        sourceReferences: sourceReferences.trim() || undefined,
      };

      const res = await fetch("/api/v1/corrections", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json().catch(() => ({}));

      if (res.status === 429) {
        const waitSec = parseRetryAfterSeconds(res.headers.get("Retry-After"));
        setRetryAfterSec(waitSec);
        setStatusMessage({
          type: "rate_limit",
          text:
            data?.error?.message ||
            "Too many correction submissions. Your entries have been preserved below.",
        });
        return;
      }

      if (res.status === 400) {
        const apiFieldErrors =
          data?.error?.fieldErrors && typeof data.error.fieldErrors === "object"
            ? (data.error.fieldErrors as FieldErrors)
            : {};
        setFieldErrors(apiFieldErrors);
        setStatusMessage({
          type: "error",
          text:
            data?.error?.message ||
            "Please review the highlighted fields and correct any errors.",
        });
        return;
      }

      if (res.ok && (data.success || data.status === "accepted" || data.id)) {
        const storage =
          typeof window !== "undefined" ? window.sessionStorage : null;
        clearCorrectionDraft(storage, draftKey);
        setHadSavedDraft(false);

        const returnedId = String(data.id || "");
        const returnedRequestId = String(
          data.requestId || res.headers.get("x-request-id") || "",
        );
        const resolvedSlug =
          templeSlug ||
          (templeId && !/^[0-9a-f-]{36}$/i.test(templeId) ? templeId : "");
        const templeHref =
          templeStateSlug && resolvedSlug
            ? `/${encodeURIComponent(templeStateSlug)}/temples/${encodeURIComponent(resolvedSlug)}`
            : null;

        const local =
          typeof window !== "undefined" ? window.localStorage : null;
        if (returnedId) {
          setRecentSubmissions(
            saveRecentSubmission(local, {
              id: returnedId,
              templeName: payload.templeName,
              category,
              submittedAt: new Date().toISOString(),
            }),
          );
        }

        setReceipt({
          id: returnedId,
          requestId: returnedRequestId,
          templeName: payload.templeName,
          templeHref,
          category,
          submittedBy: payload.submittedBy,
          proposedChanges: payload.proposedChanges,
          sourceReferences: payload.sourceReferences,
        });
        setRetryAfterSec(0);
        setFieldErrors({});
        setStatusMessage(null);
        setProposedChanges("");
        setSourceReferences("");
      } else {
        setStatusMessage({
          type: "error",
          text:
            data.error?.message ||
            "Failed to submit correction. Please try again.",
        });
      }
    } catch {
      setStatusMessage({
        type: "error",
        text: "Network error submitting correction. Please verify your connection.",
      });
    } finally {
      setIsSubmitting(false);
      setAttempt((value) => value + 1);
    }
  };

  const handleMissingTempleSuccess = (payload: MissingTempleReceiptPayload) => {
    const local = typeof window !== "undefined" ? window.localStorage : null;
    if (payload.id) {
      setRecentSubmissions(
        saveRecentSubmission(local, {
          id: payload.id,
          templeName: payload.templeName,
          category: "missing_temple",
          submittedAt: new Date().toISOString(),
        }),
      );
    }
    setReceipt({
      id: payload.id,
      requestId: payload.requestId,
      templeName: payload.templeName,
      templeHref: null,
      category: "missing_temple",
      submittedBy: payload.submittedBy,
      proposedChanges: payload.proposedChanges,
      sourceReferences: payload.sourceReferences,
    });
    setCopiedRef(false);
  };

  const handleCheckReceiptStatus = (refId: string) => {
    setTrackedRefId(refId);
    setReceipt(null);
    setCopiedRef(false);
    setActiveTab("track");
  };

  const handleClearRecentHistory = () => {
    const local = typeof window !== "undefined" ? window.localStorage : null;
    clearRecentSubmissions(local);
    setRecentSubmissions([]);
  };

  const handleTabChange = (nextTab: WorkspaceTab) => {
    setActiveTab(nextTab);
    setReceipt(null);
    setCopiedRef(false);
  };

  return (
    <div className="w-full">
      {/* Header Banner */}
      <section
        className="w-full border-b py-10 md:py-14"
        style={{
          backgroundColor: "var(--color-canvas)",
          borderColor: "var(--color-border)",
        }}
      >
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-3">
          <div
            className="inline-flex items-center gap-1.5 px-2.5 py-0.5 text-xs font-semibold rounded-xs border"
            style={{
              backgroundColor: "var(--color-surface-sunk)",
              borderColor: "var(--color-border-hover)",
              color: "var(--color-accent)",
            }}
          >
            <MessageSquarePlus size={14} />
            <span lang={language === "te" ? "te" : undefined}>
              {language === "te"
                ? "సవరణలు & పరిశోధనా సహకారం"
                : "Public Corrections & Contribution"}
            </span>
          </div>

          <h1
            lang={language === "te" ? "te" : undefined}
            className="text-3xl sm:text-4xl font-normal tracking-tight"
            style={{
              color: "var(--color-text-primary)",
              fontFamily:
                language === "te"
                  ? "var(--font-telugu)"
                  : "var(--font-display)",
              lineHeight: language === "te" ? 1.4 : 1.15,
            }}
          >
            {language === "te"
              ? "క్షేత్ర సమాచార సవరణ సమర్పణ"
              : "Suggest a Temple Record Correction"}
          </h1>

          <p
            lang={language === "te" ? "te" : undefined}
            className="text-sm sm:text-base leading-relaxed max-w-3xl"
            style={{ color: "var(--color-text-muted)" }}
          >
            {language === "te"
              ? "భారత క్షేత్ర పటం విశ్వసనీయ సమాచారంపై ఆధారపడి ఉంటుంది. ఏదైనా ఆలయ చరిత్ర, శాసన వివరాలు లేదా దర్శన సమయాలలో లోపాలు ఉంటే సవరణను సూచించండి."
              : "Help maintain the accuracy of Bharat Kshetra's archival entries. All submitted corrections undergo peer review by regional epigraphists and heritage scholars before publication."}
          </p>
        </div>
      </section>

      {/* Main Two-Column Section */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-8">
            <div
              className="rounded-sm border shadow-xs overflow-hidden"
              style={{
                backgroundColor: "var(--color-surface)",
                borderColor: "var(--color-border)",
              }}
            >
              {/* Three-Tab Navigation Bar */}
              <div
                role="tablist"
                aria-label={CORRECTIONS_TABS_COPY[language].tablistLabel}
                className="flex items-center border-b px-4 sm:px-6 overflow-x-auto"
                style={{
                  backgroundColor: "var(--color-surface)",
                  borderColor: "var(--color-border)",
                }}
              >
                <button
                  id="tab-correction"
                  type="button"
                  role="tab"
                  aria-selected={activeTab === "correction"}
                  aria-controls="tabpanel-correction"
                  data-testid="tab-correction"
                  onClick={() => handleTabChange("correction")}
                  className="min-h-[44px] py-3 px-1 mr-6 text-sm font-medium border-b-2 whitespace-nowrap transition-colors"
                  style={{
                    color:
                      activeTab === "correction"
                        ? "var(--color-text-primary)"
                        : "var(--color-text-muted)",
                    borderBottomColor:
                      activeTab === "correction"
                        ? "var(--color-accent)"
                        : "transparent",
                  }}
                >
                  <span lang={language === "te" ? "te" : undefined}>
                    {CORRECTIONS_TABS_COPY[language].correction}
                  </span>
                </button>
                <button
                  id="tab-missing"
                  type="button"
                  role="tab"
                  aria-selected={activeTab === "missing"}
                  aria-controls="tabpanel-missing"
                  data-testid="tab-missing"
                  onClick={() => handleTabChange("missing")}
                  className="min-h-[44px] py-3 px-1 mr-6 text-sm font-medium border-b-2 whitespace-nowrap transition-colors"
                  style={{
                    color:
                      activeTab === "missing"
                        ? "var(--color-text-primary)"
                        : "var(--color-text-muted)",
                    borderBottomColor:
                      activeTab === "missing"
                        ? "var(--color-accent)"
                        : "transparent",
                  }}
                >
                  <span lang={language === "te" ? "te" : undefined}>
                    {CORRECTIONS_TABS_COPY[language].missing}
                  </span>
                </button>
                <button
                  id="tab-track"
                  type="button"
                  role="tab"
                  aria-selected={activeTab === "track"}
                  aria-controls="tabpanel-track"
                  data-testid="tab-track"
                  onClick={() => handleTabChange("track")}
                  className="min-h-[44px] py-3 px-1 text-sm font-medium border-b-2 whitespace-nowrap transition-colors"
                  style={{
                    color:
                      activeTab === "track"
                        ? "var(--color-text-primary)"
                        : "var(--color-text-muted)",
                    borderBottomColor:
                      activeTab === "track"
                        ? "var(--color-accent)"
                        : "transparent",
                  }}
                >
                  <span lang={language === "te" ? "te" : undefined}>
                    {CORRECTIONS_TABS_COPY[language].track}
                  </span>
                </button>
              </div>

              {activeTab === "track" ? (
                <TrackStatusPanel
                  language={language}
                  initialReferenceId={trackedRefId}
                  recentSubmissions={recentSubmissions}
                  onClearHistory={handleClearRecentHistory}
                />
              ) : receipt ? (
                /* Confirmation Receipt Card (matches approved Stitch design) */
                <div
                  data-testid="correction-receipt"
                  role="region"
                  aria-label="Correction submission receipt"
                  className="p-6 sm:p-8"
                >
                  <div className="flex items-start gap-3.5 mb-6">
                    <div
                      className="w-9 h-9 rounded-full flex items-center justify-center shrink-0 mt-0.5 border"
                      style={{
                        backgroundColor: "var(--color-surface-sunk)",
                        borderColor: "var(--color-border)",
                      }}
                    >
                      <CheckCircle2
                        size={20}
                        style={{ color: "var(--color-ev-inscription)" }}
                        aria-hidden="true"
                      />
                    </div>
                    <div>
                      <h2
                        className="text-2xl font-normal tracking-tight"
                        style={{
                          color: "var(--color-text-primary)",
                          fontFamily: "var(--font-display)",
                        }}
                      >
                        Correction Submitted for Review
                      </h2>
                      <p
                        className="text-sm mt-1"
                        style={{ color: "var(--color-text-muted)" }}
                      >
                        Status: Queued for editorial review (within 3 business
                        days)
                      </p>
                    </div>
                  </div>

                  {/* Archival Reference ID Box */}
                  <div
                    className="rounded-sm border px-5 py-4 mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
                    style={{
                      backgroundColor: "var(--color-surface-sunk)",
                      borderColor: "var(--color-border)",
                    }}
                  >
                    <div className="min-w-0">
                      <span
                        className="block text-xs font-semibold uppercase tracking-wider"
                        style={{ color: "var(--color-text-muted)" }}
                      >
                        Archival Reference ID
                      </span>
                      <span
                        id="correction-reference-id"
                        data-testid="receipt-reference-id"
                        className="block text-base sm:text-lg font-semibold tabular-nums tracking-wide break-all mt-0.5"
                        style={{
                          color: "var(--color-text-primary)",
                          fontFamily: "var(--font-mono)",
                        }}
                      >
                        {receipt.id}
                      </span>
                      {receipt.requestId && (
                        <span
                          data-testid="receipt-request-id"
                          className="block text-xs tabular-nums mt-1 break-all"
                          style={{ color: "var(--color-text-muted)" }}
                        >
                          Request ID: {receipt.requestId}
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopyReferenceId(receipt.id)}
                      className="inline-flex items-center justify-center gap-2 px-3.5 py-2 text-sm font-semibold rounded-sm border shrink-0 transition-colors hover:opacity-90"
                      style={{
                        backgroundColor: "var(--color-surface)",
                        borderColor: "var(--color-border-hover)",
                        color: "var(--color-text-primary)",
                      }}
                    >
                      {copiedRef ? (
                        <Check
                          size={16}
                          style={{ color: "var(--color-ev-scholarship)" }}
                        />
                      ) : (
                        <Copy
                          size={16}
                          style={{ color: "var(--color-text-muted)" }}
                        />
                      )}
                      <span aria-live="polite">
                        {copiedRef ? "Copied" : "Copy Reference ID"}
                      </span>
                    </button>
                  </div>

                  {/* Ruled Submission Summary */}
                  <div
                    className="border-t"
                    style={{ borderColor: "var(--color-border)" }}
                  >
                    <dl
                      className="divide-y"
                      style={{ borderColor: "var(--color-border)" }}
                    >
                      <div
                        className="py-3.5 grid grid-cols-1 sm:grid-cols-12 gap-2"
                        style={{ borderColor: "var(--color-border)" }}
                      >
                        <dt
                          className="sm:col-span-4 text-sm font-semibold"
                          style={{ color: "var(--color-text-muted)" }}
                        >
                          Temple
                        </dt>
                        <dd
                          className="sm:col-span-8 text-sm sm:text-base font-medium"
                          style={{ color: "var(--color-text-primary)" }}
                        >
                          {receipt.templeName}
                        </dd>
                      </div>
                      <div
                        className="py-3.5 grid grid-cols-1 sm:grid-cols-12 gap-2"
                        style={{ borderColor: "var(--color-border)" }}
                      >
                        <dt
                          className="sm:col-span-4 text-sm font-semibold"
                          style={{ color: "var(--color-text-muted)" }}
                        >
                          Category
                        </dt>
                        <dd
                          className="sm:col-span-8 text-sm sm:text-base"
                          style={{ color: "var(--color-text-primary)" }}
                        >
                          {CORRECTION_CATEGORY_LABELS[receipt.category]}
                        </dd>
                      </div>
                      <div
                        className="py-3.5 grid grid-cols-1 sm:grid-cols-12 gap-2"
                        style={{ borderColor: "var(--color-border)" }}
                      >
                        <dt
                          className="sm:col-span-4 text-sm font-semibold"
                          style={{ color: "var(--color-text-muted)" }}
                        >
                          Submitted By
                        </dt>
                        <dd
                          className="sm:col-span-8 text-sm sm:text-base"
                          style={{ color: "var(--color-text-primary)" }}
                        >
                          {receipt.submittedBy}
                        </dd>
                      </div>
                      <div
                        className="py-3.5 grid grid-cols-1 sm:grid-cols-12 gap-2"
                        style={{ borderColor: "var(--color-border)" }}
                      >
                        <dt
                          className="sm:col-span-4 text-sm font-semibold"
                          style={{ color: "var(--color-text-muted)" }}
                        >
                          Proposed Correction
                        </dt>
                        <dd
                          className="sm:col-span-8 min-w-0 text-sm sm:text-base whitespace-pre-wrap break-words"
                          style={{ color: "var(--color-text-primary)" }}
                        >
                          {receipt.proposedChanges}
                        </dd>
                      </div>
                      {receipt.sourceReferences && (
                        <div
                          className="py-3.5 grid grid-cols-1 sm:grid-cols-12 gap-2"
                          style={{ borderColor: "var(--color-border)" }}
                        >
                          <dt
                            className="sm:col-span-4 text-sm font-semibold"
                            style={{ color: "var(--color-text-muted)" }}
                          >
                            Source Citations
                          </dt>
                          <dd
                            className="sm:col-span-8 min-w-0 text-sm sm:text-base break-words"
                            style={{ color: "var(--color-text-primary)" }}
                          >
                            {receipt.sourceReferences}
                          </dd>
                        </div>
                      )}
                    </dl>
                  </div>

                  {/* Action Buttons */}
                  <div
                    className="mt-6 pt-5 border-t flex flex-wrap items-center gap-3"
                    style={{ borderColor: "var(--color-border)" }}
                  >
                    {receipt.id && (
                      <button
                        type="button"
                        data-testid="receipt-check-status"
                        onClick={() => handleCheckReceiptStatus(receipt.id)}
                        className="min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-sm transition-opacity hover:opacity-90"
                        style={{
                          backgroundColor: "var(--color-accent)",
                          color: "var(--color-surface)",
                        }}
                      >
                        <Search size={15} aria-hidden="true" />
                        <span lang={language === "te" ? "te" : undefined}>
                          {CORRECTIONS_TABS_COPY[language].checkStatus}
                        </span>
                      </button>
                    )}
                    <Link
                      href={receipt.templeHref || "/"}
                      className="min-h-[44px] inline-flex items-center justify-center px-5 py-2.5 text-sm font-semibold rounded-sm border transition-colors hover:bg-[var(--color-surface-alt)]"
                      style={{
                        borderColor: "var(--color-border-hover)",
                        color: "var(--color-text-primary)",
                        backgroundColor: "transparent",
                      }}
                    >
                      {receipt.templeHref ? "Back to temple" : "Back to atlas"}
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        setReceipt(null);
                        setCopiedRef(false);
                      }}
                      className="min-h-[44px] inline-flex items-center justify-center px-5 py-2.5 text-sm font-semibold rounded-sm border transition-colors hover:bg-[var(--color-surface-alt)]"
                      style={{
                        borderColor: "var(--color-border-hover)",
                        color: "var(--color-text-primary)",
                        backgroundColor: "transparent",
                      }}
                    >
                      <span lang={language === "te" ? "te" : undefined}>
                        {receipt.category === "missing_temple"
                          ? CORRECTIONS_TABS_COPY[language].suggestAnotherTemple
                          : CORRECTIONS_TABS_COPY[language]
                              .submitAnotherCorrection}
                      </span>
                    </button>
                  </div>
                </div>
              ) : activeTab === "missing" ? (
                <MissingTempleForm
                  language={language}
                  onSuccess={handleMissingTempleSuccess}
                />
              ) : (
                /* Submission Form */
                <form
                  id="tabpanel-correction"
                  role="tabpanel"
                  aria-labelledby="tab-correction"
                  onSubmit={handleSubmit}
                  noValidate
                  className="p-6 sm:p-8 space-y-5"
                >
                  {retryAfterSec > 0 && (
                    <div
                      role="alert"
                      data-testid="rate-limit-banner"
                      className="p-4 rounded-sm border flex items-start gap-3 text-sm leading-relaxed"
                      style={{
                        backgroundColor: "var(--color-status-unverified-wash)",
                        borderColor: "var(--color-status-unverified)",
                        color: "var(--color-text-primary)",
                      }}
                    >
                      <Clock
                        size={18}
                        className="shrink-0 mt-0.5"
                        style={{ color: "var(--color-ev-tradition)" }}
                        aria-hidden="true"
                      />
                      <div className="space-y-1">
                        <p className="font-semibold">
                          Submission rate limit reached — please wait{" "}
                          <span className="tabular-nums">
                            {formatWaitDuration(retryAfterSec)}
                          </span>{" "}
                          before trying again.
                        </p>
                        <p style={{ color: "var(--color-text-muted)" }}>
                          All of your typed form details have been kept intact.
                        </p>
                      </div>
                    </div>
                  )}

                  {statusMessage && statusMessage.type === "error" && (
                    <div
                      role="alert"
                      className="p-4 rounded-sm border flex items-start gap-3 text-sm leading-relaxed"
                      style={{
                        backgroundColor: "var(--color-accent-soft)",
                        borderColor: "var(--color-accent)",
                        color: "var(--color-text-primary)",
                      }}
                    >
                      <AlertCircle
                        size={18}
                        className="shrink-0 mt-0.5"
                        style={{ color: "var(--color-accent)" }}
                      />
                      <p>{statusMessage.text}</p>
                    </div>
                  )}

                  {/* Searchable Temple Combobox */}
                  <div className="space-y-1.5 relative">
                    <label
                      htmlFor="temple-search-input"
                      className="block text-xs font-bold uppercase tracking-wider"
                      style={{ color: "var(--color-text-primary)" }}
                    >
                      Search or Enter Temple Name{" "}
                      <span style={{ color: "var(--color-accent)" }}>*</span>
                    </label>
                    <Combobox<TempleSuggestion>
                      id="temple-search-input"
                      value={templeName}
                      onValueChange={(nextValue) => {
                        setTempleName(nextValue);
                        setTempleId("");
                        setTempleSlug("");
                        setTempleStateSlug("");
                        clearFieldError("templeName");
                      }}
                      items={templeName.trim().length >= 2 ? suggestions : []}
                      getItemKey={(s) => s.id}
                      open={showSuggestions}
                      onOpenChange={setShowSuggestions}
                      loading={searchingTemples}
                      loadingText="Searching catalog…"
                      placeholder="Search temple name"
                      required
                      listboxLabel="Temple suggestions"
                      onSelect={(s) => {
                        setTempleId(s.id);
                        setTempleSlug(s.slug);
                        if (s.stateSlug) setTempleStateSlug(s.stateSlug);
                        setTempleName(s.name);
                        setShowSuggestions(false);
                        setSuggestions([]);
                        clearFieldError("templeName");
                      }}
                      renderItem={(s) => (
                        <>
                          <div className="text-sm font-semibold text-text-primary">
                            {s.name}
                          </div>
                          {s.district && (
                            <div className="text-xs text-text-muted">
                              {s.district}
                            </div>
                          )}
                        </>
                      )}
                    />
                    {fieldErrors.templeName && (
                      <p
                        id="templeName-error"
                        role="alert"
                        className="text-xs font-medium"
                        style={{ color: "var(--color-accent)" }}
                      >
                        {fieldErrors.templeName}
                      </p>
                    )}
                  </div>

                  {/* Submitter Name & Email */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label
                        htmlFor="reporter-name"
                        className="block text-xs font-bold uppercase tracking-wider"
                        style={{ color: "var(--color-text-primary)" }}
                      >
                        Your Name{" "}
                        <span style={{ color: "var(--color-accent)" }}>*</span>
                      </label>
                      <input
                        id="reporter-name"
                        type="text"
                        value={submittedBy}
                        onChange={(e) => {
                          setSubmittedBy(e.target.value);
                          clearFieldError("submittedBy");
                        }}
                        placeholder="e.g. Dr. K. Ramanathan"
                        required
                        aria-invalid={Boolean(fieldErrors.submittedBy)}
                        aria-describedby={
                          fieldErrors.submittedBy
                            ? "submittedBy-error"
                            : undefined
                        }
                        className="w-full min-h-[44px] px-3 py-2.5 text-base rounded-sm border bg-transparent"
                        style={{
                          borderColor: fieldErrors.submittedBy
                            ? "var(--color-accent)"
                            : "var(--color-border)",
                        }}
                      />
                      {fieldErrors.submittedBy && (
                        <p
                          id="submittedBy-error"
                          role="alert"
                          className="text-xs font-medium"
                          style={{ color: "var(--color-accent)" }}
                        >
                          {fieldErrors.submittedBy}
                        </p>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="reporter-email"
                        className="block text-xs font-bold uppercase tracking-wider"
                        style={{ color: "var(--color-text-primary)" }}
                      >
                        Email Address{" "}
                        <span style={{ color: "var(--color-accent)" }}>*</span>
                      </label>
                      <input
                        id="reporter-email"
                        type="email"
                        value={email}
                        onChange={(e) => {
                          setEmail(e.target.value);
                          clearFieldError("email");
                        }}
                        placeholder="name@institution.edu"
                        required
                        aria-invalid={Boolean(fieldErrors.email)}
                        aria-describedby={
                          fieldErrors.email ? "email-error" : undefined
                        }
                        className="w-full min-h-[44px] px-3 py-2.5 text-base rounded-sm border bg-transparent"
                        style={{
                          borderColor: fieldErrors.email
                            ? "var(--color-accent)"
                            : "var(--color-border)",
                        }}
                      />
                      {fieldErrors.email && (
                        <p
                          id="email-error"
                          role="alert"
                          className="text-xs font-medium"
                          style={{ color: "var(--color-accent)" }}
                        >
                          {fieldErrors.email}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Category of Correction */}
                  <div className="space-y-1.5">
                    <label
                      htmlFor="correction-category"
                      className="block text-xs font-bold uppercase tracking-wider"
                      style={{ color: "var(--color-text-primary)" }}
                    >
                      Correction Category{" "}
                      <span style={{ color: "var(--color-accent)" }}>*</span>
                    </label>
                    <select
                      id="correction-category"
                      value={category}
                      onChange={(e) => {
                        setCategory(parseCorrectionCategory(e.target.value));
                        clearFieldError("category");
                      }}
                      aria-invalid={Boolean(fieldErrors.category)}
                      aria-describedby={
                        fieldErrors.category ? "category-error" : undefined
                      }
                      className="w-full min-h-[44px] px-3 py-2.5 text-base rounded-sm border bg-transparent"
                      style={{
                        borderColor: fieldErrors.category
                          ? "var(--color-accent)"
                          : "var(--color-border)",
                      }}
                    >
                      <option value="sthala_purana">
                        {CORRECTION_CATEGORY_LABELS.sthala_purana}
                      </option>
                      <option value="epigraphy">
                        {CORRECTION_CATEGORY_LABELS.epigraphy}
                      </option>
                      <option value="logistics">
                        {CORRECTION_CATEGORY_LABELS.logistics}
                      </option>
                      <option value="architecture">
                        {CORRECTION_CATEGORY_LABELS.architecture}
                      </option>
                      <option value="coordinates">
                        {CORRECTION_CATEGORY_LABELS.coordinates}
                      </option>
                      <option value="other">
                        {CORRECTION_CATEGORY_LABELS.other}
                      </option>
                    </select>
                    {fieldErrors.category && (
                      <p
                        id="category-error"
                        role="alert"
                        className="text-xs font-medium"
                        style={{ color: "var(--color-accent)" }}
                      >
                        {fieldErrors.category}
                      </p>
                    )}
                  </div>

                  {/* Proposed Changes */}
                  <div className="space-y-1.5">
                    <label
                      htmlFor="proposed-changes"
                      className="block text-xs font-bold uppercase tracking-wider"
                      style={{ color: "var(--color-text-primary)" }}
                    >
                      Proposed Changes / Field Evidence{" "}
                      <span style={{ color: "var(--color-accent)" }}>*</span>
                    </label>
                    <textarea
                      id="proposed-changes"
                      rows={4}
                      value={proposedChanges}
                      onChange={(e) => {
                        setProposedChanges(e.target.value);
                        clearFieldError("proposedChanges");
                      }}
                      placeholder="Clearly describe the correction, pointing out specific dates, inscriptions, or updated ritual hours..."
                      required
                      aria-invalid={Boolean(fieldErrors.proposedChanges)}
                      aria-describedby={
                        fieldErrors.proposedChanges
                          ? "proposedChanges-error"
                          : undefined
                      }
                      className="w-full px-3 py-2.5 text-base rounded-sm border bg-transparent"
                      style={{
                        borderColor: fieldErrors.proposedChanges
                          ? "var(--color-accent)"
                          : "var(--color-border)",
                      }}
                    />
                    {fieldErrors.proposedChanges && (
                      <p
                        id="proposedChanges-error"
                        role="alert"
                        className="text-xs font-medium"
                        style={{ color: "var(--color-accent)" }}
                      >
                        {fieldErrors.proposedChanges}
                      </p>
                    )}
                  </div>

                  {/* Source References & Citations */}
                  <div className="space-y-1.5">
                    <label
                      htmlFor="source-references"
                      className="block text-xs font-bold uppercase tracking-wider"
                      style={{ color: "var(--color-text-primary)" }}
                    >
                      Source Citation / Book / Reference URL
                    </label>
                    <input
                      id="source-references"
                      type="text"
                      value={sourceReferences}
                      onChange={(e) => {
                        setSourceReferences(e.target.value);
                        clearFieldError("sourceReferences");
                      }}
                      placeholder="Book, inscription, or source URL"
                      aria-invalid={Boolean(fieldErrors.sourceReferences)}
                      aria-describedby={
                        fieldErrors.sourceReferences
                          ? "sourceReferences-error"
                          : undefined
                      }
                      className="w-full min-h-[44px] px-3 py-2.5 text-base rounded-sm border bg-transparent"
                      style={{
                        borderColor: fieldErrors.sourceReferences
                          ? "var(--color-accent)"
                          : "var(--color-border)",
                      }}
                    />
                    {fieldErrors.sourceReferences && (
                      <p
                        id="sourceReferences-error"
                        role="alert"
                        className="text-xs font-medium"
                        style={{ color: "var(--color-accent)" }}
                      >
                        {fieldErrors.sourceReferences}
                      </p>
                    )}
                  </div>

                  {/* Consent check */}
                  <div
                    className="flex items-start gap-2.5 pt-1 text-sm"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    <input
                      type="checkbox"
                      id="consent-check"
                      checked={consentGiven}
                      onChange={(e) => setConsentGiven(e.target.checked)}
                      className="mt-1 h-4 w-4 rounded-xs"
                    />
                    <label htmlFor="consent-check" className="cursor-pointer">
                      I confirm this observation is submitted in good faith
                      under open cultural research ethics.
                    </label>
                  </div>

                  {/* Spam check (Cloudflare Turnstile); renders nothing until keys are configured */}
                  <div>
                    <Challenge key={attempt} />
                    {fieldErrors.captchaToken && (
                      <p
                        id="captchaToken-error"
                        role="alert"
                        className="text-xs font-medium mt-1"
                        style={{ color: "var(--color-accent)" }}
                      >
                        {fieldErrors.captchaToken}
                      </p>
                    )}
                  </div>

                  {/* Submit Button */}
                  <div className="pt-2">
                    <button
                      type="submit"
                      disabled={
                        isSubmitting || !consentGiven || retryAfterSec > 0
                      }
                      className="w-full min-h-[46px] flex items-center justify-center gap-2 px-5 py-3 text-sm font-bold rounded-sm shadow-xs transition-opacity hover:opacity-95 disabled:opacity-50"
                      style={{
                        backgroundColor: "var(--color-accent)",
                        color: "var(--color-surface)",
                      }}
                    >
                      <Send size={16} />
                      <span>
                        {isSubmitting
                          ? "Submitting to Editorial Queue..."
                          : retryAfterSec > 0
                            ? `Try again in ${formatWaitDuration(retryAfterSec)}`
                            : "Submit Correction for Review"}
                      </span>
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>

          {/* Right Sidebar: Editorial Triage Protocol & Evidence Requirements */}
          <aside className="lg:col-span-4 space-y-6">
            <div
              className="p-6 rounded-sm border space-y-4 text-sm leading-relaxed"
              style={{
                backgroundColor: "var(--color-surface-sunk)",
                borderColor: "var(--color-border-hover)",
              }}
            >
              <div className="flex items-center gap-2">
                <ShieldCheck
                  size={16}
                  style={{ color: "var(--color-accent)" }}
                />
                <h2
                  className="font-normal text-base"
                  style={{
                    color: "var(--color-text-primary)",
                    fontFamily: "var(--font-display)",
                  }}
                >
                  Editorial Triage Protocol
                </h2>
              </div>
              <ol className="space-y-3.5">
                <li className="flex items-start gap-2.5">
                  <span
                    className="font-semibold tabular-nums shrink-0"
                    style={{ color: "var(--color-accent)" }}
                  >
                    1.
                  </span>
                  <div>
                    <p
                      className="font-semibold"
                      style={{ color: "var(--color-text-primary)" }}
                    >
                      Initial Completeness Check
                    </p>
                    <p
                      className="text-xs mt-0.5"
                      style={{ color: "var(--color-text-muted)" }}
                    >
                      Automated and desk verification of temple identifier,
                      category, and citation metadata.
                    </p>
                  </div>
                </li>
                <li className="flex items-start gap-2.5">
                  <span
                    className="font-semibold tabular-nums shrink-0"
                    style={{ color: "var(--color-accent)" }}
                  >
                    2.
                  </span>
                  <div>
                    <p
                      className="font-semibold"
                      style={{ color: "var(--color-text-primary)" }}
                    >
                      Epigraphic &amp; Archival Verification
                    </p>
                    <p
                      className="text-xs mt-0.5"
                      style={{ color: "var(--color-text-muted)" }}
                    >
                      Regional scholars cross-reference submitted claims against
                      published gazetteers and devasthanam records.
                    </p>
                  </div>
                </li>
                <li className="flex items-start gap-2.5">
                  <span
                    className="font-semibold tabular-nums shrink-0"
                    style={{ color: "var(--color-accent)" }}
                  >
                    3.
                  </span>
                  <div>
                    <p
                      className="font-semibold"
                      style={{ color: "var(--color-text-primary)" }}
                    >
                      Gazetteer Publication &amp; Attribution
                    </p>
                    <p
                      className="text-xs mt-0.5"
                      style={{ color: "var(--color-text-muted)" }}
                    >
                      Approved amendments are appended to the permanent record
                      with contributor attribution.
                    </p>
                  </div>
                </li>
              </ol>
            </div>

            <div
              className="p-6 rounded-sm border space-y-3 text-sm leading-relaxed"
              style={{
                backgroundColor: "var(--color-surface)",
                borderColor: "var(--color-border)",
              }}
            >
              <div className="flex items-center gap-2">
                <BookOpen
                  size={16}
                  style={{ color: "var(--color-ev-tradition)" }}
                />
                <h2
                  className="font-normal text-base"
                  style={{
                    color: "var(--color-text-primary)",
                    fontFamily: "var(--font-display)",
                  }}
                >
                  Evidence Requirements
                </h2>
              </div>
              <ul
                className="space-y-2.5 text-xs sm:text-sm"
                style={{ color: "var(--color-text-muted)" }}
              >
                <li className="flex items-start gap-2">
                  <span
                    aria-hidden="true"
                    className="font-bold"
                    style={{ color: "var(--color-accent)" }}
                  >
                    •
                  </span>
                  <span>
                    Historical or architectural amendments must cite recognized
                    inscription volumes such as{" "}
                    <em className="italic">Epigraphia Indica</em> or the TTD
                    Inscription Series.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span
                    aria-hidden="true"
                    className="font-bold"
                    style={{ color: "var(--color-accent)" }}
                  >
                    •
                  </span>
                  <span>
                    Operational updates regarding darshan, sevas, or transit
                    must reference official devasthanam circulars or state
                    transport notices.
                  </span>
                </li>
              </ul>
            </div>
          </aside>
        </div>
      </section>
    </div>
  );
}

export default CorrectionsPage;
