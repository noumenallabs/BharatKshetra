"use client";

import React from "react";
import Link from "next/link";
import { useLanguage } from "@/context/LanguageContext";
import { Landmark, Compass, HeartHandshake, ScrollText } from "lucide-react";

export function Footer() {
  const { language } = useLanguage();

  return (
    <footer
      className="w-full border-t mt-auto text-sm transition-colors"
      style={{
        backgroundColor: "var(--color-jasmine-raised)",
        borderColor: "var(--color-light-sandalwood)",
        color: "var(--color-black-stone)",
      }}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-8 lg:gap-10">
          {/* Brand & Cultural Mission */}
          <div className="lg:col-span-2 space-y-4">
            <div className="flex items-center gap-2.5">
              <div
                className="w-8 h-8 rounded-sm flex items-center justify-center border shadow-2xs"
                style={{
                  backgroundColor: "var(--color-pale-sandalwood)",
                  borderColor: "var(--color-sandalwood)",
                  borderLeft: "3px solid var(--color-kumkum)",
                }}
              >
                <Landmark size={18} style={{ color: "var(--color-kumkum)" }} />
              </div>
              <span
                className="text-lg font-bold"
                style={{
                  color: "var(--color-black-stone)",
                  fontFamily: language === "te" ? "var(--font-telugu)" : "var(--font-sans)",
                }}
              >
                {language === "te" ? "భారత క్షేత్ర · జీవించే ఆలయ పటం" : "Bharat Kshetra · Living Temple Atlas"}
              </span>
            </div>

            <p className="text-xs sm:text-sm leading-relaxed" style={{ color: "var(--color-soft-stone)" }}>
              {language === "te"
                ? "ఆంధ్రప్రదేశ్ మరియు భారతదేశంలోని పవిత్ర భౌగోళికం, శాసనాలు, శిల్పకళ మరియు జీవించే ఆచారాల పరిశోధనా భాండాగారం. పర్యాటక ప్రచారం కాకుండా ప్రాచీన రికార్డులు మరియు సాక్ష్యాల ఆధారంగా నిర్మించబడిన విశ్వసనీయ సమాచార వేదిక."
                : "A map-first cultural atlas for discovering Hindu temples through geography, recorded epigraphy, living traditions, and practical visit information. Built on scholarly evidence and honest coverage."}
            </p>

            <div className="pt-2 flex flex-wrap gap-2 text-xs">
              <span
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm border"
                style={{
                  backgroundColor: "var(--color-jasmine-canvas)",
                  borderColor: "var(--color-light-sandalwood)",
                  color: "var(--color-soft-stone)",
                }}
              >
                <ScrollText size={13} style={{ color: "var(--color-aged-brass)" }} />
                <span>Level A Epigraphy Corpus</span>
              </span>
              <span
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm border"
                style={{
                  backgroundColor: "var(--color-jasmine-canvas)",
                  borderColor: "var(--color-light-sandalwood)",
                  color: "var(--color-soft-stone)",
                }}
              >
                <Compass size={13} style={{ color: "var(--color-kumkum)" }} />
                <span>26 Districts Mapped</span>
              </span>
            </div>
          </div>

          {/* Sacred Geography & Districts */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider" style={{ color: "var(--color-aged-brass)" }}>
              {language === "te" ? "పవిత్ర భౌగోళికం" : "Sacred Geography"}
            </h4>
            <ul className="space-y-1.5 text-xs">
              <li>
                <Link href="/andhra-pradesh" className="hover:underline hover:text-[var(--color-kumkum)] transition-colors">
                  {language === "te" ? "26 జిల్లాల సమగ్ర పటం" : "All 26 Andhra Districts"}
                </Link>
              </li>
              <li>
                <Link href="/#circuits" className="hover:underline hover:text-[var(--color-kumkum)] transition-colors">
                  {language === "te" ? "పంచారామ క్షేత్రాల యాత్ర" : "Pancharama Kshetrams"}
                </Link>
              </li>
              <li>
                <Link href="/#circuits" className="hover:underline hover:text-[var(--color-kumkum)] transition-colors">
                  {language === "te" ? "అహోబిలం నవ నారసింహ యాత్ర" : "Ahobilam Nava Narasimha"}
                </Link>
              </li>
              <li>
                <Link href="/#circuits" className="hover:underline hover:text-[var(--color-kumkum)] transition-colors">
                  {language === "te" ? "శ్రీశైలం జ్యోతిర్లింగ - శక్తి పీఠం" : "Srisailam Jyotirlinga Axis"}
                </Link>
              </li>
              <li>
                <Link href="/#circuits" className="hover:underline hover:text-[var(--color-kumkum)] transition-colors">
                  {language === "te" ? "రాయలసీమ పుణ్య పథం" : "Rayalaseema Sacred Trail"}
                </Link>
              </li>
              <li>
                <Link href="/#circuits" className="hover:underline hover:text-[var(--color-kumkum)] transition-colors">
                  {language === "te" ? "ఉత్తరాంధ్ర కళింగ క్షేత్రాలు" : "Uttarandhra Kalinga Shrines"}
                </Link>
              </li>
            </ul>
          </div>

          {/* Research & Methodology */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider" style={{ color: "var(--color-aged-brass)" }}>
              {language === "te" ? "పరిశోధన & ప్రమాణాలు" : "Research & Evidence"}
            </h4>
            <ul className="space-y-1.5 text-xs">
              <li>
                <Link href="/methodology" className="hover:underline hover:text-[var(--color-kumkum)] transition-colors">
                  {language === "te" ? "సాక్ష్యాల వర్గీకరణ పద్ధతి" : "Evidence Classification"}
                </Link>
              </li>
              <li>
                <Link href="/methodology#sources" className="hover:underline hover:text-[var(--color-kumkum)] transition-colors">
                  {language === "te" ? "శిలా శాసనాల మూలాలు" : "Epigraphical Sources (ASI/TTD)"}
                </Link>
              </li>
              <li>
                <Link href="/methodology#freshness" className="hover:underline hover:text-[var(--color-kumkum)] transition-colors">
                  {language === "te" ? "సమయాల తాజా నిబంధనలు" : "Timings Freshness Policy"}
                </Link>
              </li>
              <li>
                <Link href="/about" className="hover:underline hover:text-[var(--color-kumkum)] transition-colors">
                  {language === "te" ? "సంస్థ లక్ష్యం & సిద్ధాంతం" : "Institutional Philosophy"}
                </Link>
              </li>
              <li>
                <Link href="/corrections" className="hover:underline hover:text-[var(--color-kumkum)] transition-colors">
                  {language === "te" ? "సవరణల సమర్పణ వేదిక" : "Public Correction Policy"}
                </Link>
              </li>
            </ul>
          </div>

          {/* Contribute & Admin */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider" style={{ color: "var(--color-aged-brass)" }}>
              {language === "te" ? "సహకారం & నిర్వాహణ" : "Contribute & Admin"}
            </h4>
            <ul className="space-y-1.5 text-xs">
              <li>
                <Link
                  href="/corrections"
                  className="inline-flex items-center gap-1 font-semibold hover:underline"
                  style={{ color: "var(--color-kumkum)" }}
                >
                  <HeartHandshake size={13} />
                  <span>{language === "te" ? "క్షేత్ర సమాచారం అందించండి" : "Submit Field Observation"}</span>
                </Link>
              </li>
              <li>
                <Link href="/admin" className="hover:underline hover:text-[var(--color-kumkum)] transition-colors">
                  {language === "te" ? "సంపాదకీయ వర్క్‌బెంచ్" : "Editorial Workbench"}
                </Link>
              </li>
              <li>
                <Link href="/admin/sources" className="hover:underline hover:text-[var(--color-kumkum)] transition-colors">
                  {language === "te" ? "గ్రంథాల రిజిస్ట్రీ" : "Source Citations Registry"}
                </Link>
              </li>
              <li>
                <Link href="/admin/audit" className="hover:underline hover:text-[var(--color-kumkum)] transition-colors">
                  {language === "te" ? "ఆడిట్ లాగ్స్ & మార్పులు" : "Transparency Audit Log"}
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Banner with disclaimer and copyright */}
        <div
          className="border-t mt-10 pt-6 flex flex-col md:flex-row items-center justify-between gap-4 text-xs"
          style={{
            borderColor: "var(--color-light-sandalwood)",
            color: "var(--color-soft-stone)",
          }}
        >
          <p>
            © {new Date().getFullYear()} Bharat Kshetra Living Temple Atlas. Published under open cultural research principles.
          </p>
          <p className="text-[11px] text-center md:text-right max-w-xl">
            {language === "te"
              ? "భారత క్షేత్ర ఒక పరిశోధనాత్మక డిజిటల్ పటం. ఇక్కడ నమోదైన గణాంకాలు భారత క్షేత్ర పరిశోధనలో ధృవీకరించిన రికార్డులను మాత్రమే సూచిస్తాయి."
              : "Bharat Kshetra is an academic living atlas. Published counts represent catalogued and evidence-reviewed records in Bharat Kshetra, not the absolute total number of temples."}
          </p>
        </div>
      </div>
    </footer>
  );
}
