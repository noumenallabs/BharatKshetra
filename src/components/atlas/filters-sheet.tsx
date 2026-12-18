"use client";

import { useId, useMemo, useState } from "react";
import { Glyph } from "@/components/glyphs/glyph";
import { TeluguText } from "@/components/ui/telugu-text";
import { FILTER_GROUPS, type FilterCategory } from "@/lib/atlas/filter-options";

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
    <aside className={`sheet filters-sheet ${open ? "open" : ""}`} aria-labelledby={titleId}>
      <div className="sheet-handle" aria-hidden="true" />
      <div className="filters-sheet-head">
        <h2 id={titleId}>{te ? <TeluguText>వడపోతలు</TeluguText> : "Filters"}</h2>
        <button
          type="button"
          className="filters-sheet-close"
          onClick={onClose}
          lang={te ? "te" : undefined}
          aria-label={te ? "మూసివేయండి" : "Close filters"}
        >
          <Glyph name="close" size={20} />
        </button>
      </div>

      <div className="filters-sheet-body">
        <fieldset className="filter-group">
          <legend>
            State
            <TeluguText className="filters-native">రాష్ట్రం</TeluguText>
          </legend>
          <input
            type="search"
            className="filters-state-search"
            lang={te ? "te" : undefined}
            value={stateQuery}
            onChange={(e) => setStateQuery(e.target.value)}
            placeholder={te ? "రాష్ట్రాన్ని వెతకండి" : "Find a state or union territory"}
            aria-label={te ? "రాష్ట్రాన్ని వెతకండి" : "Find a state or union territory"}
          />
          <ul className="filters-state-list">
            {visibleStates.map((st) => {
              const current = st.slug === stateSlug;
              return (
                <li key={st.slug}>
                  <button
                    type="button"
                    className="filters-state-row"
                    aria-current={current ? "true" : undefined}
                    onClick={() => onSelectState(st.slug)}
                  >
                    <span>{st.en}</span>
                    {st.te ? (
                      <span lang="te" className="filters-native">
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
          <fieldset key={group.id} className="filter-group">
            <legend>
              {group.en}
              <span lang="te" className="filters-native">
                {group.te}
              </span>
            </legend>
            {group.options.map((opt) => (
              <label key={opt.value} className="check">
                <input
                  type="checkbox"
                  checked={filters[group.category].includes(opt.value)}
                  onChange={() => onFilterChange(group.category, opt.value)}
                />
                <span>{opt.en}</span>
                <span lang="te" className="filters-native">
                  {opt.te}
                </span>
              </label>
            ))}
          </fieldset>
        ))}
      </div>

      <div className="filters-sheet-foot">
        {active > 0 ? (
          <button type="button" className="clear" onClick={onClear}>
            {te ? <TeluguText>అన్నీ తొలగించు</TeluguText> : "Clear all"}
          </button>
        ) : (
          <span />
        )}
        <button type="button" className="filters-done" onClick={onClose}>
          {te ? <TeluguText>ఆలయాలు చూపు</TeluguText> : "Show temples"}
        </button>
      </div>
    </aside>
  );
}
