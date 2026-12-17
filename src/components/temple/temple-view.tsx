"use client";

import Link from "next/link";
import { Glyph, type GlyphName } from "@/components/glyphs/glyph";
import { IndiaSurveyMap } from "@/components/atlas/india-survey-map";
import { EvidenceRibbon } from "@/components/evidence/evidence-ribbon";
import { useLanguage } from "@/context/LanguageContext";
import {
  resolveBilingualHeading,
  translateSetting,
  translateStateName,
  type TranslationKey,
} from "@/lib/i18n/dictionary";
import { TempleActions } from "./temple-actions";

export interface TempleDetail {
  id: string;
  slug: string;
  stateSlug?: string;
  stateName?: string;
  name: string;
  nameTe: string | null;
  locality: string;
  localityTe?: string | null;
  districtName: string;
  districtSlug: string;
  districtNameTe: string | null;
  deity: string;
  deityTe?: string;
  setting: string;
  settingIcon: string;
  lat: number | null;
  lng: number | null;
  overview: string;
  overviewTe?: string | null;
  specialities: string[];
  features: string[];
  history: Array<{
    kind: string;
    label: string;
    text: string;
    periodLabel?: string | null;
    confidence: string;
  }>;
  visit: {
    morning?: string;
    evening?: string;
    bestWindow?: string;
    etiquette?: string;
    accessibility?: string;
    transport?: string;
  };
  sourceStatus: string;
  evidenceTier: "source_attributed" | "community_attributed" | "governed";
}

/** Evidence lanes, kept distinct. Claim kinds map to exactly one lane; nothing is blended. */
const EVIDENCE_LANES = [
  {
    key: "inscription",
    labelKey: "temple_lane_inscription" as TranslationKey,
    glyph: "inscription" as GlyphName,
    color: "var(--color-ev-inscription)",
    kinds: ["official_record", "inscription"],
  },
  {
    key: "scholarship",
    labelKey: "temple_lane_scholarship" as TranslationKey,
    glyph: "scholarship" as GlyphName,
    color: "var(--color-ev-scholarship)",
    kinds: ["scholarly_interpretation"],
  },
  {
    key: "tradition",
    labelKey: "temple_lane_tradition" as TranslationKey,
    glyph: "tradition" as GlyphName,
    color: "var(--color-ev-tradition)",
    kinds: ["oral_tradition"],
  },
] as const;

const TIER_KEYS: Record<TempleDetail["evidenceTier"], TranslationKey> = {
  governed: "temple_tier_governed",
  source_attributed: "temple_tier_source_attributed",
  community_attributed: "temple_tier_community_attributed",
};

function confidenceKey(confidence: string): TranslationKey | null {
  const c = confidence.toLowerCase();
  if (c === "high") return "temple_confidence_high";
  if (c === "medium") return "temple_confidence_medium";
  if (c === "low") return "temple_confidence_low";
  return null;
}

function clean(value: string | null | undefined): string | null {
  return value && value.trim() ? value.trim() : null;
}

function capitalise(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function formatCoordinates(lat: number, lng: number): string {
  const ns = lat >= 0 ? "N" : "S";
  const ew = lng >= 0 ? "E" : "W";
  return `${Math.abs(lat).toFixed(4)}° ${ns}, ${Math.abs(lng).toFixed(4)}° ${ew}`;
}

const CSS = `
.tp { background: var(--color-bk-paper); color: var(--color-bk-ink); font-family: var(--font-sans); min-height: 100vh; }
.tp-wrap { max-width: 1120px; margin: 0 auto; padding: 24px 20px 72px; }
.tp a { color: inherit; }
.tp a:focus-visible, .tp button:focus-visible { outline: 2px solid var(--color-bk-ink); outline-offset: 2px; }
.tp-crumbs { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; font-size: 13px; color: var(--color-bk-ink-3); margin: 0 0 32px; }
.tp-crumbs a { text-decoration: underline; text-decoration-color: var(--color-bk-rule-strong); text-underline-offset: 3px; }
.tp-hero { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 32px; align-items: start; padding-bottom: 40px; }
.tp-kicker { display: flex; align-items: center; gap: 8px; font-size: 13px; color: var(--color-bk-ink-3); margin: 0 0 14px; }
.tp-h1 { font-family: var(--font-display); font-weight: 600; font-size: clamp(34px, 5vw, 52px); line-height: 1.05; margin: 0; color: var(--color-bk-ink); }
.tp-native { font-family: var(--font-native); font-size: clamp(20px, 3vw, 31px); line-height: 1.3; color: var(--color-bk-ink-2); margin: 12px 0 0; }
.tp-meta { display: flex; flex-wrap: wrap; gap: 6px 14px; font-size: 14px; color: var(--color-bk-ink-3); margin: 18px 0 0; }
.tp-meta .tp-num { font-variant-numeric: tabular-nums; }
.tp-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; margin-top: 24px; }
.tp-directions { display: inline-flex; align-items: center; gap: 10px; height: 44px; padding: 0 18px; border-radius: 3px; background: var(--color-bk-verm); color: var(--color-bk-sheet); font-size: 15px; font-weight: 600; text-decoration: none; }
.tp-directions:hover { filter: brightness(0.94); }
.tp-grid { display: grid; grid-template-columns: minmax(0, 1fr) 340px; gap: 56px; align-items: start; border-top: 1px solid var(--color-bk-rule); padding-top: 48px; }
.tp-main { min-width: 0; }
.tp-aside { position: sticky; top: 24px; display: flex; flex-direction: column; gap: 14px; }
.tp-sec + .tp-sec { margin-top: 48px; padding-top: 48px; border-top: 1px solid var(--color-bk-rule); }
.tp-h2 { font-family: var(--font-display); font-weight: 600; font-size: 28px; line-height: 1.15; margin: 0 0 10px; color: var(--color-bk-ink); }
.tp-lede { font-size: 15px; line-height: 1.55; color: var(--color-bk-ink-3); margin: 0 0 22px; max-width: 66ch; }
.tp-h3 { font-size: 13px; font-weight: 600; color: var(--color-bk-ink-3); margin: 0; display: flex; align-items: center; gap: 8px; }
.tp-dl { display: grid; grid-template-columns: minmax(0, 1fr); gap: 0 32px; margin: 0; }
.tp-dl > div { border-top: 1px solid var(--color-bk-rule); padding: 14px 0 16px; }
.tp-dl dt { font-size: 13px; color: var(--color-bk-ink-3); margin: 0 0 4px; }
.tp-dl dd { font-size: 16px; line-height: 1.5; color: var(--color-bk-ink); margin: 0; }
.tp-missing { color: var(--color-bk-ink-3); font-style: italic; }
.tp-overview { font-size: 18px; line-height: 1.6; color: var(--color-bk-ink-2); max-width: 66ch; margin: 0 0 16px; }
.tp-note { font-size: 16px; line-height: 1.6; color: var(--color-bk-ink-2); max-width: 66ch; margin: 0; border-left: 3px solid var(--color-bk-rule-strong); padding-left: 16px; }
.tp-lane { margin-top: 28px; }
.tp-lane-head { margin-bottom: 4px; }
.tp-claims { list-style: none; margin: 0; padding: 0; }
.tp-claims li { border-top: 1px solid var(--color-bk-rule); padding: 16px 0; }
.tp-claim-label { font-size: 16px; font-weight: 600; color: var(--color-bk-ink); margin: 0 0 2px; }
.tp-claim-period { font-size: 13px; color: var(--color-bk-ink-3); margin: 0 0 6px; }
.tp-claim-text { font-size: 16px; line-height: 1.6; color: var(--color-bk-ink-2); margin: 0 0 6px; max-width: 66ch; }
.tp-claim-conf { font-size: 13px; color: var(--color-bk-ink-3); margin: 0; }
.tp-list { list-style: none; margin: 0; padding: 0; }
.tp-list li { border-top: 1px solid var(--color-bk-rule); padding: 12px 0; font-size: 16px; line-height: 1.5; color: var(--color-bk-ink); }
.tp-list li:last-child { border-bottom: 1px solid var(--color-bk-rule); }
.tp-subgrid { display: grid; grid-template-columns: minmax(0, 1fr); gap: 32px; }
.tp-card { background: var(--color-bk-sheet); border: 1px solid var(--color-bk-rule); border-radius: 3px; padding: 12px; }
.tp-card svg { display: block; width: 100%; height: auto; }
.tp-caption { font-size: 13px; line-height: 1.5; color: var(--color-bk-ink-3); margin: 0; font-variant-numeric: tabular-nums; }
.tp-link { color: var(--color-bk-verm); font-weight: 600; font-size: 15px; }
.tp-link-row { display: flex; flex-wrap: wrap; gap: 6px 18px; font-size: 15px; margin: 18px 0 0; }
/* keep axis labels legible on phones: scroll rather than shrink */
.tp-ribbon { overflow-x: auto; -webkit-overflow-scrolling: touch; }
.tp-ribbon > * { min-width: 520px; }
@media (min-width: 600px) {
  .tp-dl { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); }
  .tp-subgrid { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); }
}
@media (max-width: 899px) {
  .tp-hero { grid-template-columns: minmax(0, 1fr); gap: 0; }
  .tp-grid { grid-template-columns: minmax(0, 1fr); gap: 40px; }
  .tp-aside { position: static; }
  .tp-aside-map { max-width: 520px; }
}
@media (max-width: 599px) {
  .tp-wrap { padding: 20px 20px 56px; }
  .tp-h2 { font-size: 24px; }
  .tp-sec + .tp-sec { margin-top: 40px; padding-top: 40px; }
}
`;

export function CanonicalTempleView({
  temple,
  stateSlug: propStateSlug,
  stateName: propStateName,
}: {
  temple: TempleDetail;
  stateSlug?: string;
  stateName?: string;
}) {
  const { language, t } = useLanguage();
  const te = language === "te";

  const stateSlug = propStateSlug || temple.stateSlug || "andhra-pradesh";
  const rawStateName =
    propStateName ||
    temple.stateName ||
    stateSlug
      .split("-")
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(" ");
  const stateName = translateStateName(stateSlug, rawStateName, language);

  const heading = resolveBilingualHeading(temple.name, temple.nameTe, language);
  const displayDistrict =
    (te && clean(temple.districtNameTe)) || temple.districtName;
  const displayDeity = (te && clean(temple.deityTe)) || clean(temple.deity);
  const displayLocality =
    (te && clean(temple.localityTe)) || clean(temple.locality);
  const displaySetting = translateSetting(clean(temple.setting), language);
  const overviewTe = clean(temple.overviewTe);
  const overviewEn = clean(temple.overview);
  const isOverviewEnglishOnly = te && !overviewTe && Boolean(overviewEn);

  const hasCoords =
    typeof temple.lat === "number" && typeof temple.lng === "number";
  const lat = temple.lat as number;
  const lng = temple.lng as number;
  const visit = temple.visit ?? {};
  const isCommunity = temple.evidenceTier === "community_attributed";
  const history = temple.history ?? [];
  const specialities = temple.specialities ?? [];
  const features = temple.features ?? [];

  const notVerified = (
    <span className="tp-missing">{t("temple_not_verified")}</span>
  );

  const displaySourceStatus = te
    ? temple.evidenceTier === "community_attributed"
      ? t("temple_source_status_community")
      : temple.evidenceTier === "source_attributed"
        ? `${t("temple_source_status_source_attributed")} (${history.length})`
        : history.length > 0
          ? `${t("temple_source_status_documented")} (${history.length})`
          : t("temple_source_status_in_progress")
    : temple.sourceStatus;

  const lanes = EVIDENCE_LANES.map((lane) => ({
    ...lane,
    label: t(lane.labelKey),
    claims: history.filter((h) =>
      (lane.kinds as readonly string[]).includes(h.kind),
    ),
  })).filter((lane) => lane.claims.length > 0);
  const laneStarts = lanes.map((_, i) =>
    lanes.slice(0, i).reduce((sum, l) => sum + l.claims.length, 0),
  );

  const visitRows: Array<{ label: string; value: string | undefined }> = [
    { label: t("temple_visit_morning"), value: visit.morning },
    { label: t("temple_visit_evening"), value: visit.evening },
    { label: t("temple_visit_best_window"), value: visit.bestWindow },
    { label: t("temple_visit_etiquette"), value: visit.etiquette },
    { label: t("temple_visit_accessibility"), value: visit.accessibility },
    { label: t("temple_visit_getting_there"), value: visit.transport },
  ];
  const hasVisitNotes = visitRows.some((row) => Boolean(clean(row.value)));

  return (
    <div className="tp">
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <div className="tp-wrap">
        <nav aria-label={t("temple_breadcrumb_aria")} className="tp-crumbs">
          <Link href="/">{t("nav_atlas")}</Link>
          <span aria-hidden="true">/</span>
          <Link href={`/${stateSlug}`}>{stateName}</Link>
          <span aria-hidden="true">/</span>
          <Link href={`/${stateSlug}/districts/${temple.districtSlug}`}>
            {displayDistrict} {t("temple_district_suffix")}
          </Link>
        </nav>

        <header className="tp-hero">
          <div style={{ minWidth: 0 }}>
            <p className="tp-kicker">
              <Glyph name="temple" size={16} />
              <span>
                {displayDeity ?? temple.deity} · {displayDistrict}, {stateName}
              </span>
            </p>
            <h1
              className="tp-h1"
              lang={heading.primaryLang === "te" ? "te" : undefined}
            >
              {heading.primary}
            </h1>
            {heading.secondary && (
              <p
                className="tp-native"
                lang={heading.secondaryLang === "te" ? "te" : "en"}
              >
                {heading.secondary}
              </p>
            )}
            <p className="tp-meta">
              {hasCoords && (
                <span className="tp-num">{formatCoordinates(lat, lng)}</span>
              )}
              {displayLocality && <span>{displayLocality}</span>}
              <span>{displaySourceStatus}</span>
            </p>
          </div>

          <div className="tp-actions" style={{ justifyContent: "flex-end" }}>
            {hasCoords && (
              <a
                className="tp-directions"
                href={`https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Glyph name="route" size={18} />
                <span>{t("temple_directions")}</span>
              </a>
            )}
            <TempleActions templeId={temple.id} templeSlug={temple.slug} />
          </div>
        </header>

        <div className="tp-grid">
          <main className="tp-main">
            <section className="tp-sec" aria-labelledby="tp-glance">
              <h2 id="tp-glance" className="tp-h2" lang={te ? "te" : undefined}>
                {t("temple_at_a_glance")}
              </h2>
              <dl className="tp-dl">
                <div>
                  <dt>{t("temple_label_deity")}</dt>
                  <dd>{displayDeity ?? notVerified}</dd>
                </div>
                <div>
                  <dt>{t("temple_label_district")}</dt>
                  <dd>{displayDistrict}</dd>
                </div>
                <div>
                  <dt>{t("temple_label_setting")}</dt>
                  <dd>{displaySetting ?? notVerified}</dd>
                </div>
                <div>
                  <dt>{t("temple_label_locality")}</dt>
                  <dd>{displayLocality ?? notVerified}</dd>
                </div>
                <div>
                  <dt>{t("temple_label_evidence_tier")}</dt>
                  <dd>
                    {TIER_KEYS[temple.evidenceTier]
                      ? t(TIER_KEYS[temple.evidenceTier])
                      : notVerified}
                  </dd>
                </div>
              </dl>
            </section>

            <section className="tp-sec" aria-labelledby="tp-overview">
              <h2
                id="tp-overview"
                className="tp-h2"
                lang={te ? "te" : undefined}
              >
                {t("temple_overview_heading")}
              </h2>
              {isCommunity ? (
                <p className="tp-note" lang={te ? "te" : undefined}>
                  {t("temple_community_overview_note")}
                </p>
              ) : te && overviewTe ? (
                <p className="tp-overview" lang="te">
                  {overviewTe}
                </p>
              ) : overviewEn ? (
                <>
                  {isOverviewEnglishOnly && (
                    <p
                      className="tp-note"
                      lang="te"
                      style={{ marginBottom: 16, fontSize: 14 }}
                    >
                      {t("temple_overview_english_only_note")}
                    </p>
                  )}
                  <p className="tp-overview" lang="en">
                    {overviewEn}
                  </p>
                </>
              ) : (
                <p className="tp-note" lang={te ? "te" : undefined}>
                  {t("temple_overview_not_written")}
                </p>
              )}
            </section>

            <section className="tp-sec" aria-labelledby="tp-evidence">
              <h2
                id="tp-evidence"
                className="tp-h2"
                lang={te ? "te" : undefined}
              >
                {t("temple_evidence_heading")}
              </h2>
              <p className="tp-lede">{t("temple_evidence_lede")}</p>
              {te && history.length > 0 && (
                <p
                  className="tp-note"
                  lang="te"
                  style={{ marginBottom: 20, fontSize: 14 }}
                >
                  {t("temple_evidence_english_only_note")}
                </p>
              )}
              {history.length > 0 ? (
                <>
                  <div className="tp-ribbon">
                    <EvidenceRibbon
                      history={history}
                      caption
                      locale={language}
                    />
                  </div>
                  {lanes.map((lane, laneIndex) => {
                    const start = laneStarts[laneIndex];
                    return (
                      <div key={lane.key} className="tp-lane">
                        <h3 className="tp-h3 tp-lane-head">
                          <span
                            style={{
                              color: lane.color,
                              display: "inline-flex",
                            }}
                          >
                            <Glyph name={lane.glyph} size={18} />
                          </span>
                          <span>{lane.label}</span>
                        </h3>
                        <ol className="tp-claims" start={start + 1}>
                          {lane.claims.map((claim, i) => {
                            const confKey = confidenceKey(claim.confidence);
                            return (
                              <li key={`${claim.kind}-${claim.label}-${i}`}>
                                <p className="tp-claim-label">{claim.label}</p>
                                {clean(claim.periodLabel) && (
                                  <p className="tp-claim-period">
                                    {claim.periodLabel}
                                  </p>
                                )}
                                <p className="tp-claim-text" lang="en">
                                  {claim.text}
                                </p>
                                <p className="tp-claim-conf">
                                  {confKey
                                    ? t(confKey)
                                    : `${capitalise(claim.confidence)} confidence`}
                                </p>
                              </li>
                            );
                          })}
                        </ol>
                      </div>
                    );
                  })}
                </>
              ) : (
                <p className="tp-note">{t("temple_evidence_none")}</p>
              )}
            </section>

            {(specialities.length > 0 || features.length > 0) && (
              <section className="tp-sec" aria-labelledby="tp-distinctions">
                <h2
                  id="tp-distinctions"
                  className="tp-h2"
                  lang={te ? "te" : undefined}
                >
                  {t("temple_distinctions_heading")}
                </h2>
                <div className="tp-subgrid">
                  <div>
                    <h3 className="tp-h3" style={{ marginBottom: 6 }}>
                      {t("temple_specialities_heading")}
                    </h3>
                    {specialities.length > 0 ? (
                      <ul className="tp-list">
                        {specialities.map((item, i) => (
                          <li key={`spec-${i}`}>{item}</li>
                        ))}
                      </ul>
                    ) : (
                      <p className="tp-missing" style={{ margin: 0 }}>
                        {t("temple_not_verified")}
                      </p>
                    )}
                  </div>
                  <div>
                    <h3 className="tp-h3" style={{ marginBottom: 6 }}>
                      {t("temple_features_heading")}
                    </h3>
                    {features.length > 0 ? (
                      <ul className="tp-list">
                        {features.map((item, i) => (
                          <li key={`feat-${i}`}>{item}</li>
                        ))}
                      </ul>
                    ) : (
                      <p className="tp-missing" style={{ margin: 0 }}>
                        {t("temple_not_verified")}
                      </p>
                    )}
                  </div>
                </div>
              </section>
            )}

            <section className="tp-sec" aria-labelledby="tp-visit">
              <h2 id="tp-visit" className="tp-h2" lang={te ? "te" : undefined}>
                {t("temple_visit_heading")}
              </h2>
              {te && hasVisitNotes && (
                <p
                  className="tp-note"
                  lang="te"
                  style={{ marginBottom: 20, fontSize: 14 }}
                >
                  {t("temple_visit_english_only_note")}
                </p>
              )}
              <dl className="tp-dl">
                {visitRows.map((row) => (
                  <div key={row.label}>
                    <dt>{row.label}</dt>
                    <dd>{clean(row.value) ?? notVerified}</dd>
                  </div>
                ))}
              </dl>
            </section>

            <section className="tp-sec" aria-labelledby="tp-sources">
              <h2
                id="tp-sources"
                className="tp-h2"
                lang={te ? "te" : undefined}
              >
                {t("temple_sources_heading")}
              </h2>
              <p className="tp-overview" style={{ fontSize: 16 }}>
                {t("temple_source_status_prefix")} {displaySourceStatus}.
              </p>
              <div className="tp-link-row">
                <Link
                  className="tp-link"
                  href={`/corrections?templeId=${temple.id}&temple=${temple.slug}`}
                >
                  {t("temple_suggest_correction_short")}
                </Link>
              </div>
            </section>
          </main>

          <aside className="tp-aside" aria-label={t("temple_location_aria")}>
            <div className="tp-card tp-aside-map">
              {hasCoords ? (
                <IndiaSurveyMap
                  variant="locator"
                  pins={[
                    {
                      id: temple.id,
                      lat,
                      lng,
                      label: heading.primary,
                      selected: true,
                    },
                  ]}
                  title={`${t("temple_location_of")} ${heading.primary}`}
                />
              ) : (
                <p className="tp-caption">
                  {t("temple_coordinates_not_surveyed")}
                </p>
              )}
            </div>
            {hasCoords && (
              <p className="tp-caption">
                {te ? `${t("temple_coordinates_label")}: ` : ""}
                {formatCoordinates(lat, lng)}
              </p>
            )}
            <Link
              className="tp-link"
              href={`/${stateSlug}/districts/${temple.districtSlug}`}
            >
              {te
                ? `${displayDistrict} ${t("temple_more_in_district_prefix")}`
                : `${t("temple_more_in_district_prefix")} ${displayDistrict}`}
            </Link>
          </aside>
        </div>
      </div>
    </div>
  );
}
