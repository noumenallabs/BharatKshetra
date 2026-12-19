"use client";

import React from "react";
import Link from "next/link";
import { useLanguage } from "@/context/LanguageContext";
import { TeluguText } from "@/components/ui/telugu-text";

const linkClass =
  "text-sm text-text-secondary hover:text-text-primary hover:underline underline-offset-4 transition-colors";

const headingClass = "text-[13px] font-normal text-text-muted";

export function Footer() {
  const { language } = useLanguage();
  const te = language === "te";

  return (
    <footer className="w-full mt-auto bg-surface border-t border-border text-text-primary">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-8 lg:gap-10">
          {/* Brand & Cultural Mission */}
          <div className="lg:col-span-2 space-y-4">
            <p
              lang={te ? "te" : undefined}
              className={`text-xl leading-tight text-text-primary ${
                te ? "font-sacred" : "font-display"
              }`}
            >
              {te
                ? "భారత క్షేత్ర · జీవించే ఆలయ పటం"
                : "Bharat Kshetra · Living Temple Atlas"}
            </p>

            <p
              lang={te ? "te" : undefined}
              className="text-sm leading-relaxed text-text-secondary max-w-md"
            >
              {te
                ? "ఆంధ్రప్రదేశ్ మరియు భారతదేశంలోని పవిత్ర భౌగోళికం, శాసనాలు, శిల్పకళ మరియు జీవించే ఆచారాల పరిశోధనా భాండాగారం. పర్యాటక ప్రచారం కాకుండా ప్రాచీన రికార్డులు మరియు సాక్ష్యాల ఆధారంగా నిర్మించబడిన విశ్వసనీయ సమాచార వేదిక."
                : "A map-first cultural atlas for discovering Hindu temples through geography, recorded epigraphy, living traditions, and practical visit information. Built on scholarly evidence and honest coverage."}
            </p>

            <p
              lang={te ? "te" : undefined}
              className="text-[13px] text-text-muted"
            >
              {te ? (
                <>
                  భారతదేశంలోని 36 రాష్ట్రాలు మరియు కేంద్రపాలిత ప్రాంతాలలో
                  ప్రచురిత శాసనాలు, చారిత్రక గెజిటీర్లు మరియు ధృవీకరించిన
                  క్షేత్ర ఆధారాల నుండి రికార్డులు సేకరించబడ్డాయి.{" "}
                  <Link
                    href="/methodology"
                    className="underline underline-offset-4 hover:text-text-primary"
                  >
                    మా పరిశోధనా విధానాన్ని చదవండి
                  </Link>
                  .
                </>
              ) : (
                <>
                  Records are drawn from published inscriptions, historical
                  gazetteers, and verified field sources across 36 states and
                  union territories.{" "}
                  <Link
                    href="/methodology"
                    className="underline underline-offset-4 hover:text-text-primary"
                  >
                    Read our methodology
                  </Link>
                  .
                </>
              )}
            </p>
          </div>

          {/* Sacred Geography & Exploration */}
          <nav
            aria-labelledby="footer-sacred-geography"
            className="space-y-3"
          >
            <p
              id="footer-sacred-geography"
              lang={te ? "te" : undefined}
              className={headingClass}
            >
              {te ? "పవిత్ర భౌగోళికం" : "Sacred geography"}
            </p>
            <ul className="space-y-2">
              <li>
                <Link href="/" className={linkClass}>
                  {te ? (
                    <TeluguText>అఖిల భారత ఆలయ పటం</TeluguText>
                  ) : (
                    "Pan-India Living Atlas"
                  )}
                </Link>
              </li>
              <li>
                <Link href="/circuits" className={linkClass}>
                  {te ? (
                    <TeluguText>ప్రసిద్ధ యాత్రా పథాలు</TeluguText>
                  ) : (
                    "Curated Pilgrimage Circuits"
                  )}
                </Link>
              </li>
              <li>
                <Link href="/search" className={linkClass}>
                  {te ? (
                    <TeluguText>ఆలయాల శోధన</TeluguText>
                  ) : (
                    "Search Temples & Districts"
                  )}
                </Link>
              </li>
              <li>
                <Link href="/saved" className={linkClass}>
                  {te ? (
                    <TeluguText>భద్రపరిచిన యాత్రా ప్రణాళిక</TeluguText>
                  ) : (
                    "Saved Pilgrimage Itinerary"
                  )}
                </Link>
              </li>
              <li>
                <Link href="/andhra-pradesh" className={linkClass}>
                  {te ? (
                    <TeluguText>ఆంధ్రప్రదేశ్ క్షేత్ర పటం</TeluguText>
                  ) : (
                    "Andhra Pradesh Atlas"
                  )}
                </Link>
              </li>
            </ul>
          </nav>

          {/* Research & Methodology */}
          <nav
            aria-labelledby="footer-research-evidence"
            className="space-y-3"
          >
            <p
              id="footer-research-evidence"
              lang={te ? "te" : undefined}
              className={headingClass}
            >
              {te ? "పరిశోధన & ప్రమాణాలు" : "Research and evidence"}
            </p>
            <ul className="space-y-2">
              <li>
                <Link href="/methodology" className={linkClass}>
                  {te ? (
                    <TeluguText>సాక్ష్యాల వర్గీకరణ పద్ధతి</TeluguText>
                  ) : (
                    "Evidence Classification"
                  )}
                </Link>
              </li>
              <li>
                <Link href="/methodology#sources" className={linkClass}>
                  {te ? (
                    <TeluguText>శిలా శాసనాల మూలాలు</TeluguText>
                  ) : (
                    "Epigraphical Sources (ASI/TTD)"
                  )}
                </Link>
              </li>
              <li>
                <Link href="/methodology#freshness" className={linkClass}>
                  {te ? (
                    <TeluguText>సమయాల తాజా నిబంధనలు</TeluguText>
                  ) : (
                    "Timings Freshness Policy"
                  )}
                </Link>
              </li>
              <li>
                <Link href="/about" className={linkClass}>
                  {te ? (
                    <TeluguText>సంస్థ లక్ష్యం & సిద్ధాంతం</TeluguText>
                  ) : (
                    "About Bharat Kshetra"
                  )}
                </Link>
              </li>
              <li>
                <Link href="/corrections" className={linkClass}>
                  {te ? (
                    <TeluguText>సవరణల సమర్పణ వేదిక</TeluguText>
                  ) : (
                    "Public Correction Policy"
                  )}
                </Link>
              </li>
            </ul>
          </nav>

          {/* Contribute & Legal */}
          <nav
            aria-labelledby="footer-contribute-legal"
            className="space-y-3"
          >
            <p
              id="footer-contribute-legal"
              lang={te ? "te" : undefined}
              className={headingClass}
            >
              {te ? "సహకారం & నిబంధనలు" : "Contribute and legal"}
            </p>
            <ul className="space-y-2">
              <li>
                <Link href="/corrections" className={linkClass}>
                  {te ? (
                    <TeluguText>క్షేత్ర సమాచారం అందించండి</TeluguText>
                  ) : (
                    "Submit Field Observation"
                  )}
                </Link>
              </li>
              <li>
                <Link href="/privacy" className={linkClass}>
                  {te ? <TeluguText>గోప్యతా విధానం</TeluguText> : "Privacy Policy"}
                </Link>
              </li>
              <li>
                <Link href="/terms" className={linkClass}>
                  {te ? (
                    <TeluguText>వినియోగ నిబంధనలు</TeluguText>
                  ) : (
                    "Terms of Use"
                  )}
                </Link>
              </li>
            </ul>
          </nav>
        </div>

        {/* Bottom line with disclaimer and copyright */}
        <div className="border-t border-border mt-10 pt-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 text-[13px] text-text-muted">
          <p>
            © {new Date().getFullYear()} Bharat Kshetra Living Temple Atlas.
            Published under open cultural research principles.
          </p>
          <p
            lang={te ? "te" : undefined}
            className="max-w-xl md:text-right"
          >
            {te
              ? "భారత క్షేత్ర ఒక పరిశోధనాత్మక డిజిటల్ పటం. ఇక్కడ నమోదైన గణాంకాలు భారత క్షేత్ర పరిశోధనలో ధృవీకరించిన రికార్డులను మాత్రమే సూచిస్తాయి."
              : "Bharat Kshetra is an academic living atlas. Published counts represent catalogued and evidence-reviewed records in Bharat Kshetra, not the absolute total number of temples."}
          </p>
        </div>
      </div>
    </footer>
  );
}
