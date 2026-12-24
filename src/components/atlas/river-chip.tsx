"use client";

import { Glyph } from "@/components/glyphs/glyph";
import { TeluguText } from "@/components/ui/telugu-text";
import type { RiverFollowState } from "@/lib/atlas/river-follow";
import styles from "./river-chip.module.css";

interface RiverChipProps {
  state: RiverFollowState;
  /** Display name while the river loads, from the static list. */
  pendingName: string | null;
  locale: "en" | "te";
  hasFilterTokens?: boolean;
  onDismiss: () => void;
}

/** "Following the Godavari ×": the one control that says a river is followed (spec 5.17). */
export function RiverChip({
  state,
  pendingName,
  locale,
  hasFilterTokens = false,
  onDismiss,
}: RiverChipProps) {
  if (state.status === "idle") return null;
  const name =
    (state.status === "ready" ? state.follow.river.nameEn : pendingName) ??
    "river";
  const te = locale === "te";
  let label;
  if (state.status === "error") {
    label = te ? (
      <TeluguText>నది ఆలయాలను లోడ్ చేయలేకపోయాము</TeluguText>
    ) : (
      `Could not load temples on the ${name}`
    );
  } else if (state.status === "loading") {
    label = te ? (
      <TeluguText>నది వెంట ఆలయాలు…</TeluguText>
    ) : (
      `Finding temples on the ${name}…`
    );
  } else {
    label = te ? (
      <TeluguText>{`${name} వెంట`}</TeluguText>
    ) : (
      `Following the ${name}`
    );
  }
  return (
    <div
      role="status"
      className={`${styles.chip}${hasFilterTokens ? ` ${styles.belowTokens}` : ""}`}
    >
      <span className={styles.label}>{label}</span>
      <button
        type="button"
        lang={te ? "te" : undefined}
        className={styles.close}
        aria-label={te ? "నదిని అనుసరించడం ఆపు" : "Stop following the river"}
        onClick={onDismiss}
      >
        <Glyph name="close" size={16} />
      </button>
    </div>
  );
}
