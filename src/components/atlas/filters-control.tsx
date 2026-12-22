"use client";

import { Glyph } from "@/components/glyphs/glyph";
import {
  filterLabel,
  OPEN_NOW_FILTER_OPTION,
  type FilterCategory,
} from "@/lib/atlas/filter-options";
import type { AtlasFilters } from "./filters-sheet";
import styles from "@/components/site/site.module.css";

/** The one Filters control, in the omnibox's right edge, with a count of active filters (spec 8.3). */
export function FiltersControl({
  count,
  open,
  onToggle,
  locale,
}: {
  count: number;
  open: boolean;
  onToggle: () => void;
  locale: "en" | "te";
}) {
  const te = locale === "te";
  return (
    <button
      type="button"
      lang={te ? "te" : undefined}
      className={styles.filtersButton}
      aria-expanded={open}
      aria-label={
        count > 0
          ? te
            ? `వడపోతలు, ${count} ఎంచుకున్నవి`
            : `Filters, ${count} active`
          : te
            ? "వడపోతలు"
            : "Filters"
      }
      onClick={onToggle}
    >
      <Glyph name="filter" size={18} />
      <span
        className={styles.filtersLabel}
        lang={te ? "te" : undefined}
        aria-hidden="true"
      >
        {te ? "వడపోత" : "Filters"}
      </span>
      {count > 0 ? (
        <span className={styles.filtersCount} aria-hidden="true">
          {count}
        </span>
      ) : null}
    </button>
  );
}

/** Active filters as removable tokens, with "Clear all" at the end. Renders nothing with none set. */
export function FilterTokens({
  filters,
  onRemove,
  onRemoveOpenNow,
  onClear,
  locale,
  className,
}: {
  filters: AtlasFilters;
  onRemove: (category: FilterCategory, value: string) => void;
  onRemoveOpenNow?: () => void;
  onClear: () => void;
  locale: "en" | "te";
  className?: string;
}) {
  const te = locale === "te";
  const items: Array<{ category: FilterCategory; value: string }> = [
    ...filters.tradition.map((value) => ({
      category: "tradition" as const,
      value,
    })),
    ...filters.setting.map((value) => ({
      category: "setting" as const,
      value,
    })),
    ...filters.facility.map((value) => ({
      category: "facility" as const,
      value,
    })),
  ];
  const hasOpenNow = Boolean(filters.openNow);
  if (items.length === 0 && !hasOpenNow) return null;
  const openNowLabel = te
    ? OPEN_NOW_FILTER_OPTION.te
    : OPEN_NOW_FILTER_OPTION.en;
  return (
    <div
      className={`${styles.tokens} ${className ?? ""}`}
      role="group"
      lang={te ? "te" : undefined}
      aria-label={te ? "ఎంచుకున్న వడపోతలు" : "Active filters"}
    >
      {hasOpenNow && (
        <button
          key="openNow:true"
          type="button"
          className={styles.token}
          onClick={() => onRemoveOpenNow?.()}
          aria-label={
            te ? `${openNowLabel} తొలగించు` : `Remove ${openNowLabel}`
          }
        >
          <span>{openNowLabel}</span>
          <Glyph name="close" size={14} />
        </button>
      )}
      {items.map(({ category, value }) => {
        const label = filterLabel(category, value, locale);
        return (
          <button
            key={`${category}:${value}`}
            type="button"
            className={styles.token}
            onClick={() => onRemove(category, value)}
            aria-label={te ? `${label} తొలగించు` : `Remove ${label}`}
          >
            <span>{label}</span>
            <Glyph name="close" size={14} />
          </button>
        );
      })}
      <button
        type="button"
        lang={te ? "te" : undefined}
        className={styles.clearAll}
        onClick={onClear}
      >
        {te ? "అన్నీ తొలగించు" : "Clear all"}
      </button>
    </div>
  );
}
