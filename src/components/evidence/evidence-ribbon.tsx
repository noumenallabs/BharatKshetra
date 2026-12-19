import { Glyph, type GlyphName } from "@/components/glyphs/glyph";
import { translate } from "@/lib/i18n/dictionary";
import type { Language } from "@/types";
import {
  buildRibbon,
  claimsWord,
  describeRibbon,
  formatYear,
  spanRange,
  spanTitle,
  type RibbonHistoryItem,
  type RibbonModel,
  type Span,
} from "@/lib/evidence/ribbon";

// Server-safe: no hooks, no client directive. Renders fully without JS.

const PLOT_LEFT = 104;
const PLOT_RIGHT_PAD = 8;
const HEIGHT = 96;
const AXIS_Y = 80;
const LANE_Y = { inscription: 14, scholarship: 40, tradition: 66 } as const;
const BAR_H = 10;
const LANE_META: Record<
  "inscription" | "scholarship" | "tradition",
  { label: string; glyph: GlyphName; color: string }
> = {
  inscription: {
    label: "Inscription",
    glyph: "inscription",
    color: "var(--color-ev-inscription)",
  },
  scholarship: {
    label: "Scholarship",
    glyph: "scholarship",
    color: "var(--color-ev-scholarship)",
  },
  tradition: {
    label: "Tradition",
    glyph: "tradition",
    color: "var(--color-ev-tradition)",
  },
};

/** Deterministic short hash so server and client markup ids agree. */
function hashId(text: string): string {
  let h = 5381;
  for (let i = 0; i < text.length; i++)
    h = ((h << 5) + h + text.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36);
}

function overlapsAny(span: Span, others: Span[]): boolean {
  return others.some(
    (o) => o !== span && o.start < span.end && span.start < o.end,
  );
}

function tickStep(model: RibbonModel): number {
  return model.axis.ticks.length > 8 ? 2 : 1;
}

export function EvidenceRibbon({
  history,
  width = 560,
  className,
  caption = true,
  idPrefix,
  locale = "en",
}: {
  history: readonly RibbonHistoryItem[];
  width?: number;
  className?: string;
  caption?: boolean;
  idPrefix?: string;
  locale?: Language;
}) {
  const laneLabels: Record<
    "inscription" | "scholarship" | "tradition",
    string
  > = {
    inscription: translate("temple_ribbon_inscription", locale),
    scholarship: translate("temple_ribbon_scholarship", locale),
    tradition: translate("temple_ribbon_tradition", locale),
  };
  const model = buildRibbon(history);
  const summary = describeRibbon(model);
  const prefix = idPrefix ?? `bk-ev-${hashId(summary)}`;
  const hatchId = `${prefix}-hatch`;
  const fadeId = `${prefix}-fade`;
  const maskId = `${prefix}-mask`;

  const plotRight = width - PLOT_RIGHT_PAD;
  const plotW = plotRight - PLOT_LEFT;
  const { from, to } = model.axis;
  const px = (year: number) =>
    PLOT_LEFT + ((year - from) / (to - from)) * plotW;
  const step = tickStep(model);
  const ticks = model.axis.ticks.filter((_, i) => i % step === 0);
  const lastTick = ticks.length - 1;

  const lanes: Array<"inscription" | "scholarship"> = [
    "inscription",
    "scholarship",
  ];
  const lanesWithSpans = {
    inscription: model.lanes.inscription,
    scholarship: model.lanes.scholarship,
  };

  return (
    <div className={className}>
      <svg
        viewBox={`0 0 ${width} ${HEIGHT}`}
        role="img"
        aria-label={summary}
        style={{
          display: "block",
          width: "100%",
          height: "auto",
          fontFamily: "var(--font-sans)",
        }}
      >
        <defs>
          <pattern
            id={hatchId}
            width="4"
            height="4"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(45)"
          >
            <line
              x1="0"
              y1="0"
              x2="0"
              y2="4"
              strokeWidth={1.3}
              style={{ stroke: "var(--color-ev-tradition)" }}
            />
          </pattern>
          <linearGradient id={fadeId} x1="0" x2="1" y1="0" y2="0">
            <stop offset="0" stopColor="white" stopOpacity={0} />
            <stop offset="0.35" stopColor="white" stopOpacity={1} />
          </linearGradient>
          <mask
            id={maskId}
            maskUnits="userSpaceOnUse"
            x={0}
            y={0}
            width={width}
            height={HEIGHT}
          >
            <rect
              x={PLOT_LEFT}
              y={0}
              width={plotW}
              height={HEIGHT}
              fill={`url(#${fadeId})`}
            />
          </mask>
        </defs>

        {/* Gridlines and axis */}
        {model.axis.ticks.map((t) => (
          <line
            key={`g${t}`}
            x1={px(t)}
            x2={px(t)}
            y1={4}
            y2={AXIS_Y}
            strokeWidth={0.6}
            style={{ stroke: "var(--color-border)" }}
          />
        ))}
        <line
          x1={PLOT_LEFT}
          x2={plotRight}
          y1={AXIS_Y}
          y2={AXIS_Y}
          strokeWidth={1}
          style={{ stroke: "var(--color-border-hover)" }}
        />
        {ticks.map((t, i) => (
          <text
            key={`t${t}`}
            x={px(t)}
            y={HEIGHT - 4}
            fontSize={11}
            textAnchor={i === 0 ? "start" : i === lastTick ? "end" : "middle"}
            style={{
              fill: "var(--color-text-muted)",
              fontVariantNumeric: "tabular-nums",
            }}
          >
            {formatYear(t)}
          </text>
        ))}

        {/* Lane labels */}
        {(Object.keys(LANE_META) as Array<keyof typeof LANE_META>).map(
          (key) => {
            const meta = LANE_META[key];
            const y = LANE_Y[key];
            return (
              <g key={`label-${key}`}>
                <g transform={`translate(0 ${y - 8})`}>
                  <Glyph
                    name={meta.glyph}
                    size={16}
                    strokeWidth={1.6}
                    style={{ color: meta.color }}
                  />
                </g>
                <text
                  x={22}
                  y={y + 4.5}
                  fontSize={13}
                  style={{ fill: "var(--color-text-muted)" }}
                >
                  {laneLabels[key]}
                </text>
              </g>
            );
          },
        )}

        {/* Empty or undated-only state: dashed hairlines */}
        {(model.isEmpty || model.isUndatedOnly) &&
          (Object.keys(LANE_Y) as Array<keyof typeof LANE_Y>).map((key) => (
            <line
              key={`empty-${key}`}
              x1={PLOT_LEFT}
              x2={plotRight}
              y1={LANE_Y[key]}
              y2={LANE_Y[key]}
              strokeWidth={1}
              strokeDasharray="3 4"
              style={{ stroke: "var(--color-border-hover)" }}
            />
          ))}

        {/* Dated lanes */}
        {!model.isEmpty &&
          !model.isUndatedOnly &&
          lanes.map((key) => {
            const spans = lanesWithSpans[key];
            const color = LANE_META[key].color;
            const y = LANE_Y[key];
            if (spans.length === 0 && model.undatedCounts[key] > 0) {
              return (
                <g key={`undated-${key}`}>
                  <line
                    x1={PLOT_LEFT}
                    x2={plotRight}
                    y1={y}
                    y2={y}
                    strokeWidth={1}
                    strokeDasharray="3 4"
                    style={{ stroke: color, opacity: 0.55 }}
                  >
                    <title>{`${LANE_META[key].label}, undated · ${claimsWord(model.undatedCounts[key])}`}</title>
                  </line>
                  <text
                    x={plotRight - 4}
                    y={y + 4}
                    fontSize={11}
                    fontStyle="italic"
                    textAnchor="end"
                    style={{
                      fill: color,
                      stroke: "var(--color-surface)",
                      strokeWidth: 3,
                      paintOrder: "stroke",
                    }}
                  >
                    Undated
                  </text>
                </g>
              );
            }
            return spans.map((span) => {
              const x = px(span.start);
              const w = Math.max(px(span.end) - x, 1.5);
              const overlap = overlapsAny(span, spans);
              const showLabel = !overlap && w >= span.label.length * 6.4 + 10;
              return (
                <g key={`${key}-${span.start}-${span.end}-${span.label}`}>
                  <rect
                    x={x}
                    y={y - BAR_H / 2}
                    width={w}
                    height={BAR_H}
                    rx={1}
                    opacity={overlap ? 0.85 : 1}
                    style={{ fill: color }}
                  >
                    <title>{spanTitle(span)}</title>
                  </rect>
                  {showLabel && (
                    <text
                      x={x + 6}
                      y={y + 4}
                      fontSize={11}
                      fontWeight={600}
                      style={{ fill: "var(--color-surface)" }}
                    >
                      {span.label}
                    </text>
                  )}
                </g>
              );
            });
          })}

        {/* Tradition: undated hatched band that fades in from the left */}
        {!model.isEmpty && model.lanes.tradition.present && (
          <g>
            <rect
              x={PLOT_LEFT}
              y={LANE_Y.tradition - 6}
              width={plotW}
              height={12}
              fill={`url(#${hatchId})`}
              mask={`url(#${maskId})`}
              opacity={0.75}
            >
              <title>{`Tradition, undated · ${claimsWord(model.lanes.tradition.count)}`}</title>
            </rect>
            <text
              x={plotRight - 4}
              y={LANE_Y.tradition + 4}
              fontSize={11}
              fontStyle="italic"
              textAnchor="end"
              style={{
                fill: "var(--color-ev-tradition)",
                stroke: "var(--color-surface)",
                strokeWidth: 3,
                paintOrder: "stroke",
              }}
            >
              {translate("temple_ribbon_undated", locale)}
            </text>
          </g>
        )}

        {(model.isEmpty || model.isUndatedOnly) && (
          <text
            x={PLOT_LEFT + plotW / 2}
            y={LANE_Y.scholarship + 4}
            textAnchor="middle"
            fontSize={13}
            fontWeight={600}
            style={{
              fill: "var(--color-text-muted)",
              stroke: "var(--color-surface)",
              strokeWidth: 4,
              paintOrder: "stroke",
            }}
          >
            {model.isEmpty ? (
              translate("temple_evidence_none", locale)
            ) : locale === "te" ? (
              <tspan lang="te">తేదీ లేని ఆధారాలు నమోదయ్యాయి</tspan>
            ) : (
              "Undated claims recorded"
            )}
          </text>
        )}
      </svg>

      <ul className="sr-only">
        {model.lanes.inscription.map((s) => (
          <li key={`sr-i-${s.label}`}>
            {locale === "te"
              ? `${laneLabels.inscription}: ${s.label}, ${spanRange(s)} (${s.count})`
              : `Inscription: ${s.label}, ${spanRange(s)}, ${claimsWord(s.count)}`}
          </li>
        ))}
        {model.undatedCounts.inscription > 0 && (
          <li>{`Inscription: undated, ${claimsWord(model.undatedCounts.inscription)}`}</li>
        )}
        {model.lanes.scholarship.map((s) => (
          <li key={`sr-s-${s.label}`}>
            {locale === "te"
              ? `${laneLabels.scholarship}: ${s.label}, ${spanRange(s)} (${s.count})`
              : `Scholarship: ${s.label}, ${spanRange(s)}, ${claimsWord(s.count)}`}
          </li>
        ))}
        {model.undatedCounts.scholarship > 0 && (
          <li>{`Scholarship: undated, ${claimsWord(model.undatedCounts.scholarship)}`}</li>
        )}
        {model.lanes.tradition.present && (
          <li>
            {locale === "te"
              ? `${laneLabels.tradition}: ${translate("temple_ribbon_undated", locale)} (${model.lanes.tradition.count})`
              : `Tradition: undated, ${claimsWord(model.lanes.tradition.count)}`}
          </li>
        )}
        {model.isEmpty && (
          <li>
            {locale === "te"
              ? translate("temple_evidence_none", locale)
              : "No dated evidence yet"}
          </li>
        )}
      </ul>

      {caption && (
        <p
          className="mt-1.5 text-[13px] text-text-muted"
          style={{ fontVariantNumeric: "tabular-nums" }}
        >
          {locale === "te"
            ? `${model.counts.inscription} ${laneLabels.inscription} · ${model.counts.scholarship} ${laneLabels.scholarship} · ${model.counts.tradition} ${laneLabels.tradition}`
            : `${model.counts.inscription} inscription · ${model.counts.scholarship} scholarly · ${model.counts.tradition} tradition`}
        </p>
      )}
    </div>
  );
}

const SPARK_W = 56;
const SPARK_H = 18;
const SPARK_ROWS = [
  {
    key: "inscription",
    y: 0,
    color: "var(--color-ev-inscription)",
    opacity: 1,
  },
  {
    key: "scholarship",
    y: 7.5,
    color: "var(--color-ev-scholarship)",
    opacity: 1,
  },
  {
    key: "tradition",
    y: 15,
    color: "var(--color-ev-tradition)",
    opacity: 0.28,
  },
] as const;
const SPARK_ROW_H = 3;

export function EvidenceSparkline({
  history,
  className,
}: {
  history: readonly RibbonHistoryItem[];
  className?: string;
}) {
  const model = buildRibbon(history);
  const summary = describeRibbon(model);
  const { from, to } = model.axis;
  const px = (year: number) => ((year - from) / (to - from)) * SPARK_W;

  const rowSpans = (key: "inscription" | "scholarship"): Span[] =>
    model.lanes[key];

  return (
    <svg
      width={SPARK_W}
      height={SPARK_H}
      viewBox={`0 0 ${SPARK_W} ${SPARK_H}`}
      role="img"
      aria-label={summary}
      className={className}
      style={{ display: "block" }}
    >
      <title>{summary}</title>
      {model.isEmpty || model.isUndatedOnly ? (
        <line
          x1={0}
          x2={SPARK_W}
          y1={SPARK_H / 2}
          y2={SPARK_H / 2}
          strokeWidth={1}
          strokeDasharray="1.5 2.5"
          style={{ stroke: "var(--color-border-hover)" }}
        />
      ) : (
        SPARK_ROWS.map((row) => {
          if (row.key === "tradition") {
            if (!model.lanes.tradition.present) return null;
            return (
              <rect
                key="tradition"
                x={0}
                y={row.y}
                width={SPARK_W}
                height={SPARK_ROW_H}
                rx={1}
                opacity={row.opacity}
                style={{ fill: row.color }}
              />
            );
          }
          return rowSpans(row.key).map((span) => {
            const x = px(span.start);
            return (
              <rect
                key={`${row.key}-${span.start}-${span.end}-${span.label}`}
                x={x}
                y={row.y}
                width={Math.max(px(span.end) - x, 1)}
                height={SPARK_ROW_H}
                rx={1}
                style={{ fill: row.color }}
              />
            );
          });
        })
      )}
    </svg>
  );
}
