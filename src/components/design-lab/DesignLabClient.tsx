"use client";

import React, { useState } from "react";
import * as Checkbox from "@radix-ui/react-checkbox";
import * as Dialog from "@radix-ui/react-dialog";
import * as Switch from "@radix-ui/react-switch";
import * as Tabs from "@radix-ui/react-tabs";
import * as Tooltip from "@radix-ui/react-tooltip";
import { Check, CheckCircle2, Info, X } from "lucide-react";
import { mapPalette, palette } from "@/lib/design/tokens";

const PRIMITIVE_SWATCHES: Array<{
  label: string;
  cssVar: string;
  hex: string;
  contrast: string;
}> = [
  { label: "Paper", cssVar: "--bk-paper", hex: palette.paper, contrast: "Base" },
  { label: "Paper Raised", cssVar: "--bk-paper-raised", hex: palette.paperRaised, contrast: "Card" },
  { label: "Paper Sunk", cssVar: "--bk-paper-sunk", hex: palette.paperSunk, contrast: "Inset" },
  { label: "Ink", cssVar: "--bk-ink", hex: palette.ink, contrast: "14.2:1" },
  { label: "Ink Muted", cssVar: "--bk-ink-muted", hex: palette.inkMuted, contrast: "6.4:1" },
  { label: "Hairline", cssVar: "--bk-hairline", hex: palette.hairline, contrast: "Border" },
  { label: "Rule Strong", cssVar: "--bk-rule-strong", hex: palette.ruleStrong, contrast: "Rule" },
  { label: "Kumkum", cssVar: "--bk-kumkum", hex: palette.kumkum, contrast: "5.8:1" },
  { label: "Kumkum Deep", cssVar: "--bk-kumkum-deep", hex: palette.kumkumDeep, contrast: "8.1:1" },
  { label: "Aged Brass", cssVar: "--bk-brass", hex: palette.brass, contrast: "5.9:1" },
  { label: "Turmeric", cssVar: "--bk-turmeric", hex: palette.turmeric, contrast: "Status" },
  { label: "Turmeric Wash", cssVar: "--bk-turmeric-wash", hex: palette.turmericWash, contrast: "Wash" },
  { label: "River", cssVar: "--bk-river", hex: palette.river, contrast: "Hydro" },
  { label: "Sea", cssVar: "--bk-sea", hex: palette.sea, contrast: "Hydro" },
  { label: "Water Label", cssVar: "--bk-water-label", hex: palette.waterLabel, contrast: "5.3:1" },
];

const SEMANTIC_TOKENS: Array<{
  label: string;
  cssVar: string;
  role: string;
}> = [
  { label: "Canvas", cssVar: "--color-canvas", role: "Primary page ground" },
  { label: "Surface", cssVar: "--color-surface", role: "Elevated sheet / card" },
  { label: "Accent / Focus", cssVar: "--color-accent", role: "Selected pin & active ring" },
  { label: "Evidence: Inscription", cssVar: "--color-ev-inscription", role: "Epigraphical & official records" },
  { label: "Evidence: Scholarship", cssVar: "--color-ev-scholarship", role: "Peer-reviewed historiography" },
  { label: "Evidence: Tradition", cssVar: "--color-ev-tradition", role: "Living oral & ritual lineage" },
];

export function DesignLabClient() {
  const [surfacePolarity, setSurfacePolarity] = useState<"paper" | "ink">("paper");
  const [showRivers, setShowRivers] = useState(true);
  const [verifiedOnly, setVerifiedOnly] = useState(true);
  const [activeTab, setActiveTab] = useState("overview");

  const isInkSurface = surfacePolarity === "ink";

  return (
    <Tooltip.Provider delayDuration={150}>
      <div
        data-testid="bharatkshetra-design-lab"
        className="min-h-screen transition-colors duration-200"
        style={{
          backgroundColor: isInkSurface ? "var(--bk-ink)" : "var(--color-canvas)",
          color: isInkSurface ? "var(--bk-paper)" : "var(--color-text-primary)",
        }}
      >
        {/* Editorial Sticky Header */}
        <header
          className="sticky top-0 z-20 border-b"
          style={{
            backgroundColor: isInkSurface ? "var(--bk-ink)" : "var(--color-canvas)",
            borderColor: isInkSurface ? "var(--bk-ink-muted)" : "var(--color-border)",
          }}
        >
          <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5 sm:px-8">
            <div className="flex items-center gap-8">
              <a
                href="#tokens"
                className="font-[family-name:var(--font-display)] text-2xl tracking-tight"
              >
                Design Lab
              </a>
              <nav aria-label="Design Lab sections" className="hidden md:flex items-center gap-6 text-sm font-medium">
                <a href="#tokens" className="border-b-2 border-[var(--bk-kumkum)] pb-0.5 text-[var(--bk-kumkum)]">
                  Tokens
                </a>
                <a href="#typography" className="opacity-80 hover:opacity-100">
                  Typography
                </a>
                <a href="#map-pins" className="opacity-80 hover:opacity-100">
                  Map Pins
                </a>
                <a href="#controls" className="opacity-80 hover:opacity-100">
                  Radix UI
                </a>
                <a href="#visual-gate" className="opacity-80 hover:opacity-100">
                  Visual Gate
                </a>
              </nav>
            </div>

            <div
              role="group"
              aria-label="Surface Polarity"
              className="inline-flex items-center rounded-[var(--radius-sm)] border p-0.5"
              style={{
                borderColor: isInkSurface ? "var(--bk-rule-strong)" : "var(--color-border)",
                backgroundColor: isInkSurface ? "var(--bk-ink)" : "var(--color-surface-alt)",
              }}
            >
              <button
                type="button"
                onClick={() => setSurfacePolarity("paper")}
                aria-pressed={surfacePolarity === "paper"}
                className="rounded-[var(--radius-xs)] px-3 py-1 text-xs font-semibold transition-colors"
                style={{
                  backgroundColor: surfacePolarity === "paper" ? "var(--bk-kumkum)" : "transparent",
                  color: surfacePolarity === "paper" ? "var(--bk-paper-raised)" : "inherit",
                }}
              >
                Paper
              </button>
              <button
                type="button"
                onClick={() => setSurfacePolarity("ink")}
                aria-pressed={surfacePolarity === "ink"}
                className="rounded-[var(--radius-xs)] px-3 py-1 text-xs font-semibold transition-colors"
                style={{
                  backgroundColor: surfacePolarity === "ink" ? "var(--bk-kumkum)" : "transparent",
                  color: surfacePolarity === "ink" ? "var(--bk-paper-raised)" : "inherit",
                }}
              >
                Deep Ink
              </button>
            </div>
          </div>
        </header>

        <div className="mx-auto flex max-w-6xl flex-col gap-12 px-5 py-10 sm:px-8">
          {/* 01 · Gazetteer Palette & Semantic Tokens */}
          <section id="tokens" className="space-y-5">
            <div
              className="flex flex-wrap items-baseline justify-between gap-2 border-b pb-3"
              style={{ borderColor: isInkSurface ? "var(--bk-ink-muted)" : "var(--color-border)" }}
            >
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--bk-brass)]">
                  01 · Surface &amp; Polarity
                </p>
                <h1 className="mt-1 font-[family-name:var(--font-display)] text-3xl sm:text-4xl">
                  Gazetteer Palette &amp; Semantic Tokens
                </h1>
              </div>
              <span className="text-xs opacity-75">
                CSS (--bk-*) ↔ TS (src/lib/design/tokens.ts) Parity Locked
              </span>
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              {/* Archival Paper Primitives Card */}
              <article className="lg:col-span-8 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] p-6 text-[var(--color-text-primary)]">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h2 className="font-[family-name:var(--font-display)] text-xl">
                      Archival Gazetteer Primitives
                    </h2>
                    <p className="text-sm text-[var(--color-text-secondary)]">
                      All 15 primitive colours shared between globals.css and MapLibre paint tokens
                    </p>
                  </div>
                  <span className="rounded-[var(--radius-xs)] border border-[var(--color-border)] px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--bk-brass)]">
                    Light Polarity
                  </span>
                </div>

                <div className="mt-5 grid grid-cols-3 gap-3 sm:grid-cols-5">
                  {PRIMITIVE_SWATCHES.map((swatch) => (
                    <div key={swatch.cssVar} className="space-y-1.5">
                      <div
                        className="h-12 rounded-[var(--radius-sm)] border border-[var(--color-border)]"
                        style={{ backgroundColor: `var(${swatch.cssVar})` }}
                        aria-hidden="true"
                      />
                      <div>
                        <p className="text-xs font-semibold leading-tight">{swatch.label}</p>
                        <p className="font-tabular font-mono text-[11px] text-[var(--color-text-secondary)]">
                          {swatch.hex}
                        </p>
                        <p className="font-tabular text-[10px] text-[var(--color-text-muted)]">
                          {swatch.contrast}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </article>

              {/* Semantic & Evidence Roles + Deep Ink Preview */}
              <article className="lg:col-span-4 flex flex-col justify-between gap-5 rounded-[var(--radius-md)] border border-[var(--bk-rule-strong)] bg-[var(--bk-ink)] p-6 text-[var(--bk-paper)]">
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h2 className="font-[family-name:var(--font-display)] text-xl text-[var(--bk-paper)]">
                        Semantic &amp; Evidence
                      </h2>
                      <p className="text-xs text-[var(--bk-hairline)]">
                        Claim-level classification &amp; focus tokens
                      </p>
                    </div>
                    <span className="rounded-[var(--radius-xs)] border border-[var(--bk-rule-strong)] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--bk-turmeric)]">
                      Roles
                    </span>
                  </div>

                  <ul className="space-y-2.5">
                    {SEMANTIC_TOKENS.map((item) => (
                      <li
                        key={item.cssVar}
                        className="flex items-center justify-between gap-3 rounded-[var(--radius-sm)] border border-[var(--bk-ink-muted)] px-3 py-2"
                      >
                        <div className="flex items-center gap-2.5">
                          <span
                            className="h-4 w-4 shrink-0 rounded-full border border-[var(--bk-paper)]/40"
                            style={{ backgroundColor: `var(${item.cssVar})` }}
                            aria-hidden="true"
                          />
                          <div>
                            <p className="text-xs font-semibold text-[var(--bk-paper)]">{item.label}</p>
                            <p className="text-[11px] text-[var(--bk-hairline)]">{item.role}</p>
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="flex items-center justify-between border-t border-[var(--bk-ink-muted)] pt-4">
                  <span className="text-xs text-[var(--bk-hairline)]">Focus Ring Preview</span>
                  <button
                    type="button"
                    className="rounded-[var(--radius-sm)] bg-[var(--bk-kumkum)] px-3.5 py-1.5 text-xs font-semibold text-[var(--bk-paper-raised)] ring-2 ring-[var(--bk-turmeric)] ring-offset-2 ring-offset-[var(--bk-ink)]"
                  >
                    Inspect Record
                  </button>
                </div>
              </article>
            </div>
          </section>

          {/* 02 · Multi-Script Typography Specimens */}
          <section id="typography" className="space-y-5">
            <div
              className="flex flex-wrap items-baseline justify-between gap-2 border-b pb-3"
              style={{ borderColor: isInkSurface ? "var(--bk-ink-muted)" : "var(--color-border)" }}
            >
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--bk-brass)]">
                  02 · Multi-Script Type System
                </p>
                <h2 className="mt-1 font-[family-name:var(--font-display)] text-3xl">
                  Tiro Telugu, Devanagari &amp; Tamil Specimens
                </h2>
              </div>
              <span className="text-xs opacity-75">
                Tiro Telugu · Tiro Devanagari Hindi · Tiro Tamil · Hind Guntur
              </span>
            </div>

            <div className="grid grid-cols-1 gap-6 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] p-6 text-[var(--color-text-primary)] lg:grid-cols-12">
              <div className="lg:col-span-4 space-y-2 border-b border-[var(--color-border)] pb-5 lg:border-b-0 lg:border-r lg:pb-0 lg:pr-6">
                <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--bk-brass)]">
                  Latin Display · Tiro Telugu
                </p>
                <p className="font-[family-name:var(--font-display)] text-3xl leading-tight">
                  The Living Temple Atlas
                </p>
                <p className="text-sm text-[var(--color-text-secondary)]">
                  Gazetteer display face for temple titles, pilgrimage circuits, and district headings.
                </p>
              </div>

              <div className="lg:col-span-5 space-y-4 border-b border-[var(--color-border)] pb-5 lg:border-b-0 lg:border-r lg:pb-0 lg:pr-6">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--bk-brass)]">
                    Telugu · Tiro Telugu (lang=&quot;te&quot;)
                  </p>
                  <p lang="te" className="mt-1 text-2xl">
                    భారత క్షేత్రం · శ్రీశైలం మల్లికార్జున స్వామి
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--bk-brass)]">
                    Devanagari · Tiro Devanagari Hindi (lang=&quot;hi&quot;)
                  </p>
                  <p
                    lang="hi"
                    className="mt-1 text-2xl leading-relaxed"
                    style={{ fontFamily: "var(--font-devanagari), serif" }}
                  >
                    भारत क्षेत्र · जीवंत मंदिर मानचित्र
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--bk-brass)]">
                    Tamil · Tiro Tamil (lang=&quot;ta&quot;)
                  </p>
                  <p
                    lang="ta"
                    className="mt-1 text-2xl leading-relaxed"
                    style={{ fontFamily: "var(--font-tamil), serif" }}
                  >
                    பாரத க்ஷேத்திரம் · கோயில் வரைபடம்
                  </p>
                </div>
              </div>

              <div className="lg:col-span-3 space-y-3">
                <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--bk-brass)]">
                  Cartographic Tabular Numerals
                </p>
                <div className="space-y-2 rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-surface-alt)] p-4">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-[var(--color-text-secondary)]">Coords</span>
                    <span className="font-tabular font-semibold">16.0738° N</span>
                  </div>
                  <div className="flex items-center justify-between border-t border-[var(--color-border)] pt-2 text-sm">
                    <span className="text-[var(--color-text-secondary)]">Trust</span>
                    <span className="font-tabular font-semibold text-[var(--bk-kumkum)]">94 / 100</span>
                  </div>
                  <div className="flex items-center justify-between border-t border-[var(--color-border)] pt-2 text-sm">
                    <span className="text-[var(--color-text-secondary)]">Shrines</span>
                    <span className="font-tabular font-semibold">1,482</span>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* 03 · Map Pin States */}
          <section id="map-pins" className="space-y-5">
            <div
              className="flex flex-wrap items-baseline justify-between gap-2 border-b pb-3"
              style={{ borderColor: isInkSurface ? "var(--bk-ink-muted)" : "var(--color-border)" }}
            >
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--bk-brass)]">
                  03 · Cartography
                </p>
                <h2 className="mt-1 font-[family-name:var(--font-display)] text-3xl">
                  Map Pin States &amp; Choropleth Ramp
                </h2>
              </div>
              <span className="text-xs opacity-75">src/lib/design/tokens.ts · mapPalette</span>
            </div>

            <div className="grid grid-cols-1 gap-6 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] p-6 text-[var(--color-text-primary)] md:grid-cols-2">
              <div className="space-y-4">
                <h3 className="text-sm font-semibold uppercase tracking-wider text-[var(--color-text-secondary)]">
                  Pin &amp; Cluster States
                </h3>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {/* Standard Pin */}
                  <div className="flex flex-col items-center gap-2 rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--bk-paper-sunk)] p-3">
                    <span
                      className="h-5 w-5 rounded-full border-2"
                      style={{
                        backgroundColor: mapPalette.pin,
                        borderColor: mapPalette.pinStroke,
                      }}
                    />
                    <span className="text-xs font-medium">Standard</span>
                  </div>
                  {/* Selected Kumkum Pin */}
                  <div className="flex flex-col items-center gap-2 rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--bk-paper-sunk)] p-3">
                    <span
                      className="h-5 w-5 rounded-full border-2"
                      style={{
                        backgroundColor: mapPalette.selected,
                        borderColor: mapPalette.pin,
                      }}
                    />
                    <span className="text-xs font-medium">Selected</span>
                  </div>
                  {/* Approximate Pin */}
                  <div className="flex flex-col items-center gap-2 rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--bk-paper-sunk)] p-3">
                    <span
                      className="h-5 w-5 rounded-full border-2 border-dashed"
                      style={{
                        backgroundColor: mapPalette.pinApproximate,
                        borderColor: mapPalette.pinApproximateStroke,
                      }}
                    />
                    <span className="text-xs font-medium">Approx</span>
                  </div>
                  {/* Cluster Badge */}
                  <div className="flex flex-col items-center gap-2 rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--bk-paper-sunk)] p-3">
                    <span
                      className="font-tabular inline-flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold"
                      style={{
                        backgroundColor: mapPalette.cluster,
                        color: mapPalette.clusterText,
                      }}
                    >
                      24
                    </span>
                    <span className="text-xs font-medium">Cluster</span>
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <h3 className="text-sm font-semibold uppercase tracking-wider text-[var(--color-text-secondary)]">
                  Prominence &amp; District Choropleth
                </h3>
                <div className="flex flex-wrap items-center gap-5">
                  {(["flagship", "standard", "other"] as const).map((level) => (
                    <div key={level} className="flex items-center gap-2">
                      <span
                        className="h-3.5 w-3.5 rounded-full"
                        style={{ backgroundColor: mapPalette.prominence[level] }}
                        aria-hidden="true"
                      />
                      <span className="text-xs font-medium capitalize">{level}</span>
                    </div>
                  ))}
                </div>
                <div className="space-y-1.5">
                  <div className="grid grid-cols-5 gap-1.5">
                    {mapPalette.choropleth.map((hex, index) => (
                      <div key={hex} className="space-y-1">
                        <div
                          className="h-7 rounded-[var(--radius-xs)] border border-[var(--color-border)]"
                          style={{ backgroundColor: hex }}
                          aria-hidden="true"
                        />
                        <p className="font-tabular text-center font-mono text-[10px] text-[var(--color-text-secondary)]">
                          S{index + 1}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* 04 · Radix UI Controls */}
          <section id="controls" className="space-y-5">
            <div
              className="flex flex-wrap items-baseline justify-between gap-2 border-b pb-3"
              style={{ borderColor: isInkSurface ? "var(--bk-ink-muted)" : "var(--color-border)" }}
            >
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--bk-brass)]">
                  04 · Interactive Primitives
                </p>
                <h2 className="mt-1 font-[family-name:var(--font-display)] text-3xl">
                  Radix UI Controls
                </h2>
              </div>
              <span className="text-xs opacity-75">
                Tabs · Switch · Checkbox · Tooltip · Dialog
              </span>
            </div>

            <div className="grid grid-cols-1 gap-6 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] p-6 text-[var(--color-text-primary)] lg:grid-cols-12">
              {/* Radix Tabs */}
              <div className="lg:col-span-6 space-y-3">
                <Tabs.Root value={activeTab} onValueChange={setActiveTab}>
                  <Tabs.List
                    aria-label="Temple dossier tabs"
                    className="inline-flex border-b border-[var(--color-border)] w-full gap-4"
                  >
                    {[
                      { value: "overview", label: "Overview" },
                      { value: "history", label: "Epigraphy" },
                      { value: "visit", label: "Visit Info" },
                    ].map((tab) => (
                      <Tabs.Trigger
                        key={tab.value}
                        value={tab.value}
                        className={`pb-2 text-sm font-medium border-b-2 transition-colors ${
                          activeTab === tab.value
                            ? "border-[var(--bk-kumkum)] text-[var(--bk-kumkum)]"
                            : "border-transparent text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
                        }`}
                      >
                        {tab.label}
                      </Tabs.Trigger>
                    ))}
                  </Tabs.List>
                  <Tabs.Content value="overview" className="pt-3 text-sm text-[var(--color-text-secondary)]">
                    Published overview with claim-level evidence badges and regional script parity.
                  </Tabs.Content>
                  <Tabs.Content value="history" className="pt-3 text-sm text-[var(--color-text-secondary)]">
                    Kakatiya and Vijayanagara epigraphical citations separated from oral tradition.
                  </Tabs.Content>
                  <Tabs.Content value="visit" className="pt-3 text-sm text-[var(--color-text-secondary)]">
                    Practical darshan hours, seasonal festivals, and nearest railhead notes.
                  </Tabs.Content>
                </Tabs.Root>
              </div>

              {/* Radix Switch, Checkbox, Tooltip & Dialog */}
              <div className="lg:col-span-6 flex flex-col justify-between gap-5">
                <div className="flex flex-wrap items-center gap-6">
                  {/* Switch */}
                  <div className="flex items-center gap-2.5">
                    <Switch.Root
                      id="lab-rivers-switch"
                      checked={showRivers}
                      onCheckedChange={setShowRivers}
                      className="relative h-6 w-11 rounded-full border border-[var(--color-border)] transition-colors data-[state=checked]:bg-[var(--bk-kumkum)] bg-[var(--color-surface-alt)]"
                    >
                      <Switch.Thumb className="block h-5 w-5 translate-x-0.5 rounded-full bg-[var(--bk-paper-raised)] shadow transition-transform data-[state=checked]:translate-x-5" />
                    </Switch.Root>
                    <label htmlFor="lab-rivers-switch" className="text-sm font-medium">
                      Sacred Rivers Layer
                    </label>
                  </div>

                  {/* Checkbox */}
                  <div className="flex items-center gap-2.5">
                    <Checkbox.Root
                      id="lab-verified-checkbox"
                      checked={verifiedOnly}
                      onCheckedChange={(v) => setVerifiedOnly(v === true)}
                      className="flex h-5 w-5 items-center justify-center rounded-[var(--radius-xs)] border border-[var(--bk-ink)] bg-[var(--bk-paper-raised)] data-[state=checked]:bg-[var(--bk-ink)] data-[state=checked]:text-[var(--bk-paper-raised)]"
                    >
                      <Checkbox.Indicator>
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      </Checkbox.Indicator>
                    </Checkbox.Root>
                    <label htmlFor="lab-verified-checkbox" className="text-sm font-medium">
                      Governed Claims Only
                    </label>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <Tooltip.Root>
                    <Tooltip.Trigger asChild>
                      <button
                        type="button"
                        className="inline-flex items-center gap-1.5 rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-surface-alt)] px-3 py-1.5 text-xs font-semibold"
                      >
                        <Info className="h-3.5 w-3.5 text-[var(--bk-brass)]" aria-hidden="true" />
                        Evidence Tier Info
                      </button>
                    </Tooltip.Trigger>
                    <Tooltip.Portal>
                      <Tooltip.Content
                        sideOffset={6}
                        className="z-50 rounded-[var(--radius-sm)] bg-[var(--bk-ink)] px-3 py-1.5 text-xs text-[var(--bk-paper)] shadow"
                      >
                        Distinguishes epigraphical records from oral tradition.
                      </Tooltip.Content>
                    </Tooltip.Portal>
                  </Tooltip.Root>

                  <Dialog.Root>
                    <Dialog.Trigger asChild>
                      <button
                        type="button"
                        className="rounded-[var(--radius-sm)] bg-[var(--bk-kumkum)] px-3.5 py-1.5 text-xs font-semibold text-[var(--bk-paper-raised)]"
                      >
                        Open Citation Dialog
                      </button>
                    </Dialog.Trigger>
                    <Dialog.Portal>
                      <Dialog.Overlay className="fixed inset-0 z-40 bg-[var(--bk-ink)]/50" />
                      <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-[90vw] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] p-6 text-[var(--color-text-primary)] shadow-lg">
                        <div className="flex items-start justify-between gap-4">
                          <Dialog.Title className="font-[family-name:var(--font-display)] text-xl">
                            Evidence Citation Preview
                          </Dialog.Title>
                          <Dialog.Close asChild>
                            <button
                              type="button"
                              aria-label="Close dialog"
                              className="rounded p-1 hover:bg-[var(--color-surface-alt)]"
                            >
                              <X className="h-4 w-4" aria-hidden="true" />
                            </button>
                          </Dialog.Close>
                        </div>
                        <Dialog.Description className="mt-2 text-sm text-[var(--color-text-secondary)]">
                          Radix Dialog primitive styled with Gazetteer surface, ink, and kumkum focus tokens.
                        </Dialog.Description>
                      </Dialog.Content>
                    </Dialog.Portal>
                  </Dialog.Root>
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* Playwright Visual Gate Footer */}
        <footer
          id="visual-gate"
          className="border-t"
          style={{
            borderColor: isInkSurface ? "var(--bk-ink-muted)" : "var(--color-border)",
            backgroundColor: isInkSurface ? "var(--bk-ink)" : "var(--color-surface-alt)",
          }}
        >
          <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-5 py-4 text-xs sm:flex-row sm:px-8">
            <div className="flex items-center gap-2 opacity-85">
              <CheckCircle2 className="h-4 w-4 text-[var(--bk-kumkum)]" aria-hidden="true" />
              <span>Playwright Visual Gate: 1440×900 Desktop &amp; 390×844 Mobile Baselines</span>
            </div>
            <span className="font-mono opacity-75">Dev-Gated · Excluded from Production &amp; Sitemap</span>
          </div>
        </footer>
      </div>
    </Tooltip.Provider>
  );
}
