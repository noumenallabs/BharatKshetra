"use client";

import { X } from "lucide-react";

const TRADITIONS = [
  { value: "vishnu", label: "Vishnu" },
  { value: "shiva", label: "Shiva" },
  { value: "shakti", label: "Shakti" },
  { value: "narasimha", label: "Narasimha" },
  { value: "rama", label: "Rama" },
  { value: "sun", label: "Sun" },
];

const SETTINGS = [
  { value: "hill", label: "Hill" },
  { value: "river", label: "River" },
  { value: "coast", label: "Coast" },
  { value: "town", label: "Town" },
  { value: "forest", label: "Forest" },
];

const FACILITIES = [
  { value: "annadanam", label: "Annadanam" },
  { value: "accommodation", label: "Accommodation" },
  { value: "step_free_approach", label: "Step-free approach" },
  { value: "major_festival", label: "Major festival" },
];

interface FiltersSheetProps {
  open: boolean;
  filters: {
    tradition: string[];
    setting: string[];
    facility: string[];
  };
  onFilterChange: (category: "tradition" | "setting" | "facility", value: string) => void;
  onClear: () => void;
  onClose: () => void;
}

export function FiltersSheet({
  open,
  filters,
  onFilterChange,
  onClear,
  onClose,
}: FiltersSheetProps) {
  const hasFilters = [
    ...filters.tradition,
    ...filters.setting,
    ...filters.facility,
  ].length;

  return (
    <aside className={`sheet ${open ? "open" : ""}`} aria-label="Filters">
      <div className="sheet-handle" aria-hidden="true" />
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <h2>Filters</h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close filters"
          style={{
            background: "transparent",
            border: "0",
            color: "var(--color-black-stone)",
            padding: 4,
          }}
        >
          <X size={20} />
        </button>
      </div>
      {hasFilters > 0 && (
        <p style={{ margin: "4px 0 0" }}>
          {hasFilters} {hasFilters === 1 ? "filter" : "filters"} active
        </p>
      )}

      <div className="filter-group">
        <strong>Deity / Tradition</strong>
        {TRADITIONS.map((t) => (
          <label key={t.value} className="check">
            <input
              type="checkbox"
              checked={filters.tradition.includes(t.value)}
              onChange={() => onFilterChange("tradition", t.value)}
            />
            {t.label}
          </label>
        ))}
      </div>

      <div className="filter-group">
        <strong>Setting</strong>
        {SETTINGS.map((s) => (
          <label key={s.value} className="check">
            <input
              type="checkbox"
              checked={filters.setting.includes(s.value)}
              onChange={() => onFilterChange("setting", s.value)}
            />
            {s.label}
          </label>
        ))}
      </div>

      <div className="filter-group">
        <strong>Visit feature</strong>
        {FACILITIES.map((f) => (
          <label key={f.value} className="check">
            <input
              type="checkbox"
              checked={filters.facility.includes(f.value)}
              onChange={() => onFilterChange("facility", f.value)}
            />
            {f.label}
          </label>
        ))}
      </div>

      {hasFilters > 0 && (
        <button type="button" className="clear" onClick={onClear}>
          Clear all filters
        </button>
      )}
    </aside>
  );
}