"use client";

import React from "react";
import Link from "next/link";
import { useLanguage } from "@/context/LanguageContext";
import { TeluguText } from "@/components/ui/telugu-text";
import { Landmark, Compass, ScrollText, ShieldCheck, HeartHandshake, CheckCircle2, ArrowRight } from "lucide-react";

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
      titleTe: <TeluguText>5. శాస్త్రీయ దృక్పథం & గౌరవప్రదమైన అన్వేషణ</TeluguText>,
      desc: "The product avoids commercial tourism ratings, advertisements, and superficial gamification, focusing on sacred dignity.",
    },
  ];

  return (
    <div className="w-full">
      {/* Header */}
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
            <Landmark size={14} />
            {language === "te" ? <TeluguText>పరిచయం & సిద్ధాంతం</TeluguText> : <span>About Bharat Kshetra</span>}
          </div>

          <h1
            className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight"
            style={{
              color: "var(--color-black-stone)",
              fontFamily: language === "te" ? "var(--font-telugu)" : "var(--font-sans)",
            }}
          >
            {language === "te" ? <TeluguText>భారత క్షేత్ర: జీవించే ఆలయ పటం</TeluguText> : "Bharat Kshetra: The Living Temple Atlas"}
          </h1>

          <p className="text-base sm:text-lg leading-relaxed" style={{ color: "var(--color-soft-stone)" }}>
            {language === "te" ? (
              <TeluguText>
                భారతదేశ ఆలయ వారసత్వాన్ని భౌగోళిక విస్తృతి, శిలా శాసనాలు, శిల్పకళ మరియు జీవించే ఆచారాల ద్వారా స్పష్టంగా అర్థం చేసుకోవడానికి రూపొందించబడిన ఆధునిక సాంస్కృతిక వేదిక.
              </TeluguText>
            ) : (
              "A contemporary cultural atlas for discovering Hindu temples through geography, recorded history, living traditions, and practical visit information."
            )}
          </p>
        </div>
      </section>

      {/* Main Content */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-12 text-sm leading-relaxed" style={{ color: "var(--color-soft-stone)" }}>
        {/* Mission Statement */}
        <div className="space-y-4">
          <h2 className="text-xl font-bold" style={{ color: "var(--color-black-stone)" }}>
            {language === "te" ? <TeluguText>మా లక్ష్యం (Our Mission)</TeluguText> : "Our Cultural Mission"}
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
          <h2 className="text-xl font-bold" style={{ color: "var(--color-black-stone)" }}>
            {language === "te" ? <TeluguText>ప్రాథమిక సూత్రాలు (Core Principles)</TeluguText> : "Foundational Principles"}
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {principles.map((p, idx) => (
              <div
                key={idx}
                className="p-4 sm:p-5 rounded-sm border shadow-2xs space-y-2"
                style={{
                  backgroundColor: "var(--color-jasmine-raised)",
                  borderColor: "var(--color-light-sandalwood)",
                }}
              >
                <h3 className="font-bold text-sm" style={{ color: "var(--color-black-stone)" }}>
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
            backgroundColor: "var(--color-pale-sandalwood)",
            borderColor: "var(--color-sandalwood)",
          }}
        >
          <div className="flex items-center gap-2">
            <ScrollText size={18} style={{ color: "var(--color-kumkum)" }} />
            <h3 className="font-bold text-base" style={{ color: "var(--color-black-stone)" }}>
              {language === "te" ? <TeluguText>శాసన ఆధారాల ప్రాధాన్యత</TeluguText> : "The Primacy of Epigraphy"}
            </h3>
          </div>
          <p className="text-xs sm:text-sm leading-relaxed" style={{ color: "var(--color-soft-stone)" }}>
            Our historical claims are cross-referenced against authoritative compilations including the Archaeological Survey of India&apos;s <em>South Indian Inscriptions</em>, <em>Epigraphia Andhrica</em>, the Tirumala Tirupati Devasthanams Inscriptions Series, and classical Telugu works by Srinatha, Bammera Pothana, and Sri Krishnadevaraya.
          </p>
          <div className="pt-2">
            <Link
              href="/methodology"
              className="inline-flex items-center gap-1 text-xs font-bold hover:underline"
              style={{ color: "var(--color-kumkum)" }}
            >
              <span>Read Full Academic Methodology →</span>
            </Link>
          </div>
        </div>

        {/* Non-Commercial & Community Contribution */}
        <div className="space-y-4">
          <h2 className="text-xl font-bold" style={{ color: "var(--color-black-stone)" }}>
            {language === "te" ? <TeluguText>పరిశోధనలో పాల్గొనండి</TeluguText> : "Participate in Sacred Documentation"}
          </h2>
          <p>
            Bharat Kshetra is built in collaboration with local scholars, historians, priests, and pilgrims. If you have verified field observations, inscription decipherments, or timing updates for any temple across India, we invite you to submit a contribution through our public corrections portal.
          </p>

          <div className="pt-2">
            <Link
              href="/corrections"
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-bold rounded-sm text-white shadow-2xs"
              style={{ backgroundColor: "var(--color-kumkum)" }}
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