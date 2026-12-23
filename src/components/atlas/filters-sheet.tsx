"use client";

import { useMemo, useState } from "react";
import { Glyph } from "@/components/glyphs/glyph";
import { SheetDialog, SheetDialogTitle } from "@/components/ui/sheet-dialog";
import { TeluguText } from "@/components/ui/telugu-text";
import { FILTER_GROUPS, type FilterCategory } from "@/lib/atlas/filter-options";
import styles from "./atlas-sheets.module.css";

export interface AtlasFilters {
  tradition: string[];
  setting: string[];
  facility: string[];
  openNow?: boolean;
}

export interface StateChoice {
  slug: string;
  en: string;
  te?: string;
}

interface FiltersSheetProps {
  open: boolean;
  filters: AtlasFilters;
  onFilterChange: (category: FilterCategory, value: string) => void;
  onOpenNowChange?: (openNow: boolean) => void;
  onClear: () => void;
  onClose: () => void;
  locale: "en" | "te";
  /** Current state, or "all". */
  stateSlug: string;
  states: StateChoice[];
  onSelectState: (slug: string) => void;
}

/**
 * Filters (spec 8.3): State as a searchable list, then Tradition, Deity, Setting and visit
 * features. Changes apply at once; on phones "Show temples" closes the sheet.
 */
export function FiltersSheet({
  open,
  filters,
  onFilterChange,
  onOpenNowChange,
  onClear,
  onClose,
  locale,
  stateSlug,
  states,
  onSelectState,
}: FiltersSheetProps) {
  const te = locale === "te";
  const [stateQuery, setStateQuery] = useState("");
  const active =
    filters.tradition.length +
    filters.setting.length +
    filters.facility.length +
    (filters.openNow ? 1 : 0);

  // No list inside the scrolling sheet: with no query, show only All India and the current state;
  // typing narrows the full list to a few matches.
  const visibleStates = useMemo(() => {
    const q = stateQuery.trim().toLowerCase();
    if (!q) {
      return states.filter((s) => s.slug === "all" || s.slug === stateSlug);
    }
    return states
      .filter(
        (s) =>
          s.en.toLowerCase().includes(q) ||
          (s.te ?? "").includes(stateQuery.trim()),
      )
      .slice(0, 8);
  }, [stateQuery, states, stateSlug]);

  return (
    <SheetDialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
      visuallyHiddenTitle={false}
      contentClassName={`${styles.sheet} ${styles.filtersSheet}${open ? ` ${styles.open}` : ""}`}
    >
      <div className={styles.sheetHandle} aria-hidden="true" />
      <div className={styles.filtersSheetHead}>
        <SheetDialogTitle asChild>
          <h2 lang={te ? "te" : undefined}>{te ? "వడపోతలు" : "Filters"}</h2>
        </SheetDialogTitle>
        <button
          type="button"
          lang={te ? "te" : undefined}
          className={styles.filtersSheetClose}
          onClick={onClose}
          aria-label={te ? "మూసివేయండి" : "Close filters"}
        >
          <Glyph name="close" size={20} />
        </button>
      </div>

      <div className={styles.filtersSheetBody}>
        <fieldset className={styles.filterGroup}>
          <legend>
            State
            <TeluguText className={styles.filtersNative}>రాష్ట్రం</TeluguText>
          </legend>
          <input
            type="search"
            lang={te ? "te" : undefined}
            className={styles.filtersStateSearch}
            value={stateQuery}
            onChange={(e) => setStateQuery(e.target.value)}
            placeholder={
              te ? "రాష్ట్రాన్ని వెతకండి" : "Find a state or union territory"
            }
            aria-label={
              te ? "రాష్ట్రాన్ని వెతకండి" : "Find a state or union territory"
            }
          />
          <ul className={styles.filtersStateList}>
            {visibleStates.map((st) => {
              const current = st.slug === stateSlug;
              return (
                <li key={st.slug}>
                  <button
                    type="button"
                    className={styles.filtersStateRow}
                    aria-current={current ? "true" : undefined}
                    onClick={() => onSelectState(st.slug)}
                  >
                    <span>{st.en}</span>
                    {st.te ? (
                      <TeluguText className={styles.filtersNative}>
                        {st.te}
                      </TeluguText>
                    ) : null}
                    {current ? <Glyph name="check" size={16} /> : null}
                  </button>
                </li>
              );
            })}
          </ul>
        </fieldset>

        {onOpenNowChange && (
          <fieldset className={styles.filterGroup}>
            <legend>
              Visit hours
              <TeluguText className={styles.filtersNative}>
                సందర్శన సమయాలు
              </TeluguText>
            </legend>
            <label className={styles.check}>
              <input
                type="checkbox"
                className={styles.checkInput}
                checked={Boolean(filters.openNow)}
                onChange={(e) => onOpenNowChange(e.target.checked)}
              />
              <span>Open now (IST)</span>
              <TeluguText className={styles.filtersNative}>
                ఇప్పుడు తెరిచి ఉన్నవి
              </TeluguText>
            </label>
          </fieldset>
        )}

        {FILTER_GROUPS.map((group) => (
          <fieldset key={group.id} className={styles.filterGroup}>
            <legend>
              {group.en}
              <TeluguText className={styles.filtersNative}>
                {group.te}
              </TeluguText>
            </legend>
            {group.options.map((opt) => (
              <label key={opt.value} className={styles.check}>
                <input
                  type="checkbox"
                  className={styles.checkInput}
                  checked={filters[group.category].includes(opt.value)}
                  onChange={() => onFilterChange(group.category, opt.value)}
                />
                <span>{opt.en}</span>
                <TeluguText className={styles.filtersNative}>
                  {opt.te}
                </TeluguText>
              </label>
            ))}
          </fieldset>
        ))}
      </div>

      <div className={styles.filtersSheetFoot}>
        {active > 0 ? (
          <button
            type="button"
            lang={te ? "te" : undefined}
            className={styles.clear}
            onClick={onClear}
          >
            {te ? "అన్నీ తొలగించు" : "Clear all"}
          </button>
        ) : (
          <span />
        )}
        <button
          type="button"
          lang={te ? "te" : undefined}
          className={styles.filtersDone}
          onClick={onClose}
        >
          {te ? "ఆలయాలు చూపు" : "Show temples"}
        </button>
      </div>
    </SheetDialog>
  );
}
