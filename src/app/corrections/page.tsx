"use client";

import { Challenge } from "./challenge";
import React, { useState, useEffect, use, useRef } from "react";
import { useLanguage } from "@/context/LanguageContext";
import {
  MessageSquarePlus,
  Send,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  BookOpen,
  Search,
} from "lucide-react";

interface CorrectionsPageProps {
  searchParams?: Promise<{ templeId?: string; temple?: string }>;
}

interface TempleSuggestion {
  id: string;
  slug: string;
  name: string;
  district: string;
}

type StatusMessage = {
  type: "success" | "error";
  text: string;
  trackingId?: string;
};

function CorrectionsPage({ searchParams }: CorrectionsPageProps) {
  const resolvedParams = searchParams ? use(searchParams) : undefined;
  const initialTempleId = resolvedParams?.templeId || resolvedParams?.temple || "";

  const { language } = useLanguage();
  const te = language === "te";
  const [templeId, setTempleId] = useState(initialTempleId);
  const [templeName, setTempleName] = useState("");
  const [suggestions, setSuggestions] = useState<TempleSuggestion[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [searchingTemples, setSearchingTemples] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const comboRef = useRef<HTMLDivElement>(null);

  const [submittedBy, setSubmittedBy] = useState("");
  const [email, setEmail] = useState("");
  const [category, setCategory] = useState<
    "sthala_purana" | "epigraphy" | "logistics" | "architecture" | "coordinates" | "other"
  >("sthala_purana");
  const [proposedChanges, setProposedChanges] = useState("");
  const [sourceReferences, setSourceReferences] = useState("");
  const [consentGiven, setConsentGiven] = useState(false);
  const [attempt, setAttempt] = useState(0);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [statusMessage, setStatusMessage] = useState<StatusMessage | null>(null);

  const clearFieldError = (field: string) => {
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  // Resolve pre-linked templeId on mount
  useEffect(() => {
    if (!initialTempleId) return;
    fetch(`/api/v1/temples/${encodeURIComponent(initialTempleId)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        const raw = j?.data || j;
        if (raw) {
          const name = raw.name?.primary || raw.name_en || raw.name?.en || initialTempleId;
          setTempleName(name);
          setTempleId(raw.id || raw.slug || initialTempleId);
        }
      })
      .catch(() => {});
  }, [initialTempleId]);

  // Debounced live search
  useEffect(() => {
    const q = templeName.trim();
    if (q.length < 2 || !showSuggestions) {
      setSuggestions([]);
      setActiveIndex(-1);
      return;
    }
    const ctrl = new AbortController();
    const timer = setTimeout(() => {
      setSearchingTemples(true);
      fetch(`/api/v1/search?q=${encodeURIComponent(q)}&limit=8&locale=${language}`, {
        signal: ctrl.signal,
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((j) => {
          const items = (j?.data || j?.results || []) as any[];
          const mapped: TempleSuggestion[] = items
            .filter((it) => String(it.kind || it.type || "").toLowerCase() !== "district")
            .slice(0, 8)
            .map((t) => ({
              id: String(t.id || t.slug),
              slug: String(t.slug || t.id),
              name: String(t.title || t.name || t.slug),
              district: String(t.districtName || t.subtitle || ""),
            }));
          setSuggestions(mapped);
          setActiveIndex(-1);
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
        setActiveIndex(-1);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const isListboxOpen = showSuggestions && (searchingTemples || suggestions.length > 0);

  const selectSuggestion = (s: TempleSuggestion) => {
    setTempleId(s.id);
    setTempleName(s.name);
    setShowSuggestions(false);
    setActiveIndex(-1);
    clearFieldError("templeName");
  };

  const handleComboKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape") {
      if (showSuggestions) {
        e.preventDefault();
        setShowSuggestions(false);
        setActiveIndex(-1);
      }
      return;
    }
    if (!suggestions.length) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setShowSuggestions(true);
      setActiveIndex((prev) => (prev + 1 >= suggestions.length ? 0 : prev + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setShowSuggestions(true);
      setActiveIndex((prev) => (prev <= 0 ? suggestions.length - 1 : prev - 1));
    } else if (e.key === "Enter" && isListboxOpen && activeIndex >= 0 && suggestions[activeIndex]) {
      e.preventDefault();
      selectSuggestion(suggestions[activeIndex]);
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setStatusMessage(null);
    setFieldErrors({});

    const nextErrors: Record<string, string> = {};
    if (!templeName.trim()) {
      nextErrors.templeName = te
        ? "దయచేసి ఆలయం పేరును నమోదు చేయండి లేదా ఎంచుకోండి."
        : "Please enter or select a temple name.";
    }
    if (!submittedBy.trim()) {
      nextErrors.submittedBy = te ? "దయచేసి మీ పేరును నమోదు చేయండి." : "Please provide your name.";
    }
    if (!email.trim() || !email.includes("@")) {
      nextErrors.email = te
        ? "దయచేసి చెల్లుబాటు అయ్యే ఇమెయిల్ చిరునామాను నమోదు చేయండి."
        : "Please enter a valid email address.";
    }
    if (proposedChanges.trim().length < 10) {
      nextErrors.proposedChanges = te
        ? "దయచేసి వివరమైన సవరణలను కనీసం 10 అక్షరాలలో నమోదు చేయండి."
        : "Please provide detailed proposed changes (at least 10 characters).";
    }
    if (!consentGiven) {
      nextErrors.consentGiven = te
        ? "సమర్పించే ముందు ఈ పరిశీలన సద్భావనతో అందించబడుతోందని దయచేసి నిర్ధారించండి."
        : "Please confirm that this observation is submitted in good faith before submitting.";
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      setStatusMessage({
        type: "error",
        text: te
          ? "దయచేసి కింద గుర్తించిన ఫీల్డ్‌లను సరిచేసి మళ్లీ ప్రయత్నించండి."
          : "Please review and correct the highlighted fields below.",
      });
      return;
    }

    setIsSubmitting(true);

    try {
      const payload = {
        templeId: templeId || undefined,
        templeSlug: templeId || undefined,
        consentGiven,
        captchaToken: new FormData(e.currentTarget).get("cf-turnstile-response") || undefined,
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

      if (res.ok && (data.success || data.status === "accepted" || data.id)) {
        const trackingId = typeof data.id === "string" && data.id.trim() ? data.id.trim() : undefined;
        setStatusMessage({
          type: "success",
          text: te
            ? "ధన్యవాదాలు! మీ సవరణ సంపాదకీయ సమీక్ష జాబితాకు సమర్పించబడింది. మా పరిశోధనా సంపాదకులు పేర్కొన్న ఆధారాలను పరిశీలిస్తారు."
            : "Thank you! Your correction has been submitted to the editorial review queue. Our heritage editors will inspect the cited sources.",
          trackingId,
        });
        setFieldErrors({});
        setProposedChanges("");
        setSourceReferences("");
      } else {
        const serverFieldErrors =
          data?.error?.fieldErrors && typeof data.error.fieldErrors === "object"
            ? (data.error.fieldErrors as Record<string, string>)
            : {};
        if (Object.keys(serverFieldErrors).length > 0) {
          setFieldErrors(serverFieldErrors);
        }
        setStatusMessage({
          type: "error",
          text:
            data?.error?.message ||
            (te
              ? "సవరణను సమర్పించడం విఫలమైంది. దయచేసి మళ్లీ ప్రయత్నించండి."
              : "Failed to submit correction. Please try again."),
        });
      }
    } catch {
      setStatusMessage({
        type: "error",
        text: te
          ? "నెట్‌వర్క్ లోపం ఏర్పడింది. దయచేసి మీ ఇంటర్నెట్ కనెక్షన్‌ను తనిఖీ చేసి మళ్లీ ప్రయత్నించండి."
          : "Network error submitting correction. Please verify your connection.",
      });
    } finally {
      setIsSubmitting(false);
      setAttempt((value) => value + 1);
    }
  };

  const activeDescendantId =
    isListboxOpen && activeIndex >= 0 && suggestions[activeIndex]
      ? `temple-option-${suggestions[activeIndex].id}`
      : undefined;

  const inputBorder = (field: string) =>
    fieldErrors[field] ? "var(--color-accent)" : "var(--color-border)";

  return (
    <div className="w-full" style={{ backgroundColor: "var(--color-canvas)", color: "var(--color-text-primary)" }}>
      {/* Header Banner */}
      <section
        className="w-full border-b py-10 md:py-14"
        style={{
          backgroundColor: "var(--color-canvas)",
          borderColor: "var(--color-border)",
        }}
      >
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-3">
          <div
            className="inline-flex items-center gap-1.5 px-2.5 py-0.5 text-xs font-semibold rounded-xs border"
            style={{
              backgroundColor: "var(--color-surface-alt)",
              borderColor: "var(--color-border)",
              color: "var(--color-accent)",
            }}
          >
            <MessageSquarePlus size={14} />
            <span>{te ? "సవరణలు & పరిశోధనా సహకారం" : "Public Corrections & Contribution"}</span>
          </div>

          <h1
            className="text-3xl sm:text-4xl font-bold tracking-tight"
            style={{
              color: "var(--color-text-primary)",
              fontFamily: te ? "var(--font-display)" : "var(--font-sans)",
            }}
          >
            {te ? "క్షేత్ర సమాచార సవరణ సమర్పణ" : "Suggest a Temple Record Correction"}
          </h1>

          <p className="text-sm sm:text-base leading-relaxed" style={{ color: "var(--color-text-secondary)" }}>
            {te
              ? "భారత క్షేత్ర పటం విశ్వసనీయ సమాచారంపై ఆధారపడి ఉంటుంది. ఏదైనా ఆలయ చరిత్ర, శాసన వివరాలు లేదా దర్శన సమయాలలో లోపాలు ఉంటే సవరణను సూచించండి."
              : "Bharat Kshetra depends on accurate, peer-reviewed knowledge. If you have verified inscription citations, epigraphical corrections, or updated temple timings, submit them below for editorial review."}
          </p>
        </div>
      </section>

      {/* Main Submission Form Section */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-8">
            <form
              onSubmit={handleSubmit}
              noValidate
              className="p-6 sm:p-8 rounded-sm border space-y-5"
              style={{
                backgroundColor: "var(--color-surface)",
                borderColor: "var(--color-border)",
              }}
            >
              {statusMessage && (
                <div
                  role={statusMessage.type === "error" ? "alert" : "status"}
                  className="p-4 rounded-sm border flex items-start gap-3 text-sm leading-relaxed"
                  style={
                    statusMessage.type === "success"
                      ? {
                          backgroundColor: "var(--color-surface-alt)",
                          borderColor: "var(--bk-brass)",
                          color: "var(--color-text-primary)",
                        }
                      : {
                          backgroundColor: "var(--color-status-unverified-wash)",
                          borderColor: "var(--color-accent)",
                          color: "var(--color-text-primary)",
                        }
                  }
                >
                  {statusMessage.type === "success" ? (
                    <CheckCircle2 size={18} style={{ color: "var(--bk-brass)", flexShrink: 0, marginTop: 2 }} />
                  ) : (
                    <AlertCircle size={18} style={{ color: "var(--color-accent)", flexShrink: 0, marginTop: 2 }} />
                  )}
                  <div className="space-y-1">
                    <p>{statusMessage.text}</p>
                    {statusMessage.trackingId && (
                      <p className="text-xs font-semibold" style={{ color: "var(--color-text-secondary)" }}>
                        {te ? "రిఫరెన్స్ ఐడి: " : "Reference ID: "}
                        <code
                          style={{
                            fontFamily: "var(--font-mono)",
                            color: "var(--color-text-primary)",
                            backgroundColor: "var(--color-surface)",
                            padding: "1px 6px",
                            borderRadius: "var(--radius-xs)",
                            border: "1px solid var(--color-border)",
                          }}
                        >
                          {statusMessage.trackingId}
                        </code>
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* Searchable Temple Combobox */}
              <div className="space-y-1.5 relative" ref={comboRef}>
                <label
                  htmlFor="temple-search-input"
                  className="block text-xs font-bold tracking-wider"
                  style={{
                    color: "var(--color-text-secondary)",
                    textTransform: te ? "none" : "uppercase",
                  }}
                >
                  {te ? "ఆలయం పేరు వెతకండి లేదా నమోదు చేయండి" : "Search or Enter Temple Name"}{" "}
                  <span style={{ color: "var(--color-accent)" }} aria-hidden="true">
                    *
                  </span>
                </label>
                <div className="relative">
                  <Search
                    size={16}
                    className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    style={{ color: "var(--bk-brass)" }}
                  />
                  <input
                    id="temple-search-input"
                    type="text"
                    role="combobox"
                    aria-autocomplete="list"
                    aria-expanded={isListboxOpen}
                    aria-controls="temple-suggestions-listbox"
                    aria-activedescendant={activeDescendantId}
                    aria-required="true"
                    aria-invalid={Boolean(fieldErrors.templeName)}
                    aria-describedby={fieldErrors.templeName ? "templeName-error" : undefined}
                    value={templeName}
                    onFocus={() => setShowSuggestions(true)}
                    onKeyDown={handleComboKeyDown}
                    onChange={(e) => {
                      setTempleName(e.target.value);
                      setTempleId("");
                      setShowSuggestions(true);
                      clearFieldError("templeName");
                    }}
                    placeholder={
                      te
                        ? "ఆలయాలను వెతకడానికి కనీసం 2 అక్షరాలు టైప్ చేయండి"
                        : "Type at least 2 characters to search temples"
                    }
                    className="w-full min-h-[44px] pl-9 pr-3 py-2.5 text-base rounded-sm border focus:outline-none bg-transparent"
                    style={{ borderColor: inputBorder("templeName"), color: "var(--color-text-primary)" }}
                  />
                </div>
                {isListboxOpen && (
                  <div
                    id="temple-suggestions-listbox"
                    role="listbox"
                    aria-label={te ? "ఆలయ సూచనలు" : "Temple suggestions"}
                    className="absolute left-0 right-0 mt-1 max-h-60 overflow-y-auto rounded-sm border z-30"
                    style={{
                      backgroundColor: "var(--color-surface)",
                      borderColor: "var(--bk-rule-strong)",
                    }}
                  >
                    {searchingTemples ? (
                      <div className="px-3 py-2.5 text-sm" style={{ color: "var(--color-text-secondary)" }}>
                        {te ? "జాబితాలో శోధిస్తోంది…" : "Searching catalog…"}
                      </div>
                    ) : (
                      suggestions.map((s, idx) => (
                        <button
                          key={s.id}
                          id={`temple-option-${s.id}`}
                          type="button"
                          role="option"
                          aria-selected={idx === activeIndex}
                          onMouseEnter={() => setActiveIndex(idx)}
                          onClick={() => selectSuggestion(s)}
                          className="w-full text-left px-3 py-2.5 border-b last:border-b-0 transition-colors"
                          style={{
                            borderColor: "var(--color-border)",
                            backgroundColor:
                              idx === activeIndex ? "var(--color-surface-alt)" : "transparent",
                          }}
                        >
                          <div className="text-sm font-semibold" style={{ color: "var(--color-text-primary)" }}>
                            {s.name}
                          </div>
                          {s.district && (
                            <div className="text-xs" style={{ color: "var(--color-text-secondary)" }}>
                              {s.district}
                            </div>
                          )}
                        </button>
                      ))
                    )}
                  </div>
                )}
                {fieldErrors.templeName && (
                  <p id="templeName-error" role="alert" className="text-xs font-medium" style={{ color: "var(--color-accent)" }}>
                    {fieldErrors.templeName}
                  </p>
                )}
              </div>

              {/* Submitter Name & Email */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="reporter-name"
                    className="block text-xs font-bold tracking-wider"
                    style={{
                      color: "var(--color-text-secondary)",
                      textTransform: te ? "none" : "uppercase",
                    }}
                  >
                    {te ? "మీ పేరు" : "Your Name"}{" "}
                    <span style={{ color: "var(--color-accent)" }} aria-hidden="true">
                      *
                    </span>
                  </label>
                  <input
                    id="reporter-name"
                    type="text"
                    aria-required="true"
                    aria-invalid={Boolean(fieldErrors.submittedBy)}
                    aria-describedby={fieldErrors.submittedBy ? "submittedBy-error" : undefined}
                    value={submittedBy}
                    onChange={(e) => {
                      setSubmittedBy(e.target.value);
                      clearFieldError("submittedBy");
                    }}
                    placeholder={te ? "ఉదా. డా. కె. రామనాథన్" : "e.g. Dr. K. Ramanathan"}
                    className="w-full min-h-[44px] px-3 py-2.5 text-base rounded-sm border focus:outline-none bg-transparent"
                    style={{ borderColor: inputBorder("submittedBy"), color: "var(--color-text-primary)" }}
                  />
                  {fieldErrors.submittedBy && (
                    <p id="submittedBy-error" role="alert" className="text-xs font-medium" style={{ color: "var(--color-accent)" }}>
                      {fieldErrors.submittedBy}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="reporter-email"
                    className="block text-xs font-bold tracking-wider"
                    style={{
                      color: "var(--color-text-secondary)",
                      textTransform: te ? "none" : "uppercase",
                    }}
                  >
                    {te ? "ఇమెయిల్ చిరునామా" : "Email Address"}{" "}
                    <span style={{ color: "var(--color-accent)" }} aria-hidden="true">
                      *
                    </span>
                  </label>
                  <input
                    id="reporter-email"
                    type="email"
                    aria-required="true"
                    aria-invalid={Boolean(fieldErrors.email)}
                    aria-describedby={fieldErrors.email ? "email-error" : undefined}
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      clearFieldError("email");
                    }}
                    placeholder="name@institution.edu"
                    className="w-full min-h-[44px] px-3 py-2.5 text-base rounded-sm border focus:outline-none bg-transparent"
                    style={{ borderColor: inputBorder("email"), color: "var(--color-text-primary)" }}
                  />
                  {fieldErrors.email && (
                    <p id="email-error" role="alert" className="text-xs font-medium" style={{ color: "var(--color-accent)" }}>
                      {fieldErrors.email}
                    </p>
                  )}
                </div>
              </div>

              {/* Category of Correction */}
              <div className="space-y-1.5">
                <label
                  htmlFor="correction-category"
                  className="block text-xs font-bold tracking-wider"
                  style={{
                    color: "var(--color-text-secondary)",
                    textTransform: te ? "none" : "uppercase",
                  }}
                >
                  {te ? "సవరణ విభాగం" : "Correction Category"}{" "}
                  <span style={{ color: "var(--color-accent)" }} aria-hidden="true">
                    *
                  </span>
                </label>
                <select
                  id="correction-category"
                  aria-invalid={Boolean(fieldErrors.category)}
                  aria-describedby={fieldErrors.category ? "category-error" : undefined}
                  value={category}
                  onChange={(e) => {
                    setCategory(e.target.value as any);
                    clearFieldError("category");
                  }}
                  className="w-full min-h-[44px] px-3 py-2.5 text-base rounded-sm border focus:outline-none"
                  style={{
                    borderColor: inputBorder("category"),
                    backgroundColor: "var(--color-surface)",
                    color: "var(--color-text-primary)",
                  }}
                >
                  <option value="sthala_purana">
                    {te ? "స్థల పురాణం & ఆవిర్భావ కథలు" : "Sthala Purana & Origin Lore"}
                  </option>
                  <option value="epigraphy">
                    {te
                      ? "శాసనాలు (రాజులు, తేదీలు, వంశాలు)"
                      : "Epigraphy & Inscriptions (Rulers, Dates, Dynasties)"}
                  </option>
                  <option value="logistics">
                    {te
                      ? "దర్శన సమయాలు, సేవలు & ప్రయాణ వివరాలు"
                      : "Darshan Timings, Sevas & Transport Logistics"}
                  </option>
                  <option value="architecture">
                    {te ? "శిల్పకళా విశేషాలు & నిర్మాణ శైలి" : "Architectural Highlights & Style"}
                  </option>
                  <option value="coordinates">
                    {te ? "భౌగోళిక అక్షాంశాలు & ప్రాంత సరిహద్దులు" : "Coordinates & Locality Boundary"}
                  </option>
                  <option value="other">
                    {te ? "ఇతర చారిత్రక లేదా పరిపాలనా వివరాలు" : "Other Historical or Administrative Details"}
                  </option>
                </select>
                {fieldErrors.category && (
                  <p id="category-error" role="alert" className="text-xs font-medium" style={{ color: "var(--color-accent)" }}>
                    {fieldErrors.category}
                  </p>
                )}
              </div>

              {/* Proposed Changes */}
              <div className="space-y-1.5">
                <label
                  htmlFor="proposed-changes"
                  className="block text-xs font-bold tracking-wider"
                  style={{
                    color: "var(--color-text-secondary)",
                    textTransform: te ? "none" : "uppercase",
                  }}
                >
                  {te ? "సూచించిన మార్పులు / క్షేత్ర ఆధారాలు" : "Proposed Changes / Field Evidence"}{" "}
                  <span style={{ color: "var(--color-accent)" }} aria-hidden="true">
                    *
                  </span>
                </label>
                <textarea
                  id="proposed-changes"
                  rows={4}
                  aria-required="true"
                  aria-invalid={Boolean(fieldErrors.proposedChanges)}
                  aria-describedby={fieldErrors.proposedChanges ? "proposedChanges-error" : undefined}
                  value={proposedChanges}
                  onChange={(e) => {
                    setProposedChanges(e.target.value);
                    clearFieldError("proposedChanges");
                  }}
                  placeholder={
                    te
                      ? "సవరణను స్పష్టంగా వివరించండి — నిర్దిష్ట తేదీలు, శాసనాలు లేదా తాజా పూజా సమయాలను పేర్కొనండి..."
                      : "Clearly describe the correction, pointing out specific dates, inscriptions, or updated ritual hours..."
                  }
                  className="w-full px-3 py-2.5 text-base rounded-sm border focus:outline-none bg-transparent"
                  style={{ borderColor: inputBorder("proposedChanges"), color: "var(--color-text-primary)" }}
                />
                {fieldErrors.proposedChanges && (
                  <p id="proposedChanges-error" role="alert" className="text-xs font-medium" style={{ color: "var(--color-accent)" }}>
                    {fieldErrors.proposedChanges}
                  </p>
                )}
              </div>

              {/* Source References & Citations */}
              <div className="space-y-1.5">
                <label
                  htmlFor="source-references"
                  className="block text-xs font-bold tracking-wider"
                  style={{
                    color: "var(--color-text-secondary)",
                    textTransform: te ? "none" : "uppercase",
                  }}
                >
                  {te ? "ఆధార గ్రంథం / పుస్తకం / రిఫరెన్స్ లింక్" : "Source Citation / Book / Reference URL"}
                </label>
                <input
                  id="source-references"
                  type="text"
                  aria-invalid={Boolean(fieldErrors.sourceReferences)}
                  aria-describedby={fieldErrors.sourceReferences ? "sourceReferences-error" : undefined}
                  value={sourceReferences}
                  onChange={(e) => {
                    setSourceReferences(e.target.value);
                    clearFieldError("sourceReferences");
                  }}
                  placeholder={
                    te
                      ? "ఉదా. సౌత్ ఇండియన్ ఇన్‌స్క్రిప్షన్స్ సంపుటి IV, నం. 120 లేదా అధికారిక దేవస్థాన ప్రకటన"
                      : "e.g. South Indian Inscriptions Vol. IV, No. 120 or official devasthanam notice"
                  }
                  className="w-full min-h-[44px] px-3 py-2.5 text-base rounded-sm border focus:outline-none bg-transparent"
                  style={{ borderColor: inputBorder("sourceReferences"), color: "var(--color-text-primary)" }}
                />
                {fieldErrors.sourceReferences && (
                  <p id="sourceReferences-error" role="alert" className="text-xs font-medium" style={{ color: "var(--color-accent)" }}>
                    {fieldErrors.sourceReferences}
                  </p>
                )}
              </div>

              {/* Consent check */}
              <div className="space-y-1.5 pt-1">
                <div className="flex items-start gap-2.5 text-sm" style={{ color: "var(--color-text-secondary)" }}>
                  <input
                    type="checkbox"
                    id="consent-check"
                    checked={consentGiven}
                    aria-invalid={Boolean(fieldErrors.consentGiven)}
                    aria-describedby={fieldErrors.consentGiven ? "consentGiven-error" : undefined}
                    onChange={(e) => {
                      setConsentGiven(e.target.checked);
                      clearFieldError("consentGiven");
                    }}
                    className="mt-1 h-4 w-4 rounded-xs"
                  />
                  <label htmlFor="consent-check" className="cursor-pointer">
                    {te
                      ? "ఈ పరిశీలన బహిరంగ సాంస్కృతిక పరిశోధనా నైతికత ప్రకారం సద్భావనతో సమర్పించబడుతోందని నేను ధృవీకరిస్తున్నాను."
                      : "I confirm this observation is submitted in good faith under open cultural research ethics."}
                  </label>
                </div>
                {fieldErrors.consentGiven && (
                  <p id="consentGiven-error" role="alert" className="text-xs font-medium" style={{ color: "var(--color-accent)" }}>
                    {fieldErrors.consentGiven}
                  </p>
                )}
              </div>

              {/* Spam check (Cloudflare Turnstile); renders nothing until keys are configured */}
              <Challenge key={attempt} />
              {fieldErrors.captchaToken && (
                <p id="captchaToken-error" role="alert" className="text-xs font-medium" style={{ color: "var(--color-accent)" }}>
                  {fieldErrors.captchaToken}
                </p>
              )}

              {/* Submit Button */}
              <div className="pt-2">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full min-h-[46px] flex items-center justify-center gap-2 px-5 py-3 text-sm font-bold rounded-sm transition-colors disabled:opacity-50"
                  style={{
                    backgroundColor: "var(--color-accent)",
                    color: "var(--bk-paper-raised)",
                  }}
                >
                  <Send size={16} />
                  <span>
                    {isSubmitting
                      ? te
                        ? "సంపాదకీయ జాబితాకు సమర్పిస్తోంది..."
                        : "Submitting to Editorial Queue..."
                      : te
                        ? "సమీక్ష కోసం సవరణను సమర్పించండి"
                        : "Submit Correction for Review"}
                  </span>
                </button>
              </div>
            </form>
          </div>

          {/* Right Sidebar: Policy & Ethics */}
          <div className="lg:col-span-4 space-y-6">
            <div
              className="p-5 rounded-sm border space-y-3 text-sm leading-relaxed"
              style={{
                backgroundColor: "var(--color-surface-alt)",
                borderColor: "var(--color-border)",
                color: "var(--color-text-secondary)",
              }}
            >
              <div className="flex items-center gap-2">
                <ShieldCheck size={16} style={{ color: "var(--color-accent)" }} />
                <h3 className="font-bold text-sm" style={{ color: "var(--color-text-primary)" }}>
                  {te ? "సంపాదకీయ సమీక్ష విధానం" : "Editorial Triage Protocol"}
                </h3>
              </div>
              <p>
                {te
                  ? "1. ప్రతి సమర్పణ 3 పని దినాలలోపు సంపాదకీయ సమీక్షకునికి కేటాయించబడుతుంది."
                  : "1. Every submission is assigned to an editorial curator within 3 business days."}
              </p>
              <p>
                {te
                  ? "2. ఆధారాలు భారత పురావస్తు శాఖ శాసన గ్రంథాలు మరియు గెజిటీర్లతో సరిపోల్చబడతాయి."
                  : "2. Citations are cross-checked against the ASI epigraphical library and gazetteers."}
              </p>
              <p>
                {te
                  ? "3. ఆమోదించిన సవరణలు మార్పుల చరిత్రతో ప్రత్యక్ష పటంలో నవీకరించబడతాయి."
                  : "3. Accepted corrections update the live catalog with a versioned audit record."}
              </p>
            </div>

            <div
              className="p-5 rounded-sm border space-y-3 text-sm leading-relaxed"
              style={{
                backgroundColor: "var(--color-surface)",
                borderColor: "var(--color-border)",
                color: "var(--color-text-secondary)",
              }}
            >
              <div className="flex items-center gap-2">
                <BookOpen size={16} style={{ color: "var(--bk-brass)" }} />
                <h3 className="font-bold text-sm" style={{ color: "var(--color-text-primary)" }}>
                  {te ? "ఆధారాల అవసరాలు" : "Evidence Requirements"}
                </h3>
              </div>
              <p>
                {te
                  ? "- శాసన సవరణలకు శాసన సంపుటి సంఖ్యలు లేదా ఫోటో ఆధారాలను పేర్కొనాలి."
                  : "- Inscription edits must quote inscription volume numbers or photographic evidence."}
              </p>
              <p>
                {te
                  ? "- సమయాల మార్పులకు అధికారిక దేవస్థాన ప్రకటనలు లేదా అర్చకుల ధృవీకరణ అవసరం."
                  : "- Timing changes must cite active devasthanam notices or priest confirmations."}
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

export default CorrectionsPage;
