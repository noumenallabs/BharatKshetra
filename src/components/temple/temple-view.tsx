import Link from "next/link";
import { Glyph } from "@/components/glyphs/glyph";
import { IndiaSurveyMap } from "@/components/atlas/india-survey-map";
import { EvidenceRibbon } from "@/components/evidence/evidence-ribbon";
import { EVIDENCE_LANES } from "@/lib/domain/public-display";
import {
  formatFacilityStatus,
  type TempleClaimSource,
  type TempleDetail,
  type TempleHistoryClaim,
} from "@/lib/domain/temple-detail";
import {
  resolveBilingualHeading,
  translate,
  translateSetting,
  translateStateName,
  type TranslationKey,
} from "@/lib/i18n/dictionary";
import type { Language } from "@/types";
import { TempleActions } from "./temple-actions";
import { TempleGallery } from "./temple-gallery";
import { buildPopulatedVisitRows } from "./visit-rows";
import styles from "./temple-view.module.css";

export type { TempleDetail };

const TELUGU_SCRIPT_RE = /[\u0C00-\u0C7F]/;

const TIER_KEY: Record<TempleDetail["evidenceTier"], TranslationKey> = {
  governed: "temple_tier_governed",
  source_attributed: "temple_tier_source_attributed",
  community_attributed: "temple_tier_community_attributed",
};

const TIER_DETAIL_KEY: Record<TempleDetail["evidenceTier"], TranslationKey> = {
  governed: "temple_tier_governed_detail",
  source_attributed: "temple_tier_source_attributed_detail",
  community_attributed: "temple_tier_community_attributed_detail",
};

const LANE_LABEL_KEY: Record<string, TranslationKey> = {
  inscription: "temple_lane_inscription",
  scholarship: "temple_lane_scholarship",
  tradition: "temple_lane_tradition",
};

const CONFIDENCE_KEY: Record<string, TranslationKey> = {
  high: "temple_confidence_high",
  medium: "temple_confidence_medium",
  low: "temple_confidence_low",
};

function clean(value: string | null | undefined): string | null {
  return value && value.trim() ? value.trim() : null;
}

function capitalise(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function safeHttpUrl(raw: string | null | undefined): string | null {
  const value = clean(raw);
  if (!value) return null;
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:"
      ? parsed.toString()
      : null;
  } catch {
    return null;
  }
}

function formatClaimHeading(
  label: string | null | undefined,
  periodLabel: string | null | undefined,
): string {
  const cleanLabel = clean(label);
  const cleanPeriod = clean(periodLabel);
  if (
    cleanLabel &&
    cleanPeriod &&
    cleanLabel.toLowerCase() !== cleanPeriod.toLowerCase()
  ) {
    return `${cleanLabel} · ${cleanPeriod}`;
  }
  return cleanLabel || cleanPeriod || "Historical record";
}

function collectBibliography(
  history: readonly TempleHistoryClaim[],
): TempleClaimSource[] {
  const seen = new Set<string>();
  const out: TempleClaimSource[] = [];
  for (const claim of history) {
    for (const src of claim.sources ?? []) {
      const title = clean(src.title);
      if (!title) continue;
      const author = clean(src.author);
      const url = safeHttpUrl(src.url);
      const key =
        src.id && src.id !== src.title
          ? `id:${src.id}`
          : `ref:${title.toLowerCase()}|${(author ?? "").toLowerCase()}|${(url ?? "").toLowerCase()}`;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push({
        id: src.id || key,
        title,
        author,
        qualityLevel: src.qualityLevel ?? null,
        url,
      });
    }
  }
  return out;
}

function formatCoordinates(lat: number, lng: number): string {
  const ns = lat >= 0 ? "N" : "S";
  const ew = lng >= 0 ? "E" : "W";
  return `${Math.abs(lat).toFixed(4)}° ${ns}, ${Math.abs(lng).toFixed(4)}° ${ew}`;
}

function resolveLocalizedSourceStatus(
  temple: TempleDetail,
  locale: Language,
): string | null {
  if (locale === "en") {
    return clean(temple.sourceStatus);
  }
  if (temple.evidenceTier === "community_attributed") {
    return translate("temple_source_status_community", locale);
  }
  if (temple.evidenceTier === "source_attributed") {
    return translate("temple_source_status_source_attributed", locale);
  }
  if ((temple.history?.length ?? 0) > 0) {
    return translate("temple_source_status_documented", locale);
  }
  return translate("temple_source_status_in_progress", locale);
}

export function CanonicalTempleView({
  temple,
  stateSlug: propStateSlug,
  stateName: propStateName,
  locale = "en",
}: {
  temple: TempleDetail;
  stateSlug?: string;
  stateName?: string;
  locale?: Language;
}) {
  const t = (key: TranslationKey) => translate(key, locale);
  const langAttr = locale === "te" ? "te" : undefined;
  const notVerifiedNode = (
    <span className={styles.missing} lang={langAttr}>
      {t("temple_not_verified")}
    </span>
  );

  const stateSlug = propStateSlug || temple.stateSlug || "andhra-pradesh";
  const fallbackStateName =
    propStateName ||
    temple.stateName ||
    stateSlug
      .split("-")
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(" ");
  const stateName = translateStateName(stateSlug, fallbackStateName, locale);
  const districtLabel =
    locale === "te"
      ? (clean(temple.districtNameTe) ?? temple.districtName)
      : temple.districtName;
  const deityLabel =
    locale === "te" ? (clean(temple.deityTe) ?? temple.deity) : temple.deity;
  const settingLabel = translateSetting(temple.setting, locale);
  const heading = resolveBilingualHeading(temple.name, temple.nameTe, locale);

  const hasCoords =
    typeof temple.lat === "number" && typeof temple.lng === "number";
  const lat = temple.lat as number;
  const lng = temple.lng as number;
  const locality =
    locale === "te"
      ? (clean(temple.localityTe) ?? clean(temple.locality))
      : clean(temple.locality);
  const visit = temple.visit ?? {};
  const isCommunity = temple.evidenceTier === "community_attributed";
  const history = temple.history ?? [];
  const bibliography = collectBibliography(history);
  const formattedSourceStatus = resolveLocalizedSourceStatus(temple, locale);
  const specialities = temple.specialities ?? [];
  const facilities = temple.facilities ?? [];
  const media = temple.media ?? [];
  const festivals = temple.festivals ?? [];
  const relatedRoutes = temple.relatedRoutes ?? [];
  const features =
    facilities.length > 0
      ? facilities.map(
          (f) => `${f.name} · ${formatFacilityStatus(f.status, locale)}`,
        )
      : (temple.features ?? []);

  const overviewText =
    locale === "te"
      ? (clean(temple.overviewTe) ?? clean(temple.overview))
      : clean(temple.overview);
  const overviewIsTelugu =
    locale === "te" &&
    Boolean(
      clean(temple.overviewTe) || TELUGU_SCRIPT_RE.test(overviewText ?? ""),
    );
  const showOverviewEnglishOnlyNote =
    locale === "te" &&
    !isCommunity &&
    Boolean(overviewText) &&
    !overviewIsTelugu;

  const lanes = EVIDENCE_LANES.map((lane) => ({
    ...lane,
    localizedLabel: LANE_LABEL_KEY[lane.key]
      ? t(LANE_LABEL_KEY[lane.key])
      : lane.label,
    claims: history.filter((h) =>
      (lane.kinds as readonly string[]).includes(h.kind),
    ),
  })).filter((lane) => lane.claims.length > 0);
  const laneStarts = lanes.map((_, i) =>
    lanes.slice(0, i).reduce((sum, l) => sum + l.claims.length, 0),
  );

  const isScheduleWarn =
    visit.scheduleStatus === "stale" || visit.scheduleStatus === "disputed";
  const populatedVisitRows = buildPopulatedVisitRows(visit);

  const visitTextValues = [
    clean(visit.notes),
    clean(visit.bestWindow),
    clean(visit.etiquette),
    clean(visit.accessibility),
    clean(visit.transport),
  ].filter((v): v is string => Boolean(v));
  const showVisitEnglishOnlyNote =
    locale === "te" && visitTextValues.some((v) => !TELUGU_SCRIPT_RE.test(v));

  const visitRows: Array<{
    key: string;
    label: string;
    value: string | undefined;
    tabular?: boolean;
    warn?: boolean;
    optional?: boolean;
  }> = [
    {
      key: "morning",
      label: t("temple_visit_morning"),
      value: visit.morning,
      tabular: true,
    },
    {
      key: "evening",
      label: t("temple_visit_evening"),
      value: visit.evening,
      tabular: true,
    },
    {
      key: "scheduleStatus",
      label: t("temple_visit_schedule_status"),
      value: visit.scheduleNotice,
      tabular: true,
      warn: isScheduleWarn,
      optional: true,
    },
    {
      key: "scheduleNotes",
      label: t("temple_visit_schedule_notes"),
      value: visit.notes,
      optional: true,
    },
    {
      key: "bestWindow",
      label: t("temple_visit_best_window"),
      value: visit.bestWindow,
    },
    {
      key: "etiquette",
      label: t("temple_visit_etiquette"),
      value: visit.etiquette,
    },
    {
      key: "accessibility",
      label: t("temple_visit_accessibility"),
      value: visit.accessibility,
    },
    {
      key: "gettingThere",
      label: t("temple_visit_getting_there"),
      value: visit.transport,
    },
  ].filter((row) => !row.optional || Boolean(clean(row.value)));

  const moreInDistrictText =
    locale === "te"
      ? `${districtLabel} ${t("temple_more_in_district_prefix")}`
      : `${t("temple_more_in_district_prefix")} ${districtLabel}`;

  return (
    <div className={styles.tp} lang={langAttr}>
      <div className={styles.wrap}>
        <nav aria-label={t("temple_breadcrumb_aria")} className={styles.crumbs}>
          <Link href="/">{t("nav_atlas")}</Link>
          <span aria-hidden="true">/</span>
          <Link href={`/${stateSlug}`}>{stateName}</Link>
          <span aria-hidden="true">/</span>
          <Link href={`/${stateSlug}/districts/${temple.districtSlug}`}>
            {districtLabel} {t("temple_district_suffix")}
          </Link>
        </nav>

        <header className={styles.hero}>
          <div className={styles.heroMain}>
            <p className={styles.kicker}>
              <Glyph name="temple" size={16} />
              <span>
                {deityLabel} · {districtLabel}, {stateName}
              </span>
            </p>
            <h1
              className={styles.h1}
              lang={heading.primaryLang === "te" ? "te" : undefined}
            >
              {heading.primary}
            </h1>
            {heading.secondary && (
              <p
                className={styles.native}
                lang={heading.secondaryLang === "te" ? "te" : undefined}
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
              {formattedSourceStatus && <span>{formattedSourceStatus}</span>}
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
                <span>{t("temple_directions")}</span>
              </a>
            )}
            <TempleActions templeId={temple.id} templeSlug={temple.slug} />
          </div>
        </header>

        {media.length > 0 && (
          <TempleGallery media={media} templeName={heading.primary} />
        )}

        <div className={styles.grid}>
          <div className={styles.main}>
            <section className={styles.sec} aria-labelledby="tp-glance">
              <h2 id="tp-glance" className={styles.h2}>
                {t("temple_at_a_glance")}
              </h2>
              <dl className={styles.dl}>
                <div>
                  <dt>{t("temple_label_deity")}</dt>
                  <dd>{clean(deityLabel) ?? notVerifiedNode}</dd>
                </div>
                <div>
                  <dt>{t("temple_label_district")}</dt>
                  <dd>{districtLabel}</dd>
                </div>
                <div>
                  <dt>{t("temple_label_setting")}</dt>
                  <dd>{settingLabel ?? notVerifiedNode}</dd>
                </div>
                <div>
                  <dt>{t("temple_label_locality")}</dt>
                  <dd>{locality ?? notVerifiedNode}</dd>
                </div>
                <div>
                  <dt>{t("temple_label_evidence_tier")}</dt>
                  <dd>
                    <span>
                      {TIER_KEY[temple.evidenceTier]
                        ? t(TIER_KEY[temple.evidenceTier])
                        : notVerifiedNode}
                    </span>
                    {TIER_DETAIL_KEY[temple.evidenceTier] && (
                      <span className={styles.tierSub}>
                        {t(TIER_DETAIL_KEY[temple.evidenceTier])}
                      </span>
                    )}
                  </dd>
                </div>
              </dl>
            </section>

            <section className={styles.sec} aria-labelledby="tp-overview">
              <h2 id="tp-overview" className={styles.h2}>
                {t("temple_overview_heading")}
              </h2>
              {isCommunity ? (
                <p className={styles.note}>
                  {t("temple_community_overview_note")}
                </p>
              ) : overviewText ? (
                <>
                  {showOverviewEnglishOnlyNote && (
                    <p className={styles.note}>
                      {t("temple_overview_english_only_note")}
                    </p>
                  )}
                  <p
                    className={styles.overview}
                    lang={overviewIsTelugu ? "te" : "en"}
                  >
                    {overviewText}
                  </p>
                </>
              ) : (
                <p className={styles.note}>
                  {t("temple_overview_not_written")}
                </p>
              )}
            </section>

            <section className={styles.sec} aria-labelledby="tp-evidence">
              <h2 id="tp-evidence" className={styles.h2}>
                {t("temple_evidence_heading")}
              </h2>
              <p className={styles.lede}>{t("temple_evidence_lede")}</p>
              {locale === "te" && history.length > 0 && (
                <p className={styles.note}>
                  {t("temple_evidence_english_only_note")}
                </p>
              )}
              {history.length > 0 ? (
                <>
                  <div className={styles.ribbon}>
                    <EvidenceRibbon history={history} caption locale={locale} />
                  </div>
                  {lanes.map((lane, laneIndex) => {
                    const start = laneStarts[laneIndex];
                    return (
                      <div key={lane.key} className={styles.lane}>
                        <h3 className={`${styles.h3} ${styles.laneHead}`}>
                          <span
                            className={styles.laneIcon}
                            style={{ color: lane.color }}
                          >
                            <Glyph name={lane.glyph} size={18} />
                          </span>
                          <span>{lane.localizedLabel}</span>
                        </h3>
                        <ol className={styles.claims} start={start + 1}>
                          {lane.claims.map((claim, i) => {
                            const headingText = formatClaimHeading(
                              claim.label,
                              claim.periodLabel,
                            );
                            const claimSources = (claim.sources ?? []).filter(
                              (s) => clean(s.title),
                            );
                            const disputeNote = clean(claim.disputeNote);
                            const claimNum = String(start + i + 1).padStart(
                              2,
                              "0",
                            );
                            const confidenceKey =
                              CONFIDENCE_KEY[
                                String(claim.confidence || "").toLowerCase()
                              ];
                            const confidenceLabel = confidenceKey
                              ? t(confidenceKey)
                              : `${capitalise(claim.confidence)} confidence`;
                            return (
                              <li key={`${claim.id ?? claim.kind}-${i}`}>
                                <div className={styles.claimHead}>
                                  <span
                                    className={styles.claimNum}
                                    aria-hidden="true"
                                  >
                                    {claimNum}
                                  </span>
                                  <h4 className={styles.claimHeading}>
                                    {headingText}
                                  </h4>
                                </div>
                                <p className={styles.claimText}>{claim.text}</p>
                                {claim.disputed && (
                                  <div
                                    className={styles.dispute}
                                    role="note"
                                    aria-label={t("temple_disputed_note")}
                                  >
                                    <p className={styles.disputeTitle}>
                                      {t("temple_disputed_note")}
                                    </p>
                                    <p className={styles.disputeText}>
                                      {disputeNote ??
                                        t("temple_disputed_default")}
                                    </p>
                                  </div>
                                )}
                                {claimSources.length > 0 && (
                                  <div className={styles.claimSources}>
                                    {claimSources.map((src, srcIdx) => {
                                      const href = safeHttpUrl(src.url);
                                      const author = clean(src.author);
                                      return (
                                        <p
                                          key={`${src.id}-${srcIdx}`}
                                          className={styles.claimSource}
                                        >
                                          <span>
                                            {t("temple_source_label")}{" "}
                                          </span>
                                          {href ? (
                                            <a
                                              href={href}
                                              target="_blank"
                                              rel="noopener noreferrer"
                                              className={styles.sourceLink}
                                            >
                                              {src.title}
                                            </a>
                                          ) : (
                                            <span>{src.title}</span>
                                          )}
                                          {author && <span> — {author}</span>}
                                        </p>
                                      );
                                    })}
                                  </div>
                                )}
                                <p className={styles.claimConf}>
                                  {confidenceLabel}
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
                <p className={styles.note}>{t("temple_evidence_none")}</p>
              )}
            </section>

            {(specialities.length > 0 || features.length > 0) && (
              <section className={styles.sec} aria-labelledby="tp-distinctions">
                <h2 id="tp-distinctions" className={styles.h2}>
                  {t("temple_distinctions_heading")}
                </h2>
                <div className={styles.subgrid}>
                  <div>
                    <h3 className={`${styles.h3} ${styles.h3Spaced}`}>
                      {t("temple_specialities_heading")}
                    </h3>
                    {specialities.length > 0 ? (
                      <ul className={styles.list}>
                        {specialities.map((item, i) => (
                          <li key={`spec-${i}`}>{item}</li>
                        ))}
                      </ul>
                    ) : (
                      <p className={`${styles.missing} ${styles.missingBlock}`}>
                        {t("temple_not_verified")}
                      </p>
                    )}
                  </div>
                  <div>
                    <h3 className={`${styles.h3} ${styles.h3Spaced}`}>
                      {t("temple_features_heading")}
                    </h3>
                    {features.length > 0 ? (
                      <ul className={styles.list}>
                        {features.map((item, i) => (
                          <li key={`feat-${i}`}>{item}</li>
                        ))}
                      </ul>
                    ) : (
                      <p className={`${styles.missing} ${styles.missingBlock}`}>
                        {t("temple_not_verified")}
                      </p>
                    )}
                  </div>
                </div>
              </section>
            )}

            <section className={styles.sec} aria-labelledby="tp-visit">
              <h2 id="tp-visit" className={styles.h2}>
                {t("temple_visit_heading")}
              </h2>
              {showVisitEnglishOnlyNote && (
                <p className={styles.note}>
                  {t("temple_visit_english_only_note")}
                </p>
              )}
              {populatedVisitRows.length === 0 && (
                <p className={styles.unverified} style={{ marginBottom: 16 }}>
                  {t("temple_visit_unverified_banner")}
                </p>
              )}
              <dl className={styles.dl}>
                {visitRows.map((row) => {
                  const val = clean(row.value);
                  return (
                    <div key={row.key}>
                      <dt>{row.label}</dt>
                      <dd className={row.tabular ? styles.num : undefined}>
                        {val ? (
                          row.warn ? (
                            <span className={styles.scheduleWarn}>{val}</span>
                          ) : (
                            val
                          )
                        ) : (
                          notVerifiedNode
                        )}
                      </dd>
                    </div>
                  );
                })}
              </dl>

              {facilities.length > 0 && (
                <div
                  className={styles.facilities}
                  aria-label={t("temple_facilities_aria")}
                >
                  {facilities.map((facility, idx) => {
                    const statusKey = String(facility.status || "unknown")
                      .trim()
                      .toLowerCase();
                    const statusLabel = formatFacilityStatus(
                      facility.status,
                      locale,
                    );
                    const badgeClass =
                      statusKey === "limited"
                        ? `${styles.facilityBadge} ${styles.facilityBadgeLimited}`
                        : statusKey === "unavailable"
                          ? `${styles.facilityBadge} ${styles.facilityBadgeUnavailable}`
                          : styles.facilityBadge;
                    return (
                      <span
                        key={facility.id || `${facility.slug}-${idx}`}
                        className={badgeClass}
                        title={facility.note || undefined}
                      >
                        <span>{facility.name}</span>
                        <span aria-hidden="true">·</span>
                        <span>{statusLabel}</span>
                      </span>
                    );
                  })}
                </div>
              )}
            </section>

            {festivals.length > 0 && (
              <section className={styles.sec} aria-labelledby="tp-festivals">
                <h2 id="tp-festivals" className={styles.h2}>
                  {t("temple_festivals_heading")}
                </h2>
                <ul className={styles.festivals}>
                  {festivals.map((festival) => {
                    const dateLabel = [
                      clean(festival.lunarDate),
                      clean(festival.annualDate),
                    ]
                      .filter(Boolean)
                      .join(" · ");
                    return (
                      <li key={festival.id} className={styles.festivalItem}>
                        <div className={styles.festivalMain}>
                          <p className={styles.festivalName}>{festival.name}</p>
                          {clean(festival.description) && (
                            <p className={styles.festivalDesc}>
                              {festival.description}
                            </p>
                          )}
                        </div>
                        {dateLabel && (
                          <span className={styles.festivalDate}>
                            {dateLabel}
                          </span>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </section>
            )}

            {relatedRoutes.length > 0 && (
              <section className={styles.sec} aria-labelledby="tp-circuits">
                <h2 id="tp-circuits" className={styles.h2}>
                  {t("temple_related_circuits_heading")}
                </h2>
                <div className={styles.circuits}>
                  {relatedRoutes.map((route) => (
                    <Link
                      key={route.id}
                      href={`/${stateSlug}/routes/${route.slug}`}
                      className={styles.circuitCard}
                    >
                      <div>
                        <p className={styles.circuitKicker}>
                          {t("route_pilgrimage_circuit")}
                        </p>
                        <p className={styles.circuitTitle}>{route.title}</p>
                        {route.stopOrder > 0 && (
                          <p className={styles.circuitStop}>
                            {t("temple_stop_label")} {route.stopOrder}
                          </p>
                        )}
                      </div>
                      <span className={styles.circuitArrow}>
                        <Glyph name="arrow" size={18} />
                      </span>
                    </Link>
                  ))}
                </div>
              </section>
            )}

            <section className={styles.sec} aria-labelledby="tp-sources">
              <h2 id="tp-sources" className={styles.h2}>
                {t("temple_sources_heading")}
              </h2>
              {bibliography.length > 0 && (
                <ol className={styles.sourcesList}>
                  {bibliography.map((src, idx) => {
                    const href = safeHttpUrl(src.url);
                    const author = clean(src.author);
                    return (
                      <li key={`${src.id}-${idx}`}>
                        <span className={styles.sourcesNum}>{idx + 1}.</span>
                        <div>
                          <span className={styles.sourcesTitle}>
                            {src.title}
                          </span>
                          {author && <span>. {author}</span>}
                          {href && (
                            <>
                              {" "}
                              <a
                                href={href}
                                target="_blank"
                                rel="noopener noreferrer"
                                className={styles.sourceLink}
                              >
                                {t("temple_view_source")}
                              </a>
                            </>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ol>
              )}
              {formattedSourceStatus && (
                <p className={`${styles.overview} ${styles.overviewCompact}`}>
                  {formattedSourceStatus.endsWith(".")
                    ? formattedSourceStatus
                    : `${formattedSourceStatus}.`}
                </p>
              )}
              <div className={styles.linkRow}>
                <Link
                  className={styles.link}
                  href={`/corrections?templeId=${temple.id}&temple=${temple.slug}`}
                >
                  {t("temple_suggest_correction_short")}
                </Link>
              </div>
            </section>
          </div>

          <aside
            className={styles.aside}
            aria-label={t("temple_location_aria")}
          >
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
                  title={`${t("temple_location_of")} ${heading.primary}`}
                />
              ) : (
                <p className={styles.caption}>
                  {t("temple_coordinates_not_surveyed")}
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
              {moreInDistrictText}
            </Link>
          </aside>
        </div>
      </div>
    </div>
  );
}
