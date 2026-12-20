import Link from "next/link";
import { Glyph } from "@/components/glyphs/glyph";
import {
  IndiaSurveyMap,
  type SurveyPin,
} from "@/components/atlas/india-survey-map";
import { EvidenceRibbon } from "@/components/evidence/evidence-ribbon";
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
import { formatDistance } from "@/lib/geo/distance";
import { NearbySaveButton } from "./nearby-save-button";
import { TempleActions } from "./temple-actions";
import { TempleGallery } from "./temple-gallery";
import { buildPopulatedVisitRows } from "./visit-rows";
import styles from "./temple-view.module.css";

export type { TempleDetail };

const TIER_TEXT: Record<TempleDetail["evidenceTier"], string> = {
  governed: "Editorially reviewed",
  source_attributed: "Source attributed",
  community_attributed: "Community pin, not yet reviewed",
};

const TIER_DETAIL: Record<TempleDetail["evidenceTier"], string> = {
  governed: "Reviewed against epigraphical and archival sources",
  source_attributed:
    "Machine-collected historical citations; editorial verification ongoing",
  community_attributed:
    "Crowd-sourced map location only; history and timings unverified",
};

const NOT_VERIFIED = <span className={styles.missing}>Not yet verified</span>;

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

export function CanonicalTempleView({
  temple,
  stateSlug: propStateSlug,
  stateName: propStateName,
  nearbyTemples = [],
}: {
  temple: TempleDetail;
  stateSlug?: string;
  stateName?: string;
  nearbyTemples?: NearbyTemple[];
}) {
  const stateSlug = propStateSlug || temple.stateSlug || "andhra-pradesh";
  const stateName =
    propStateName ||
    temple.stateName ||
    stateSlug
      .split("-")
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(" ");

  const hasCoords =
    typeof temple.lat === "number" &&
    Number.isFinite(temple.lat) &&
    typeof temple.lng === "number" &&
    Number.isFinite(temple.lng);
  const lat = temple.lat as number;
  const lng = temple.lng as number;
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
          .map((n) => ({
            id: n.id,
            lat: n.lat,
            lng: n.lng,
            label: `${n.name} (${formatDistance(n.distanceKm)} straight-line)`,
            href: n.canonicalUrl,
            selected: false,
          })),
        {
          id: temple.id,
          lat,
          lng,
          label: temple.name,
          selected: true,
          major: true,
        },
      ]
    : [];
  const locality = clean(temple.locality);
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
          (f) => `${f.name} · ${formatFacilityStatus(f.status, "en")}`,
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

  const visitRows: Array<{
    label: string;
    value: string | undefined;
    tabular?: boolean;
    warn?: boolean;
    optional?: boolean;
  }> = [
    { label: "Morning hours", value: visit.morning, tabular: true },
    { label: "Evening hours", value: visit.evening, tabular: true },
    {
      label: "Schedule status",
      value: visit.scheduleNotice,
      tabular: true,
      warn: isScheduleWarn,
      optional: true,
    },
    { label: "Schedule notes", value: visit.notes, optional: true },
    { label: "Best window", value: visit.bestWindow },
    { label: "Etiquette", value: visit.etiquette },
    { label: "Accessibility", value: visit.accessibility },
    { label: "Getting there", value: visit.transport },
  ].filter((row) => !row.optional || Boolean(clean(row.value)));

  return (
    <div className={styles.tp}>
      <div className={styles.wrap}>
        <nav aria-label="Breadcrumb" className={styles.crumbs}>
          <Link href="/">Atlas</Link>
          <span aria-hidden="true">/</span>
          <Link href={`/${stateSlug}`}>{stateName}</Link>
          <span aria-hidden="true">/</span>
          <Link href={`/${stateSlug}/districts/${temple.districtSlug}`}>
            {temple.districtName} District
          </Link>
        </nav>

        <header className={styles.hero}>
          <div className={styles.heroMain}>
            <p className={styles.kicker}>
              <Glyph name="temple" size={16} />
              <span>
                {temple.deity} · {temple.districtName}, {stateName}
              </span>
            </p>
            <h1 className={styles.h1}>{temple.name}</h1>
            {clean(temple.nameTe) && (
              <p className={styles.native} lang="te">
                {temple.nameTe}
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
                <span>Directions</span>
              </a>
            )}
            <TempleActions templeId={temple.id} templeSlug={temple.slug} />
          </div>
        </header>

        {media.length > 0 && (
          <TempleGallery media={media} templeName={temple.name} />
        )}

        <div className={styles.grid}>
          <div className={styles.main}>
            <section className={styles.sec} aria-labelledby="tp-glance">
              <h2 id="tp-glance" className={styles.h2}>
                At a glance
              </h2>
              <dl className={styles.dl}>
                <div>
                  <dt>Deity</dt>
                  <dd>{clean(temple.deity) ?? NOT_VERIFIED}</dd>
                </div>
                <div>
                  <dt>District</dt>
                  <dd>{temple.districtName}</dd>
                </div>
                <div>
                  <dt>Setting</dt>
                  <dd>{clean(temple.setting) ?? NOT_VERIFIED}</dd>
                </div>
                <div>
                  <dt>Locality</dt>
                  <dd>{locality ?? NOT_VERIFIED}</dd>
                </div>
                <div>
                  <dt>Evidence tier</dt>
                  <dd>
                    <span>
                      {TIER_TEXT[temple.evidenceTier] ?? NOT_VERIFIED}
                    </span>
                    {TIER_DETAIL[temple.evidenceTier] && (
                      <span className={styles.tierSub}>
                        {TIER_DETAIL[temple.evidenceTier]}
                      </span>
                    )}
                  </dd>
                </div>
              </dl>
            </section>

            <section className={styles.sec} aria-labelledby="tp-overview">
              <h2 id="tp-overview" className={styles.h2}>
                Overview
              </h2>
              {isCommunity ? (
                <p className={styles.note}>
                  The history of this temple has not been reviewed yet. This
                  page currently shows the map location and name only, from a
                  community-sourced record.
                </p>
              ) : clean(temple.overview) ? (
                <p className={styles.overview}>{temple.overview}</p>
              ) : (
                <p className={styles.note}>Overview not yet written.</p>
              )}
            </section>

            <section className={styles.sec} aria-labelledby="tp-evidence">
              <h2 id="tp-evidence" className={styles.h2}>
                Evidence
              </h2>
              <p className={styles.lede}>
                Historical records, scholarly studies, and oral traditions are
                listed separately so you can trace each claim.
              </p>
              {history.length > 0 ? (
                <>
                  <div className={styles.ribbon}>
                    <EvidenceRibbon history={history} caption />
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
                          <span>{lane.label}</span>
                        </h3>
                        <ol className={styles.claims} start={start + 1}>
                          {lane.claims.map((claim, i) => {
                            const heading = formatClaimHeading(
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
                                    {heading}
                                  </h4>
                                </div>
                                <p className={styles.claimText}>{claim.text}</p>
                                {claim.disputed && (
                                  <div
                                    className={styles.dispute}
                                    role="note"
                                    aria-label="Disputed note"
                                  >
                                    <p className={styles.disputeTitle}>
                                      Disputed note
                                    </p>
                                    <p className={styles.disputeText}>
                                      {disputeNote ??
                                        "Scholars or historical records differ on this claim."}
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
                                          <span>Source: </span>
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
                                  {capitalise(claim.confidence)} confidence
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
                <p className={styles.note}>
                  No historical claims recorded yet.
                </p>
              )}
            </section>

            {(specialities.length > 0 || features.length > 0) && (
              <section className={styles.sec} aria-labelledby="tp-distinctions">
                <h2 id="tp-distinctions" className={styles.h2}>
                  Specialities and features
                </h2>
                <div className={styles.subgrid}>
                  <div>
                    <h3 className={`${styles.h3} ${styles.h3Spaced}`}>
                      Specialities
                    </h3>
                    {specialities.length > 0 ? (
                      <ul className={styles.list}>
                        {specialities.map((item, i) => (
                          <li key={`spec-${i}`}>{item}</li>
                        ))}
                      </ul>
                    ) : (
                      <p className={`${styles.missing} ${styles.missingBlock}`}>
                        Not yet verified
                      </p>
                    )}
                  </div>
                  <div>
                    <h3 className={`${styles.h3} ${styles.h3Spaced}`}>
                      Features
                    </h3>
                    {features.length > 0 ? (
                      <ul className={styles.list}>
                        {features.map((item, i) => (
                          <li key={`feat-${i}`}>{item}</li>
                        ))}
                      </ul>
                    ) : (
                      <p className={`${styles.missing} ${styles.missingBlock}`}>
                        Not yet verified
                      </p>
                    )}
                  </div>
                </div>
              </section>
            )}

            <section className={styles.sec} aria-labelledby="tp-visit">
              <h2 id="tp-visit" className={styles.h2}>
                Visit
              </h2>
              {populatedVisitRows.length === 0 && (
                <p className={styles.unverified} style={{ marginBottom: 16 }}>
                  Visit timings and access details have not yet been verified
                  for this shrine.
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
                          NOT_VERIFIED
                        )}
                      </dd>
                    </div>
                  );
                })}
              </dl>

              {facilities.length > 0 && (
                <div
                  className={styles.facilities}
                  aria-label="Temple facilities and accessibility"
                >
                  {facilities.map((facility, idx) => {
                    const statusKey = String(facility.status || "unknown")
                      .trim()
                      .toLowerCase();
                    const statusLabel = formatFacilityStatus(
                      facility.status,
                      "en",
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
                  Festivals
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
                  Related pilgrimage circuits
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
                          Pilgrimage Circuit
                        </p>
                        <p className={styles.circuitTitle}>{route.title}</p>
                        {route.stopOrder > 0 && (
                          <p className={styles.circuitStop}>
                            Stop {route.stopOrder}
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
                      Nearby temples
                    </h2>
                    <span className={styles.nearbySub}>
                      Straight-line distances
                    </span>
                  </div>
                  {exploreNearbyHref && (
                    <Link
                      href={exploreNearbyHref}
                      className={styles.nearbyMapLink}
                    >
                      <span>Explore nearby on map</span>
                      <Glyph name="arrow" size={16} />
                    </Link>
                  )}
                </div>

                {nearbyTemples.length > 0 ? (
                  <div className={styles.nearbyGrid}>
                    {nearbyTemples.map((item) => {
                      const distanceLabel = formatDistance(item.distanceKm);
                      const subtitle = [item.tradition, item.districtName]
                        .filter(Boolean)
                        .join(" · ");
                      return (
                        <article key={item.id} className={styles.nearbyCard}>
                          <div className={styles.nearbyCardHead}>
                            <div className={styles.nearbyCardInfo}>
                              <h3 className={styles.nearbyCardTitle}>
                                <Link
                                  href={item.canonicalUrl}
                                  className={styles.nearbyTitleLink}
                                >
                                  {item.name}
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
                              templeName={item.name}
                            />
                          </div>
                          <div className={styles.nearbyCardFoot}>
                            {distanceLabel && (
                              <span
                                className={styles.distanceBadge}
                                aria-label={`${distanceLabel} straight-line distance`}
                                title="Straight-line distance"
                              >
                                {distanceLabel}
                              </span>
                            )}
                            <Link
                              href={item.canonicalUrl}
                              className={styles.nearbyEntryLink}
                            >
                              View entry
                            </Link>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                ) : (
                  <div className={styles.nearbyEmpty}>
                    <p className={styles.note}>
                      No other published temples were found within 150 km of
                      this location yet.
                    </p>
                    <div className={styles.linkRow}>
                      <Link
                        className={styles.link}
                        href={`/${stateSlug}/districts/${temple.districtSlug}`}
                      >
                        More temples in {temple.districtName}
                      </Link>
                    </div>
                  </div>
                )}
              </section>
            )}

            <section className={styles.sec} aria-labelledby="tp-sources">
              <h2 id="tp-sources" className={styles.h2}>
                Sources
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
                                View source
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
                  Suggest a correction
                </Link>
              </div>
            </section>
          </div>

          <aside className={styles.aside} aria-label="Location">
            <div className={`${styles.card} ${styles.asideMap}`}>
              {hasCoords ? (
                <IndiaSurveyMap
                  variant="locator"
                  pins={locatorPins}
                  title={
                    nearbyTemples.length > 0
                      ? `Location of ${temple.name} and ${nearbyTemples.length} nearby temples`
                      : `Location of ${temple.name}`
                  }
                />
              ) : (
                <p className={styles.caption}>
                  Exact coordinates not yet surveyed. Location is at district
                  level.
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
              More temples in {temple.districtName}
            </Link>
          </aside>
        </div>
      </div>
    </div>
  );
}
