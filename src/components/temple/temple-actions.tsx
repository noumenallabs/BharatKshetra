"use client";

import { useState } from "react";
import { Glyph } from "@/components/glyphs/glyph";
import { useSavedPlaces } from "@/context/SavedPlacesContext";

const BUTTON_STYLE = {
  width: 44,
  height: 44,
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  borderRadius: 3,
  border: "1px solid var(--color-border-muted)",
  background: "var(--color-surface)",
  color: "var(--color-text-primary)",
  cursor: "pointer",
  padding: 0,
} as const;

/** Save and Share for the temple page. The only client code on the canonical page. */
export function TempleActions({
  templeId,
  templeSlug,
}: {
  templeId: string;
  templeSlug: string;
}) {
  const { isSaved, toggleSave } = useSavedPlaces();
  const key = templeId || templeSlug;
  const saved = isSaved(templeId) || isSaved(templeSlug);
  const [copied, setCopied] = useState(false);

  const handleShare = () => {
    if (typeof window === "undefined") return;
    navigator.clipboard?.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 3000);
  };

  return (
    <div style={{ display: "inline-flex", gap: 10, alignItems: "center" }}>
      <button
        type="button"
        onClick={() => toggleSave(key)}
        aria-label={saved ? "Remove from saved places" : "Save this temple"}
        aria-pressed={saved}
        style={{
          ...BUTTON_STYLE,
          ...(saved
            ? {
                background: "var(--color-accent-soft)",
                borderColor: "var(--color-accent)",
                color: "var(--color-accent)",
              }
            : {}),
        }}
      >
        <Glyph name="save" size={20} />
      </button>
      <button
        type="button"
        onClick={handleShare}
        aria-label="Copy link to this temple"
        style={BUTTON_STYLE}
      >
        <Glyph name="share" size={20} />
      </button>
      <span
        role="status"
        aria-live="polite"
        style={{ fontSize: 13, color: "var(--color-text-muted)" }}
      >
        {copied ? "Link copied" : ""}
      </span>
    </div>
  );
}
