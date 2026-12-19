"use client";

import { useState } from "react";
import { Glyph } from "@/components/glyphs/glyph";
import { useSavedPlaces } from "@/context/SavedPlacesContext";
import { useLanguage } from "@/context/LanguageContext";

const BUTTON_BASE =
  "w-11 h-11 inline-flex items-center justify-center rounded-[4px] border cursor-pointer p-0 transition-colors";

/** Save and Share for the temple page. The only client code on the canonical page. */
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
    <div className="inline-flex gap-2.5 items-center">
      <button
        type="button"
        onClick={() => toggleSave(key)}
        aria-label={
          saved ? t("actions_remove_saved") : t("actions_save_temple")
        }
        aria-pressed={saved}
        className={`${BUTTON_BASE} ${
          saved
            ? "bg-accent-soft border-accent text-accent"
            : "bg-surface border-border-hover text-text-primary hover:bg-canvas"
        }`}
      >
        <Glyph name="save" size={20} />
      </button>
      <button
        type="button"
        onClick={handleShare}
        aria-label={t("actions_copy_link")}
        className={`${BUTTON_BASE} bg-surface border-border-hover text-text-primary hover:bg-canvas`}
      >
        <Glyph name="share" size={20} />
      </button>
      <span
        role="status"
        aria-live="polite"
        className="text-[13px] text-text-muted"
      >
        {copied ? t("actions_link_copied") : ""}
      </span>
    </div>
  );
}
