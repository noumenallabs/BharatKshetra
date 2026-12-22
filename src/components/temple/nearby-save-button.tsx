"use client";

import { Glyph } from "@/components/glyphs/glyph";
import { useSavedPlaces } from "@/context/SavedPlacesContext";
import { useOptionalLanguage } from "@/context/LanguageContext";

const BUTTON_BASE =
  "w-11 h-11 shrink-0 inline-flex items-center justify-center rounded-[4px] border cursor-pointer p-0 transition-colors";

/**
 * Isolated client quick-save toggle for nearby temple cards on the server-rendered
 * canonical temple page. Matches the 44px touch target and SavedPlacesContext pattern
 * of `TempleActions`.
 */
export function NearbySaveButton({
  templeId,
  templeSlug,
  templeName,
}: {
  templeId: string;
  templeSlug: string;
  templeName: string;
}) {
  const { isSaved, toggleSave } = useSavedPlaces();
  const { language, t } = useOptionalLanguage();
  const key = templeSlug || templeId;
  const saved = isSaved(key) || (templeId !== key && isSaved(templeId));
  const isTe = language === "te";

  const label = isTe
    ? `${saved ? t("actions_remove_saved") : t("actions_save_temple")}: ${templeName}`
    : saved
      ? `Remove ${templeName} from saved`
      : `Save ${templeName}`;

  return (
    <button
      type="button"
      lang={isTe ? "te" : undefined}
      onClick={() => toggleSave(key)}
      aria-label={label}
      aria-pressed={saved}
      title={label}
      className={`${BUTTON_BASE} ${
        saved
          ? "bg-accent-soft border-accent text-accent"
          : "bg-surface border-border-hover text-text-muted hover:text-text-primary hover:bg-canvas"
      }`}
    >
      <Glyph
        name="save"
        size={18}
        style={saved ? { fill: "currentColor" } : undefined}
      />
    </button>
  );
}
