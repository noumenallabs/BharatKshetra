"use client";

import { useState } from "react";
import { Glyph } from "@/components/glyphs/glyph";
import { useSavedPlaces } from "@/context/SavedPlacesContext";
import { useLanguage } from "@/context/LanguageContext";

const BUTTON_STYLE = {
  width: 44,
  height: 44,
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  borderRadius: 3,
  border: "1px solid var(--color-bk-rule-strong)",
  background: "var(--color-bk-sheet)",
  color: "var(--color-bk-ink)",
  cursor: "pointer",
  padding: 0,
} as const;

/** Save and Share for the temple page. */
export function TempleActions({
  templeId,
  templeSlug,
}: {
  templeId: string;
  templeSlug: string;
}) {
  const { isSaved, toggleSave } = useSavedPlaces();
  const { t } = useLanguage();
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
        aria-label={
          saved ? t("actions_remove_saved") : t("actions_save_temple")
        }
        aria-pressed={saved}
        style={{
          ...BUTTON_STYLE,
          ...(saved
            ? {
                background: "var(--color-bk-verm-soft)",
                borderColor: "var(--color-bk-verm)",
                color: "var(--color-bk-verm)",
              }
            : {}),
        }}
      >
        <Glyph name="save" size={20} />
      </button>
      <button
        type="button"
        onClick={handleShare}
        aria-label={t("actions_copy_link")}
        style={BUTTON_STYLE}
      >
        <Glyph name="share" size={20} />
      </button>
      <span
        role="status"
        aria-live="polite"
        style={{ fontSize: 13, color: "var(--color-bk-ink-3)" }}
      >
        {copied ? t("actions_link_copied") : ""}
      </span>
    </div>
  );
}
