import Link from "next/link";
import { Glyph } from "@/components/glyphs/glyph";
import {
  IndiaSurveyMap,
  type SurveyPin,
} from "@/components/atlas/india-survey-map";
import { EvidenceRibbon } from "@/components/evidence/evidence-ribbon";
import { LiveStatusPill } from "@/components/visit/live-status-pill";
import { EVIDENCE_LANES } from "@/lib/domain/public-display";
import {
  buildExploreNearbyMapHref,
  type NearbyTemple,
} from "@/lib/domain/nearby-temples";
import {
  formatFacilityStatus,
  type TempleClaimSource,
  type TempleDetail,
  type TempleHistoryClaim,
} from "@/lib/domain/temple-detail";
import { buildSingleStopDirectionsUrl } from "@/lib/geo/google-maps";
import {
  resolveBilingualHeading,
  translate,
  translateSetting,
  translateStateName,
  type TranslationKey,
} from "@/lib/i18n/dictionary";
import type { Language } from "@/types";
import { formatDistance } from "@/lib/geo/distance";
import { NearbySaveButton } from "./nearby-save-button";
import { TempleActions } from "./temple-actions";
import { TempleGallery } from "./temple-gallery";
import { buildPopulatedVisitRows } from "./visit-rows";
import styles from "./temple-view.module.css";

export type { TempleDetail };

const TIER_TEXT_KEYS: Record<TempleDetail["evidenceTier"], TranslationKey> = {
  governed: "temple_tier_governed",
  source_attributed: "temple_tier_source_attributed",
  community_attributed: "temple_tier_community_attributed",
};

const TIER_DETAIL_KEYS: Record<TempleDetail["evidenceTier"], TranslationKey> = {
  governed: "temple_tier_detail_governed",
  source_attributed: "temple_tier_detail_source_attributed",
  community_attributed: "temple_tier_detail_community_attributed",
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
  locale: Language,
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
  return (
    cleanLabel ||
    cleanPeriod ||
    translate("temple_claim_fallback_heading", locale)
  );
}

function formatConfidenceLabel(confidence: string, locale: Language): string {
  const normalized = confidence.trim().toLowerCase();
  if (normalized === "high") {
    return translate("temple_confidence_high", locale);
  }
  if (normalized === "medium") {
    return translate("temple_confidence_medium", locale);
  }
  if (normalized === "low") {
    return translate("temple_confidence_low", locale);
  }
  return `${capitalise(confidence)} confidence`;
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

export function CanonicalTempleView({
  temple,
  stateSlug: propStateSlug,
  stateName: propStateName,
  locale = "en",
  nearbyTemples = [],
}: {
  temple: TempleDetail;
  stateSlug?: string;
  stateName?: string;
  locale?: Language;
  nearbyTemples?: NearbyTemple[];
}) {
  const isTe = locale === "te";
  const t = (key: TranslationKey) => translate(key, locale);
  const notVerified = (
    <span className={styles.missing}>{t("temple_not_verified")}</span>
  );

  const stateSlug = propStateSlug || temple.stateSlug || "andhra-pradesh";
  const rawStateName =
    propStateName ||
    temple.stateName ||
    stateSlug
      .split("-")
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(" ");
  const stateName = translateStateName(stateSlug, rawStateName, locale);
  const districtName = isTe
    ? (clean(temple.districtNameTe) ?? temple.districtName)
    : temple.districtName;
  const deityName = isTe
    ? (clean(temple.deityTe) ?? clean(temple.deity))
    : clean(temple.deity);
  const settingLabel = translateSetting(temple.setting, locale);
  const heading = resolveBilingualHeading(
    temple.name,
    temple.nameTe,
    locale,
    temple.nameLocalLang,
  );

  const hasCoords =
    typeof temple.lat === "number" &&
    Number.isFinite(temple.lat) &&
    typeof temple.lng === "number" &&
    Number.isFinite(temple.lng);
  const lat = temple.lat as number;
  const lng = temple.lng as number;
  const directionsHref = buildSingleStopDirectionsUrl({
    lat: temple.lat,
    lng: temple.lng,
  });
  const locality = isTe
    ? (clean(temple.localityTe) ?? clean(temple.locality))
    : clean(temple.locality);
  const hasTeluguOverview = Boolean(clean(temple.overviewTe));
  const overviewText = isTe
    ? (clean(temple.overviewTe) ?? clean(temple.overview))
    : clean(temple.overview);
  const exploreNearbyHref = hasCoords
    ? buildExploreNearbyMapHref(lat, lng)
    : null;
  const locatorPins: SurveyPin[] = hasCoords
    ? [
        ...nearbyTemples
          .filter(
            (n): n is NearbyTemple & { lat: number; lng: number } =>
              typeof n.lat === "number" &&
              Number.isFinite(n.lat) &&
              typeof n.lng === "number" &&
              Number.isFinite(n.lng),
          )
          .map((n) => {
            const nearbyDisplayName =
              isTe && clean(n.nameTe) ? clean(n.nameTe)! : n.name;
            return {
              id: n.id,
              lat: n.lat,
              lng: n.lng,
              label: `${nearbyDisplayName} (${formatDistance(n.distanceKm)} ${t("temple_nearby_straight_line")})`,
              href: n.canonicalUrl,
              selected: false,
            };
          }),
        {
          id: temple.id,
          lat,
          lng,
          label: heading.primary,
          selected: true,
          major: true,
        },
      ]
    : [];
  // The record's "deity" is its tradition today (Shaiva, Vaishnava); the placeholder is not shown.
  const tradition =
    clean(temple.deity) === "Hindu Sacred Kshetram" ? null : deityName;
  const visit = temple.visit ?? {};
  const isCommunity = temple.evidenceTier === "community_attributed";
  const history = temple.history ?? [];
  const bibliography = collectBibliography(history);
  const formattedSourceStatus = clean(temple.sourceStatus);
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

  const lanes = EVIDENCE_LANES.map((lane) => ({
    ...lane,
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
  const visitProseValues = [
    visit.notes,
    visit.bestWindow,
    visit.etiquette,
    visit.accessibility,
    visit.transport,
  ]
    .map(clean)
    .filter((v): v is string => Boolean(v));
  const hasEnglishOnlyVisitProse =
    isTe &&
    visitProseValues.some(
      (v) => /[A-Za-z]/.test(v) && !/[\u0C00-\u0C7F]/.test(v),
    );

  const visitRows: Array<{
    label: string;
    value: string | undefined;
    tabular?: boolean;
    warn?: boolean;
    optional?: boolean;
  }> = [
    { label: t("temple_visit_morning"), value: visit.morning, tabular: true },
    { label: t("temple_visit_evening"), value: visit.evening, tabular: true },
    {
      label: t("temple_visit_schedule_status"),
      value: visit.scheduleNotice,
      tabular: true,
      warn: isScheduleWarn,
      optional: true,
    },
    {
      label: t("temple_visit_schedule_notes"),
      value: visit.notes,
      optional: true,
    },
    { label: t("temple_visit_best_window"), value: visit.bestWindow },
    { label: t("temple_visit_etiquette"), value: visit.etiquette },
    { label: t("temple_visit_accessibility"), value: visit.accessibility },
    { label: t("temple_visit_getting_there"), value: visit.transport },
  ].filter((row) => !row.optional || Boolean(clean(row.value)));

  const tierTextKey = TIER_TEXT_KEYS[temple.evidenceTier];
  const tierDetailKey = TIER_DETAIL_KEYS[temple.evidenceTier];

  return (
    <div className={styles.tp} lang={isTe ? "te" : undefined}>
      <div className={styles.wrap}>
        <nav aria-label={t("temple_breadcrumb_aria")} className={styles.crumbs}>
          <Link href="/">{t("nav_atlas")}</Link>
          <span aria-hidden="true">/</span>
          <Link href={`/${stateSlug}`}>{stateName}</Link>
          <span aria-hidden="true">/</span>
          <Link href={`/${stateSlug}/districts/${temple.districtSlug}`}>
            {districtName} {t("temple_district_suffix")}
          </Link>
        </nav>

        <header className={styles.hero}>
          <div className={styles.heroMain}>
            <p className={styles.kicker}>
              <Glyph name="temple" size={16} />
              <span>
                {deityName ?? temple.deity} · {districtName}, {stateName}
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
              <LiveStatusPill
                verificationStatus={visit.scheduleStatus}
                expiresAt={visit.expiresAt}
                windows={visit.weeklyWindows}
                exceptions={visit.exceptions}
                evidenceTier={temple.evidenceTier}
                timezone={visit.timezone}
                variant="full"
              />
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
            {directionsHref && (
              <a
                className={styles.directions}
                href={directionsHref}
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
          <TempleGallery
            media={media}
            templeName={heading.primary}
            locale={locale}
          />
        )}

        <div className={styles.grid}>
          <div className={styles.main}>
            <section className={styles.sec} aria-labelledby="tp-glance">
              <h2 id="tp-glance" className={styles.h2}>
                {t("temple_at_a_glance")}
              </h2>
              <dl className={styles.dl}>
                <div>
                  <dt>{t("temple_label_tradition")}</dt>
                  <dd>{tradition ?? notVerified}</dd>
                </div>
                <div>
                  <dt>{t("temple_label_district")}</dt>
                  <dd>{districtName}</dd>
                </div>
                <div>
                  <dt>{t("temple_label_setting")}</dt>
                  <dd>{settingLabel ?? notVerified}</dd>
                </div>
                <div>
                  <dt>{t("temple_label_locality")}</dt>
                  <dd>{locality ?? notVerified}</dd>
                </div>
                <div>
                  <dt>{t("temple_label_evidence_tier")}</dt>
                  <dd>
                    <span>{tierTextKey ? t(tierTextKey) : notVerified}</span>
                    {tierDetailKey && (
                      <span className={styles.tierSub}>{t(tierDetailKey)}</span>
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
                  {isTe && !hasTeluguOverview && (
                    <p className={styles.note}>
                      {t("temple_overview_english_only_note")}
                    </p>
                  )}
                  <p
                    className={styles.overview}
                    lang={isTe && !hasTeluguOverview ? "en" : undefined}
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
              <p className={styles.lede}>{t("temple_evidence_intro")}</p>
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
                          <span>{isTe ? lane.labelTe : lane.label}</span>
                        </h3>
                        <ol className={styles.claims} start={start + 1}>
                          {lane.claims.map((claim, i) => {
                            const headingText = formatClaimHeading(
                              claim.label,
                              claim.periodLabel,
                              locale,
                            );
                            const claimSources = (claim.sources ?? []).filter(
                              (s) => clean(s.title),
                            );
                            const disputeNote = clean(claim.disputeNote);
                            const claimNum = String(start + i + 1).padStart(
                              2,
                              "0",
                            );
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
                                        t("temple_disputed_fallback")}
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
                                            {t("temple_source_prefix")}{" "}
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
                                  {formatConfidenceLabel(
                                    claim.confidence,
                                    locale,
                                  )}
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
                <p className={styles.note}>{t("temple_claims_empty")}</p>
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
              <div className={styles.visitHead}>
                <h2 id="tp-visit" className={styles.h2}>
                  {t("temple_visit_heading")}
                </h2>
                <div className={styles.visitLiveStatus}>
                  <LiveStatusPill
                    verificationStatus={visit.scheduleStatus}
                    expiresAt={visit.expiresAt}
                    windows={visit.weeklyWindows}
                    exceptions={visit.exceptions}
                    evidenceTier={temple.evidenceTier}
                    timezone={visit.timezone}
                    variant="full"
                  />
                  {visit.scheduleNotice && (
                    <span
                      className={`${styles.visitFreshnessNote} ${styles.num}${
                        isScheduleWarn ? ` ${styles.scheduleWarn}` : ""
                      }`}
                    >
                      {visit.scheduleNotice}
                    </span>
                  )}
                </div>
              </div>
              {populatedVisitRows.length === 0 && (
                <p className={styles.unverified} style={{ marginBottom: 16 }}>
                  {t("temple_visit_unverified_banner")}
                </p>
              )}
              {hasEnglishOnlyVisitProse && (
                <p className={styles.note} style={{ marginBottom: 16 }}>
                  {t("temple_visit_english_only_note")}
                </p>
              )}
              <dl className={styles.dl}>
                {visitRows.map((row) => {
                  const val = clean(row.value);
                  return (
                    <div key={row.label}>
                      <dt>{row.label}</dt>
                      <dd className={row.tabular ? styles.num : undefined}>
                        {val ? (
                          row.warn ? (
                            <span className={styles.scheduleWarn}>{val}</span>
                          ) : (
                            val
                          )
                        ) : (
                          notVerified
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
                  {t("temple_circuits_heading")}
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
                            {t("temple_circuit_stop")} {route.stopOrder}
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

            {hasCoords && (
              <section className={styles.sec} aria-labelledby="tp-nearby">
                <div className={styles.nearbyHeader}>
                  <div className={styles.nearbyHeadingGroup}>
                    <h2
                      id="tp-nearby"
                      className={`${styles.h2} ${styles.nearbyHeading}`}
                    >
                      {t("temple_nearby_heading")}
                    </h2>
                    <span className={styles.nearbySub}>
                      {t("temple_nearby_sub")}
                    </span>
                  </div>
                  {exploreNearbyHref && (
                    <Link
                      href={exploreNearbyHref}
                      className={styles.nearbyMapLink}
                    >
                      <span>{t("temple_nearby_explore_map")}</span>
                      <Glyph name="arrow" size={16} />
                    </Link>
                  )}
                </div>

                {nearbyTemples.length > 0 ? (
                  <div className={styles.nearbyGrid}>
                    {nearbyTemples.map((item) => {
                      const distanceLabel = formatDistance(item.distanceKm);
                      const nearbyHeading = resolveBilingualHeading(
                        item.name,
                        item.nameTe,
                        locale,
                      );
                      const nearbyDistrict = isTe
                        ? (clean(item.districtNameTe) ?? item.districtName)
                        : item.districtName;
                      const subtitle = [item.tradition, nearbyDistrict]
                        .filter(Boolean)
                        .join(" · ");
                      return (
                        <article key={item.id} className={styles.nearbyCard}>
                          <div className={styles.nearbyCardHead}>
                            <div className={styles.nearbyCardInfo}>
                              <h3
                                className={styles.nearbyCardTitle}
                                lang={
                                  nearbyHeading.primaryLang === "te"
                                    ? "te"
                                    : undefined
                                }
                              >
                                <Link
                                  href={item.canonicalUrl}
                                  className={styles.nearbyTitleLink}
                                >
                                  {nearbyHeading.primary}
                                </Link>
                              </h3>
                              {subtitle && (
                                <p className={styles.nearbyCardMeta}>
                                  {subtitle}
                                </p>
                              )}
                            </div>
                            <NearbySaveButton
                              templeId={item.id}
                              templeSlug={item.slug}
                              templeName={nearbyHeading.primary}
                            />
                          </div>
                          <div className={styles.nearbyCardFoot}>
                            {distanceLabel && (
                              <span
                                className={styles.distanceBadge}
                                aria-label={`${distanceLabel} ${t("temple_nearby_straight_line_aria")}`}
                                title={t("temple_nearby_straight_line_title")}
                              >
                                {distanceLabel}
                              </span>
                            )}
                            <Link
                              href={item.canonicalUrl}
                              className={styles.nearbyEntryLink}
                            >
                              {t("temple_nearby_view_entry")}
                            </Link>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                ) : (
                  <div className={styles.nearbyEmpty}>
                    <p className={styles.note}>{t("temple_nearby_empty")}</p>
                    <div className={styles.linkRow}>
                      <Link
                        className={styles.link}
                        href={`/${stateSlug}/districts/${temple.districtSlug}`}
                      >
                        {isTe
                          ? `${districtName} ${t("temple_more_in_district_prefix")}`
                          : `${t("temple_more_in_district_prefix")} ${districtName}`}
                      </Link>
                    </div>
                  </div>
                )}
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
                  pins={locatorPins}
                  title={
                    isTe
                      ? `${heading.primary} ${t("temple_location_aria")}`
                      : nearbyTemples.length > 0
                        ? `Location of ${heading.primary} and ${nearbyTemples.length} nearby temples`
                        : `Location of ${heading.primary}`
                  }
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
              {isTe
                ? `${districtName} ${t("temple_more_in_district_prefix")}`
                : `${t("temple_more_in_district_prefix")} ${districtName}`}
            </Link>
          </aside>
        </div>
      </div>
    </div>
  );
}
