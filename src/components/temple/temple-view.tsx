import Link from "next/link";
import { Glyph, type GlyphName } from "@/components/glyphs/glyph";
import { IndiaSurveyMap } from "@/components/atlas/india-survey-map";
import { EvidenceRibbon } from "@/components/evidence/evidence-ribbon";
import {
  formatFacilityStatus,
  type TempleDetail,
} from "@/lib/domain/temple-detail";
import { TempleActions } from "./temple-actions";
import { TempleGallery } from "./temple-gallery";

export type { TempleDetail };

/** Evidence lanes, kept distinct. Claim kinds map to exactly one lane; nothing is blended. */
const EVIDENCE_LANES = [
  {
    key: "inscription",
    label: "Inscription & official record",
    glyph: "inscription" as GlyphName,
    color: "var(--color-ev-inscription)",
    kinds: ["official_record", "inscription"],
  },
  {
    key: "scholarship",
    label: "Scholarly interpretation",
    glyph: "scholarship" as GlyphName,
    color: "var(--color-ev-scholarship)",
    kinds: ["scholarly_interpretation"],
  },
  {
    key: "tradition",
    label: "Oral tradition",
    glyph: "tradition" as GlyphName,
    color: "var(--color-ev-tradition)",
    kinds: ["oral_tradition"],
  },
] as const;

const TIER_TEXT: Record<TempleDetail["evidenceTier"], string> = {
  governed: "Editorially reviewed",
  source_attributed: "Source attributed",
  community_attributed: "Community pin, not yet reviewed",
};

const NOT_VERIFIED = <span className="tp-missing">Not yet verified</span>;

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
.tp-num { font-variant-numeric: tabular-nums; }
.tp-schedule-warn { display: inline-block; background: var(--color-status-unverified-wash); border-left: 3px solid var(--color-status-unverified); padding: 4px 10px; font-size: 14px; color: var(--color-bk-ink); font-variant-numeric: tabular-nums; }
.tp-facilities { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 20px; }
.tp-facility-badge { display: inline-flex; align-items: center; gap: 6px; border: 1px solid var(--color-bk-rule); background: var(--color-bk-sheet); padding: 5px 11px; font-size: 12px; font-weight: 500; line-height: 1.35; color: var(--color-bk-ink-2); }
.tp-facility-badge.is-limited { border-left: 2px solid var(--bk-brass); color: var(--bk-brass); }
.tp-facility-badge.is-unavailable { opacity: 0.72; }
.tp-festivals { list-style: none; margin: 0; padding: 0; border-top: 1px solid var(--color-bk-rule); }
.tp-festival-item { border-bottom: 1px solid var(--color-bk-rule); padding: 16px 0; display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 6px 16px; }
.tp-festival-main { min-width: 0; flex: 1 1 260px; }
.tp-festival-name { font-size: 16px; font-weight: 600; color: var(--color-bk-ink); margin: 0; }
.tp-festival-desc { font-size: 14px; line-height: 1.55; color: var(--color-bk-ink-2); margin: 4px 0 0; max-width: 62ch; }
.tp-festival-date { font-size: 14px; color: var(--color-bk-ink-3); font-variant-numeric: tabular-nums; white-space: nowrap; }
.tp-circuits { display: grid; grid-template-columns: minmax(0, 1fr); gap: 14px; }
.tp-circuit-card { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; border: 1px solid var(--color-bk-rule); background: var(--color-bk-sheet); padding: 18px 20px; text-decoration: none; transition: border-color 150ms ease; }
.tp-circuit-card:hover { border-color: var(--color-bk-verm); }
.tp-circuit-card:hover .tp-circuit-title, .tp-circuit-card:hover .tp-circuit-arrow { color: var(--color-bk-verm); }
.tp-circuit-kicker { font-size: 11px; font-weight: 600; letter-spacing: 0.04em; text-transform: uppercase; color: var(--bk-brass); margin: 0 0 6px; }
.tp-circuit-title { font-size: 16px; font-weight: 500; line-height: 1.4; color: var(--color-bk-ink); margin: 0; }
.tp-circuit-stop { font-size: 13px; color: var(--color-bk-ink-3); margin: 4px 0 0; font-variant-numeric: tabular-nums; }
.tp-circuit-arrow { color: var(--color-bk-ink-3); flex-shrink: 0; margin-top: 2px; }
/* keep axis labels legible on phones: scroll rather than shrink */
.tp-ribbon { overflow-x: auto; -webkit-overflow-scrolling: touch; }
.tp-ribbon > * { min-width: 520px; }
@media (min-width: 600px) {
  .tp-dl { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); }
  .tp-subgrid { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); }
  .tp-circuits { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); }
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
  const stateSlug = propStateSlug || temple.stateSlug || "andhra-pradesh";
  const stateName =
    propStateName ||
    temple.stateName ||
    stateSlug
      .split("-")
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(" ");

  const hasCoords =
    typeof temple.lat === "number" && typeof temple.lng === "number";
  const lat = temple.lat as number;
  const lng = temple.lng as number;
  const locality = clean(temple.locality);
  const visit = temple.visit ?? {};
  const isCommunity = temple.evidenceTier === "community_attributed";
  const history = temple.history ?? [];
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
    },
    { label: "Schedule notes", value: visit.notes, optional: true },
    { label: "Best window", value: visit.bestWindow, optional: true },
    { label: "Etiquette", value: visit.etiquette, optional: true },
    { label: "Accessibility", value: visit.accessibility },
    { label: "Getting there", value: visit.transport, optional: true },
  ].filter((row) => !row.optional || Boolean(clean(row.value)));

  return (
    <div className="tp">
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <div className="tp-wrap">
        <nav aria-label="Breadcrumb" className="tp-crumbs">
          <Link href="/">Atlas</Link>
          <span aria-hidden="true">/</span>
          <Link href={`/${stateSlug}`}>{stateName}</Link>
          <span aria-hidden="true">/</span>
          <Link href={`/${stateSlug}/districts/${temple.districtSlug}`}>
            {temple.districtName} District
          </Link>
        </nav>

        <header className="tp-hero">
          <div style={{ minWidth: 0 }}>
            <p className="tp-kicker">
              <Glyph name="temple" size={16} />
              <span>
                {temple.deity} · {temple.districtName}, {stateName}
              </span>
            </p>
            <h1 className="tp-h1">{temple.name}</h1>
            {clean(temple.nameTe) && (
              <p className="tp-native" lang="te">
                {temple.nameTe}
              </p>
            )}
            <p className="tp-meta">
              {hasCoords && (
                <span className="tp-num">{formatCoordinates(lat, lng)}</span>
              )}
              {locality && <span>{locality}</span>}
              <span>{temple.sourceStatus}</span>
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
                <span>Directions</span>
              </a>
            )}
            <TempleActions templeId={temple.id} templeSlug={temple.slug} />
          </div>
        </header>

        {media.length > 0 && (
          <TempleGallery media={media} templeName={temple.name} />
        )}

        <div className="tp-grid">
          <main className="tp-main">
            <section className="tp-sec" aria-labelledby="tp-glance">
              <h2 id="tp-glance" className="tp-h2">
                At a glance
              </h2>
              <dl className="tp-dl">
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
                  <dd>{TIER_TEXT[temple.evidenceTier] ?? NOT_VERIFIED}</dd>
                </div>
              </dl>
            </section>

            <section className="tp-sec" aria-labelledby="tp-overview">
              <h2 id="tp-overview" className="tp-h2">
                Overview
              </h2>
              {isCommunity ? (
                <p className="tp-note">
                  The history of this temple has not been reviewed yet. This
                  page currently shows the map location and name only, from a
                  community-sourced record.
                </p>
              ) : clean(temple.overview) ? (
                <p className="tp-overview">{temple.overview}</p>
              ) : (
                <p className="tp-note">Overview not yet written.</p>
              )}
            </section>

            <section className="tp-sec" aria-labelledby="tp-evidence">
              <h2 id="tp-evidence" className="tp-h2">
                Evidence
              </h2>
              <p className="tp-lede">
                Dated bars come from named periods in the claims; tradition is
                undated.
              </p>
              {history.length > 0 ? (
                <>
                  <div className="tp-ribbon">
                    <EvidenceRibbon history={history} caption />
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
                          {lane.claims.map((claim, i) => (
                            <li key={`${claim.kind}-${claim.label}-${i}`}>
                              <p className="tp-claim-label">{claim.label}</p>
                              {clean(claim.periodLabel) && (
                                <p className="tp-claim-period">
                                  {claim.periodLabel}
                                </p>
                              )}
                              <p className="tp-claim-text">{claim.text}</p>
                              <p className="tp-claim-conf">
                                {capitalise(claim.confidence)} confidence
                              </p>
                            </li>
                          ))}
                        </ol>
                      </div>
                    );
                  })}
                </>
              ) : (
                <p className="tp-note">No dated evidence yet.</p>
              )}
            </section>

            {(specialities.length > 0 || features.length > 0) && (
              <section className="tp-sec" aria-labelledby="tp-distinctions">
                <h2 id="tp-distinctions" className="tp-h2">
                  Specialities and features
                </h2>
                <div className="tp-subgrid">
                  <div>
                    <h3 className="tp-h3" style={{ marginBottom: 6 }}>
                      Specialities
                    </h3>
                    {specialities.length > 0 ? (
                      <ul className="tp-list">
                        {specialities.map((item, i) => (
                          <li key={`spec-${i}`}>{item}</li>
                        ))}
                      </ul>
                    ) : (
                      <p className="tp-missing" style={{ margin: 0 }}>
                        Not yet verified
                      </p>
                    )}
                  </div>
                  <div>
                    <h3 className="tp-h3" style={{ marginBottom: 6 }}>
                      Features
                    </h3>
                    {features.length > 0 ? (
                      <ul className="tp-list">
                        {features.map((item, i) => (
                          <li key={`feat-${i}`}>{item}</li>
                        ))}
                      </ul>
                    ) : (
                      <p className="tp-missing" style={{ margin: 0 }}>
                        Not yet verified
                      </p>
                    )}
                  </div>
                </div>
              </section>
            )}

            <section className="tp-sec" aria-labelledby="tp-visit">
              <h2 id="tp-visit" className="tp-h2">
                Visit
              </h2>
              <dl className="tp-dl">
                {visitRows.map((row) => {
                  const val = clean(row.value);
                  return (
                    <div key={row.label}>
                      <dt>{row.label}</dt>
                      <dd className={row.tabular ? "tp-num" : undefined}>
                        {val ? (
                          row.warn ? (
                            <span className="tp-schedule-warn">{val}</span>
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
                  className="tp-facilities"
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
                        ? "tp-facility-badge is-limited"
                        : statusKey === "unavailable"
                          ? "tp-facility-badge is-unavailable"
                          : "tp-facility-badge";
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
              <section className="tp-sec" aria-labelledby="tp-festivals">
                <h2 id="tp-festivals" className="tp-h2">
                  Festivals
                </h2>
                <ul className="tp-festivals">
                  {festivals.map((festival) => {
                    const dateLabel = [
                      clean(festival.lunarDate),
                      clean(festival.annualDate),
                    ]
                      .filter(Boolean)
                      .join(" · ");
                    return (
                      <li key={festival.id} className="tp-festival-item">
                        <div className="tp-festival-main">
                          <p className="tp-festival-name">{festival.name}</p>
                          {clean(festival.description) && (
                            <p className="tp-festival-desc">
                              {festival.description}
                            </p>
                          )}
                        </div>
                        {dateLabel && (
                          <span className="tp-festival-date">{dateLabel}</span>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </section>
            )}

            {relatedRoutes.length > 0 && (
              <section className="tp-sec" aria-labelledby="tp-circuits">
                <h2 id="tp-circuits" className="tp-h2">
                  Related pilgrimage circuits
                </h2>
                <div className="tp-circuits">
                  {relatedRoutes.map((route) => (
                    <Link
                      key={route.id}
                      href={`/${stateSlug}/routes/${route.slug}`}
                      className="tp-circuit-card"
                    >
                      <div>
                        <p className="tp-circuit-kicker">Pilgrimage Circuit</p>
                        <p className="tp-circuit-title">{route.title}</p>
                        {route.stopOrder > 0 && (
                          <p className="tp-circuit-stop">
                            Stop {route.stopOrder}
                          </p>
                        )}
                      </div>
                      <span className="tp-circuit-arrow">
                        <Glyph name="arrow" size={18} />
                      </span>
                    </Link>
                  ))}
                </div>
              </section>
            )}

            <section className="tp-sec" aria-labelledby="tp-sources">
              <h2 id="tp-sources" className="tp-h2">
                Sources
              </h2>
              <p className="tp-overview" style={{ fontSize: 16 }}>
                Source status: {temple.sourceStatus}.
              </p>
              <div className="tp-link-row">
                <Link
                  className="tp-link"
                  href={`/corrections?templeId=${temple.id}&temple=${temple.slug}`}
                >
                  Suggest a correction
                </Link>
              </div>
            </section>
          </main>

          <aside className="tp-aside" aria-label="Location">
            <div className="tp-card tp-aside-map">
              {hasCoords ? (
                <IndiaSurveyMap
                  variant="locator"
                  pins={[
                    {
                      id: temple.id,
                      lat,
                      lng,
                      label: temple.name,
                      selected: true,
                    },
                  ]}
                  title={`Location of ${temple.name}`}
                />
              ) : (
                <p className="tp-caption">
                  Exact coordinates not yet surveyed. Location is at district
                  level.
                </p>
              )}
            </div>
            {hasCoords && (
              <p className="tp-caption">{formatCoordinates(lat, lng)}</p>
            )}
            <Link
              className="tp-link"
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
