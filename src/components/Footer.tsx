"use client";

import React from "react";
import Link from "next/link";
import { useLanguage } from "@/context/LanguageContext";

const linkClass =
  "text-sm text-bk-ink-2 hover:text-bk-ink hover:underline underline-offset-4 transition-colors";

const headingClass = "text-[13px] font-normal text-bk-ink-3";

export function Footer() {
  const { language } = useLanguage();

  return (
    <footer className="w-full mt-auto bg-bk-sheet border-t border-bk-rule text-bk-ink">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-8 lg:gap-10">
          {/* Brand & Cultural Mission */}
          <div className="lg:col-span-2 space-y-4">
            <p
              className="text-xl leading-tight text-bk-ink"
              style={{
                fontFamily:
                  language === "te"
                    ? "var(--font-telugu)"
                    : "var(--font-display)",
              }}
            >
              {language === "te"
                ? "భారత క్షేత్ర · జీవించే ఆలయ పటం"
                : "Bharat Kshetra · Living Temple Atlas"}
            </p>

            <p className="text-sm leading-relaxed text-bk-ink-2 max-w-md">
              {language === "te"
                ? "ఆంధ్రప్రదేశ్ మరియు భారతదేశంలోని పవిత్ర భౌగోళికం, శాసనాలు, శిల్పకళ మరియు జీవించే ఆచారాల పరిశోధనా భాండాగారం. పర్యాటక ప్రచారం కాకుండా ప్రాచీన రికార్డులు మరియు సాక్ష్యాల ఆధారంగా నిర్మించబడిన విశ్వసనీయ సమాచార వేదిక."
                : "A map-first cultural atlas for discovering Hindu temples through geography, recorded epigraphy, living traditions, and practical visit information. Built on scholarly evidence and honest coverage."}
            </p>

            <p className="text-[13px] text-bk-ink-3">
              {language === "te" ? (
                <>
                  36 రాష్ట్రాలు మరియు కేంద్రపాలిత ప్రాంతాల విస్తీర్ణంతో, ప్రతి
                  రికార్డు దాని మూల స్థాయితో గుర్తించబడింది. మా{" "}
                  <Link
                    href="/methodology"
                    className="!text-bk-verm !underline underline-offset-4 hover:!text-bk-ink transition-colors"
                  >
                    పరిశోధనా పద్ధతిని
                  </Link>{" "}
                  చదవండి.
                </>
              ) : (
                <>
                  Coverage spans 36 states and union territories, with each
                  record labeled by source tier. Read our{" "}
                  <Link
                    href="/methodology"
                    className="!text-bk-verm !underline underline-offset-4 hover:!text-bk-ink transition-colors"
                  >
                    Methodology
                  </Link>
                  .
                </>
              )}
            </p>
          </div>

          {/* Sacred Geography & Exploration */}
          <div className="space-y-3">
            <h4 className={headingClass}>
              {language === "te" ? "పవిత్ర భౌగోళికం" : "Sacred geography"}
            </h4>
            <ul className="space-y-2">
              <li>
                <Link href="/" className={linkClass}>
                  {language === "te"
                    ? "అఖిల భారత ఆలయ పటం"
                    : "Pan-India Living Atlas"}
                </Link>
              </li>
              <li>
                <Link href="/circuits" className={linkClass}>
                  {language === "te"
                    ? "ప్రసిద్ధ యాత్రా పథాలు"
                    : "Curated Pilgrimage Circuits"}
                </Link>
              </li>
              <li>
                <Link href="/search" className={linkClass}>
                  {language === "te"
                    ? "ఆలయాల శోధన"
                    : "Search Temples & Districts"}
                </Link>
              </li>
              <li>
                <Link href="/saved" className={linkClass}>
                  {language === "te"
                    ? "భద్రపరిచిన యాత్రా ప్రణాళిక"
                    : "Saved Pilgrimage Itinerary"}
                </Link>
              </li>
              <li>
                <Link href="/andhra-pradesh" className={linkClass}>
                  {language === "te"
                    ? "ఆంధ్రప్రదేశ్ క్షేత్ర పటం"
                    : "Andhra Pradesh Atlas"}
                </Link>
              </li>
            </ul>
          </div>

          {/* Research & Methodology */}
          <div className="space-y-3">
            <h4 className={headingClass}>
              {language === "te"
                ? "పరిశోధన & ప్రమాణాలు"
                : "Research and evidence"}
            </h4>
            <ul className="space-y-2">
              <li>
                <Link href="/methodology" className={linkClass}>
                  {language === "te"
                    ? "సాక్ష్యాల వర్గీకరణ పద్ధతి"
                    : "Evidence Classification"}
                </Link>
              </li>
              <li>
                <Link href="/methodology#sources" className={linkClass}>
                  {language === "te"
                    ? "శిలా శాసనాల మూలాలు"
                    : "Epigraphical Sources (ASI/TTD)"}
                </Link>
              </li>
              <li>
                <Link href="/methodology#freshness" className={linkClass}>
                  {language === "te"
                    ? "సమయాల తాజా నిబంధనలు"
                    : "Timings Freshness Policy"}
                </Link>
              </li>
              <li>
                <Link href="/about" className={linkClass}>
                  {language === "te"
                    ? "సంస్థ లక్ష్యం & సిద్ధాంతం"
                    : "About Bharat Kshetra"}
                </Link>
              </li>
              <li>
                <Link href="/corrections" className={linkClass}>
                  {language === "te"
                    ? "సవరణల సమర్పణ వేదిక"
                    : "Public Correction Policy"}
                </Link>
              </li>
            </ul>
          </div>

          {/* Contribute & Legal */}
          <div className="space-y-3">
            <h4 className={headingClass}>
              {language === "te" ? "సహకారం & నిబంధనలు" : "Contribute and legal"}
            </h4>
            <ul className="space-y-2">
              <li>
                <Link href="/corrections" className={linkClass}>
                  {language === "te"
                    ? "క్షేత్ర సమాచారం అందించండి"
                    : "Submit Field Observation"}
                </Link>
              </li>
              <li>
                <Link href="/privacy" className={linkClass}>
                  {language === "te" ? "గోప్యతా విధానం" : "Privacy Policy"}
                </Link>
              </li>
              <li>
                <Link href="/terms" className={linkClass}>
                  {language === "te" ? "వినియోగ నిబంధనలు" : "Terms of Use"}
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom line with disclaimer and copyright */}
        <div className="border-t border-bk-rule mt-10 pt-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 text-[13px] text-bk-ink-3">
          <p>
            © {new Date().getFullYear()} Bharat Kshetra Living Temple Atlas.
            Published under open cultural research principles.
          </p>
          <p className="max-w-xl md:text-right">
            {language === "te"
              ? "భారత క్షేత్ర ఒక పరిశోధనాత్మక డిజిటల్ పటం. ఇక్కడ నమోదైన గణాంకాలు భారత క్షేత్ర పరిశోధనలో ధృవీకరించిన రికార్డులను మాత్రమే సూచిస్తాయి."
              : "Bharat Kshetra is an academic living atlas. Published counts represent catalogued and evidence-reviewed records in Bharat Kshetra, not the absolute total number of temples."}
          </p>
        </div>
      </div>
    </footer>
  );
}
