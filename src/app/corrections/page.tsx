"use client";

import { Challenge } from "./challenge";
import React, { useState, useEffect, use, useRef } from "react";
import { useLanguage } from "@/context/LanguageContext";
import {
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
    <div className="w-full bg-canvas text-text-primary">
      {/* Header Banner */}
      <section className="w-full bg-surface border-b border-border py-10 md:py-12">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-2.5">
          <p className="text-xs font-bold uppercase tracking-[0.12em] text-accent">
            {language === "te" ? (
              <span lang="te" className="normal-case tracking-normal">
                సవరణలు &amp; పరిశోధనా సహకారం
              </span>
            ) : (
              "Public Corrections & Contribution"
            )}
          </p>

          <h1
            lang={language === "te" ? "te" : undefined}
            className={`text-3xl sm:text-4xl font-medium tracking-tight text-text-primary ${
              language === "te" ? "font-sacred" : "font-display"
            }`}
          >
            {language === "te"
              ? "క్షేత్ర సమాచార సవరణ సమర్పణ"
              : "Suggest a Temple Record Correction"}
          </h1>

          <p
            lang={language === "te" ? "te" : undefined}
            className="text-sm sm:text-base leading-relaxed text-text-muted max-w-3xl"
          >
            {language === "te"
              ? "భారత క్షేత్ర పటం విశ్వసనీయ సమాచారంపై ఆధారపడి ఉంటుంది. ఏదైనా ఆలయ చరిత్ర, శాసన వివరాలు లేదా దర్శన సమయాలలో లోపాలు ఉంటే సవరణను సూచించండి."
              : "Bharat Kshetra depends on accurate, peer-reviewed knowledge. If you have verified inscription citations, epigraphical corrections, or updated temple timings, submit them below for editorial review."}
          </p>
        </div>
      </section>

      {/* Main Submission Form Section */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
          <div className="lg:col-span-8">
            <form
              onSubmit={handleSubmit}
              className="p-6 sm:p-7 rounded-none border border-border bg-surface space-y-5"
            >
              {statusMessage && (
                <div
                  role="status"
                  className={`px-4 py-3 rounded-none border-l-[3px] flex items-start gap-3 text-sm leading-relaxed text-text-primary font-medium ${
                    statusMessage.type === "success"
                      ? "bg-status-unverified-wash border-status-unverified"
                      : "bg-accent-soft border-accent"
                  }`}
                >
                  {statusMessage.type === "success" ? (
                    <CheckCircle2
                      size={18}
                      className="text-accent-brass shrink-0 mt-0.5"
                    />
                  ) : (
                    <AlertCircle
                      size={18}
                      className="text-accent shrink-0 mt-0.5"
                    />
                  )}
                  <p>{statusMessage.text}</p>
                </div>
              )}

              {/* Searchable Temple Combobox */}
              <div className="space-y-1.5 relative" ref={comboRef}>
                <label
                  htmlFor="temple-search-input"
                  className="block text-xs font-bold uppercase tracking-[0.06em] text-text-primary"
                >
                  Search or Enter Temple Name{" "}
                  <span className="text-accent">*</span>
                </label>
                <div className="relative">
                  <Search
                    size={16}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none text-text-muted"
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
                    className="w-full min-h-[44px] pl-10 pr-3.5 py-2.5 text-base rounded-[4px] border border-border-hover bg-surface text-text-primary placeholder:text-text-muted"
                  />
                </div>
                {showSuggestions &&
                  (searchingTemples || suggestions.length > 0) && (
                    <div
                      role="listbox"
                      className="absolute left-0 right-0 mt-1 max-h-60 overflow-y-auto rounded-[4px] border border-border-strong bg-surface z-30"
                    >
                      {searchingTemples ? (
                        <div className="px-3 py-2.5 text-sm text-text-muted">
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
                              setTempleName(s.name);
                              setShowSuggestions(false);
                            }}
                            className="w-full text-left px-3 py-2.5 border-b border-border last:border-b-0 hover:bg-surface-alt transition-colors"
                          >
                            <div className="text-sm font-semibold text-text-primary">
                              {s.name}
                            </div>
                            {s.district && (
                              <div className="text-xs text-text-muted">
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
                    className="block text-xs font-bold uppercase tracking-[0.06em] text-text-primary"
                  >
                    Your Name <span className="text-accent">*</span>
                  </label>
                  <input
                    id="reporter-name"
                    type="text"
                    value={submittedBy}
                    onChange={(e) => setSubmittedBy(e.target.value)}
                    placeholder="e.g. Dr. K. Ramanathan"
                    required
                    className="w-full min-h-[44px] px-3.5 py-2.5 text-base rounded-[4px] border border-border-hover bg-surface text-text-primary placeholder:text-text-muted"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="reporter-email"
                    className="block text-xs font-bold uppercase tracking-[0.06em] text-text-primary"
                  >
                    Email Address <span className="text-accent">*</span>
                  </label>
                  <input
                    id="reporter-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@institution.edu"
                    required
                    className="w-full min-h-[44px] px-3.5 py-2.5 text-base rounded-[4px] border border-border-hover bg-surface text-text-primary placeholder:text-text-muted"
                  />
                </div>
              </div>

              {/* Category of Correction */}
              <div className="space-y-1.5">
                <label
                  htmlFor="correction-category"
                  className="block text-xs font-bold uppercase tracking-[0.06em] text-text-primary"
                >
                  Correction Category <span className="text-accent">*</span>
                </label>
                <select
                  id="correction-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as any)}
                  className="w-full min-h-[44px] px-3.5 py-2.5 text-base rounded-[4px] border border-border-hover bg-surface text-text-primary"
                >
                  <option value="sthala_purana">
                    Sthala Purana &amp; Origin Lore
                  </option>
                  <option value="epigraphy">
                    Epigraphy &amp; Inscriptions (Rulers, Dates, Dynasties)
                  </option>
                  <option value="logistics">
                    Darshan Timings, Sevas &amp; Transport Logistics
                  </option>
                  <option value="architecture">
                    Architectural Highlights &amp; Style
                  </option>
                  <option value="coordinates">
                    Coordinates &amp; Locality Boundary
                  </option>
                  <option value="other">
                    Other Historical or Administrative Details
                  </option>
                </select>
              </div>

              {/* Proposed Changes */}
              <div className="space-y-1.5">
                <label
                  htmlFor="proposed-changes"
                  className="block text-xs font-bold uppercase tracking-[0.06em] text-text-primary"
                >
                  Proposed Changes / Field Evidence{" "}
                  <span className="text-accent">*</span>
                </label>
                <textarea
                  id="proposed-changes"
                  rows={4}
                  value={proposedChanges}
                  onChange={(e) => setProposedChanges(e.target.value)}
                  placeholder="Clearly describe the correction, pointing out specific dates, inscriptions, or updated ritual hours..."
                  required
                  className="w-full px-3.5 py-2.5 text-base rounded-[4px] border border-border-hover bg-surface text-text-primary placeholder:text-text-muted"
                />
              </div>

              {/* Source References & Citations */}
              <div className="space-y-1.5">
                <label
                  htmlFor="source-references"
                  className="block text-xs font-bold uppercase tracking-[0.06em] text-text-primary"
                >
                  Source Citation / Book / Reference URL
                </label>
                <input
                  id="source-references"
                  type="text"
                  value={sourceReferences}
                  onChange={(e) => setSourceReferences(e.target.value)}
                  placeholder="e.g. South Indian Inscriptions Vol. IV, No. 120 or official devasthanam notice"
                  className="w-full min-h-[44px] px-3.5 py-2.5 text-base rounded-[4px] border border-border-hover bg-surface text-text-primary placeholder:text-text-muted"
                />
              </div>

              {/* Consent check */}
              <div className="flex items-start gap-2.5 pt-1 text-sm text-text-muted">
                <input
                  type="checkbox"
                  id="consent-check"
                  checked={consentGiven}
                  onChange={(e) => setConsentGiven(e.target.checked)}
                  className="mt-1 h-4 w-4 rounded-[4px] accent-accent"
                />
                <label htmlFor="consent-check" className="cursor-pointer">
                  I confirm this observation is submitted in good faith under
                  open cultural research ethics.
                </label>
              </div>

              {/* Spam check (Cloudflare Turnstile); renders nothing until keys are configured */}
              <Challenge key={attempt} />

              {/* Form Footer / Submit Action */}
              <div className="pt-4 border-t border-border flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <p className="text-xs text-text-muted">
                  All submissions are logged in the public editorial audit
                  trail.
                </p>
                <button
                  type="submit"
                  disabled={isSubmitting || !consentGiven}
                  className="min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-[4px] bg-accent hover:bg-accent-strong text-surface transition-colors disabled:opacity-50 shrink-0"
                >
                  <Send size={15} />
                  <span>
                    {isSubmitting
                      ? "Submitting to Editorial Queue..."
                      : "Submit Correction"}
                  </span>
                </button>
              </div>
            </form>
          </div>

          {/* Right Sidebar: Policy & Ethics */}
          <aside className="lg:col-span-4 space-y-5">
            <section className="p-5 rounded-none border border-border bg-surface-alt space-y-3 text-sm leading-relaxed text-text-muted">
              <h2 className="flex items-center gap-2 font-bold text-sm text-text-primary">
                <ShieldCheck size={16} className="text-accent shrink-0" />
                <span>Editorial Triage Protocol</span>
              </h2>
              <ol className="space-y-2.5">
                <li>
                  1. Every submission is assigned to an editorial curator within
                  3 business days.
                </li>
                <li>
                  2. Citations are cross-checked against the ASI epigraphical
                  library and gazetteers.
                </li>
                <li>
                  3. Accepted corrections update the live catalog with a
                  versioned audit record.
                </li>
              </ol>
            </section>

            <section className="p-5 rounded-none border border-border bg-surface-alt space-y-3 text-sm leading-relaxed text-text-muted">
              <h2 className="flex items-center gap-2 font-bold text-sm text-text-primary">
                <BookOpen size={16} className="text-accent shrink-0" />
                <span>Evidence Requirements</span>
              </h2>
              <ul className="space-y-2.5">
                <li>
                  - Inscription edits must quote inscription volume numbers or
                  photographic evidence.
                </li>
                <li>
                  - Timing changes must cite active devasthanam notices or
                  priest confirmations.
                </li>
              </ul>
            </section>
          </aside>
        </div>
      </section>
    </div>
  );
}

export default CorrectionsPage;
