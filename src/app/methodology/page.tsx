"use client";

import React from "react";
import Link from "next/link";
import { useLanguage } from "@/context/LanguageContext";
import {
  FileCheck,
  ScrollText,
  ShieldCheck,
  Clock3,
  HelpCircle,
} from "lucide-react";
import { TeluguText } from "@/components/ui/telugu-text";

function MethodologyPage() {
  const { language } = useLanguage();

  const evidenceLevels = [
    {
      level: "Level A",
      label: "Primary Epigraphical & Inscription Records",
      labelTe: (
        <TeluguText>స్థాయి A: ప్రాథమిక శిలా &amp; తామ్ర శాసనాలు</TeluguText>
      ),
      badgeClass: "bg-accent text-surface",
      description:
        "Directly inscribed lithic or copper-plate records deciphered by ASI or state archaeology departments (e.g. South Indian Inscriptions, TTD Epigraphy Series). Carries maximum confidence.",
    },
    {
      level: "Level B",
      label: "Peer-Reviewed Scholarship & Gazetteers",
      labelTe: (
        <TeluguText>
          స్థాయి B: పరిశోధనా గ్రంథాలు &amp; బ్రిటిష్ గెజిటీర్లు
        </TeluguText>
      ),
      badgeClass: "bg-accent-brass text-surface",
      description:
        "Academic monographs, architectural surveys by recognized art historians (e.g. C. Sivaramamurti, Percy Brown), and colonial district gazetteers (Madras District Gazetteers).",
    },
    {
      level: "Level C",
      label: "Institutional Devasthanam Publications & Puranas",
      labelTe: (
        <TeluguText>
          స్థాయి C: దేవస్థాన ప్రచురణలు &amp; స్థల పురాణాలు
        </TeluguText>
      ),
      badgeClass: "bg-text-muted text-surface",
      description:
        "Official temple administration sthala mahatmyams, Skanda/Padma Purana references, and classical Telugu prabandha texts (e.g. Srinatha's Bhimeswara Puranamu).",
    },
    {
      level: "Level D",
      label: "Field Interviews & Unverified Oral Lore",
      labelTe: (
        <TeluguText>స్థాయి D: క్షేత్ర స్థాయి మౌఖిక సంప్రదాయాలు</TeluguText>
      ),
      badgeClass: "bg-surface-alt border border-border-hover text-text-primary",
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
    <div className="w-full bg-canvas text-text-primary">
      {/* Header Banner */}
      <section className="w-full bg-surface border-b border-border py-12 md:py-14">
        <div className="max-w-[680px] mx-auto px-4 sm:px-6 space-y-5">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 text-caption font-medium rounded-[4px] border border-border-hover bg-accent-soft text-accent">
            <FileCheck size={14} />
            <span lang={language === "te" ? "te" : undefined}>
              {language === "te"
                ? "పరిశోధనా ప్రమాణాలు"
                : "Research & Evidence Standards"}
            </span>
          </div>

          <h1
            lang={language === "te" ? "te" : undefined}
            className={`text-display font-normal tracking-[-0.015em] text-text-primary ${
              language === "te" ? "font-sacred" : "font-display"
            }`}
          >
            {language === "te"
              ? "పరిశోధనా విధానం & ఆధారాల వర్గీకరణ"
              : "Academic Methodology"}
          </h1>

          <p
            lang={language === "te" ? "te" : undefined}
            className="text-lead leading-relaxed text-text-muted"
          >
            {language === "te"
              ? "భారత క్షేత్ర రికార్డులలోని ప్రతి చారిత్రక, శిల్పకళా మరియు సందర్శన సమాచారం ఏ విధంగా సేకరించబడుతుందో మరియు ధృవీకరించబడుతుందో వివరించే సమగ్ర ప్రమాణ పత్రం."
              : "How Bharat Kshetra sources, classifies, and verifies temple records. Evidence levels, timing freshness, coverage policy, and peer-review processes."}
          </p>
        </div>
      </section>

      {/* Main Content */}
      <section className="max-w-[680px] mx-auto px-4 sm:px-6 py-12 space-y-12 text-body-lg text-text-muted">
        {/* Section 1: Inclusion Criteria */}
        <div className="space-y-4">
          <h2 className="font-display text-h2 font-normal flex items-center gap-2 text-text-primary">
            <ShieldCheck size={20} className="text-accent shrink-0" />
            <span>1. Inclusion Criteria &amp; Cataloging Gates</span>
          </h2>
          <p>
            A temple enters Bharat Kshetra&apos;s published catalog only when it
            fulfills at least one primary gate:
          </p>
          <ul className="list-disc pl-5 space-y-2">
            <li>
              An official inscription or epigraph catalogued in state
              archaeological series.
            </li>
            <li>
              A documented sthala in classical Sanskrit or Telugu literary texts
              (e.g. Puranas, Kavyas).
            </li>
            <li>
              Verified historic architectural fabric dating prior to the 19th
              century CE.
            </li>
            <li>
              Inclusion in recognized regional pilgrimage circuits (e.g.
              Pancharamas, Nava Narasimhas).
            </li>
          </ul>
          <p className="text-body bg-surface-alt p-4 rounded-none border border-border text-text-primary">
            <strong>Coverage Tiers:</strong> Records in Bharat Kshetra are
            explicitly badged by verification stage: <em>Governed</em>{" "}
            (epigraphically reviewed), <em>Source-attributed</em> (ingested from
            ASI/gazetteer registries pending full review), and{" "}
            <em>Community-sourced</em> (geographic baselines from OpenStreetMap
            awaiting field verification). We never fabricate darshan timings or
            historical claims for unverified records.
          </p>
        </div>

        {/* Section 2: Source Quality Grading */}
        <div id="sources" className="space-y-4">
          <h2 className="font-display text-h2 font-normal flex items-center gap-2 text-text-primary">
            <ScrollText size={20} className="text-accent-brass shrink-0" />
            <span>2. Four-Tier Source Quality Hierarchy</span>
          </h2>
          <p>
            Every historical assertion on Bharat Kshetra is tagged with its
            evidence grade. Oral lore is never conflated with royal lithic
            inscriptions:
          </p>

          <div className="space-y-3 pt-2">
            {evidenceLevels.map((item) => (
              <div
                key={item.level}
                className="p-4 sm:p-5 rounded-none border border-border bg-surface space-y-2"
              >
                <div className="flex items-center gap-2 flex-wrap">
                  <span
                    className={`px-2 py-0.5 text-caption font-semibold rounded-[4px] ${item.badgeClass}`}
                  >
                    {item.level}
                  </span>
                  <strong
                    lang={language === "te" ? "te" : undefined}
                    className="text-body font-semibold text-text-primary"
                  >
                    {language === "te" ? item.labelTe : item.label}
                  </strong>
                </div>
                <p className="text-body text-text-muted">{item.description}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Section 3: Timing Freshness Policy */}
        <div id="freshness" className="space-y-4">
          <h2 className="font-display text-h2 font-normal flex items-center gap-2 text-text-primary">
            <Clock3 size={20} className="text-accent shrink-0" />
            <span>3. Darshan Timings &amp; Freshness Controls</span>
          </h2>
          <p>
            Ritual schedules, puja fees, and darshan timings are volatile.
            Bharat Kshetra enforces strict freshness expiration windows:
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
            {freshnessRules.map((f, idx) => (
              <div
                key={idx}
                className="p-4 rounded-none border border-border bg-surface space-y-2"
              >
                <span className="inline-block font-sans text-caption font-semibold uppercase tracking-[0.08em] text-accent-brass tabular-nums">
                  {f.validity}
                </span>
                <h3 className="font-semibold text-body text-text-primary">
                  {f.type}
                </h3>
                <p className="text-small text-text-muted">{f.rule}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Section 4: Public Corrections & Submissions */}
        <div className="space-y-4 border-t border-border pt-8">
          <h2 className="font-display text-h2 font-normal flex items-center gap-2 text-text-primary">
            <HelpCircle size={20} className="text-accent-brass shrink-0" />
            <span>4. Public Corrections &amp; Triage Workflow</span>
          </h2>
          <p>
            When a visitor submits a correction through our portal, it enters
            our administrative editorial queue. Editors verify the proposed
            change against published gazetteers and inscription volumes before
            publishing.
          </p>

          <div className="pt-2">
            <Link
              href="/corrections"
              className="inline-flex items-center gap-2 px-5 py-2.5 text-small font-semibold rounded-[4px] bg-accent hover:bg-accent-strong text-surface transition-colors"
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
