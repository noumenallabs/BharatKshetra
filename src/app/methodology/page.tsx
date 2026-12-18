"use client";

import React from "react";
import Link from "next/link";
import { useLanguage } from "@/context/LanguageContext";
import { TeluguText } from "@/components/ui/telugu-text";
import {
  FileCheck,
  ScrollText,
  ShieldCheck,
  Clock3,
  BookOpen,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  ArrowRight,
} from "lucide-react";

function MethodologyPage() {
  const { language, t } = useLanguage();

  const evidenceLevels = [
    {
      level: "Level A",
      label: "Primary Epigraphical & Inscription Records",
      labelTe: <TeluguText>స్థాయి A: ప్రాథమిక శిలా & తామ్ర శాసనాలు</TeluguText>,
      badgeColor: "var(--color-kumkum)",
      description:
        "Directly inscribed lithic or copper-plate records deciphered by ASI or state archaeology departments (e.g. South Indian Inscriptions, TTD Epigraphy Series). Carries maximum confidence.",
    },
    {
      level: "Level B",
      label: "Peer-Reviewed Scholarship & Gazetteers",
      labelTe: <TeluguText>స్థాయి B: పరిశోధనా గ్రంథాలు & బ్రిటిష్ గెజిటీర్లు</TeluguText>,
      badgeColor: "var(--color-aged-brass)",
      description:
        "Academic monographs, architectural surveys by recognized art historians (e.g. C. Sivaramamurti, Percy Brown), and colonial district gazetteers (Madras District Gazetteers).",
    },
    {
      level: "Level C",
      label: "Institutional Devasthanam Publications & Puranas",
      labelTe: <TeluguText>స్థాయి C: దేవస్థాన ప్రచురణలు & స్థల పురాణాలు</TeluguText>,
      badgeColor: "var(--color-soft-stone)",
      description:
        "Official temple administration sthala mahatmyams, Skanda/Padma Purana references, and classical Telugu prabandha texts (e.g. Srinatha's Bhimeswara Puranamu).",
    },
    {
      level: "Level D",
      label: "Field Interviews & Unverified Oral Lore",
      labelTe: <TeluguText>స్థాయి D: క్షేత్ర స్థాయి మౌఖిక సంప్రదాయాలు</TeluguText>,
      badgeColor: "#9CA3AF",
      description:
        "Priestly oral accounts, folk legends, and visitor reports. Must be clearly flagged as 'Oral Tradition' and never presented as historical inscription.",
    },
  ];

  const freshnessRules = [
    {
      type: "Official Devasthanam Schedule",
      validity: "90 Days",
      rule: "Directly verified against active devasthanam boards or verified temple priests.",
    },
    {
      type: "Secondary Pilgrim Sources",
      validity: "30 Days",
      rule: "Requires re-verification if not updated within one lunar calendar month.",
    },
    {
      type: "Stale / Unknown State",
      validity: "Immediate Flag",
      rule: "Displays 'Timings Need Verification' to prevent misleading pilgrim travel.",
    },
  ];

  return (
    <div className="w-full">
      {/* Header Banner */}
      <section
        className="w-full border-b py-12 md:py-16"
        style={{
          backgroundColor: "var(--color-jasmine-canvas)",
          borderColor: "var(--color-light-sandalwood)",
        }}
      >
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
          <div
            className="inline-flex items-center gap-1.5 px-2.5 py-0.5 text-xs font-semibold rounded-xs border"
            style={{
              backgroundColor: "var(--color-pale-sandalwood)",
              borderColor: "var(--color-sandalwood)",
              color: "var(--color-kumkum)",
            }}
          >
            <FileCheck size={14} />
            {language === "te" ? <TeluguText>పరిశోధనా ప్రమాణాలు</TeluguText> : <span>Research & Evidence Standards</span>}
          </div>

          <h1
            className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight"
            style={{
              color: "var(--color-black-stone)",
              fontFamily: language === "te" ? "var(--font-telugu)" : "var(--font-sans)",
            }}
          >
            {language === "te" ? <TeluguText>పరిశోధనా విధానం & ఆధారాల వర్గీకరణ</TeluguText> : "Academic Methodology"}
          </h1>

          <p className="text-base sm:text-lg leading-relaxed" style={{ color: "var(--color-soft-stone)" }}>
            {language === "te" ? (
              <TeluguText>
                భారత క్షేత్ర రికార్డులలోని ప్రతి చారిత్రక, శిల్పకళా మరియు సందర్శన సమాచారం ఏ విధంగా సేకరించబడుతుందో మరియు ధృవీకరించబడుతుందో వివరించే సమగ్ర ప్రమాణ పత్రం.
              </TeluguText>
            ) : (
              "How Bharat Kshetra sources, classifies, and verifies temple records. Evidence levels, timing freshness, coverage policy, and peer-review processes."
            )}
          </p>
        </div>
      </section>

      {/* Main Content */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-12 text-sm leading-relaxed" style={{ color: "var(--color-soft-stone)" }}>
        {/* Section 1: Inclusion Criteria */}
        <div className="space-y-4">
          <h2 className="text-xl font-bold flex items-center gap-2" style={{ color: "var(--color-black-stone)" }}>
            <ShieldCheck size={18} style={{ color: "var(--color-kumkum)" }} />
            <span>1. Inclusion Criteria & Cataloging Gates</span>
          </h2>
          <p>
            A temple enters Bharat Kshetra&apos;s published catalog only when it fulfills at least one primary gate:
          </p>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>An official inscription or epigraph catalogued in state archaeological series.</li>
            <li>A documented sthala in classical Sanskrit or Telugu literary texts (e.g. Puranas, Kavyas).</li>
            <li>Verified historic architectural fabric dating prior to the 19th century CE.</li>
            <li>Inclusion in recognized regional pilgrimage circuits (e.g. Pancharamas, Nava Narasimhas).</li>
          </ul>
          <p className="text-xs leading-relaxed bg-stone-100/60 p-3 rounded-sm border">
            <strong>Coverage Tiers:</strong> Records in Bharat Kshetra are explicitly badged by verification stage: <em>Governed</em> (epigraphically reviewed), <em>Source-attributed</em> (ingested from ASI/gazetteer registries pending full review), and <em>Community-sourced</em> (geographic baselines from OpenStreetMap awaiting field verification). We never fabricate darshan timings or historical claims for unverified records.
          </p>
        </div>

        {/* Section 2: Source Quality Grading */}
        <div id="sources" className="space-y-4">
          <h2 className="text-xl font-bold flex items-center gap-2" style={{ color: "var(--color-black-stone)" }}>
            <ScrollText size={18} style={{ color: "var(--color-aged-brass)" }} />
            <span>2. Four-Tier Source Quality Hierarchy</span>
          </h2>
          <p>
            Every historical assertion on Bharat Kshetra is tagged with its evidence grade. Oral lore is never conflated with royal lithic inscriptions:
          </p>

          <div className="space-y-3 pt-2">
            {evidenceLevels.map((item) => (
              <div
                key={item.level}
                className="p-4 rounded-sm border shadow-2xs space-y-1.5"
                style={{
                  backgroundColor: "var(--color-jasmine-raised)",
                  borderColor: "var(--color-light-sandalwood)",
                }}
              >
                <div className="flex items-center gap-2">
                  <span
                    className="px-2 py-0.5 text-xs font-bold text-white rounded-xs"
                    style={{ backgroundColor: item.badgeColor }}
                  >
                    {item.level}
                  </span>
                  <strong className="text-sm" style={{ color: "var(--color-black-stone)" }}>
                    {language === "te" ? item.labelTe : item.label}
                  </strong>
                </div>
                <p className="text-xs leading-relaxed">{item.description}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Section 3: Timing Freshness Policy */}
        <div id="freshness" className="space-y-4">
          <h2 className="text-xl font-bold flex items-center gap-2" style={{ color: "var(--color-black-stone)" }}>
            <Clock3 size={18} style={{ color: "var(--color-kumkum)" }} />
            <span>3. Darshan Timings & Freshness Controls</span>
          </h2>
          <p>
            Ritual schedules, puja fees, and darshan timings are volatile. Bharat Kshetra enforces strict freshness expiration windows:
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
            {freshnessRules.map((f, idx) => (
              <div
                key={idx}
                className="p-4 rounded-sm border space-y-2"
                style={{
                  backgroundColor: "var(--color-jasmine-raised)",
                  borderColor: "var(--color-light-sandalwood)",
                }}
              >
                <span className="text-[11px] font-mono font-bold uppercase text-amber-800">{f.validity}</span>
                <h4 className="font-bold text-xs" style={{ color: "var(--color-black-stone)" }}>{f.type}</h4>
                <p className="text-xs leading-relaxed">{f.rule}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Section 4: Public Corrections & Submissions */}
        <div className="space-y-4 border-t pt-8" style={{ borderColor: "var(--color-light-sandalwood)" }}>
          <h2 className="text-xl font-bold flex items-center gap-2" style={{ color: "var(--color-black-stone)" }}>
            <HelpCircle size={18} style={{ color: "var(--color-aged-brass)" }} />
            <span>4. Public Corrections & Triage Workflow</span>
          </h2>
          <p>
            When a visitor submits a correction through our portal, it enters our administrative editorial queue. Editors verify the proposed change against published gazetteers and inscription volumes before publishing.
          </p>

          <div className="pt-2">
            <Link
              href="/corrections"
              className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-bold rounded-sm text-white shadow-2xs"
              style={{ backgroundColor: "var(--color-kumkum)" }}
            >
              <span>Submit a Research Insight / Correction →</span>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

export default MethodologyPage;