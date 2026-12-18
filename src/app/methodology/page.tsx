"use client";

import React from "react";
import Link from "next/link";
import { useLanguage } from "@/context/LanguageContext";
import { FileCheck, ScrollText, ShieldCheck, Clock3, HelpCircle } from "lucide-react";

function MethodologyPage() {
  const { language } = useLanguage();
  const te = language === "te";

  const evidenceLevels = [
    {
      level: "Level A",
      levelTe: "స్థాయి A",
      label: "Primary Epigraphical & Inscription Records",
      labelTe: "ప్రాథమిక శిలా & తామ్ర శాసనాలు",
      badgeColor: "var(--color-accent)",
      description:
        "Directly inscribed lithic or copper-plate records deciphered by ASI or state archaeology departments (e.g. South Indian Inscriptions, TTD Epigraphy Series). Carries maximum confidence.",
      descriptionTe:
        "భారత పురావస్తు శాఖ లేదా రాష్ట్ర పురావస్తు విభాగాలు చదివిన ప్రత్యక్ష శిలా, తామ్ర శాసనాలు (ఉదా. సౌత్ ఇండియన్ ఇన్‌స్క్రిప్షన్స్, టీటీడీ శాసన సంపుటాలు). వీటికి అత్యధిక విశ్వసనీయత ఉంటుంది.",
    },
    {
      level: "Level B",
      levelTe: "స్థాయి B",
      label: "Peer-Reviewed Scholarship & Gazetteers",
      labelTe: "పరిశోధనా గ్రంథాలు & చారిత్రక గెజిటీర్లు",
      badgeColor: "var(--bk-brass)",
      description:
        "Academic monographs, architectural surveys by recognized art historians (e.g. C. Sivaramamurti, Percy Brown), and colonial district gazetteers (Madras District Gazetteers).",
      descriptionTe:
        "పండితుల పరిశోధనా గ్రంథాలు, ప్రముఖ కళా చరిత్రకారుల శిల్పకళా సర్వేలు (ఉదా. సి. శివరామమూర్తి, పెర్సీ బ్రౌన్) మరియు చారిత్రక జిల్లా గెజిటీర్లు.",
    },
    {
      level: "Level C",
      levelTe: "స్థాయి C",
      label: "Institutional Devasthanam Publications & Puranas",
      labelTe: "దేవస్థాన ప్రచురణలు & స్థల పురాణాలు",
      badgeColor: "var(--color-ev-inscription)",
      description:
        "Official temple administration sthala mahatmyams, Skanda/Padma Purana references, and classical Telugu prabandha texts (e.g. Srinatha's Bhimeswara Puranamu).",
      descriptionTe:
        "అధికారిక దేవస్థాన స్థల మహాత్మ్యాలు, స్కాంద/పద్మ పురాణ ప్రస్తావనలు మరియు ప్రాచీన తెలుగు ప్రబంధాలు (ఉదా. శ్రీనాథుని భీమేశ్వర పురాణము).",
    },
    {
      level: "Level D",
      levelTe: "స్థాయి D",
      label: "Field Interviews & Unverified Oral Lore",
      labelTe: "క్షేత్ర స్థాయి మౌఖిక సంప్రదాయాలు",
      badgeColor: "var(--color-text-secondary)",
      description:
        "Priestly oral accounts, folk legends, and visitor reports. Must be clearly flagged as 'Oral Tradition' and never presented as historical inscription.",
      descriptionTe:
        "అర్చకుల మౌఖిక కథనాలు, జానపద గాథలు మరియు భక్తుల నివేదికలు. వీటిని స్పష్టంగా 'మౌఖిక సంప్రదాయం'గా గుర్తించి, ఎప్పుడూ చారిత్రక శాసనంగా చూపము.",
    },
  ];

  const freshnessRules = [
    {
      type: "Official Devasthanam Schedule",
      typeTe: "అధికారిక దేవస్థాన పట్టిక",
      validity: "90 Days",
      validityTe: "90 రోజులు",
      rule: "Directly verified against active devasthanam boards or verified temple priests.",
      ruleTe: "అధికారిక దేవస్థాన ప్రకటనలు లేదా ధృవీకరించిన అర్చకుల ద్వారా నేరుగా పరిశీలించబడింది.",
    },
    {
      type: "Secondary Pilgrim Sources",
      typeTe: "ఇతర యాత్రికుల ఆధారాలు",
      validity: "30 Days",
      validityTe: "30 రోజులు",
      rule: "Requires re-verification if not updated within one lunar calendar month.",
      ruleTe: "ఒక నెలలోపు నవీకరించకపోతే మళ్లీ ధృవీకరణ అవసరం.",
    },
    {
      type: "Stale / Unknown State",
      typeTe: "పాత / ధృవీకరించని స్థితి",
      validity: "Immediate Flag",
      validityTe: "తక్షణ సూచన",
      rule: "Displays 'Timings Need Verification' to prevent misleading pilgrim travel.",
      ruleTe: "యాత్రికులకు తప్పు సమాచారం చేరకుండా 'సమయాల ధృవీకరణ అవసరం' అని చూపుతుంది.",
    },
  ];

  return (
    <div className="w-full">
      {/* Header Banner */}
      <section
        className="w-full border-b py-12 md:py-16"
        style={{
          backgroundColor: "var(--color-canvas)",
          borderColor: "var(--color-border)",
        }}
      >
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
          <div
            className="inline-flex items-center gap-1.5 px-2.5 py-0.5 text-xs font-semibold rounded-xs border"
            style={{
              backgroundColor: "var(--color-surface-alt)",
              borderColor: "var(--color-border)",
              color: "var(--color-accent)",
            }}
          >
            <FileCheck size={14} />
            <span>{te ? "పరిశోధనా ప్రమాణాలు" : "Research & Evidence Standards"}</span>
          </div>

          <h1
            className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight"
            style={{
              color: "var(--color-text-primary)",
              fontFamily: te ? "var(--font-display)" : "var(--font-sans)",
            }}
          >
            {te ? "పరిశోధనా విధానం & ఆధారాల వర్గీకరణ" : "Academic Methodology"}
          </h1>

          <p className="text-base sm:text-lg leading-relaxed" style={{ color: "var(--color-text-secondary)" }}>
            {te
              ? "భారత క్షేత్ర రికార్డులలోని ప్రతి చారిత్రక, శిల్పకళా మరియు సందర్శన సమాచారం ఏ విధంగా సేకరించబడుతుందో మరియు ధృవీకరించబడుతుందో వివరించే సమగ్ర ప్రమాణ పత్రం."
              : "How Bharat Kshetra sources, classifies, and verifies temple records. Evidence levels, timing freshness, coverage policy, and peer-review processes."}
          </p>
        </div>
      </section>

      {/* Main Content */}
      <section
        className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-12 text-sm leading-relaxed"
        style={{ color: "var(--color-text-secondary)" }}
      >
        {/* Section 1: Inclusion Criteria */}
        <div className="space-y-4">
          <h2 className="text-xl font-bold flex items-center gap-2" style={{ color: "var(--color-text-primary)" }}>
            <ShieldCheck size={18} style={{ color: "var(--color-accent)" }} />
            <span>{te ? "1. చేరిక ప్రమాణాలు & నమోదు నియమాలు" : "1. Inclusion Criteria & Cataloging Gates"}</span>
          </h2>
          <p>
            {te
              ? "భారత క్షేత్ర ప్రచురిత జాబితాలో ఒక ఆలయం చేరాలంటే కనీసం ఈ క్రింది ప్రాథమిక ప్రమాణాలలో ఒకదానిని పూర్తి చేయాలి:"
              : "A temple enters Bharat Kshetra's published catalog only when it fulfills at least one primary gate:"}
          </p>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>
              {te
                ? "రాష్ట్ర లేదా కేంద్ర పురావస్తు శాసన సంపుటాలలో నమోదైన అధికారిక శాసనం."
                : "An official inscription or epigraph catalogued in state archaeological series."}
            </li>
            <li>
              {te
                ? "ప్రాచీన సంస్కృత లేదా తెలుగు సాహిత్య గ్రంథాలలో (పురాణాలు, కావ్యాలు) ప్రస్తావించబడిన స్థలం."
                : "A documented sthala in classical Sanskrit or Telugu literary texts (e.g. Puranas, Kavyas)."}
            </li>
            <li>
              {te
                ? "19వ శతాబ్దానికి ముందు నిర్మించబడిన ధృవీకరించిన చారిత్రక శిల్పకళా నిర్మాణం."
                : "Verified historic architectural fabric dating prior to the 19th century CE."}
            </li>
            <li>
              {te
                ? "గుర్తింపు పొందిన ప్రాంతీయ యాత్రా పథాలలో (ఉదా. పంచారామాలు, నవ నరసింహ క్షేత్రాలు) భాగమై ఉండటం."
                : "Inclusion in recognized regional pilgrimage circuits (e.g. Pancharamas, Nava Narasimhas)."}
            </li>
          </ul>
          <p
            className="text-xs leading-relaxed p-3 rounded-sm border"
            style={{ backgroundColor: "var(--color-surface-alt)", borderColor: "var(--color-border)" }}
          >
            {te ? (
              <>
                <strong style={{ color: "var(--color-text-primary)" }}>ధృవీకరణ స్థాయిలు:</strong> భారత క్షేత్రలోని రికార్డులు వాటి సమీక్ష దశ ఆధారంగా స్పష్టంగా గుర్తించబడతాయి: <em>సంపాదకీయంగా సమీక్షించబడినవి</em> (శాసనపరంగా పరిశీలించినవి), <em>ఆధారాలతో కూడినవి</em> (పురావస్తు/గెజిటీర్ జాబితాల నుండి తీసుకుని పూర్తి సమీక్షలో ఉన్నవి), మరియు <em>సమూహ నమోదులు</em> (క్షేత్ర ధృవీకరణ కోసం వేచి ఉన్న భౌగోళిక నమోదులు). ధృవీకరించని రికార్డులకు దర్శన సమయాలు లేదా చారిత్రక వాదనలను మేము ఎప్పుడూ కల్పించము.
              </>
            ) : (
              <>
                <strong style={{ color: "var(--color-text-primary)" }}>Coverage Tiers:</strong> Records in Bharat Kshetra are explicitly badged by verification stage: <em>Governed</em> (epigraphically reviewed), <em>Source-attributed</em> (ingested from ASI/gazetteer registries pending full review), and <em>Community-sourced</em> (geographic baselines from OpenStreetMap awaiting field verification). We never fabricate darshan timings or historical claims for unverified records.
              </>
            )}
          </p>
        </div>

        {/* Section 2: Source Quality Grading */}
        <div id="sources" className="space-y-4">
          <h2 className="text-xl font-bold flex items-center gap-2" style={{ color: "var(--color-text-primary)" }}>
            <ScrollText size={18} style={{ color: "var(--bk-brass)" }} />
            <span>{te ? "2. నాలుగు-స్థాయిల ఆధార నాణ్యత వర్గీకరణ" : "2. Four-Tier Source Quality Hierarchy"}</span>
          </h2>
          <p>
            {te
              ? "భారత క్షేత్రలోని ప్రతి చారిత్రక అంశానికి దాని ఆధార స్థాయి జతచేయబడుతుంది. మౌఖిక కథనాలను ఎప్పుడూ రాజశాసనాలతో కలపము:"
              : "Every historical assertion on Bharat Kshetra is tagged with its evidence grade. Oral lore is never conflated with royal lithic inscriptions:"}
          </p>

          <div className="space-y-3 pt-2">
            {evidenceLevels.map((item) => (
              <div
                key={item.level}
                className="p-4 rounded-sm border space-y-1.5"
                style={{
                  backgroundColor: "var(--color-surface)",
                  borderColor: "var(--color-border)",
                }}
              >
                <div className="flex items-center gap-2">
                  <span
                    className="px-2 py-0.5 text-xs font-bold rounded-xs"
                    style={{ backgroundColor: item.badgeColor, color: "var(--bk-paper-raised)" }}
                  >
                    {te ? item.levelTe : item.level}
                  </span>
                  <strong className="text-sm" style={{ color: "var(--color-text-primary)" }}>
                    {te ? item.labelTe : item.label}
                  </strong>
                </div>
                <p className="text-xs leading-relaxed">{te ? item.descriptionTe : item.description}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Section 3: Timing Freshness Policy */}
        <div id="freshness" className="space-y-4">
          <h2 className="text-xl font-bold flex items-center gap-2" style={{ color: "var(--color-text-primary)" }}>
            <Clock3 size={18} style={{ color: "var(--color-accent)" }} />
            <span>{te ? "3. దర్శన సమయాలు & తాజాదనం నియంత్రణలు" : "3. Darshan Timings & Freshness Controls"}</span>
          </h2>
          <p>
            {te
              ? "పూజా సమయాలు, సేవా రుసుములు మరియు దర్శన వేళలు మారుతూ ఉంటాయి. భారత క్షేత్ర ఖచ్చితమైన తాజాదనం గడువులను పాటిస్తుంది:"
              : "Ritual schedules, puja fees, and darshan timings are volatile. Bharat Kshetra enforces strict freshness expiration windows:"}
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
            {freshnessRules.map((f, idx) => (
              <div
                key={idx}
                className="p-4 rounded-sm border space-y-2"
                style={{
                  backgroundColor: "var(--color-surface)",
                  borderColor: "var(--color-border)",
                }}
              >
                <span
                  className="text-[11px] font-mono font-bold"
                  style={{
                    color: "var(--bk-brass)",
                    textTransform: te ? "none" : "uppercase",
                  }}
                >
                  {te ? f.validityTe : f.validity}
                </span>
                <h4 className="font-bold text-xs" style={{ color: "var(--color-text-primary)" }}>
                  {te ? f.typeTe : f.type}
                </h4>
                <p className="text-xs leading-relaxed">{te ? f.ruleTe : f.rule}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Section 4: Public Corrections & Submissions */}
        <div className="space-y-4 border-t pt-8" style={{ borderColor: "var(--color-border)" }}>
          <h2 className="text-xl font-bold flex items-center gap-2" style={{ color: "var(--color-text-primary)" }}>
            <HelpCircle size={18} style={{ color: "var(--bk-brass)" }} />
            <span>{te ? "4. ప్రజల సవరణలు & సమీక్ష ప్రక్రియ" : "4. Public Corrections & Triage Workflow"}</span>
          </h2>
          <p>
            {te
              ? "సందర్శకులు మా వేదిక ద్వారా సవరణను సమర్పించినప్పుడు, అది సంపాదకీయ సమీక్ష జాబితాలోకి చేరుతుంది. ప్రచురించే ముందు సంపాదకులు ప్రచురిత గెజిటీర్లు మరియు శాసన సంపుటాలతో ఆ మార్పును ధృవీకరిస్తారు."
              : "When a visitor submits a correction through our portal, it enters our administrative editorial queue. Editors verify the proposed change against published gazetteers and inscription volumes before publishing."}
          </p>

          <div className="pt-2">
            <Link
              href="/corrections"
              className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-bold rounded-sm"
              style={{ backgroundColor: "var(--color-accent)", color: "var(--bk-paper-raised)" }}
            >
              <span>
                {te ? "పరిశోధనా సమాచారం / సవరణను సమర్పించండి →" : "Submit a Research Insight / Correction →"}
              </span>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

export default MethodologyPage;
