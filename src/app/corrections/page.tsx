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

  const { language, t } = useLanguage();
  const te = language === "te";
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
      setStatusMessage({ type: "error", text: t("corr_err_temple") });
      return;
    }
    if (!submittedBy.trim()) {
      setStatusMessage({ type: "error", text: t("corr_err_name") });
      return;
    }
    if (!email.trim() || !email.includes("@")) {
      setStatusMessage({ type: "error", text: t("corr_err_email") });
      return;
    }
    if (proposedChanges.trim().length < 10) {
      setStatusMessage({
        type: "error",
        text: t("corr_err_changes"),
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
          text: t("corr_success"),
        });
        setProposedChanges("");
        setSourceReferences("");
      } else {
        setStatusMessage({
          type: "error",
          text: data.error?.message || t("corr_err_failed"),
        });
      }
    } catch {
      setStatusMessage({
        type: "error",
        text: t("corr_err_network"),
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
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-3">
          <div
            className="inline-flex items-center gap-1.5 px-2.5 py-0.5 text-xs font-semibold rounded-xs border"
            style={{
              backgroundColor: "var(--color-pale-sandalwood)",
              borderColor: "var(--color-sandalwood)",
              color: "var(--color-kumkum)",
            }}
          >
            <MessageSquarePlus size={14} />
            <span lang={te ? "te" : undefined}>{t("corr_badge")}</span>
          </div>

          <h1
            lang={te ? "te" : undefined}
            className="text-3xl sm:text-4xl font-bold tracking-tight"
            style={{
              color: "var(--color-black-stone)",
              fontFamily: te ? "var(--font-telugu)" : "var(--font-sans)",
            }}
          >
            {t("corr_title")}
          </h1>

          <p className="text-sm sm:text-base leading-relaxed" style={{ color: "var(--color-soft-stone)" }}>
            {t("corr_subtitle")}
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
                backgroundColor: "var(--color-jasmine-raised)",
                borderColor: "var(--color-light-sandalwood)",
              }}
            >
              {statusMessage && (
                <div
                  role="status"
                  className={`p-4 rounded-sm border flex items-start gap-3 text-sm leading-relaxed ${
                    statusMessage.type === "success"
                      ? "bg-emerald-50 border-emerald-300 text-emerald-900"
                      : "bg-red-50 border-red-300 text-red-900"
                  }`}
                >
                  {statusMessage.type === "success" ? (
                    <CheckCircle2 size={18} className="text-emerald-700 shrink-0 mt-0.5" />
                  ) : (
                    <AlertCircle size={18} className="text-red-700 shrink-0 mt-0.5" />
                  )}
                  <p>{statusMessage.text}</p>
                </div>
              )}

              {/* Searchable Temple Combobox */}
              <div className="space-y-1.5 relative" ref={comboRef}>
                <label
                  htmlFor="temple-search-input"
                  lang={te ? "te" : undefined}
                  className="block text-xs font-bold uppercase tracking-wider text-stone-700"
                >
                  {t("corr_temple_label")} <span className="text-red-600">*</span>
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
                      setShowSuggestions(true);
                    }}
                    placeholder={t("corr_temple_placeholder")}
                    required
                    className="w-full min-h-[44px] pl-9 pr-3 py-2.5 text-base rounded-sm border focus:outline-none bg-transparent"
                    style={{ borderColor: "var(--color-light-sandalwood)" }}
                  />
                </div>
                {showSuggestions && (searchingTemples || suggestions.length > 0) && (
                  <div
                    role="listbox"
                    className="absolute left-0 right-0 mt-1 max-h-60 overflow-y-auto rounded-sm border shadow-md z-30"
                    style={{
                      backgroundColor: "var(--color-jasmine-raised)",
                      borderColor: "var(--color-sandalwood)",
                    }}
                  >
                    {searchingTemples ? (
                      <div className="px-3 py-2.5 text-sm" style={{ color: "var(--color-soft-stone)" }}>
                        {t("corr_searching_catalog")}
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
                          className="w-full text-left px-3 py-2.5 border-b last:border-b-0 hover:bg-[var(--color-pale-sandalwood)] transition-colors"
                          style={{ borderColor: "var(--color-light-sandalwood)" }}
                        >
                          <div className="text-sm font-semibold" style={{ color: "var(--color-black-stone)" }}>
                            {s.name}
                          </div>
                          {s.district && (
                            <div className="text-xs" style={{ color: "var(--color-soft-stone)" }}>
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
                    lang={te ? "te" : undefined}
                    className="block text-xs font-bold uppercase tracking-wider text-stone-700"
                  >
                    {t("corr_name_label")} <span className="text-red-600">*</span>
                  </label>
                  <input
                    id="reporter-name"
                    type="text"
                    value={submittedBy}
                    onChange={(e) => setSubmittedBy(e.target.value)}
                    placeholder={t("corr_name_placeholder")}
                    required
                    className="w-full min-h-[44px] px-3 py-2.5 text-base rounded-sm border focus:outline-none bg-transparent"
                    style={{ borderColor: "var(--color-light-sandalwood)" }}
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="reporter-email"
                    lang={te ? "te" : undefined}
                    className="block text-xs font-bold uppercase tracking-wider text-stone-700"
                  >
                    {t("corr_email_label")} <span className="text-red-600">*</span>
                  </label>
                  <input
                    id="reporter-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={t("corr_email_placeholder")}
                    required
                    className="w-full min-h-[44px] px-3 py-2.5 text-base rounded-sm border focus:outline-none bg-transparent"
                    style={{ borderColor: "var(--color-light-sandalwood)" }}
                  />
                </div>
              </div>

              {/* Category of Correction */}
              <div className="space-y-1.5">
                <label
                  htmlFor="correction-category"
                  lang={te ? "te" : undefined}
                  className="block text-xs font-bold uppercase tracking-wider text-stone-700"
                >
                  {t("corr_category_label")} <span className="text-red-600">*</span>
                </label>
                <select
                  id="correction-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as any)}
                  className="w-full min-h-[44px] px-3 py-2.5 text-base rounded-sm border focus:outline-none bg-transparent"
                  style={{ borderColor: "var(--color-light-sandalwood)" }}
                >
                  <option value="sthala_purana">{t("corr_cat_sthala_purana")}</option>
                  <option value="epigraphy">{t("corr_cat_epigraphy")}</option>
                  <option value="logistics">{t("corr_cat_logistics")}</option>
                  <option value="architecture">{t("corr_cat_architecture")}</option>
                  <option value="coordinates">{t("corr_cat_coordinates")}</option>
                  <option value="other">{t("corr_cat_other")}</option>
                </select>
              </div>

              {/* Proposed Changes */}
              <div className="space-y-1.5">
                <label
                  htmlFor="proposed-changes"
                  lang={te ? "te" : undefined}
                  className="block text-xs font-bold uppercase tracking-wider text-stone-700"
                >
                  {t("corr_changes_label")} <span className="text-red-600">*</span>
                </label>
                <textarea
                  id="proposed-changes"
                  rows={4}
                  value={proposedChanges}
                  onChange={(e) => setProposedChanges(e.target.value)}
                  placeholder={t("corr_changes_placeholder")}
                  required
                  className="w-full px-3 py-2.5 text-base rounded-sm border focus:outline-none bg-transparent"
                  style={{ borderColor: "var(--color-light-sandalwood)" }}
                />
              </div>

              {/* Source References & Citations */}
              <div className="space-y-1.5">
                <label
                  htmlFor="source-references"
                  lang={te ? "te" : undefined}
                  className="block text-xs font-bold uppercase tracking-wider text-stone-700"
                >
                  {t("corr_sources_label")}
                </label>
                <input
                  id="source-references"
                  type="text"
                  value={sourceReferences}
                  onChange={(e) => setSourceReferences(e.target.value)}
                  placeholder={t("corr_sources_placeholder")}
                  className="w-full min-h-[44px] px-3 py-2.5 text-base rounded-sm border focus:outline-none bg-transparent"
                  style={{ borderColor: "var(--color-light-sandalwood)" }}
                />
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
                  {t("corr_consent_label")}
                </label>
              </div>

              {/* Spam check (Cloudflare Turnstile); renders nothing until keys are configured */}
              <Challenge key={attempt} />

              {/* Submit Button */}
              <div className="pt-2">
                <button
                  type="submit"
                  disabled={isSubmitting || !consentGiven}
                  className="w-full min-h-[46px] flex items-center justify-center gap-2 px-5 py-3 text-sm font-bold rounded-sm text-white shadow-xs transition-all hover:scale-101 active:scale-98 disabled:opacity-50"
                  style={{ backgroundColor: "var(--color-kumkum)" }}
                >
                  <Send size={16} />
                  <span>{isSubmitting ? t("corr_submitting") : t("corr_submit")}</span>
                </button>
              </div>
            </form>
          </div>

          {/* Right Sidebar: Policy & Ethics */}
          <div className="lg:col-span-4 space-y-6">
            <div
              className="p-5 rounded-sm border space-y-3 text-sm leading-relaxed"
              style={{
                backgroundColor: "var(--color-pale-sandalwood)",
                borderColor: "var(--color-sandalwood)",
              }}
            >
              <div className="flex items-center gap-2">
                <ShieldCheck size={16} style={{ color: "var(--color-kumkum)" }} />
                <h3 lang={te ? "te" : undefined} className="font-bold text-sm" style={{ color: "var(--color-black-stone)" }}>
                  {t("corr_protocol_title")}
                </h3>
              </div>
              <p>{t("corr_protocol_1")}</p>
              <p>{t("corr_protocol_2")}</p>
              <p>{t("corr_protocol_3")}</p>
            </div>

            <div
              className="p-5 rounded-sm border space-y-3 text-sm leading-relaxed"
              style={{
                backgroundColor: "var(--color-jasmine-raised)",
                borderColor: "var(--color-light-sandalwood)",
              }}
            >
              <div className="flex items-center gap-2">
                <BookOpen size={16} style={{ color: "var(--color-aged-brass)" }} />
                <h3 lang={te ? "te" : undefined} className="font-bold text-sm" style={{ color: "var(--color-black-stone)" }}>
                  {t("corr_evidence_title")}
                </h3>
              </div>
              <p>{t("corr_evidence_1")}</p>
              <p>{t("corr_evidence_2")}</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

export default CorrectionsPage;
