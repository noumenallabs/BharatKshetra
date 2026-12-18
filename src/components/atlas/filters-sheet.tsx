"use client";

import { useId, useMemo, useState } from "react";
import { Glyph } from "@/components/glyphs/glyph";
import { FILTER_GROUPS, type FilterCategory } from "@/lib/atlas/filter-options";
import styles from "./atlas-sheets.module.css";

export interface AtlasFilters {
  tradition: string[];
  setting: string[];
  facility: string[];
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
  onClear,
  onClose,
  locale,
  stateSlug,
  states,
  onSelectState,
}: FiltersSheetProps) {
  const te = locale === "te";
  const titleId = useId();
  const [stateQuery, setStateQuery] = useState("");
  const active = filters.tradition.length + filters.setting.length + filters.facility.length;

  const visibleStates = useMemo(() => {
    const q = stateQuery.trim().toLowerCase();
    if (!q) return states;
    return states.filter((s) => s.en.toLowerCase().includes(q) || (s.te ?? "").includes(stateQuery.trim()));
  }, [stateQuery, states]);

  return (
    <aside
      className={`${styles.sheet} ${styles.filtersSheet}${open ? ` ${styles.open}` : ""}`}
      aria-labelledby={titleId}
    >
      <div className={styles.sheetHandle} aria-hidden="true" />
      <div className={styles.filtersSheetHead}>
        <h2 id={titleId}>{te ? "వడపోతలు" : "Filters"}</h2>
        <button
          type="button"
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
            <span lang="te" className={styles.filtersNative}>
              రాష్ట్రం
            </span>
          </legend>
          <input
            type="search"
            className={styles.filtersStateSearch}
            value={stateQuery}
            onChange={(e) => setStateQuery(e.target.value)}
            placeholder={te ? "రాష్ట్రాన్ని వెతకండి" : "Find a state or union territory"}
            aria-label={te ? "రాష్ట్రాన్ని వెతకండి" : "Find a state or union territory"}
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
                      <span lang="te" className={styles.filtersNative}>
                        {st.te}
                      </span>
                    ) : null}
                    {current ? <Glyph name="check" size={16} /> : null}
                  </button>
                </li>
              );
            })}
          </ul>
        </fieldset>

        {FILTER_GROUPS.map((group) => (
          <fieldset key={group.id} className={styles.filterGroup}>
            <legend>
              {group.en}
              <span lang="te" className={styles.filtersNative}>
                {group.te}
              </span>
            </legend>
            {group.options.map((opt) => (
              <label key={opt.value} className={styles.check}>
                <input
                  type="checkbox"
                  checked={filters[group.category].includes(opt.value)}
                  onChange={() => onFilterChange(group.category, opt.value)}
                />
                <span>{opt.en}</span>
                <span lang="te" className={styles.filtersNative}>
                  {opt.te}
                </span>
              </label>
            ))}
          </fieldset>
        ))}
      </div>

      <div className={styles.filtersSheetFoot}>
        {active > 0 ? (
          <button type="button" className={styles.clear} onClick={onClear}>
            {te ? "అన్నీ తొలగించు" : "Clear all"}
          </button>
        ) : (
          <span />
        )}
        <button type="button" className={styles.filtersDone} onClick={onClose}>
          {te ? "ఆలయాలు చూపు" : "Show temples"}
        </button>
      </div>
    </aside>
  );
}
