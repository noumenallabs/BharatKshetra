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
import { buildPopulatedVisitRows } from "./visit-rows";
import styles from "./temple-view.module.css";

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
const EVIDENCE_LANES: ReadonlyArray<{
  key: string;
  labelKey: TranslationKey;
  glyph: GlyphName;
  iconClass: string;
  kinds: readonly string[];
}> = [
  {
    key: "inscription",
    labelKey: "temple_lane_inscription",
    glyph: "inscription",
    iconClass: styles.laneInscription,
    kinds: ["official_record", "inscription"],
  },
  {
    key: "scholarship",
    labelKey: "temple_lane_scholarship",
    glyph: "scholarship",
    iconClass: styles.laneScholarship,
    kinds: ["scholarly_interpretation"],
  },
  {
    key: "tradition",
    labelKey: "temple_lane_tradition",
    glyph: "tradition",
    iconClass: styles.laneTradition,
    kinds: ["oral_tradition"],
  },
];

const TIER_KEY: Record<TempleDetail["evidenceTier"], TranslationKey> = {
  governed: "temple_tier_governed",
  source_attributed: "temple_tier_source_attributed",
  community_attributed: "temple_tier_community_attributed",
};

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

export function CanonicalTempleView({
  temple,
  stateSlug: propStateSlug,
  stateName: propStateName,
}: {
  temple: TempleDetail;
  stateSlug?: string;
  stateName?: string;
}) {
  const { language, t, isTelugu } = useLanguage();
  const notVerified = (
    <span className={styles.missing}>{t("common.notYetVerified")}</span>
  );

  const stateSlug = propStateSlug || temple.stateSlug || "andhra-pradesh";
  const stateNameEn =
    propStateName ||
    temple.stateName ||
    stateSlug
      .split("-")
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(" ");
  const stateName = translateStateName(stateSlug, stateNameEn, language);

  const heading = resolveBilingualHeading(temple.name, temple.nameTe, language);
  const districtName =
    isTelugu && clean(temple.districtNameTe)
      ? clean(temple.districtNameTe)!
      : temple.districtName;
  const deityName =
    isTelugu && clean(temple.deityTe) ? clean(temple.deityTe)! : temple.deity;
  const settingLabel = clean(temple.setting)
    ? translateSetting(temple.setting, language)
    : null;
  const locality = isTelugu
    ? (clean(temple.localityTe) ?? clean(temple.locality))
    : clean(temple.locality);
  const overviewText = isTelugu
    ? (clean(temple.overviewTe) ?? clean(temple.overview))
    : clean(temple.overview);

  const hasCoords =
    typeof temple.lat === "number" && typeof temple.lng === "number";
  const lat = temple.lat as number;
  const lng = temple.lng as number;
  const visit = temple.visit ?? {};
  const isCommunity = temple.evidenceTier === "community_attributed";
  const history = temple.history ?? [];
  const specialities = temple.specialities ?? [];
  const features = temple.features ?? [];

  const lanes = EVIDENCE_LANES.map((lane) => ({
    ...lane,
    label: t(lane.labelKey),
    claims: history.filter((h) => lane.kinds.includes(h.kind)),
  })).filter((lane) => lane.claims.length > 0);
  const laneStarts = lanes.map((_, i) =>
    lanes.slice(0, i).reduce((sum, l) => sum + l.claims.length, 0),
  );

  const populatedVisitRows = buildPopulatedVisitRows(visit);
  const populatedVisitMap = new Map(
    populatedVisitRows.map((row) => [row.label, row.value]),
  );
  const coreVisitLabels: ReadonlyArray<{
    label: string;
    labelKey: TranslationKey;
  }> = [
    { label: "Morning hours", labelKey: "temple_visit_morning" },
    { label: "Evening hours", labelKey: "temple_visit_evening" },
    { label: "Getting there", labelKey: "temple_visit_getting_there" },
  ];
  const coreLabelSet = new Set(coreVisitLabels.map((row) => row.label));
  const extraVisitRows = populatedVisitRows.filter(
    (row) => !coreLabelSet.has(row.label),
  );

  return (
    <div className={styles.tp}>
      <div className={styles.wrap}>
        <nav aria-label={t("common.breadcrumb")} className={styles.crumbs}>
          <Link href="/">{t("nav.atlas")}</Link>
          <span aria-hidden="true">/</span>
          <Link href={`/${stateSlug}`}>{stateName}</Link>
          <span aria-hidden="true">/</span>
          <Link href={`/${stateSlug}/districts/${temple.districtSlug}`}>
            {districtName} {t("temple.districtSuffix")}
          </Link>
        </nav>

        <header className={styles.hero}>
          <div className={styles.heroMain}>
            <p className={styles.kicker}>
              <Glyph name="temple" size={16} />
              <span>
                {deityName} · {districtName}, {stateName}
              </span>
            </p>
            <h1 className={styles.h1} lang={heading.primaryLang}>
              {heading.primary}
            </h1>
            {heading.secondary && (
              <p
                className={styles.native}
                lang={heading.secondaryLang ?? undefined}
              >
                {heading.secondary}
              </p>
            )}
            <p className={styles.meta}>
              {hasCoords && (
                <span className={styles.num}>
                  {formatCoordinates(lat, lng)}
                </span>
              )}
              {locality && <span>{locality}</span>}
              <span>{temple.sourceStatus}</span>
            </p>
          </div>

          <div className={styles.actions}>
            {hasCoords && (
              <a
                className={styles.directions}
                href={`https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Glyph name="route" size={18} />
                <span>{t("common.directions")}</span>
              </a>
            )}
            <TempleActions templeId={temple.id} templeSlug={temple.slug} />
          </div>
        </header>

        <div className={styles.grid}>
          <div className={styles.main}>
            <section className={styles.sec} aria-labelledby="tp-glance">
              <h2 id="tp-glance" className={styles.h2}>
                {t("temple.atAGlance")}
              </h2>
              <dl className={styles.dl}>
                <div>
                  <dt>{t("temple.deity")}</dt>
                  <dd>{clean(deityName) ?? notVerified}</dd>
                </div>
                <div>
                  <dt>{t("temple.district")}</dt>
                  <dd>{districtName}</dd>
                </div>
                <div>
                  <dt>{t("temple.setting")}</dt>
                  <dd>{settingLabel ?? notVerified}</dd>
                </div>
                <div>
                  <dt>{t("temple.locality")}</dt>
                  <dd>{locality ?? notVerified}</dd>
                </div>
                <div>
                  <dt>{t("temple.evidenceTier")}</dt>
                  <dd>
                    {TIER_KEY[temple.evidenceTier]
                      ? t(TIER_KEY[temple.evidenceTier])
                      : notVerified}
                  </dd>
                </div>
              </dl>
            </section>

            <section className={styles.sec} aria-labelledby="tp-overview">
              <h2 id="tp-overview" className={styles.h2}>
                {t("temple.overview")}
              </h2>
              {isCommunity ? (
                <p className={styles.note}>{t("temple.communityNote")}</p>
              ) : overviewText ? (
                <p className={styles.overview}>{overviewText}</p>
              ) : (
                <p className={styles.note}>{t("temple.overviewMissing")}</p>
              )}
            </section>

            <section className={styles.sec} aria-labelledby="tp-evidence">
              <h2 id="tp-evidence" className={styles.h2}>
                {t("temple.evidence")}
              </h2>
              <p className={styles.lede}>{t("temple.evidenceLede")}</p>
              {history.length > 0 ? (
                <>
                  <div className={styles.ribbon}>
                    <EvidenceRibbon
                      history={history}
                      caption
                      locale={language}
                    />
                  </div>
                  {lanes.map((lane, laneIndex) => {
                    const start = laneStarts[laneIndex];
                    return (
                      <div key={lane.key} className={styles.lane}>
                        <h3 className={`${styles.h3} ${styles.laneHead}`}>
                          <span
                            className={`${styles.laneIcon} ${lane.iconClass}`}
                          >
                            <Glyph name={lane.glyph} size={18} />
                          </span>
                          <span>{lane.label}</span>
                        </h3>
                        <ol className={styles.claims} start={start + 1}>
                          {lane.claims.map((claim, i) => (
                            <li key={`${claim.kind}-${claim.label}-${i}`}>
                              <p className={styles.claimLabel}>{claim.label}</p>
                              {clean(claim.periodLabel) && (
                                <p className={styles.claimPeriod}>
                                  {claim.periodLabel}
                                </p>
                              )}
                              <p className={styles.claimText}>{claim.text}</p>
                              <p className={styles.claimConf}>
                                {capitalise(claim.confidence)}{" "}
                                {t("temple.confidenceSuffix")}
                              </p>
                            </li>
                          ))}
                        </ol>
                      </div>
                    );
                  })}
                </>
              ) : (
                <p className={styles.note}>{t("temple.noDatedEvidence")}</p>
              )}
            </section>

            {(specialities.length > 0 || features.length > 0) && (
              <section className={styles.sec} aria-labelledby="tp-distinctions">
                <h2 id="tp-distinctions" className={styles.h2}>
                  {t("temple.specialitiesAndFeatures")}
                </h2>
                <div className={styles.subgrid}>
                  <div>
                    <h3 className={`${styles.h3} ${styles.h3Spaced}`}>
                      {t("temple.specialities")}
                    </h3>
                    {specialities.length > 0 ? (
                      <ul className={styles.list}>
                        {specialities.map((item, i) => (
                          <li key={`spec-${i}`}>{item}</li>
                        ))}
                      </ul>
                    ) : (
                      <p className={`${styles.missing} ${styles.missingBlock}`}>
                        {t("common.notYetVerified")}
                      </p>
                    )}
                  </div>
                  <div>
                    <h3 className={`${styles.h3} ${styles.h3Spaced}`}>
                      {t("temple.features")}
                    </h3>
                    {features.length > 0 ? (
                      <ul className={styles.list}>
                        {features.map((item, i) => (
                          <li key={`feat-${i}`}>{item}</li>
                        ))}
                      </ul>
                    ) : (
                      <p className={`${styles.missing} ${styles.missingBlock}`}>
                        {t("common.notYetVerified")}
                      </p>
                    )}
                  </div>
                </div>
              </section>
            )}

            <section className={styles.sec} aria-labelledby="tp-visit">
              <h2 id="tp-visit" className={styles.h2}>
                {t("temple.visit")}
              </h2>
              {populatedVisitRows.length === 0 && (
                <p className={styles.unverified} role="status">
                  Visit hours and practical details are not yet verified.
                  Confirm timings locally before travelling.
                </p>
              )}
              <dl className={styles.dl}>
                {coreVisitLabels.map(({ label, labelKey }) => {
                  const value = populatedVisitMap.get(label);
                  return (
                    <div key={label}>
                      <dt>{t(labelKey)}</dt>
                      {value ? (
                        <dd>{value}</dd>
                      ) : (
                        <dd className={styles.missing}>
                          {t("common.notYetVerified")}
                        </dd>
                      )}
                    </div>
                  );
                })}
                {extraVisitRows.map((row) => (
                  <div key={row.label}>
                    <dt>{row.label}</dt>
                    <dd>{row.value}</dd>
                  </div>
                ))}
              </dl>
            </section>

            <section className={styles.sec} aria-labelledby="tp-sources">
              <h2 id="tp-sources" className={styles.h2}>
                {t("temple.sources")}
              </h2>
              <p className={`${styles.overview} ${styles.overviewCompact}`}>
                {t("temple.sourceStatus")}: {temple.sourceStatus}.
              </p>
              <div className={styles.linkRow}>
                <Link
                  className={styles.link}
                  href={`/corrections?templeId=${temple.id}&temple=${temple.slug}`}
                >
                  {t("temple.suggestCorrection")}
                </Link>
              </div>
            </section>
          </div>

          <aside className={styles.aside} aria-label={t("temple.location")}>
            <div className={`${styles.card} ${styles.asideMap}`}>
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
                  title={`${t("temple.locationOf")} ${heading.primary}`}
                />
              ) : (
                <p className={styles.caption}>
                  {t("temple.coordsNotSurveyed")}
                </p>
              )}
            </div>
            {hasCoords && (
              <p className={styles.caption}>{formatCoordinates(lat, lng)}</p>
            )}
            <Link
              className={styles.link}
              href={`/${stateSlug}/districts/${temple.districtSlug}`}
            >
              {t("temple.moreTemplesIn")} {districtName}
            </Link>
          </aside>
        </div>
      </div>
    </div>
  );
}
