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

function CorrectionsPage({ searchParams }: CorrectionsPageProps) {
  const resolvedParams = searchParams ? use(searchParams) : undefined;
  const initialTempleId = resolvedParams?.templeId || resolvedParams?.temple || "";

  const { language } = useLanguage();
  const [templeId, setTempleId] = useState(initialTempleId);
  const [templeName, setTempleName] = useState("");
  const [suggestions, setSuggestions] = useState<TempleSuggestion[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [searchingTemples, setSearchingTemples] = useState(false);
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
  const [statusMessage, setStatusMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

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

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setStatusMessage(null);

    if (!templeName.trim()) {
      setStatusMessage({ type: "error", text: "Please enter or select a temple name." });
      return;
    }
    if (!submittedBy.trim()) {
      setStatusMessage({ type: "error", text: "Please provide your name." });
      return;
    }
    if (!email.trim() || !email.includes("@")) {
      setStatusMessage({ type: "error", text: "Please enter a valid email address." });
      return;
    }
    if (proposedChanges.trim().length < 10) {
      setStatusMessage({
        type: "error",
        text: "Please provide detailed proposed changes (at least 10 characters).",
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

      const data = await res.json();

      if (res.ok && (data.success || data.status === "accepted" || data.id)) {
        setStatusMessage({
          type: "success",
          text: "Thank you! Your correction has been submitted to the editorial review queue. Our heritage editors will inspect the cited sources.",
        });
        setProposedChanges("");
        setSourceReferences("");
      } else {
        setStatusMessage({
          type: "error",
          text: data.error?.message || "Failed to submit correction. Please try again.",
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
          backgroundColor: "var(--color-canvas)",
          borderColor: "var(--color-border)",
        }}
      >
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-3">
          <div
            className="inline-flex items-center gap-1.5 px-2.5 py-0.5 text-xs font-semibold rounded-xs border"
            style={{
              backgroundColor: "var(--color-surface-alt)",
              borderColor: "var(--color-border-muted)",
              color: "var(--color-accent)",
            }}
          >
            <MessageSquarePlus size={14} />
            <span>{language === "te" ? "సవరణలు & పరిశోధనా సహకారం" : "Public Corrections & Contribution"}</span>
          </div>

          <h1
            className="text-3xl sm:text-4xl font-bold tracking-tight"
            style={{
              color: "var(--color-text-primary)",
              fontFamily: language === "te" ? "var(--font-telugu)" : "var(--font-sans)",
            }}
          >
            {language === "te" ? "క్షేత్ర సమాచార సవరణ సమర్పణ" : "Suggest a Temple Record Correction"}
          </h1>

          <p className="text-sm sm:text-base leading-relaxed" style={{ color: "var(--color-text-muted)" }}>
            {language === "te"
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
              className="p-6 sm:p-8 rounded-sm border shadow-sm space-y-5"
              style={{
                backgroundColor: "var(--color-surface)",
                borderColor: "var(--color-border)",
              }}
            >
              {statusMessage && (
                <div
                  role="status"
                  className={`p-4 rounded-sm border flex items-start gap-3 text-sm leading-relaxed ${
                    statusMessage.type === "success"
                      ? "bg-[var(--color-status-verified-wash)] border-[var(--color-status-verified)] text-[var(--color-status-verified)]"
                      : "bg-[var(--color-accent-soft)] border-[var(--color-accent)] text-[var(--color-accent)]"
                  }`}
                >
                  {statusMessage.type === "success" ? (
                    <CheckCircle2 size={18} className="text-[var(--color-status-verified)] shrink-0 mt-0.5" />
                  ) : (
                    <AlertCircle size={18} className="text-[var(--color-accent)] shrink-0 mt-0.5" />
                  )}
                  <p>{statusMessage.text}</p>
                </div>
              )}

              {/* Searchable Temple Combobox */}
              <div className="space-y-1.5 relative" ref={comboRef}>
                <label
                  htmlFor="temple-search-input"
                  className="block text-xs font-bold uppercase tracking-wider text-[var(--color-text-secondary)]"
                >
                  Search or Enter Temple Name <span className="text-[var(--color-accent)]">*</span>
                </label>
                <div className="relative">
                  <Search
                    size={16}
                    className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    style={{ color: "var(--color-brass)" }}
                  />
                  <input
                    id="temple-search-input"
                    type="text"
                    value={templeName}
                    onFocus={() => setShowSuggestions(true)}
                    onChange={(e) => {
                      setTempleName(e.target.value);
                      setTempleId("");
                      setShowSuggestions(true);
                    }}
                    placeholder="Type at least 2 characters to search temples"
                    required
                    className="w-full min-h-[44px] pl-9 pr-3 py-2.5 text-base rounded-sm border focus:outline-none bg-transparent"
                    style={{ borderColor: "var(--color-border)" }}
                  />
                </div>
                {showSuggestions && (searchingTemples || suggestions.length > 0) && (
                  <div
                    role="listbox"
                    className="absolute left-0 right-0 mt-1 max-h-60 overflow-y-auto rounded-sm border shadow-md z-30"
                    style={{
                      backgroundColor: "var(--color-surface)",
                      borderColor: "var(--color-border-muted)",
                    }}
                  >
                    {searchingTemples ? (
                      <div className="px-3 py-2.5 text-sm" style={{ color: "var(--color-text-muted)" }}>
                        Searching catalog…
                      </div>
                    ) : (
                      suggestions.map((s) => (
                        <button
                          key={s.id}
                          type="button"
                          role="option"
                          onClick={() => {
                            setTempleId(s.id);
                            setTempleName(s.name);
                            setShowSuggestions(false);
                          }}
                          className="w-full text-left px-3 py-2.5 border-b last:border-b-0 hover:bg-[var(--color-surface-alt)] transition-colors"
                          style={{ borderColor: "var(--color-border)" }}
                        >
                          <div className="text-sm font-semibold" style={{ color: "var(--color-text-primary)" }}>
                            {s.name}
                          </div>
                          {s.district && (
                            <div className="text-xs" style={{ color: "var(--color-text-muted)" }}>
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
                  <label htmlFor="reporter-name" className="block text-xs font-bold uppercase tracking-wider text-[var(--color-text-secondary)]">
                    Your Name <span className="text-[var(--color-accent)]">*</span>
                  </label>
                  <input
                  id="reporter-name"
                    type="text"
                    value={submittedBy}
                    onChange={(e) => setSubmittedBy(e.target.value)}
                    placeholder="e.g. Dr. K. Ramanathan"
                    required
                    className="w-full min-h-[44px] px-3 py-2.5 text-base rounded-sm border focus:outline-none bg-transparent"
                    style={{ borderColor: "var(--color-border)" }}
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="reporter-email" className="block text-xs font-bold uppercase tracking-wider text-[var(--color-text-secondary)]">
                    Email Address <span className="text-[var(--color-accent)]">*</span>
                  </label>
                  <input
                  id="reporter-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@institution.edu"
                    required
                    className="w-full min-h-[44px] px-3 py-2.5 text-base rounded-sm border focus:outline-none bg-transparent"
                    style={{ borderColor: "var(--color-border)" }}
                  />
                </div>
              </div>

              {/* Category of Correction */}
              <div className="space-y-1.5">
                <label htmlFor="correction-category" className="block text-xs font-bold uppercase tracking-wider text-[var(--color-text-secondary)]">
                  Correction Category <span className="text-[var(--color-accent)]">*</span>
                </label>
                <select
                  id="correction-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as any)}
                  className="w-full min-h-[44px] px-3 py-2.5 text-base rounded-sm border focus:outline-none bg-transparent"
                  style={{ borderColor: "var(--color-border)" }}
                >
                  <option value="sthala_purana">Sthala Purana &amp; Origin Lore</option>
                  <option value="epigraphy">Epigraphy &amp; Inscriptions (Rulers, Dates, Dynasties)</option>
                  <option value="logistics">Darshan Timings, Sevas &amp; Transport Logistics</option>
                  <option value="architecture">Architectural Highlights &amp; Style</option>
                  <option value="coordinates">Coordinates &amp; Locality Boundary</option>
                  <option value="other">Other Historical or Administrative Details</option>
                </select>
              </div>

              {/* Proposed Changes */}
              <div className="space-y-1.5">
                <label htmlFor="proposed-changes" className="block text-xs font-bold uppercase tracking-wider text-[var(--color-text-secondary)]">
                  Proposed Changes / Field Evidence <span className="text-[var(--color-accent)]">*</span>
                </label>
                <textarea
                  id="proposed-changes"
                  rows={4}
                  value={proposedChanges}
                  onChange={(e) => setProposedChanges(e.target.value)}
                  placeholder="Clearly describe the correction, pointing out specific dates, inscriptions, or updated ritual hours..."
                  required
                  className="w-full px-3 py-2.5 text-base rounded-sm border focus:outline-none bg-transparent"
                  style={{ borderColor: "var(--color-border)" }}
                />
              </div>

              {/* Source References & Citations */}
              <div className="space-y-1.5">
                <label htmlFor="source-references" className="block text-xs font-bold uppercase tracking-wider text-[var(--color-text-secondary)]">
                  Source Citation / Book / Reference URL
                </label>
                <input
                  id="source-references"
                  type="text"
                  value={sourceReferences}
                  onChange={(e) => setSourceReferences(e.target.value)}
                  placeholder="e.g. South Indian Inscriptions Vol. IV, No. 120 or official devasthanam notice"
                  className="w-full min-h-[44px] px-3 py-2.5 text-base rounded-sm border focus:outline-none bg-transparent"
                  style={{ borderColor: "var(--color-border)" }}
                />
              </div>

              {/* Consent check */}
              <div className="flex items-start gap-2.5 pt-1 text-sm text-[var(--color-text-muted)]">
                <input
                  type="checkbox"
                  id="consent-check"
                  checked={consentGiven}
                  onChange={(e) => setConsentGiven(e.target.checked)}
                  className="mt-1 h-4 w-4 rounded-xs"
                />
                <label htmlFor="consent-check" className="cursor-pointer">
                  I confirm this observation is submitted in good faith under open cultural research ethics.
                </label>
              </div>

              {/* Spam check (Cloudflare Turnstile); renders nothing until keys are configured */}
              <Challenge key={attempt} />

              {/* Submit Button */}
              <div className="pt-2">
                <button
                  type="submit"
                  disabled={isSubmitting || !consentGiven}
                  className="w-full min-h-[46px] flex items-center justify-center gap-2 px-5 py-3 text-sm font-bold rounded-sm text-[var(--color-text-inverse)] shadow-xs transition-all hover:scale-101 active:scale-98 disabled:opacity-50"
                  style={{ backgroundColor: "var(--color-accent)" }}
                >
                  <Send size={16} />
                  <span>{isSubmitting ? "Submitting to Editorial Queue..." : "Submit Correction for Review"}</span>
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
                borderColor: "var(--color-border-muted)",
              }}
            >
              <div className="flex items-center gap-2">
                <ShieldCheck size={16} style={{ color: "var(--color-accent)" }} />
                <h3 className="font-bold text-sm" style={{ color: "var(--color-text-primary)" }}>
                  Editorial Triage Protocol
                </h3>
              </div>
              <p>1. Every submission is assigned to an editorial curator within 3 business days.</p>
              <p>2. Citations are cross-checked against the ASI epigraphical library and gazetteers.</p>
              <p>3. Accepted corrections update the live catalog with a versioned audit record.</p>
            </div>

            <div
              className="p-5 rounded-sm border space-y-3 text-sm leading-relaxed"
              style={{
                backgroundColor: "var(--color-surface)",
                borderColor: "var(--color-border)",
              }}
            >
              <div className="flex items-center gap-2">
                <BookOpen size={16} style={{ color: "var(--color-brass)" }} />
                <h3 className="font-bold text-sm" style={{ color: "var(--color-text-primary)" }}>
                  Evidence Requirements
                </h3>
              </div>
              <p>- Inscription edits must quote inscription volume numbers or photographic evidence.</p>
              <p>- Timing changes must cite active devasthanam notices or priest confirmations.</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

export default CorrectionsPage;
