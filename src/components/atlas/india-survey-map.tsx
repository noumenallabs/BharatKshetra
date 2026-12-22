/**
 * Survey-atlas map of India as an inline SVG. Pure server-renderable: no hooks,
 * no client JS, no MapLibre. Geometry comes from the generated
 * `src/lib/geo/india-survey-map.json` (projected once, in `project.ts`).
 */
import survey from "@/lib/geo/india-survey-map.json";
import { clusterPoints } from "@/lib/geo/cluster";
import { MAP_H, MAP_W, projectLatLng } from "@/lib/geo/project";

export interface SurveyPin {
  id: string;
  lat: number;
  lng: number;
  label: string;
  /** Short marker text, e.g. "I" or "3". Omit for a plain dot. */
  token?: string;
  href?: string;
  selected?: boolean;
  /** Larger marker for the principal sites of a set. */
  major?: boolean;
}

export interface IndiaSurveyMapProps {
  pins?: SurveyPin[];
  variant?: "full" | "locator";
  className?: string;
  title?: string;
  /** Draw a dashed line linking the pins in order. */
  route?: boolean;
  /**
   * Cluster radius in viewBox units. Pins whose projected positions fall
   * within this distance of each other merge into one count token.
   * 0 (default) disables clustering.
   */
  cluster?: number;
  /** Draw each unclustered pin's label beside its marker. Default false. */
  labels?: boolean;
}

interface PlacedPin {
  id: string;
  x: number;
  y: number;
  pin: SurveyPin;
}

const ARABIAN_LABEL_FALLBACK: readonly [number, number] = [66, 560];

const PIN_R = 13;
const MAJOR_PIN_R = 15;
const HIT_R = 22;
const LABEL_RIGHT_EDGE = 560;

/** Graticule anchors that fall inside the frame (others sit off-canvas). */
function inFrame(x: number, y: number): boolean {
  return x >= 0 && x <= MAP_W && y >= 0 && y <= MAP_H;
}

function SurveyPinMark({ pin, x, y }: PlacedPin) {
  const selected = pin.selected === true;
  const fill = selected ? "var(--color-accent)" : "var(--color-surface)";
  const ink = selected ? "var(--color-surface)" : "var(--color-text-primary)";
  const major = pin.major === true;

  const body = (
    <>
      {pin.href ? <circle r={HIT_R} fill="transparent" /> : null}
      {pin.token ? (
        <>
          <circle
            r={major ? MAJOR_PIN_R : PIN_R}
            fill={fill}
            stroke="var(--color-text-primary)"
            strokeWidth={major ? 1.8 : 1.2}
          />
          <text
            textAnchor="middle"
            dominantBaseline="central"
            fontFamily="var(--font-sans)"
            fontSize={12}
            fontWeight={600}
            fill={ink}
            className="tabular-nums"
          >
            {pin.token}
          </text>
        </>
      ) : (
        <circle
          r={major ? 7 : 5}
          fill={selected ? "var(--color-accent)" : "var(--color-text-primary)"}
          stroke="var(--color-surface)"
          strokeWidth={1.2}
        />
      )}
      <title>{pin.label}</title>
    </>
  );

  return (
    <g transform={`translate(${x.toFixed(2)} ${y.toFixed(2)})`}>
      {pin.href ? (
        <a href={pin.href} aria-label={pin.label}>
          {body}
        </a>
      ) : (
        <g>{body}</g>
      )}
    </g>
  );
}

/** A group of pins drawn as one count token. */
function ClusterMark({
  members,
  x,
  y,
}: {
  members: PlacedPin[];
  x: number;
  y: number;
}) {
  const selected = members.some((m) => m.pin.selected === true);
  const labels = members.map((m) => m.pin.label).join(", ");
  const first = members[0]?.pin.href;
  const sharedHref =
    first !== undefined && members.every((m) => m.pin.href === first)
      ? first
      : undefined;

  const body = (
    <>
      {sharedHref ? <circle r={HIT_R} fill="transparent" /> : null}
      <circle
        r={PIN_R + 2}
        fill="var(--color-text-primary)"
        stroke={selected ? "var(--color-accent)" : "var(--color-surface)"}
        strokeWidth={selected ? 3 : 1.5}
      />
      <text
        textAnchor="middle"
        dominantBaseline="central"
        fontFamily="var(--font-sans)"
        fontSize={12}
        fontWeight={600}
        fill="var(--color-surface)"
        className="tabular-nums"
      >
        {members.length}
      </text>
      <title>{labels}</title>
    </>
  );

  return (
    <g transform={`translate(${x.toFixed(2)} ${y.toFixed(2)})`}>
      {sharedHref ? (
        <a href={sharedHref} aria-label={labels}>
          {body}
        </a>
      ) : (
        <g>{body}</g>
      )}
    </g>
  );
}

/** Label beside an unclustered pin, on whichever side placeLabels chose. */
function PinLabel({ pin, x, y, flip }: PlacedPin & { flip: boolean }) {
  return (
    <text
      x={flip ? x - 18 : x + 18}
      y={y + 4}
      textAnchor={flip ? "end" : "start"}
      fontFamily="var(--font-sans)"
      fontSize={12}
      fill="var(--color-text-secondary)"
      stroke="var(--color-surface)"
      strokeWidth={3}
      paintOrder="stroke"
    >
      {pin.label}
    </text>
  );
}

interface Box {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}
const MARK_R = 16;
// Approximate advance of 12px Anek Latin; good enough for collision tests.
const CHAR_W = 6.4;

function labelBox(x: number, y: number, label: string, flip: boolean): Box {
  const w = label.length * CHAR_W;
  return flip
    ? { x0: x - 18 - w, y0: y - 9, x1: x - 14, y1: y + 7 }
    : { x0: x + 14, y0: y - 9, x1: x + 18 + w, y1: y + 7 };
}

function hits(b: Box, c: Box): boolean {
  return b.x0 < c.x1 && b.x1 > c.x0 && b.y0 < c.y1 && b.y1 > c.y0;
}

/**
 * Pick a side for each label: right by default, left near the right edge,
 * and the other side when the first choice would cover another marker or
 * an already placed label. If both sides collide, keep the default.
 */
function placeLabels(
  singles: PlacedPin[],
  markers: Array<{ x: number; y: number }>,
): boolean[] {
  const obstacles: Box[] = markers.map((m) => ({
    x0: m.x - MARK_R,
    y0: m.y - MARK_R,
    x1: m.x + MARK_R,
    y1: m.y + MARK_R,
  }));
  const placed: Box[] = [];
  return singles.map((p) => {
    const preferred = p.x > LABEL_RIGHT_EDGE;
    const fits = (flip: boolean) => {
      const b = labelBox(p.x, p.y, p.pin.label, flip);
      if (b.x0 < 0 || b.x1 > MAP_W) return null;
      const own = (o: Box) =>
        Math.abs((o.x0 + o.x1) / 2 - p.x) < 0.5 &&
        Math.abs((o.y0 + o.y1) / 2 - p.y) < 0.5;
      if (obstacles.some((o) => !own(o) && hits(b, o))) return null;
      if (placed.some((o) => hits(b, o))) return null;
      return b;
    };
    const first = fits(preferred);
    const second = first ? null : fits(!preferred);
    const flip = first ? preferred : second ? !preferred : preferred;
    placed.push(first ?? second ?? labelBox(p.x, p.y, p.pin.label, preferred));
    return flip;
  });
}

/** Locator variant: plain dots only, no tokens. */
function LocatorPinMark({ pin, x, y }: PlacedPin) {
  const selected = pin.selected === true;
  const dot = (
    <>
      <circle
        r={7}
        fill={selected ? "var(--color-accent)" : "var(--color-text-primary)"}
        stroke="var(--color-surface)"
        strokeWidth={1.2}
      />
      <title>{pin.label}</title>
    </>
  );
  return (
    <g transform={`translate(${x.toFixed(2)} ${y.toFixed(2)})`}>
      {pin.href ? (
        <a href={pin.href} aria-label={pin.label}>
          <circle r={HIT_R} fill="transparent" />
          {dot}
        </a>
      ) : (
        <g>{dot}</g>
      )}
    </g>
  );
}

export function IndiaSurveyMap({
  pins = [],
  variant = "full",
  className,
  title,
  route = false,
  cluster = 0,
  labels = false,
}: IndiaSurveyMapProps) {
  const isFull = variant === "full";
  const idBase = `bk-survey-${variant}`;
  const landId = `${idBase}-land`;
  const { seas, scale500, gl } = survey;

  const placed: PlacedPin[] = pins.map((pin) => {
    const { x, y } = projectLatLng(pin.lat, pin.lng);
    return { id: pin.id, x, y, pin };
  });

  const routePoints = placed
    .map((p) => `${p.x.toFixed(2)},${p.y.toFixed(2)}`)
    .join(" ");

  // Keep degree labels off the frame edges so their text is not clipped.
  const lonLabels = gl.lon.filter(
    ([, x, y]) => x >= 24 && x <= MAP_W - 36 && y <= MAP_H - 8,
  );
  const latLabels = gl.lat.filter(
    ([, x, y]) => x >= 0 && x <= MAP_W - 48 && y >= 24 && y <= MAP_H,
  );

  // The generated Arabian Sea anchor sits off the frame (x < 0); use an
  // in-frame point over the open sea instead.
  const arabian = inFrame(seas.arabian[0], seas.arabian[1])
    ? seas.arabian
    : ARABIAN_LABEL_FALLBACK;

  // Clustering (radius 0 means one cluster per pin, i.e. no merging).
  const clusters =
    cluster > 0
      ? clusterPoints(placed, cluster)
      : placed.map((p) => ({ x: p.x, y: p.y, members: [p] }));
  const singles = clusters
    .filter((c) => c.members.length === 1)
    .map((c) => c.members[0]);
  const groups = clusters.filter((c) => c.members.length > 1);

  const pinMarks = singles.map((p) => <SurveyPinMark key={p.id} {...p} />);
  const clusterMarks = groups.map((c, i) => (
    <ClusterMark key={`cluster-${i}`} members={c.members} x={c.x} y={c.y} />
  ));
  const labelSides = labels
    ? placeLabels(singles, [
        ...singles,
        ...groups.map((g) => ({ x: g.x, y: g.y })),
      ])
    : [];
  const labelMarks = labels
    ? singles.map((p, i) => (
        <PinLabel key={`label-${p.id}`} {...p} flip={labelSides[i]} />
      ))
    : null;

  const hasInteractivePins =
    singles.some((p) => Boolean(p.pin.href)) ||
    groups.some((c) => {
      const firstHref = c.members[0]?.pin.href;
      return (
        Boolean(firstHref) && c.members.every((m) => m.pin.href === firstHref)
      );
    });

  return (
    <svg
      viewBox={`0 0 ${MAP_W} ${MAP_H}`}
      role={hasInteractivePins ? "group" : "img"}
      aria-label={title ?? "Map of India"}
      className={
        className ? `block h-auto w-full ${className}` : "block h-auto w-full"
      }
    >
      <defs>
        <path id={landId} d={survey.land} />
      </defs>

      {/* 1. sea */}
      <rect
        x={0}
        y={0}
        width={MAP_W}
        height={MAP_H}
        fill="var(--color-map-sea)"
      />

      {/* 2. waterlines around the coast */}
      <use
        href={`#${landId}`}
        fill="none"
        stroke="var(--color-map-water)"
        strokeOpacity={0.18}
        strokeWidth={18}
      />
      <use
        href={`#${landId}`}
        fill="none"
        stroke="var(--color-map-water)"
        strokeOpacity={0.1}
        strokeWidth={9}
      />

      {/* 3. neighbouring countries */}
      <path
        d={survey.neighbours}
        fill="var(--color-surface-alt)"
        stroke="var(--color-border-strong)"
        strokeWidth={0.6}
      />

      {/* 4. graticule */}
      {isFull ? (
        <>
          <path
            d={survey.graticule}
            fill="none"
            stroke="var(--color-border)"
            strokeWidth={0.5}
          />
          <g
            fill="var(--color-text-muted)"
            fontFamily="var(--font-sans)"
            fontSize={10}
          >
            {lonLabels.map(([lon, x, y]) => (
              <text key={`lon-${lon}`} x={x} y={y - 6} textAnchor="middle">
                {lon}°E
              </text>
            ))}
            {latLabels.map(([lat, x, y]) => (
              <text key={`lat-${lat}`} x={x + 4} y={y - 3} textAnchor="start">
                {lat}°N
              </text>
            ))}
          </g>
        </>
      ) : null}

      {/* 5. land */}
      <use href={`#${landId}`} fill="var(--color-surface)" stroke="none" />

      {/* 6. internal state boundaries */}
      <path
        d={survey.states}
        fill="none"
        stroke="var(--color-border-strong)"
        strokeWidth={0.7}
      />

      {/* 7. rivers */}
      <path
        d={survey.rivers}
        fill="none"
        stroke="var(--color-map-water)"
        strokeWidth={0.8}
        strokeOpacity={0.55}
      />

      {/* 8. land outline */}
      <use
        href={`#${landId}`}
        fill="none"
        stroke="var(--color-text-secondary)"
        strokeWidth={1.1}
      />

      {/* 9. sea labels */}
      {isFull ? (
        <g
          fill="var(--color-text-muted)"
          fontFamily="var(--font-sans)"
          fontSize={13}
          fontStyle="italic"
          textAnchor="middle"
        >
          <text x={arabian[0]} y={arabian[1]}>
            Arabian Sea
          </text>
          <text x={seas.bengal[0]} y={seas.bengal[1]}>
            Bay of Bengal
          </text>
        </g>
      ) : null}

      {/* 10. scale bar */}
      {isFull ? (
        <g
          transform="translate(24 872)"
          stroke="var(--color-text-secondary)"
          fill="var(--color-text-secondary)"
          strokeWidth={1}
          fontFamily="var(--font-sans)"
          fontSize={11}
        >
          <line x1={0} y1={0} x2={scale500} y2={0} />
          <line x1={0} y1={-5} x2={0} y2={5} />
          <line x1={scale500} y1={-5} x2={scale500} y2={5} />
          <text x={0} y={-8} stroke="none">
            500 km
          </text>
        </g>
      ) : null}

      {/* 11. route (links individual pins, never clusters) */}
      {route && placed.length > 1 ? (
        <polyline
          points={routePoints}
          fill="none"
          stroke="var(--color-accent)"
          strokeWidth={1.4}
          strokeDasharray="4 4"
        />
      ) : null}

      {/* 12. pins and clusters */}
      <g>
        {isFull
          ? pinMarks
          : singles.map((p) => <LocatorPinMark key={p.id} {...p} />)}
        {clusterMarks}
      </g>

      {/* 13. labels, drawn last so halos never cover a neighbouring marker */}
      {labelMarks ? <g>{labelMarks}</g> : null}
    </svg>
  );
}

export default IndiaSurveyMap;
