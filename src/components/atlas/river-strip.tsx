import type { RiverTemple } from "@/lib/atlas/river-follow";
import styles from "./river-strip.module.css";

interface RiverStripProps {
  lengthKm: number;
  temples: readonly Pick<RiverTemple, "id" | "alongKm" | "prominence">[];
  riverName: string;
  mouthKind: "sea" | "confluence";
}

const TICK: Record<string, { h: number; w: number }> = {
  flagship: { h: 16, w: 1.4 },
  standard: { h: 10, w: 1 },
};
const TICK_LOCAL = { h: 6, w: 0.8 };
const W = 340;
const PAD = 6;

/**
 * Where a river's temples sit along it, source on the left: one tick per temple, taller for
 * major shrines. Fills from the temples' positions, nothing drawn by hand (spec 5.17).
 */
export function RiverStrip({
  lengthKm,
  temples,
  riverName,
  mouthKind,
}: RiverStripProps) {
  const span = lengthKm > 0 ? lengthKm : 1;
  return (
    <svg
      className={styles.strip}
      viewBox={`0 0 ${W} 42`}
      role="img"
      aria-label={`Where the ${temples.length} temples sit along the ${riverName}, source on the left`}
    >
      <line className={styles.river} x1={PAD} y1={22} x2={W - PAD} y2={22} />
      {temples.map((t) => {
        const tick = TICK[t.prominence] ?? TICK_LOCAL;
        const x = PAD + ((W - 2 * PAD) * Math.min(t.alongKm, span)) / span;
        return (
          <line
            key={t.id}
            className={styles.tick}
            x1={x}
            y1={22 - tick.h}
            x2={x}
            y2={22}
            strokeWidth={tick.w}
          />
        );
      })}
      <text className={styles.label} x={PAD} y={38}>
        Source
      </text>
      <text className={styles.label} x={W - PAD} y={38} textAnchor="end">
        {mouthKind === "sea" ? "Sea" : "Confluence"}
      </text>
    </svg>
  );
}
