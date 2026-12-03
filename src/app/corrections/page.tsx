"use client";

import React, { useState, useEffect, use } from "react";
import Link from "next/link";
import { useLanguage } from "@/context/LanguageContext";
import {
  MessageSquarePlus,
  Send,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  ShieldCheck,
  ScrollText,
  BookOpen,
  ArrowRight,
} from "lucide-react";

interface CorrectionsPageProps {
  searchParams?: Promise<{ templeId?: string }>;
}

function CorrectionsPage({ searchParams }: CorrectionsPageProps) {
  const resolvedParams = searchParams ? use(searchParams) : undefined;
  const initialTempleId = resolvedParams?.templeId || "";

  const { language, t } = useLanguage();
  const [templeId, setTempleId] = useState(initialTempleId);
  const [templeName, setTempleName] = useState("");
  const [templeList, setTempleList] = useState<Array<{ id: string; slug: string; name: string; district: string }>>([]);
  const [submittedBy, setSubmittedBy] = useState("");
  const [email, setEmail] = useState("");
  const [category, setCategory] = useState<
    "sthala_purana" | "epigraphy" | "logistics" | "architecture" | "coordinates" | "other"
  >("sthala_purana");
  const [proposedChanges, setProposedChanges] = useState("");
  const [sourceReferences, setSourceReferences] = useState("");
  const [consentGiven, setConsentGiven] = useState(true);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Load published temples for the dropdown from API
  useEffect(() => {
    let cancelled = false;
    fetch("/api/v1/temples?limit=100")
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        if (cancelled || !j) return;
        const items = (j.items || j.data || []) as any[];
        const mapped = items.map((t) => ({
          id: t.id || t.slug,
          slug: t.slug || t.id,
          name: t.name?.primary || t.name_en || t.slug,
          district: t.district?.name || t.districtName || "",
        }));
        setTempleList(mapped);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  // Sync temple name if templeId selected from list or deep-linked
  useEffect(() => {
    if (templeId) {
      const found = templeList.find((t) => t.id === templeId || t.slug === templeId);
      if (found) {
        setTempleName(found.name);
      } else {
        // Try fetching temple directly
        fetch(`/api/v1/temples/${encodeURIComponent(templeId)}`)
          .then((r) => (r.ok ? r.json() : null))
          .then((j) => {
            const raw = j?.data || j;
            if (raw) {
              const name = raw.name?.primary || raw.name_en || raw.name?.en || templeId;
              setTempleName(name);
            }
          })
          .catch(() => {});
      }
    }
  }, [templeId, templeList]);

  const handleSubmit = async (e: React.FormEvent) => {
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

      // jsonOk returns the payload raw: { status: "accepted", id } (no `success` flag)
      if (res.ok && (data.success || data.status === "accepted" || data.id)) {
        setStatusMessage({
          type: "success",
          text: "Thank you! Your correction has been submitted to the editorial review queue. Our heritage editors will inspect the cited sources.",
        });
        // Reset form
        setProposedChanges("");
        setSourceReferences("");
      } else {
        setStatusMessage({
          type: "error",
          text: data.error?.message || "Failed to submit correction. Please try again.",
        });
      }
    } catch (err) {
      setStatusMessage({
        type: "error",
        text: "Network error submitting correction. Please verify your connection.",
      });
    } finally {
      setIsSubmitting(false);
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
            <span>{language === "te" ? "సవరణలు & పరిశోధనా సహకారం" : "Public Corrections & Contribution"}</span>
          </div>

          <h1
            className="text-3xl sm:text-4xl font-bold tracking-tight"
            style={{
              color: "var(--color-black-stone)",
              fontFamily: language === "te" ? "var(--font-telugu)" : "var(--font-sans)",
            }}
          >
            {language === "te" ? "క్షేత్ర సమాచార సవరణ సమర్పణ" : "Suggest a Temple Record Correction"}
          </h1>

          <p className="text-sm sm:text-base leading-relaxed" style={{ color: "var(--color-soft-stone)" }}>
            {language === "te"
              ? "భారత క్షేత్ర పటం విశ్వసనీయ సమాచారంపై ఆధారపడి ఉంటుంది. ఏదైనా ఆలయ చరిత్ర, శాసన వివరాలు లేదా దర్శన సమయాలలో లోపాలు ఉంటే సవరణను సూచించండి."
              : "Bharat Kshetra depends on accurate, peer-reviewed knowledge. If you have verified inscription citations, epigraphical corrections, or updated temple timings, submit them below for editorial review."}
          </p>
        </div>
      </section>

      {/* Main Submission Form Section */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Form Column (8 cols) */}
          <div className="lg:col-span-8">
            <form
              onSubmit={handleSubmit}
              className="p-6 sm:p-8 rounded-sm border shadow-sm space-y-5"
              style={{
                backgroundColor: "var(--color-jasmine-raised)",
                borderColor: "var(--color-light-sandalwood)",
              }}
            >
              {/* Status Alert Message */}
              {statusMessage && (
                <div
                  className={`p-4 rounded-sm border flex items-start gap-3 text-xs leading-relaxed animate-in fade-in duration-150 ${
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

              {/* Temple Select or Input */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold uppercase tracking-wider text-stone-700">
                  Select or Enter Temple Name <span className="text-red-600">*</span>
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <select
                    value={templeId}
                    onChange={(e) => {
                      setTempleId(e.target.value);
                      const t = templeList.find((item) => item.id === e.target.value || item.slug === e.target.value);
                      if (t) setTempleName(t.name);
                    }}
                    className="p-2 text-xs rounded-sm border focus:outline-none bg-transparent"
                    style={{ borderColor: "var(--color-light-sandalwood)" }}
                  >
                    <option value="">-- Choose from Mapped Temples --</option>
                    {templeList.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name} {t.district ? `(${t.district})` : ""}
                      </option>
                    ))}
                  </select>

                  <input
                    type="text"
                    value={templeName}
                    onChange={(e) => setTempleName(e.target.value)}
                    placeholder="Or type custom temple name..."
                    required
                    className="p-2 text-xs rounded-sm border focus:outline-none bg-transparent"
                    style={{ borderColor: "var(--color-light-sandalwood)" }}
                  />
                </div>
              </div>

              {/* Submitter Name & Email */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold uppercase tracking-wider text-stone-700">
                    Your Name <span className="text-red-600">*</span>
                  </label>
                  <input
                    type="text"
                    value={submittedBy}
                    onChange={(e) => setSubmittedBy(e.target.value)}
                    placeholder="e.g. Dr. K. Ramanathan"
                    required
                    className="w-full p-2 text-xs rounded-sm border focus:outline-none bg-transparent"
                    style={{ borderColor: "var(--color-light-sandalwood)" }}
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-bold uppercase tracking-wider text-stone-700">
                    Email Address <span className="text-red-600">*</span>
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@institution.edu"
                    required
                    className="w-full p-2 text-xs rounded-sm border focus:outline-none bg-transparent"
                    style={{ borderColor: "var(--color-light-sandalwood)" }}
                  />
                </div>
              </div>

              {/* Category of Correction */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold uppercase tracking-wider text-stone-700">
                  Correction Category <span className="text-red-600">*</span>
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as any)}
                  className="w-full p-2 text-xs rounded-sm border focus:outline-none bg-transparent"
                  style={{ borderColor: "var(--color-light-sandalwood)" }}
                >
                  <option value="sthala_purana">Sthala Purana & Origin Lore</option>
                  <option value="epigraphy">Epigraphy & Inscriptions (Rulers, Dates, Dynasties)</option>
                  <option value="logistics">Darshan Timings, Sevas & Transport Logistics</option>
                  <option value="architecture">Architectural Highlights & Style</option>
                  <option value="coordinates">Coordinates & Locality Boundary</option>
                  <option value="other">Other Historical or Administrative Details</option>
                </select>
              </div>

              {/* Proposed Changes */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold uppercase tracking-wider text-stone-700">
                  Proposed Changes / Field Evidence <span className="text-red-600">*</span>
                </label>
                <textarea
                  rows={4}
                  value={proposedChanges}
                  onChange={(e) => setProposedChanges(e.target.value)}
                  placeholder="Clearly describe the correction, pointing out specific dates, inscriptions, or updated ritual hours..."
                  required
                  className="w-full p-2.5 text-xs rounded-sm border focus:outline-none bg-transparent"
                  style={{ borderColor: "var(--color-light-sandalwood)" }}
                />
              </div>

              {/* Source References & Citations */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold uppercase tracking-wider text-stone-700">
                  Source Citation / Book / Reference URL
                </label>
                <input
                  type="text"
                  value={sourceReferences}
                  onChange={(e) => setSourceReferences(e.target.value)}
                  placeholder="e.g. South Indian Inscriptions Vol. IV, No. 120 or official devasthanam notice"
                  className="w-full p-2 text-xs rounded-sm border focus:outline-none bg-transparent"
                  style={{ borderColor: "var(--color-light-sandalwood)" }}
                />
              </div>

              {/* Consent check */}
              <div className="flex items-center gap-2 pt-1 text-xs text-stone-600">
                <input
                  type="checkbox"
                  id="consent-check"
                  checked={consentGiven}
                  onChange={(e) => setConsentGiven(e.target.checked)}
                  className="rounded-xs"
                />
                <label htmlFor="consent-check" className="cursor-pointer">
                  I confirm this observation is submitted in good faith under open cultural research ethics.
                </label>
              </div>

              {/* Submit Button */}
              <div className="pt-2">
                <button
                  type="submit"
                  disabled={isSubmitting || !consentGiven}
                  className="w-full flex items-center justify-center gap-2 px-5 py-3 text-xs sm:text-sm font-bold rounded-sm text-white shadow-xs transition-all hover:scale-101 active:scale-98 disabled:opacity-50"
                  style={{ backgroundColor: "var(--color-kumkum)" }}
                >
                  <Send size={15} />
                  <span>{isSubmitting ? "Submitting to Editorial Queue..." : "Submit Correction for Review"}</span>
                </button>
              </div>
            </form>
          </div>

          {/* Right Sidebar: Policy & Ethics (4 cols) */}
          <div className="lg:col-span-4 space-y-6">
            <div
              className="p-5 rounded-sm border space-y-3 text-xs leading-relaxed"
              style={{
                backgroundColor: "var(--color-pale-sandalwood)",
                borderColor: "var(--color-sandalwood)",
              }}
            >
              <div className="flex items-center gap-2">
                <ShieldCheck size={16} style={{ color: "var(--color-kumkum)" }} />
                <h3 className="font-bold text-sm" style={{ color: "var(--color-black-stone)" }}>
                  Editorial Triage Protocol
                </h3>
              </div>
              <p>
                1. Every submission is assigned to an editorial curator within 3 business days.
              </p>
              <p>
                2. Citations are cross-checked against the ASI epigraphical library and gazetteers.
              </p>
              <p>
                3. Accepted corrections update the live catalog with an audit record in the transparency log.
              </p>
            </div>

            <div
              className="p-5 rounded-sm border space-y-3 text-xs leading-relaxed"
              style={{
                backgroundColor: "var(--color-jasmine-raised)",
                borderColor: "var(--color-light-sandalwood)",
              }}
            >
              <div className="flex items-center gap-2">
                <BookOpen size={16} style={{ color: "var(--color-aged-brass)" }} />
                <h3 className="font-bold text-sm" style={{ color: "var(--color-black-stone)" }}>
                  Evidence Requirements
                </h3>
              </div>
              <p>
                - Inscription edits must quote inscription volume numbers or photographic evidence.
              </p>
              <p>
                - Timing changes must cite active devasthanam notices or priest confirmations.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

export default CorrectionsPage;