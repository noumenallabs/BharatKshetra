"use client";

import React from "react";
import Link from "next/link";
import { useLanguage } from "@/context/LanguageContext";
import { Landmark, ScrollText, HeartHandshake } from "lucide-react";

function AboutPage() {
  const { language, t } = useLanguage();
  const te = language === "te";

  const principles = [
    {
      title: "1. The map is the main character",
      titleTe: "1. భౌగోళిక పటమే ప్రధాన ఆధారం",
      desc: "Geography leads discovery. Understanding temples in their river basins, hill valleys, and trade routes reveals living sacred geography.",
      descTe:
        "భౌగోళిక స్థితి అన్వేషణకు మార్గదర్శకం. నదీ పరివాహక ప్రాంతాలు, కొండ లోయలు మరియు ప్రాచీన వాణిజ్య మార్గాలలో ఆలయాలను అర్థం చేసుకోవడం ద్వారా జీవించే పవిత్ర భౌగోళికం స్పష్టమవుతుంది.",
    },
    {
      title: "2. Evidence types remain strictly separate",
      titleTe: "2. ఆధారాల వర్గీకరణలో స్పష్టత",
      desc: "Primary inscriptions, scholarly interpretations, and oral traditions are never conflated into one generic narrative.",
      descTe:
        "ప్రాథమిక శాసనాలు, పండితుల విశ్లేషణలు మరియు మౌఖిక సంప్రదాయాలను ఎప్పుడూ ఒకే సాధారణ కథనంగా కలపము.",
    },
    {
      title: "3. Regional languages are first-class",
      titleTe: "3. ప్రాంతీయ భాషలకు అగ్రతాంబూలం",
      desc: "Authentic Indic names, sthala lore, and regional terminology are preserved alongside clear English transliterations.",
      descTe:
        "అసలైన భారతీయ నామాలు, స్థల పురాణాలు మరియు ప్రాంతీయ పదజాలాన్ని స్పష్టమైన ఆంగ్ల లిప్యంతరీకరణతో పాటు సంరక్షిస్తాము.",
    },
    {
      title: "4. Coverage honesty",
      titleTe: "4. గణాంకాలలో నిజాయితీ",
      desc: "We state records currently catalogued and verified in Bharat Kshetra, never claiming an exhaustive census until academic gates pass.",
      descTe:
        "భారత క్షేత్రలో ప్రస్తుతం నమోదు చేయబడి, ధృవీకరించిన రికార్డులను మాత్రమే పేర్కొంటాము; విద్యాపరమైన ప్రమాణాలు పూర్తయ్యే వరకు సంపూర్ణ గణన అని ప్రకటించము.",
    },
    {
      title: "5. Cultural seriousness without devotional hype",
      titleTe: "5. శాస్త్రీయ దృక్పథం & గౌరవప్రదమైన అన్వేషణ",
      desc: "The product avoids commercial tourism ratings, advertisements, and superficial gamification, focusing on sacred dignity.",
      descTe:
        "వాణిజ్య పర్యాటక రేటింగ్‌లు, ప్రకటనలు మరియు ఆడంబరాలకు దూరంగా ఉండి, ఆలయ గౌరవం మరియు శాస్త్రీయ పరిశోధనపై దృష్టి పెడతాము.",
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
              borderColor: "var(--color-border)",
              color: "var(--color-accent)",
            }}
          >
            <Landmark size={14} />
            <span>{te ? "పరిచయం & సిద్ధాంతం" : "About Bharat Kshetra"}</span>
          </div>

          <h1
            className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight"
            style={{
              color: "var(--color-text-primary)",
              fontFamily: te ? "var(--font-display)" : "var(--font-sans)",
            }}
          >
            {te ? "భారత క్షేత్ర: జీవించే ఆలయ పటం" : "Bharat Kshetra: The Living Temple Atlas"}
          </h1>

          <p className="text-base sm:text-lg leading-relaxed" style={{ color: "var(--color-text-secondary)" }}>
            {te
              ? "భారతదేశ ఆలయ వారసత్వాన్ని భౌగోళిక విస్తృతి, శిలా శాసనాలు, శిల్పకళ మరియు జీవించే ఆచారాల ద్వారా స్పష్టంగా అర్థం చేసుకోవడానికి రూపొందించబడిన ఆధునిక సాంస్కృతిక వేదిక."
              : "A contemporary cultural atlas for discovering Hindu temples through geography, recorded history, living traditions, and practical visit information."}
          </p>
        </div>
      </section>

      {/* Main Content */}
      <section
        className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-12 text-sm leading-relaxed"
        style={{ color: "var(--color-text-secondary)" }}
      >
        {/* Mission Statement */}
        <div className="space-y-4">
          <h2 className="text-xl font-bold" style={{ color: "var(--color-text-primary)" }}>
            {te ? "మా సాంస్కృతిక లక్ష్యం" : "Our Cultural Mission"}
          </h2>
          <p>
            {te
              ? "భారత క్షేత్ర భారతదేశపు ఆలయ వారసత్వాన్ని జీవించే పవిత్ర భౌగోళికంగా అర్థం చేసుకునేలా రూపొందించబడింది. ఆలయాలు కేవలం ఒంటరి స్మారకాలు లేదా పర్యాటక ప్రదేశాలు కావు; అవి నదీ వ్యవస్థలు, వ్యవసాయ దానాలు, రాజవంశాల శాసనాలు, సంస్కృత మరియు ప్రాంతీయ సాహిత్యం, నిరంతర ఆచారాల సజీవ కేంద్రాలు."
              : "Bharat Kshetra makes India's temple landscape understandable as living sacred geography. Temples are not isolated monuments or static tourist spots; they are integrated hubs of river engineering, agricultural endowments, dynastic epigraphy, Sanskrit and regional literature, and continuous ritual traditions."}
          </p>
          <p>
            {te
              ? "భారతదేశంలోని 36 రాష్ట్రాలు మరియు కేంద్రపాలిత ప్రాంతాలలో విస్తరించి ఉన్న 33,000కి పైగా నమోదైన ఆలయాలతో—తిరుమల, వారణాసి, మధురై, శ్రీశైలం, పూరీ వంటి ప్రసిద్ధ క్షేత్రాలతో పాటు గ్రామీణ, తీరప్రాంత మరియు అటవీ క్షేత్రాలకు కూడా సరైన గుర్తింపు తీసుకువస్తున్నాము."
              : "Spanning all 36 states and union territories across India—with over 33,000 catalogued shrines—we bring visibility to lesser-known rural, coastal, and forest kshetras alongside celebrated pilgrimage centers like Tirumala, Varanasi, Madurai, Srisailam, and Puri."}
          </p>
        </div>

        {/* Product Principles */}
        <div className="space-y-6">
          <h2 className="text-xl font-bold" style={{ color: "var(--color-text-primary)" }}>
            {te ? "ప్రాథమిక సూత్రాలు" : "Foundational Principles"}
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {principles.map((p, idx) => (
              <div
                key={idx}
                className="p-4 sm:p-5 rounded-sm border space-y-2"
                style={{
                  backgroundColor: "var(--color-surface)",
                  borderColor: "var(--color-border)",
                }}
              >
                <h3 className="font-bold text-sm" style={{ color: "var(--color-text-primary)" }}>
                  {te ? p.titleTe : p.title}
                </h3>
                <p className="text-xs leading-relaxed">{te ? p.descTe : p.desc}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Evidence & Sources Approach */}
        <div
          className="p-6 rounded-sm border space-y-3"
          style={{
            backgroundColor: "var(--color-surface-alt)",
            borderColor: "var(--color-border)",
          }}
        >
          <div className="flex items-center gap-2">
            <ScrollText size={18} style={{ color: "var(--color-accent)" }} />
            <h3 className="font-bold text-base" style={{ color: "var(--color-text-primary)" }}>
              {te ? "శాసన ఆధారాల ప్రాధాన్యత" : "The Primacy of Epigraphy"}
            </h3>
          </div>
          <p className="text-xs sm:text-sm leading-relaxed" style={{ color: "var(--color-text-secondary)" }}>
            {te ? (
              "మా చారిత్రక వివరాలన్నీ భారత పురావస్తు శాఖ ప్రచురించిన సౌత్ ఇండియన్ ఇన్‌స్క్రిప్షన్స్, ఎపిగ్రాఫియా ఆంధ్రీకా, తిరుమల తిరుపతి దేవస్థానం శాసన సంపుటాలు మరియు శ్రీనాథుడు, బమ్మెర పోతన, శ్రీకృష్ణదేవరాయలు వంటి ప్రాచీన తెలుగు కవుల గ్రంథాలతో సరిపోల్చబడతాయి."
            ) : (
              <>
                Our historical claims are cross-referenced against authoritative compilations including the Archaeological Survey of India&apos;s <em>South Indian Inscriptions</em>, <em>Epigraphia Andhrica</em>, the Tirumala Tirupati Devasthanams Inscriptions Series, and classical Telugu works by Srinatha, Bammera Pothana, and Sri Krishnadevaraya.
              </>
            )}
          </p>
          <div className="pt-2">
            <Link
              href="/methodology"
              className="inline-flex items-center gap-1 text-xs font-bold hover:underline"
              style={{ color: "var(--color-accent)" }}
            >
              <span>{te ? "పూర్తి పరిశోధనా విధానాన్ని చదవండి →" : "Read Full Academic Methodology →"}</span>
            </Link>
          </div>
        </div>

        {/* Non-Commercial & Community Contribution */}
        <div className="space-y-4">
          <h2 className="text-xl font-bold" style={{ color: "var(--color-text-primary)" }}>
            {te ? "పరిశోధనలో పాల్గొనండి" : "Participate in Sacred Documentation"}
          </h2>
          <p>
            {te
              ? "భారత క్షేత్ర స్థానిక పండితులు, చరిత్రకారులు, అర్చకులు మరియు భక్తుల సహకారంతో నిర్మించబడుతోంది. భారతదేశంలోని ఏ ఆలయానికైనా ధృవీకరించిన క్షేత్ర పరిశీలనలు, శాసన వివరాలు లేదా దర్శన సమయాల నవీకరణలు మీ వద్ద ఉంటే, మా సవరణ వేదిక ద్వారా అందించాలని ఆహ్వానిస్తున్నాము."
              : "Bharat Kshetra is built in collaboration with local scholars, historians, priests, and pilgrims. If you have verified field observations, inscription decipherments, or timing updates for any temple across India, we invite you to submit a contribution through our public corrections portal."}
          </p>

          <div className="pt-2">
            <Link
              href="/corrections"
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-bold rounded-sm"
              style={{ backgroundColor: "var(--color-accent)", color: "var(--bk-paper-raised)" }}
            >
              <HeartHandshake size={15} />
              <span>{te ? "సవరణను సూచించండి" : t("temple_suggest_correction", "Suggest a Correction")}</span>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

export default AboutPage;
