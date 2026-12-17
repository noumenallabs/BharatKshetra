"use client";

import React from "react";
import Link from "next/link";
import { useLanguage } from "@/context/LanguageContext";
import { Landmark, Compass, ScrollText, ShieldCheck, HeartHandshake, CheckCircle2, ArrowRight } from "lucide-react";

function AboutPage() {
  const { language, t } = useLanguage();

  const principles = [
    {
      title: "1. The map is the main character",
      titleTe: "1. భౌగోళిక పటమే ప్రధాన ఆధారం",
      desc: "Geography leads discovery. Understanding temples in their river basins, hill valleys, and trade routes reveals living sacred geography.",
    },
    {
      title: "2. Evidence types remain strictly separate",
      titleTe: "2. ఆధారాల వర్గీకరణలో స్పష్టత",
      desc: "Primary inscriptions, scholarly interpretations, and oral traditions are never conflated into one generic narrative.",
    },
    {
      title: "3. Regional languages are first-class",
      titleTe: "3. ప్రాంతీయ భాషలకు అగ్రతాంబూలం",
      desc: "Authentic Indic names, sthala lore, and regional terminology are preserved alongside clear English transliterations.",
    },
    {
      title: "4. Coverage honesty",
      titleTe: "4. గణాంకాలలో నిజాయితీ",
      desc: "We state records currently catalogued and verified in Bharat Kshetra, never claiming an exhaustive census until academic gates pass.",
    },
    {
      title: "5. Cultural seriousness without devotional hype",
      titleTe: "5. శాస్త్రీయ దృక్పథం & గౌరవప్రదమైన అన్వేషణ",
      desc: "The product avoids commercial tourism ratings, advertisements, and superficial gamification, focusing on sacred dignity.",
    },
  ];

  return (
    <div className="w-full">
      {/* Header */}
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
              borderColor: "var(--color-border-muted)",
              color: "var(--color-accent)",
            }}
          >
            <Landmark size={14} />
            <span>{language === "te" ? "పరిచయం & సిద్ధాంతం" : "About Bharat Kshetra"}</span>
          </div>

          <h1
            className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight"
            style={{
              color: "var(--color-text-primary)",
              fontFamily: language === "te" ? "var(--font-telugu)" : "var(--font-sans)",
            }}
          >
            {language === "te" ? "భారత క్షేత్ర: జీవించే ఆలయ పటం" : "Bharat Kshetra: The Living Temple Atlas"}
          </h1>

          <p className="text-base sm:text-lg leading-relaxed" style={{ color: "var(--color-text-muted)" }}>
            {language === "te"
              ? "భారతదేశ ఆలయ వారసత్వాన్ని భౌగోళిక విస్తృతి, శిలా శాసనాలు, శిల్పకళ మరియు జీవించే ఆచారాల ద్వారా స్పష్టంగా అర్థం చేసుకోవడానికి రూపొందించబడిన ఆధునిక సాంస్కృతిక వేదిక."
              : "A contemporary cultural atlas for discovering Hindu temples through geography, recorded history, living traditions, and practical visit information."}
          </p>
        </div>
      </section>

      {/* Main Content */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-12 text-sm leading-relaxed" style={{ color: "var(--color-text-muted)" }}>
        {/* Mission Statement */}
        <div className="space-y-4">
          <h2 className="text-xl font-bold" style={{ color: "var(--color-text-primary)" }}>
            {language === "te" ? "మా లక్ష్యం (Our Mission)" : "Our Cultural Mission"}
          </h2>
          <p>
            Bharat Kshetra makes India&apos;s temple landscape understandable as living sacred geography. Temples are not isolated monuments or static tourist spots; they are integrated hubs of river engineering, agricultural endowments, dynastic epigraphy, Sanskrit and regional literature, and continuous ritual traditions.
          </p>
          <p>
            Spanning all 36 states and union territories across India—with over 33,000 catalogued shrines—we bring visibility to lesser-known rural, coastal, and forest kshetras alongside celebrated pilgrimage centers like Tirumala, Varanasi, Madurai, Srisailam, and Puri.
          </p>
        </div>

        {/* Product Principles */}
        <div className="space-y-6">
          <h2 className="text-xl font-bold" style={{ color: "var(--color-text-primary)" }}>
            {language === "te" ? "ప్రాథమిక సూత్రాలు (Core Principles)" : "Foundational Principles"}
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {principles.map((p, idx) => (
              <div
                key={idx}
                className="p-4 sm:p-5 rounded-sm border shadow-2xs space-y-2"
                style={{
                  backgroundColor: "var(--color-surface)",
                  borderColor: "var(--color-border)",
                }}
              >
                <h3 className="font-bold text-sm" style={{ color: "var(--color-text-primary)" }}>
                  {language === "te" ? p.titleTe : p.title}
                </h3>
                <p className="text-xs leading-relaxed">{p.desc}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Evidence & Sources Approach */}
        <div
          className="p-6 rounded-sm border space-y-3"
          style={{
            backgroundColor: "var(--color-surface-alt)",
            borderColor: "var(--color-border-muted)",
          }}
        >
          <div className="flex items-center gap-2">
            <ScrollText size={18} style={{ color: "var(--color-accent)" }} />
            <h3 className="font-bold text-base" style={{ color: "var(--color-text-primary)" }}>
              {language === "te" ? "శాసన ఆధారాల ప్రాధాన్యత" : "The Primacy of Epigraphy"}
            </h3>
          </div>
          <p className="text-xs sm:text-sm leading-relaxed" style={{ color: "var(--color-text-muted)" }}>
            Our historical claims are cross-referenced against authoritative compilations including the Archaeological Survey of India&apos;s <em>South Indian Inscriptions</em>, <em>Epigraphia Andhrica</em>, the Tirumala Tirupati Devasthanams Inscriptions Series, and classical Telugu works by Srinatha, Bammera Pothana, and Sri Krishnadevaraya.
          </p>
          <div className="pt-2">
            <Link
              href="/methodology"
              className="inline-flex items-center gap-1 text-xs font-bold hover:underline"
              style={{ color: "var(--color-accent)" }}
            >
              <span>Read Full Academic Methodology →</span>
            </Link>
          </div>
        </div>

        {/* Non-Commercial & Community Contribution */}
        <div className="space-y-4">
          <h2 className="text-xl font-bold" style={{ color: "var(--color-text-primary)" }}>
            {language === "te" ? "పరిశోధనలో పాల్గొనండి" : "Participate in Sacred Documentation"}
          </h2>
          <p>
            Bharat Kshetra is built in collaboration with local scholars, historians, priests, and pilgrims. If you have verified field observations, inscription decipherments, or timing updates for any temple across India, we invite you to submit a contribution through our public corrections portal.
          </p>

          <div className="pt-2">
            <Link
              href="/corrections"
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-bold rounded-sm text-[var(--color-text-inverse)] shadow-2xs"
              style={{ backgroundColor: "var(--color-accent)" }}
            >
              <HeartHandshake size={15} />
              <span>{t("temple_suggest_correction", "Suggest a Correction")}</span>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

export default AboutPage;