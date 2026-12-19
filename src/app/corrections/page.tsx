"use client";

import { Challenge } from "./challenge";
import React, { useState, useEffect, use, useRef } from "react";
import Link from "next/link";
import { useLanguage } from "@/context/LanguageContext";
import {
  MessageSquarePlus,
  Send,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  BookOpen,
  Search,
  Copy,
  Check,
  Clock,
} from "lucide-react";
import {
  CORRECTION_CATEGORY_LABELS,
  type CorrectionCategory,
  clearCorrectionDraft,
  formatWaitDuration,
  getCorrectionDraftKey,
  loadCorrectionDraft,
  parseCorrectionCategory,
  parseRetryAfterSeconds,
  saveCorrectionDraft,
} from "@/lib/corrections-helpers";

interface CorrectionsPageProps {
  searchParams?: Promise<{
    templeId?: string;
    temple?: string;
    category?: string;
  }>;
}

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
  const draftKey = getCorrectionDraftKey(initialTempleId || initialTempleSlug);

  const { language } = useLanguage();
  const [templeId, setTempleId] = useState(initialTempleId);
  const [templeSlug, setTempleSlug] = useState(initialTempleSlug);
  const [templeStateSlug, setTempleStateSlug] = useState("");
  const [templeName, setTempleName] = useState("");
  const [suggestions, setSuggestions] = useState<TempleSuggestion[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [searchingTemples, setSearchingTemples] = useState(false);
  const comboRef = useRef<HTMLDivElement>(null);

  const [submittedBy, setSubmittedBy] = useState("");
  const [email, setEmail] = useState("");
  const [category, setCategory] = useState<CorrectionCategory>(initialCategory);
  const [proposedChanges, setProposedChanges] = useState("");
  const [sourceReferences, setSourceReferences] = useState("");
  const [consentGiven, setConsentGiven] = useState(false);
  const [attempt, setAttempt] = useState(0);

  const [draftHydrated, setDraftHydrated] = useState(false);
  const hadSavedDraftRef = useRef(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [retryAfterSec, setRetryAfterSec] = useState<number>(0);
  const [statusMessage, setStatusMessage] = useState<{
    type: "error" | "rate_limit";
    text: string;
  } | null>(null);
  const [receipt, setReceipt] = useState<SubmissionReceipt | null>(null);
  const [copiedRef, setCopiedRef] = useState(false);

  // Restore draft from sessionStorage on mount
  useEffect(() => {
    const storage =
      typeof window !== "undefined" ? window.sessionStorage : null;
    const saved = loadCorrectionDraft(storage, draftKey);
    if (saved) {
      hadSavedDraftRef.current = true;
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
    setDraftHydrated(true);
  }, [draftKey]);

  // Auto-save form inputs to sessionStorage (excluding spam challenge tokens)
  useEffect(() => {
    if (!draftHydrated || receipt) return;
    const hasUserInput = Boolean(
      submittedBy.trim() ||
      email.trim() ||
      proposedChanges.trim() ||
      sourceReferences.trim() ||
      hadSavedDraftRef.current ||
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
      setSuggestions([]);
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

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (comboRef.current && !comboRef.current.contains(e.target as Node)) {
        setShowSuggestions(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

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
        hadSavedDraftRef.current = false;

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

  return (
    <div className="w-full">
      {/* Header Banner */}
      <section
        className="w-full border-b py-10 md:py-14"
        style={{
          backgroundColor: "var(--color-jasmine-canvas)",
          borderColor: "var(--color-light-sandalwood)",
        }}
      >
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-3">
          <div
            className="inline-flex items-center gap-1.5 px-2.5 py-0.5 text-xs font-semibold rounded-xs border"
            style={{
              backgroundColor: "var(--color-pale-sandalwood)",
              borderColor: "var(--color-sandalwood)",
              color: "var(--color-kumkum)",
            }}
          >
            <MessageSquarePlus size={14} />
            <span>
              {language === "te"
                ? "సవరణలు & పరిశోధనా సహకారం"
                : "Public Corrections & Contribution"}
            </span>
          </div>

          <h1
            className="text-3xl sm:text-4xl font-bold tracking-tight"
            style={{
              color: "var(--color-black-stone)",
              fontFamily:
                language === "te"
                  ? "var(--font-telugu)"
                  : "var(--font-display)",
            }}
          >
            {language === "te"
              ? "క్షేత్ర సమాచార సవరణ సమర్పణ"
              : "Suggest a Temple Record Correction"}
          </h1>

          <p
            className="text-sm sm:text-base leading-relaxed max-w-3xl"
            style={{ color: "var(--color-soft-stone)" }}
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
            {receipt ? (
              /* Confirmation Receipt Card (matches approved Stitch design) */
              <div
                data-testid="correction-receipt"
                role="region"
                aria-label="Correction submission receipt"
                className="p-6 sm:p-8 rounded-sm border shadow-xs"
                style={{
                  backgroundColor: "var(--color-jasmine-raised)",
                  borderColor: "var(--color-light-sandalwood)",
                }}
              >
                <div className="flex items-start gap-3.5 mb-6">
                  <div
                    className="w-9 h-9 rounded-full flex items-center justify-center shrink-0 mt-0.5 border"
                    style={{
                      backgroundColor: "var(--color-pale-sandalwood)",
                      borderColor: "var(--color-light-sandalwood)",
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
                      className="text-2xl font-semibold tracking-tight"
                      style={{
                        color: "var(--color-black-stone)",
                        fontFamily: "var(--font-display)",
                      }}
                    >
                      Correction Submitted for Review
                    </h2>
                    <p
                      className="text-sm mt-1"
                      style={{ color: "var(--color-soft-stone)" }}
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
                    backgroundColor: "var(--color-pale-sandalwood)",
                    borderColor: "var(--color-light-sandalwood)",
                  }}
                >
                  <div className="min-w-0">
                    <span
                      className="block text-xs font-semibold uppercase tracking-wider"
                      style={{ color: "var(--color-soft-stone)" }}
                    >
                      Archival Reference ID
                    </span>
                    <span
                      id="correction-reference-id"
                      data-testid="receipt-reference-id"
                      className="block text-base sm:text-lg font-semibold tabular-nums tracking-wide break-all mt-0.5"
                      style={{
                        color: "var(--color-black-stone)",
                        fontFamily: "var(--font-mono)",
                      }}
                    >
                      {receipt.id}
                    </span>
                    {receipt.requestId && (
                      <span
                        data-testid="receipt-request-id"
                        className="block text-xs tabular-nums mt-1 break-all"
                        style={{ color: "var(--color-soft-stone)" }}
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
                      backgroundColor: "var(--color-jasmine-raised)",
                      borderColor: "var(--color-sandalwood)",
                      color: "var(--color-black-stone)",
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
                        style={{ color: "var(--color-soft-stone)" }}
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
                  style={{ borderColor: "var(--color-light-sandalwood)" }}
                >
                  <dl
                    className="divide-y"
                    style={{ borderColor: "var(--color-light-sandalwood)" }}
                  >
                    <div
                      className="py-3.5 grid grid-cols-1 sm:grid-cols-12 gap-2"
                      style={{ borderColor: "var(--color-light-sandalwood)" }}
                    >
                      <dt
                        className="sm:col-span-4 text-sm font-semibold"
                        style={{ color: "var(--color-soft-stone)" }}
                      >
                        Temple
                      </dt>
                      <dd
                        className="sm:col-span-8 text-sm sm:text-base font-medium"
                        style={{ color: "var(--color-black-stone)" }}
                      >
                        {receipt.templeName}
                      </dd>
                    </div>
                    <div
                      className="py-3.5 grid grid-cols-1 sm:grid-cols-12 gap-2"
                      style={{ borderColor: "var(--color-light-sandalwood)" }}
                    >
                      <dt
                        className="sm:col-span-4 text-sm font-semibold"
                        style={{ color: "var(--color-soft-stone)" }}
                      >
                        Category
                      </dt>
                      <dd
                        className="sm:col-span-8 text-sm sm:text-base"
                        style={{ color: "var(--color-black-stone)" }}
                      >
                        {CORRECTION_CATEGORY_LABELS[receipt.category]}
                      </dd>
                    </div>
                    <div
                      className="py-3.5 grid grid-cols-1 sm:grid-cols-12 gap-2"
                      style={{ borderColor: "var(--color-light-sandalwood)" }}
                    >
                      <dt
                        className="sm:col-span-4 text-sm font-semibold"
                        style={{ color: "var(--color-soft-stone)" }}
                      >
                        Submitted By
                      </dt>
                      <dd
                        className="sm:col-span-8 text-sm sm:text-base"
                        style={{ color: "var(--color-black-stone)" }}
                      >
                        {receipt.submittedBy}
                      </dd>
                    </div>
                    <div
                      className="py-3.5 grid grid-cols-1 sm:grid-cols-12 gap-2"
                      style={{ borderColor: "var(--color-light-sandalwood)" }}
                    >
                      <dt
                        className="sm:col-span-4 text-sm font-semibold"
                        style={{ color: "var(--color-soft-stone)" }}
                      >
                        Proposed Correction
                      </dt>
                      <dd
                        className="sm:col-span-8 text-sm sm:text-base whitespace-pre-wrap"
                        style={{ color: "var(--color-black-stone)" }}
                      >
                        {receipt.proposedChanges}
                      </dd>
                    </div>
                    {receipt.sourceReferences && (
                      <div
                        className="py-3.5 grid grid-cols-1 sm:grid-cols-12 gap-2"
                        style={{ borderColor: "var(--color-light-sandalwood)" }}
                      >
                        <dt
                          className="sm:col-span-4 text-sm font-semibold"
                          style={{ color: "var(--color-soft-stone)" }}
                        >
                          Source Citations
                        </dt>
                        <dd
                          className="sm:col-span-8 text-sm sm:text-base break-words"
                          style={{ color: "var(--color-black-stone)" }}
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
                  style={{ borderColor: "var(--color-light-sandalwood)" }}
                >
                  <Link
                    href={receipt.templeHref || "/"}
                    className="inline-flex items-center justify-center px-5 py-2.5 text-sm font-semibold rounded-sm transition-opacity hover:opacity-90"
                    style={{
                      backgroundColor: "var(--color-kumkum)",
                      color: "#ffffff",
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
                    className="inline-flex items-center justify-center px-5 py-2.5 text-sm font-semibold rounded-sm border transition-colors hover:bg-[var(--color-pale-sandalwood)]"
                    style={{
                      borderColor: "var(--color-sandalwood)",
                      color: "var(--color-black-stone)",
                      backgroundColor: "transparent",
                    }}
                  >
                    Submit another correction
                  </button>
                </div>
              </div>
            ) : (
              /* Submission Form */
              <form
                onSubmit={handleSubmit}
                noValidate
                className="p-6 sm:p-8 rounded-sm border shadow-xs space-y-5"
                style={{
                  backgroundColor: "var(--color-jasmine-raised)",
                  borderColor: "var(--color-light-sandalwood)",
                }}
              >
                {retryAfterSec > 0 && (
                  <div
                    role="alert"
                    data-testid="rate-limit-banner"
                    className="p-4 rounded-sm border flex items-start gap-3 text-sm leading-relaxed"
                    style={{
                      backgroundColor: "var(--color-status-unverified-wash)",
                      borderColor: "var(--color-status-unverified)",
                      color: "var(--color-black-stone)",
                    }}
                  >
                    <Clock
                      size={18}
                      className="shrink-0 mt-0.5"
                      style={{ color: "var(--color-aged-brass)" }}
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
                      <p style={{ color: "var(--color-soft-stone)" }}>
                        All of your typed form details have been kept intact.
                      </p>
                    </div>
                  </div>
                )}

                {statusMessage && statusMessage.type === "error" && (
                  <div
                    role="alert"
                    className="p-4 rounded-sm border flex items-start gap-3 text-sm leading-relaxed bg-red-50 border-red-300 text-red-900"
                  >
                    <AlertCircle
                      size={18}
                      className="text-red-700 shrink-0 mt-0.5"
                    />
                    <p>{statusMessage.text}</p>
                  </div>
                )}

                {/* Searchable Temple Combobox */}
                <div className="space-y-1.5 relative" ref={comboRef}>
                  <label
                    htmlFor="temple-search-input"
                    className="block text-xs font-bold uppercase tracking-wider text-stone-700"
                  >
                    Search or Enter Temple Name{" "}
                    <span className="text-red-600">*</span>
                  </label>
                  <div className="relative">
                    <Search
                      size={16}
                      className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                      style={{ color: "var(--color-aged-brass)" }}
                    />
                    <input
                      id="temple-search-input"
                      type="text"
                      value={templeName}
                      onFocus={() => setShowSuggestions(true)}
                      onChange={(e) => {
                        setTempleName(e.target.value);
                        setTempleId("");
                        setTempleSlug("");
                        setTempleStateSlug("");
                        setShowSuggestions(true);
                        clearFieldError("templeName");
                      }}
                      placeholder="Type at least 2 characters to search temples"
                      required
                      aria-invalid={Boolean(fieldErrors.templeName)}
                      aria-describedby={
                        fieldErrors.templeName ? "templeName-error" : undefined
                      }
                      className="w-full min-h-[44px] pl-9 pr-3 py-2.5 text-base rounded-sm border focus:outline-none bg-transparent"
                      style={{
                        borderColor: fieldErrors.templeName
                          ? "var(--color-kumkum)"
                          : "var(--color-light-sandalwood)",
                      }}
                    />
                  </div>
                  {fieldErrors.templeName && (
                    <p
                      id="templeName-error"
                      role="alert"
                      className="text-xs font-medium text-red-700"
                    >
                      {fieldErrors.templeName}
                    </p>
                  )}
                  {showSuggestions &&
                    (searchingTemples || suggestions.length > 0) && (
                      <div
                        role="listbox"
                        className="absolute left-0 right-0 mt-1 max-h-60 overflow-y-auto rounded-sm border shadow-md z-30"
                        style={{
                          backgroundColor: "var(--color-jasmine-raised)",
                          borderColor: "var(--color-sandalwood)",
                        }}
                      >
                        {searchingTemples ? (
                          <div
                            className="px-3 py-2.5 text-sm"
                            style={{ color: "var(--color-soft-stone)" }}
                          >
                            Searching catalog…
                          </div>
                        ) : (
                          suggestions.map((s) => (
                            <button
                              key={s.id}
                              type="button"
                              role="option"
                              aria-selected={templeId === s.id}
                              onClick={() => {
                                setTempleId(s.id);
                                setTempleSlug(s.slug);
                                if (s.stateSlug)
                                  setTempleStateSlug(s.stateSlug);
                                setTempleName(s.name);
                                setShowSuggestions(false);
                                clearFieldError("templeName");
                              }}
                              className="w-full text-left px-3 py-2.5 border-b last:border-b-0 hover:bg-[var(--color-pale-sandalwood)] transition-colors"
                              style={{
                                borderColor: "var(--color-light-sandalwood)",
                              }}
                            >
                              <div
                                className="text-sm font-semibold"
                                style={{ color: "var(--color-black-stone)" }}
                              >
                                {s.name}
                              </div>
                              {s.district && (
                                <div
                                  className="text-xs"
                                  style={{ color: "var(--color-soft-stone)" }}
                                >
                                  {s.district}
                                </div>
                              )}
                            </button>
                          ))
                        )}
                      </div>
                    )}
                </div>

                {/* Submitter Name & Email */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="reporter-name"
                      className="block text-xs font-bold uppercase tracking-wider text-stone-700"
                    >
                      Your Name <span className="text-red-600">*</span>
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
                      className="w-full min-h-[44px] px-3 py-2.5 text-base rounded-sm border focus:outline-none bg-transparent"
                      style={{
                        borderColor: fieldErrors.submittedBy
                          ? "var(--color-kumkum)"
                          : "var(--color-light-sandalwood)",
                      }}
                    />
                    {fieldErrors.submittedBy && (
                      <p
                        id="submittedBy-error"
                        role="alert"
                        className="text-xs font-medium text-red-700"
                      >
                        {fieldErrors.submittedBy}
                      </p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="reporter-email"
                      className="block text-xs font-bold uppercase tracking-wider text-stone-700"
                    >
                      Email Address <span className="text-red-600">*</span>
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
                      className="w-full min-h-[44px] px-3 py-2.5 text-base rounded-sm border focus:outline-none bg-transparent"
                      style={{
                        borderColor: fieldErrors.email
                          ? "var(--color-kumkum)"
                          : "var(--color-light-sandalwood)",
                      }}
                    />
                    {fieldErrors.email && (
                      <p
                        id="email-error"
                        role="alert"
                        className="text-xs font-medium text-red-700"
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
                    className="block text-xs font-bold uppercase tracking-wider text-stone-700"
                  >
                    Correction Category <span className="text-red-600">*</span>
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
                    className="w-full min-h-[44px] px-3 py-2.5 text-base rounded-sm border focus:outline-none bg-transparent"
                    style={{
                      borderColor: fieldErrors.category
                        ? "var(--color-kumkum)"
                        : "var(--color-light-sandalwood)",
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
                      className="text-xs font-medium text-red-700"
                    >
                      {fieldErrors.category}
                    </p>
                  )}
                </div>

                {/* Proposed Changes */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="proposed-changes"
                    className="block text-xs font-bold uppercase tracking-wider text-stone-700"
                  >
                    Proposed Changes / Field Evidence{" "}
                    <span className="text-red-600">*</span>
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
                    className="w-full px-3 py-2.5 text-base rounded-sm border focus:outline-none bg-transparent"
                    style={{
                      borderColor: fieldErrors.proposedChanges
                        ? "var(--color-kumkum)"
                        : "var(--color-light-sandalwood)",
                    }}
                  />
                  {fieldErrors.proposedChanges && (
                    <p
                      id="proposedChanges-error"
                      role="alert"
                      className="text-xs font-medium text-red-700"
                    >
                      {fieldErrors.proposedChanges}
                    </p>
                  )}
                </div>

                {/* Source References & Citations */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="source-references"
                    className="block text-xs font-bold uppercase tracking-wider text-stone-700"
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
                    placeholder="e.g. South Indian Inscriptions Vol. IV, No. 120 or official devasthanam notice"
                    aria-invalid={Boolean(fieldErrors.sourceReferences)}
                    aria-describedby={
                      fieldErrors.sourceReferences
                        ? "sourceReferences-error"
                        : undefined
                    }
                    className="w-full min-h-[44px] px-3 py-2.5 text-base rounded-sm border focus:outline-none bg-transparent"
                    style={{
                      borderColor: fieldErrors.sourceReferences
                        ? "var(--color-kumkum)"
                        : "var(--color-light-sandalwood)",
                    }}
                  />
                  {fieldErrors.sourceReferences && (
                    <p
                      id="sourceReferences-error"
                      role="alert"
                      className="text-xs font-medium text-red-700"
                    >
                      {fieldErrors.sourceReferences}
                    </p>
                  )}
                </div>

                {/* Consent check */}
                <div className="flex items-start gap-2.5 pt-1 text-sm text-stone-600">
                  <input
                    type="checkbox"
                    id="consent-check"
                    checked={consentGiven}
                    onChange={(e) => setConsentGiven(e.target.checked)}
                    className="mt-1 h-4 w-4 rounded-xs"
                  />
                  <label htmlFor="consent-check" className="cursor-pointer">
                    I confirm this observation is submitted in good faith under
                    open cultural research ethics.
                  </label>
                </div>

                {/* Spam check (Cloudflare Turnstile); renders nothing until keys are configured */}
                <div>
                  <Challenge key={attempt} />
                  {fieldErrors.captchaToken && (
                    <p
                      id="captchaToken-error"
                      role="alert"
                      className="text-xs font-medium text-red-700 mt-1"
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
                    className="w-full min-h-[46px] flex items-center justify-center gap-2 px-5 py-3 text-sm font-bold rounded-sm text-white shadow-xs transition-all hover:opacity-95 disabled:opacity-50"
                    style={{ backgroundColor: "var(--color-kumkum)" }}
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

          {/* Right Sidebar: Editorial Triage Protocol & Evidence Requirements */}
          <aside className="lg:col-span-4 space-y-6">
            <div
              className="p-6 rounded-sm border space-y-4 text-sm leading-relaxed"
              style={{
                backgroundColor: "var(--color-pale-sandalwood)",
                borderColor: "var(--color-sandalwood)",
              }}
            >
              <div className="flex items-center gap-2">
                <ShieldCheck
                  size={16}
                  style={{ color: "var(--color-kumkum)" }}
                />
                <h3
                  className="font-semibold text-base"
                  style={{
                    color: "var(--color-black-stone)",
                    fontFamily: "var(--font-display)",
                  }}
                >
                  Editorial Triage Protocol
                </h3>
              </div>
              <ol className="space-y-3.5">
                <li className="flex items-start gap-2.5">
                  <span
                    className="font-semibold tabular-nums shrink-0"
                    style={{ color: "var(--color-kumkum)" }}
                  >
                    1.
                  </span>
                  <div>
                    <p
                      className="font-semibold"
                      style={{ color: "var(--color-black-stone)" }}
                    >
                      Initial Completeness Check
                    </p>
                    <p
                      className="text-xs mt-0.5"
                      style={{ color: "var(--color-soft-stone)" }}
                    >
                      Automated and desk verification of temple identifier,
                      category, and citation metadata.
                    </p>
                  </div>
                </li>
                <li className="flex items-start gap-2.5">
                  <span
                    className="font-semibold tabular-nums shrink-0"
                    style={{ color: "var(--color-kumkum)" }}
                  >
                    2.
                  </span>
                  <div>
                    <p
                      className="font-semibold"
                      style={{ color: "var(--color-black-stone)" }}
                    >
                      Epigraphic &amp; Archival Verification
                    </p>
                    <p
                      className="text-xs mt-0.5"
                      style={{ color: "var(--color-soft-stone)" }}
                    >
                      Regional scholars cross-reference submitted claims against
                      published gazetteers and devasthanam records.
                    </p>
                  </div>
                </li>
                <li className="flex items-start gap-2.5">
                  <span
                    className="font-semibold tabular-nums shrink-0"
                    style={{ color: "var(--color-kumkum)" }}
                  >
                    3.
                  </span>
                  <div>
                    <p
                      className="font-semibold"
                      style={{ color: "var(--color-black-stone)" }}
                    >
                      Gazetteer Publication &amp; Attribution
                    </p>
                    <p
                      className="text-xs mt-0.5"
                      style={{ color: "var(--color-soft-stone)" }}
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
                backgroundColor: "var(--color-jasmine-raised)",
                borderColor: "var(--color-light-sandalwood)",
              }}
            >
              <div className="flex items-center gap-2">
                <BookOpen
                  size={16}
                  style={{ color: "var(--color-aged-brass)" }}
                />
                <h3
                  className="font-semibold text-base"
                  style={{
                    color: "var(--color-black-stone)",
                    fontFamily: "var(--font-display)",
                  }}
                >
                  Evidence Requirements
                </h3>
              </div>
              <ul
                className="space-y-2.5 text-xs sm:text-sm"
                style={{ color: "var(--color-soft-stone)" }}
              >
                <li className="flex items-start gap-2">
                  <span
                    aria-hidden="true"
                    className="font-bold"
                    style={{ color: "var(--color-kumkum)" }}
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
                    style={{ color: "var(--color-kumkum)" }}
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
