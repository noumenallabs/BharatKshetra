import Link from "next/link";
import { Glyph, type GlyphName } from "@/components/glyphs/glyph";
import { IndiaSurveyMap } from "@/components/atlas/india-survey-map";
import { EvidenceRibbon } from "@/components/evidence/evidence-ribbon";
import { TempleActions } from "./temple-actions";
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
const EVIDENCE_LANES = [
  {
    key: "inscription",
    label: "Inscription & official record",
    glyph: "inscription" as GlyphName,
    iconClass: styles.laneInscription,
    kinds: ["official_record", "inscription"],
  },
  {
    key: "scholarship",
    label: "Scholarly interpretation",
    glyph: "scholarship" as GlyphName,
    iconClass: styles.laneScholarship,
    kinds: ["scholarly_interpretation"],
  },
  {
    key: "tradition",
    label: "Oral tradition",
    glyph: "tradition" as GlyphName,
    iconClass: styles.laneTradition,
    kinds: ["oral_tradition"],
  },
] as const;

const TIER_TEXT: Record<TempleDetail["evidenceTier"], string> = {
  governed: "Editorially reviewed",
  source_attributed: "Source attributed",
  community_attributed: "Community pin, not yet reviewed",
};

const NOT_VERIFIED = <span className={styles.missing}>Not yet verified</span>;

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

  const visitRows: Array<{ label: string; value: string | undefined }> = [
    { label: "Morning hours", value: visit.morning },
    { label: "Evening hours", value: visit.evening },
    { label: "Best window", value: visit.bestWindow },
    { label: "Etiquette", value: visit.etiquette },
    { label: "Accessibility", value: visit.accessibility },
    { label: "Getting there", value: visit.transport },
  ];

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

        <div className={styles.grid}>
          <main className={styles.main}>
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
                  <dd>{TIER_TEXT[temple.evidenceTier] ?? NOT_VERIFIED}</dd>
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
                Dated bars come from named periods in the claims; tradition is
                undated.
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
                <p className={styles.note}>No dated evidence yet.</p>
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
              <dl className={styles.dl}>
                {visitRows.map((row) => (
                  <div key={row.label}>
                    <dt>{row.label}</dt>
                    <dd>{clean(row.value) ?? NOT_VERIFIED}</dd>
                  </div>
                ))}
              </dl>
            </section>

            <section className={styles.sec} aria-labelledby="tp-sources">
              <h2 id="tp-sources" className={styles.h2}>
                Sources
              </h2>
              <p className={`${styles.overview} ${styles.overviewCompact}`}>
                Source status: {temple.sourceStatus}.
              </p>
              <div className={styles.linkRow}>
                <Link
                  className={styles.link}
                  href={`/corrections?templeId=${temple.id}&temple=${temple.slug}`}
                >
                  Suggest a correction
                </Link>
              </div>
            </section>
          </main>

          <aside className={styles.aside} aria-label="Location">
            <div className={`${styles.card} ${styles.asideMap}`}>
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
