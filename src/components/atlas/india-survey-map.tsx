/**
 * Survey-atlas map of India as an inline SVG. Pure server-renderable: no hooks,
 * no client JS, no MapLibre. Geometry comes from the generated
 * `src/lib/geo/india-survey-map.json` (projected once, in `project.ts`).
 */
import survey from "@/lib/geo/india-survey-map.json";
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
}

export interface IndiaSurveyMapProps {
  pins?: SurveyPin[];
  variant?: "full" | "locator";
  className?: string;
  title?: string;
  /** Draw a dashed line linking the pins in order. */
  route?: boolean;
}

const ARABIAN_LABEL_FALLBACK: readonly [number, number] = [66, 560];

const PIN_R = 13;
const HIT_R = 22;

/** Graticule anchors that fall inside the frame (others sit off-canvas). */
function inFrame(x: number, y: number): boolean {
  return x >= 0 && x <= MAP_W && y >= 0 && y <= MAP_H;
}

function SurveyPinMark({ pin }: { pin: SurveyPin }) {
  const { x, y } = projectLatLng(pin.lat, pin.lng);
  const selected = pin.selected === true;
  const fill = selected ? "var(--color-bk-verm)" : "var(--color-bk-sheet)";
  const ink = selected ? "var(--color-bk-sheet)" : "var(--color-bk-ink)";

  const body = (
    <>
      {pin.href ? <circle r={HIT_R} fill="transparent" /> : null}
      {pin.token ? (
        <>
          <circle
            r={PIN_R}
            fill={fill}
            stroke="var(--color-bk-ink)"
            strokeWidth={1.2}
          />
          <text
            textAnchor="middle"
            dominantBaseline="central"
            fontFamily="var(--font-sans)"
            fontSize={12}
            fontWeight={600}
            fill={ink}
            style={{ fontVariantNumeric: "tabular-nums" }}
          >
            {pin.token}
          </text>
        </>
      ) : (
        <circle
          r={5}
          fill={selected ? "var(--color-bk-verm)" : "var(--color-bk-ink)"}
          stroke="var(--color-bk-sheet)"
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

export function IndiaSurveyMap({
  pins = [],
  variant = "full",
  className,
  title,
  route = false,
}: IndiaSurveyMapProps) {
  const isFull = variant === "full";
  const idBase = `bk-survey-${variant}`;
  const landId = `${idBase}-land`;
  const { seas, scale500, gl } = survey;

  const routePoints = pins
    .map((p) => {
      const { x, y } = projectLatLng(p.lat, p.lng);
      return `${x.toFixed(2)},${y.toFixed(2)}`;
    })
    .join(" ");

  // Keep degree labels off the frame edges so their text is not clipped.
  const lonLabels = gl.lon.filter(([, x, y]) => x >= 24 && x <= MAP_W - 36 && y <= MAP_H - 8);
  const latLabels = gl.lat.filter(([, x, y]) => x >= 0 && x <= MAP_W - 48 && y >= 24 && y <= MAP_H);

  // The generated Arabian Sea anchor sits off the frame (x < 0); use an
  // in-frame point over the open sea instead.
  const arabian = inFrame(seas.arabian[0], seas.arabian[1])
    ? seas.arabian
    : ARABIAN_LABEL_FALLBACK;

  const pinMarks = pins.map((pin) => <SurveyPinMark key={pin.id} pin={pin} />);

  return (
    <svg
      viewBox={`0 0 ${MAP_W} ${MAP_H}`}
      role="img"
      aria-label={title ?? "Map of India"}
      className={className}
      style={{ width: "100%", height: "auto", display: "block" }}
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
        fill="var(--color-bk-sea)"
      />

      {/* 2. waterlines around the coast */}
      <use
        href={`#${landId}`}
        fill="none"
        stroke="var(--color-bk-water)"
        strokeOpacity={0.18}
        strokeWidth={18}
      />
      <use
        href={`#${landId}`}
        fill="none"
        stroke="var(--color-bk-water)"
        strokeOpacity={0.1}
        strokeWidth={9}
      />

      {/* 3. neighbouring countries */}
      <path
        d={survey.neighbours}
        fill="var(--color-bk-neighbour)"
        stroke="var(--color-bk-rule-strong)"
        strokeWidth={0.6}
      />

      {/* 4. graticule */}
      {isFull ? (
        <>
          <path
            d={survey.graticule}
            fill="none"
            stroke="var(--color-bk-rule)"
            strokeWidth={0.5}
          />
          <g
            fill="var(--color-bk-ink-3)"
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
      <use href={`#${landId}`} fill="var(--color-bk-sheet)" stroke="none" />

      {/* 6. internal state boundaries */}
      <path
        d={survey.states}
        fill="none"
        stroke="var(--color-bk-state-line)"
        strokeWidth={0.7}
      />

      {/* 7. rivers */}
      <path
        d={survey.rivers}
        fill="none"
        stroke="var(--color-bk-water)"
        strokeWidth={0.8}
        strokeOpacity={0.55}
      />

      {/* 8. land outline */}
      <use
        href={`#${landId}`}
        fill="none"
        stroke="var(--color-bk-ink-2)"
        strokeWidth={1.1}
      />

      {/* 9. sea labels */}
      {isFull ? (
        <g
          fill="var(--color-bk-ink-3)"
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
          stroke="var(--color-bk-ink-2)"
          fill="var(--color-bk-ink-2)"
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

      {/* 11. route */}
      {route && pins.length > 1 ? (
        <polyline
          points={routePoints}
          fill="none"
          stroke="var(--color-bk-verm)"
          strokeWidth={1.4}
          strokeDasharray="4 4"
        />
      ) : null}

      {/* 12. pins */}
      <g>
        {isFull
          ? pinMarks
          : pins.map((pin) => (
              <LocatorPinMark key={pin.id} pin={pin} />
            ))}
      </g>
    </svg>
  );
}

/** Locator variant: plain dots only, no tokens. */
function LocatorPinMark({ pin }: { pin: SurveyPin }) {
  const { x, y } = projectLatLng(pin.lat, pin.lng);
  const selected = pin.selected === true;
  const dot = (
    <>
      <circle
        r={7}
        fill={selected ? "var(--color-bk-verm)" : "var(--color-bk-ink)"}
        stroke="var(--color-bk-sheet)"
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

export default IndiaSurveyMap;
