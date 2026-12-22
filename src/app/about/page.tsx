"use client";

import React from "react";
import Link from "next/link";
import { useLanguage } from "@/context/LanguageContext";
import { Landmark, ScrollText, HeartHandshake } from "lucide-react";
import { TeluguText } from "@/components/ui/telugu-text";

function AboutPage() {
  const { language, t } = useLanguage();

  const principles = [
    {
      title: "1. The map is the main character",
      titleTe: <TeluguText>1. భౌగోళిక పటమే ప్రధాన ఆధారం</TeluguText>,
      desc: "Geography leads discovery. Understanding temples in their river basins, hill valleys, and trade routes reveals living sacred geography.",
    },
    {
      title: "2. Evidence types remain strictly separate",
      titleTe: <TeluguText>2. ఆధారాల వర్గీకరణలో స్పష్టత</TeluguText>,
      desc: "Primary inscriptions, scholarly interpretations, and oral traditions are never conflated into one generic narrative.",
    },
    {
      title: "3. Regional languages are first-class",
      titleTe: <TeluguText>3. ప్రాంతీయ భాషలకు అగ్రతాంబూలం</TeluguText>,
      desc: "Authentic Indic names, sthala lore, and regional terminology are preserved alongside clear English transliterations.",
    },
    {
      title: "4. Coverage honesty",
      titleTe: <TeluguText>4. గణాంకాలలో నిజాయితీ</TeluguText>,
      desc: "We state records currently catalogued and verified in Bharat Kshetra, never claiming an exhaustive census until academic gates pass.",
    },
    {
      title: "5. Cultural seriousness without devotional hype",
      titleTe: (
        <TeluguText>5. శాస్త్రీయ దృక్పథం &amp; గౌరవప్రదమైన అన్వేషణ</TeluguText>
      ),
      desc: "The product avoids commercial tourism ratings, advertisements, and superficial gamification, focusing on sacred dignity.",
    },
  ];

  return (
    <div className="w-full bg-canvas text-text-primary">
      {/* Header */}
      <section className="w-full bg-surface border-b border-border py-12 md:py-14">
        <div className="max-w-[680px] mx-auto px-4 sm:px-6 space-y-5">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 text-caption font-medium rounded-[4px] border border-border-hover bg-accent-soft text-accent">
            <Landmark size={14} />
            <span lang={language === "te" ? "te" : undefined}>
              {language === "te"
                ? "పరిచయం & సిద్ధాంతం"
                : "About Bharat Kshetra"}
            </span>
          </div>

          <h1
            lang={language === "te" ? "te" : undefined}
            className={`text-display font-normal tracking-[-0.015em] text-text-primary ${
              language === "te" ? "font-sacred" : "font-display"
            }`}
          >
            {language === "te"
              ? "భారత క్షేత్ర: జీవించే ఆలయ పటం"
              : "Bharat Kshetra: The Living Temple Atlas"}
          </h1>

          <p
            lang={language === "te" ? "te" : undefined}
            className="text-lead leading-relaxed text-text-muted"
          >
            {language === "te"
              ? "భారతదేశ ఆలయ వారసత్వాన్ని భౌగోళిక విస్తృతి, శిలా శాసనాలు, శిల్పకళ మరియు జీవించే ఆచారాల ద్వారా స్పష్టంగా అర్థం చేసుకోవడానికి రూపొందించబడిన ఆధునిక సాంస్కృతిక వేదిక."
              : "A contemporary cultural atlas for discovering Hindu temples through geography, recorded history, living traditions, and practical visit information."}
          </p>
        </div>
      </section>

      {/* Main Content */}
      <section className="max-w-[680px] mx-auto px-4 sm:px-6 py-12 space-y-12 text-body-lg text-text-muted">
        {/* Mission Statement */}
        <div className="space-y-5">
          <h2
            lang={language === "te" ? "te" : undefined}
            className={`text-h2 font-normal text-text-primary ${
              language === "te" ? "font-sacred" : "font-display"
            }`}
          >
            {language === "te"
              ? "మా లక్ష్యం (Our Mission)"
              : "Our Cultural Mission"}
          </h2>
          <p>
            Bharat Kshetra makes India&apos;s temple landscape understandable as
            living sacred geography. Temples are not isolated monuments or
            static tourist spots; they are integrated hubs of river engineering,
            agricultural endowments, dynastic epigraphy, Sanskrit and regional
            literature, and continuous ritual traditions.
          </p>
          <p>
            Spanning all 36 states and union territories across India—with over
            33,000 catalogued shrines—we bring visibility to lesser-known rural,
            coastal, and forest kshetras alongside celebrated pilgrimage centers
            like Tirumala, Varanasi, Madurai, Srisailam, and Puri.
          </p>
        </div>

        {/* Product Principles */}
        <div className="space-y-6">
          <h2
            lang={language === "te" ? "te" : undefined}
            className={`text-h2 font-normal text-text-primary ${
              language === "te" ? "font-sacred" : "font-display"
            }`}
          >
            {language === "te"
              ? "ప్రాథమిక సూత్రాలు (Core Principles)"
              : "Foundational Principles"}
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {principles.map((p, idx) => (
              <div
                key={idx}
                className="p-5 sm:p-6 rounded-none border border-border bg-surface space-y-2.5"
              >
                <h3
                  lang={language === "te" ? "te" : undefined}
                  className="font-semibold text-body text-text-primary"
                >
                  {language === "te" ? p.titleTe : p.title}
                </h3>
                <p className="text-body text-text-muted">{p.desc}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Evidence & Sources Approach */}
        <div className="p-6 rounded-none border border-border-hover bg-surface-alt space-y-3">
          <div className="flex items-center gap-2">
            <ScrollText size={18} className="text-accent shrink-0" />
            <h3
              lang={language === "te" ? "te" : undefined}
              className={`text-h3 font-normal text-text-primary ${
                language === "te" ? "font-sacred" : "font-display"
              }`}
            >
              {language === "te"
                ? "శాసన ఆధారాల ప్రాధాన్యత"
                : "The Primacy of Epigraphy"}
            </h3>
          </div>
          <p className="text-body-lg text-text-muted">
            Our historical claims are cross-referenced against authoritative
            compilations including the Archaeological Survey of India&apos;s{" "}
            <em>South Indian Inscriptions</em>, <em>Epigraphia Andhrica</em>,
            the Tirumala Tirupati Devasthanams Inscriptions Series, and
            classical Telugu works by Srinatha, Bammera Pothana, and Sri
            Krishnadevaraya.
          </p>
          <div className="pt-2">
            <Link
              href="/methodology"
              className="inline-flex items-center gap-1 text-small font-semibold text-accent hover:text-accent-strong hover:underline"
            >
              <span>Read Full Academic Methodology →</span>
            </Link>
          </div>
        </div>

        {/* Non-Commercial & Community Contribution */}
        <div className="space-y-4">
          <h2
            lang={language === "te" ? "te" : undefined}
            className={`text-h2 font-normal text-text-primary ${
              language === "te" ? "font-sacred" : "font-display"
            }`}
          >
            {language === "te"
              ? "పరిశోధనలో పాల్గొనండి"
              : "Participate in Sacred Documentation"}
          </h2>
          <p>
            Bharat Kshetra is built in collaboration with local scholars,
            historians, priests, and pilgrims. If you have verified field
            observations, inscription decipherments, or timing updates for any
            temple across India, we invite you to submit a contribution through
            our public corrections portal.
          </p>

          <div className="pt-2">
            <Link
              href="/corrections"
              className="inline-flex items-center gap-2 px-4 py-2.5 text-small font-semibold rounded-[4px] bg-accent hover:bg-accent-strong text-surface transition-colors"
            >
              <HeartHandshake size={15} />
              <span>
                {t("temple_suggest_correction", "Suggest a Correction")}
              </span>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

export default AboutPage;
