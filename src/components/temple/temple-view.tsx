import Link from "next/link";
import { Glyph, type GlyphName } from "@/components/glyphs/glyph";
import { IndiaSurveyMap } from "@/components/atlas/india-survey-map";
import { EvidenceRibbon } from "@/components/evidence/evidence-ribbon";
import { TempleActions } from "./temple-actions";
import type { TempleDetail } from "@/lib/domain/temple-detail";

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

const TIER_DETAIL: Record<TempleDetail["evidenceTier"], string> = {
  governed: "Reviewed against epigraphical and archival sources",
  source_attributed:
    "Machine-collected historical citations; editorial verification ongoing",
  community_attributed:
    "Crowd-sourced map location only; history and timings unverified",
};

const NOT_VERIFIED = <span className="tp-missing">Not yet verified</span>;

function formatVerifiedMonth(isoDate: string | undefined): string | null {
  if (!isoDate) return null;
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toLocaleDateString("en-US", {
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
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
.tp-tier-sub { display: block; font-size: 13px; line-height: 1.45; color: var(--color-bk-ink-3); margin-top: 2px; }
.tp-timing-val { display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 12px; font-variant-numeric: tabular-nums; }
.tp-freshness { font-size: 12px; line-height: 1.4; color: var(--color-bk-ink-3); letter-spacing: 0.02em; }
.tp-visit-note { font-size: 14px; line-height: 1.55; color: var(--color-bk-ink-3); margin: 16px 0 0; }
.tp-stale-note { font-size: 14px; line-height: 1.55; color: var(--color-bk-ink-2); margin: 16px 0 0; border-left: 3px solid var(--color-bk-verm); padding-left: 14px; }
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
  const scheduleStatus = visit.scheduleStatus;
  const isScheduleVerified = !isCommunity && scheduleStatus === "verified";
  const isScheduleStale = !isCommunity && scheduleStatus === "stale";
  const verifiedMonth = formatVerifiedMonth(visit.verifiedAt);
  const freshnessLabel = isScheduleVerified
    ? verifiedMonth
      ? `Verified ${verifiedMonth}`
      : "Verified"
    : isScheduleStale
      ? verifiedMonth
        ? `Last verified ${verifiedMonth}`
        : "May be outdated"
      : null;
  const history = temple.history ?? [];
  const specialities = temple.specialities ?? [];
  const features = temple.features ?? [];

  const lanes = EVIDENCE_LANES.map((lane) => ({
    ...lane,
    claims: history.filter((h) =>
      (lane.kinds as readonly string[]).includes(h.kind),
    ),
  })).filter((lane) => lane.claims.length > 0);
  const laneStarts = lanes.map((_, i) =>
    lanes.slice(0, i).reduce((sum, l) => sum + l.claims.length, 0),
  );

  const visitRows: Array<{
    label: string;
    value: string | undefined;
    isTiming?: boolean;
  }> = [
    { label: "Morning hours", value: visit.morning, isTiming: true },
    { label: "Evening hours", value: visit.evening, isTiming: true },
    { label: "Best window", value: visit.bestWindow },
    { label: "Etiquette", value: visit.etiquette },
    { label: "Accessibility", value: visit.accessibility },
    { label: "Getting there", value: visit.transport },
  ];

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
                  <dd>
                    <span>
                      {TIER_TEXT[temple.evidenceTier] ?? NOT_VERIFIED}
                    </span>
                    {TIER_DETAIL[temple.evidenceTier] && (
                      <span className="tp-tier-sub">
                        {TIER_DETAIL[temple.evidenceTier]}
                      </span>
                    )}
                  </dd>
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
                  const value = clean(row.value);
                  return (
                    <div key={row.label}>
                      <dt>{row.label}</dt>
                      <dd>
                        {value ? (
                          row.isTiming && freshnessLabel ? (
                            <span className="tp-timing-val">
                              <span>{value}</span>
                              <span className="tp-freshness">
                                {freshnessLabel}
                              </span>
                            </span>
                          ) : (
                            value
                          )
                        ) : (
                          NOT_VERIFIED
                        )}
                      </dd>
                    </div>
                  );
                })}
              </dl>
              {isScheduleStale && (
                <p className="tp-stale-note" role="status">
                  Timings last verified {verifiedMonth ?? "previously"} —
                  schedule may be outdated; confirm locally before visiting.
                </p>
              )}
              {!isCommunity && clean(visit.scheduleNotes) && (
                <p className="tp-visit-note">{visit.scheduleNotes}</p>
              )}
              {isScheduleVerified && !clean(visit.scheduleNotes) && (
                <p className="tp-visit-note">
                  Schedule verified from temple records · Confirm festival-day
                  changes locally.
                </p>
              )}
            </section>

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
