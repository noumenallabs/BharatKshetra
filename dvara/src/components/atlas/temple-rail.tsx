"use client";

import { useEffect, useState, useMemo } from "react";
import { Mountain, Waves, Trees, Building2, Bookmark } from "lucide-react";

const ICON_MAP: Record<string, typeof Mountain> = {
  mountain: Mountain,
  waves: Waves,
  trees: Trees,
  "building-2": Building2,
};

interface TempleRailProps {
  districtSlug: string;
  districtName: string;
  districtNameTe: string | null;
  selectedTemple: string | null;
  onTempleSelect: (templeId: string) => void;
  filters: { tradition: string[]; setting: string[]; facility: string[] };
  onClearFilters: () => void;
  savedTempleIds: Set<string>;
  locale: "en" | "te";
}

interface RailTemple {
  id: string;
  slug: string;
  name: string;
  nameTe: string | null;
  locality: string;
  deity: string;
  deityTe: string | null;
  traditionSlug?: string | null;
  setting: string;
  settingSlugs?: string[];
  settingIcon: "mountain" | "waves" | "building-2" | "trees";
  features: string[];
}

function matchesTraditionFilter(t: { deity: string; traditionSlug?: string | null }, filterTraditions: string[]): boolean {
  if (filterTraditions.length === 0) return true;
  const deityLow = t.deity.toLowerCase();
  const slugLow = (t.traditionSlug || "").toLowerCase();
  return filterTraditions.some((f) => {
    const filterVal = f.toLowerCase();
    if (slugLow === filterVal || deityLow === filterVal) return true;
    if (filterVal === "shiva" && (deityLow.includes("shaiv") || deityLow.includes("shiva") || slugLow.includes("shiva"))) return true;
    if (filterVal === "vishnu" && (deityLow.includes("vaish") || deityLow.includes("vishnu") || slugLow.includes("vishnu"))) return true;
    if (filterVal === "shakti" && (deityLow.includes("shakt") || deityLow.includes("devi") || slugLow.includes("shakti"))) return true;
    if (filterVal === "narasimha" && (deityLow.includes("narasimha") || slugLow.includes("narasimha"))) return true;
    if (filterVal === "rama" && (deityLow.includes("rama") || slugLow.includes("rama"))) return true;
    if (filterVal === "sun" && (deityLow.includes("saur") || deityLow.includes("sun") || slugLow.includes("sun"))) return true;
    return deityLow.includes(filterVal) || slugLow.includes(filterVal);
  });
}

function matchesSettingFilter(t: { setting: string; settingSlugs?: string[] }, filterSettings: string[]): boolean {
  if (filterSettings.length === 0) return true;
  const settingLow = t.setting.toLowerCase();
  const slugs = (t.settingSlugs || []).map((s) => s.toLowerCase());
  return filterSettings.some((f) => {
    const filterVal = f.toLowerCase();
    if (slugs.includes(filterVal) || settingLow === filterVal) return true;
    if (filterVal === "hill" && (settingLow.includes("hill") || settingLow.includes("mountain") || slugs.includes("hill"))) return true;
    if (filterVal === "river" && (settingLow.includes("river") || settingLow.includes("water") || slugs.includes("river"))) return true;
    if (filterVal === "coast" && (settingLow.includes("coast") || settingLow.includes("beach") || slugs.includes("coast"))) return true;
    if (filterVal === "town" && (settingLow.includes("town") || settingLow.includes("city") || slugs.includes("town"))) return true;
    if (filterVal === "forest" && (settingLow.includes("forest") || settingLow.includes("tree") || slugs.includes("forest"))) return true;
    return settingLow.includes(filterVal);
  });
}

export function TempleRail({
  districtSlug,
  districtName,
  districtNameTe,
  selectedTemple,
  onTempleSelect,
  filters,
  onClearFilters,
  savedTempleIds,
  locale,
}: TempleRailProps) {
  const [temples, setTemples] = useState<RailTemple[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    const url = `/api/v1/temples?district=${encodeURIComponent(districtSlug)}&limit=100`;
    fetch(url, { headers: { accept: "application/json" } })
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      })
      .then((j) => {
        if (cancelled) return;
        const raw: any[] = j.items || j.data || [];
        const mapped: RailTemple[] = raw
          .map((t: any) => {
            const settings: string[] = Array.isArray(t.settings) ? t.settings : [];
            const firstSetting = settings[0] || t.setting || "Town";
            let icon: RailTemple["settingIcon"] = "building-2";
            const low = String(firstSetting).toLowerCase();
            if (low.includes("hill") || low.includes("mountain")) icon = "mountain";
            else if (low.includes("river") || low.includes("coast") || low.includes("water")) icon = "waves";
            else if (low.includes("forest") || low.includes("tree")) icon = "trees";
            return {
              id: String(t.id),
              slug: String(t.slug || t.id),
              name: String(t.name?.primary || t.name_en || t.slug || t.id),
              nameTe: t.name?.local || t.name_te || null,
              locality: String(t.locality || t.locality_en || ""),
              deity: String(t.tradition || t.deity || "Unknown"),
              deityTe: t.tradition_te || t.deityTe || null,
              traditionSlug: t.traditionSlug || null,
              setting: String(firstSetting),
              settingSlugs: Array.isArray(t.settingSlugs) ? t.settingSlugs : [],
              settingIcon: icon,
              features: Array.isArray(t.features) ? t.features : [],
            };
          })
          .filter(Boolean);
        // defensive dedupe — preserves ALIAS_IDS handling semantics (dedup by id)
        const seen = new Set<string>();
        const deduped: RailTemple[] = [];
        for (const item of mapped) {
          const key = `${districtSlug}-${item.id}`;
          // also dedup by id alone
          if (seen.has(item.id)) continue;
          seen.add(item.id);
          deduped.push(item);
        }
        setTemples(deduped);
        setLoading(false);
      })
      .catch((e) => {
        if (cancelled) return;
        setError(e instanceof Error ? e.message : String(e));
        setTemples([]);
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [districtSlug]);

  const filteredTemples = useMemo(() => {
    return temples.filter((t) => {
      if (!matchesTraditionFilter(t, filters.tradition)) {
        return false;
      }
      if (!matchesSettingFilter(t, filters.setting)) {
        return false;
      }
      if (
        filters.facility.length > 0 &&
        t.features.length > 0 &&
        !filters.facility.some((f) => t.features.includes(f))
      ) {
        return false;
      }
      // if temple has no features but facility filter active, keep it (honest — facility unknown, don't hide)
      return true;
    });
  }, [temples, filters]);

  return (
    <section className={`rail ${selectedTemple ? "drawer-is-open" : ""}`} aria-label="District temple records">
      <div className="rail-title">
        <span>
          {locale === "en"
            ? districtName
            : districtNameTe ?? districtName}
        </span>{" "}
        · <span>{locale === "en" ? "temple records" : "ఆలయ వివరాలు"}</span>
      </div>

      {loading ? (
        <div style={{ padding: "12px 0", color: "var(--color-soft-stone)", fontSize: "13px" }}>
          {locale === "en" ? "Loading temple records…" : "ఆలయ వివరాలు లోడ్ అవుతున్నాయి…"}
        </div>
      ) : error ? (
        <div style={{ padding: "8px 0", color: "var(--color-soft-stone)", fontSize: "13px" }}>
          <span>{locale === "en" ? "Could not load temple records. " : "ఆలయ రికార్డులు లోడ్ కాలేదు. "}</span>
          <span style={{ fontSize: 11 }}>{error}</span>
        </div>
      ) : temples.length === 0 ? (
        <div
          style={{
            padding: "8px 0",
            display: "flex",
            flexDirection: "column",
            gap: "8px",
          }}
        >
          <span style={{ color: "var(--color-soft-stone)", fontSize: "13px" }}>
            {locale === "en"
              ? "No published temple records for this district yet."
              : "ఈ జిల్లాకు ఇంకా ప్రచురిత ఆలయ రికార్డులు లేవు."}
          </span>
          <small style={{ color: "var(--color-soft-stone)", fontSize: 11 }}>
            {locale === "en"
              ? "Historical and epigraphical documentation for this district is in progress."
              : "ఈ జిల్లాకు సంబంధించిన చారిత్రక ఆధారాల సమీకరణ పురోగతిలో ఉంది."}
          </small>
        </div>
      ) : filteredTemples.length === 0 ? (
        <div
          style={{
            padding: "8px 0",
            display: "flex",
            alignItems: "center",
            gap: "12px",
          }}
        >
          <span style={{ color: "var(--color-soft-stone)", fontSize: "13px" }}>
            {locale === "en"
              ? "No mapped temples match these filters."
              : "ఈ ఫిల్టర్లకు సరిపోయే ఆలయాలు లేవు."}
          </span>
          <button
            type="button"
            onClick={onClearFilters}
            style={{
              background: "transparent",
              border: "0",
              color: "var(--color-kumkum)",
              textDecoration: "underline",
              fontSize: "13px",
              cursor: "pointer",
            }}
          >
            {locale === "en" ? "Clear filters" : "ఫిల్టర్లు తొలగించు"}
          </button>
        </div>
      ) : (
        <div className="rail-list" role="tablist" aria-label="Temples in selected district">
          {filteredTemples.map((t) => {
            const isSaved = savedTempleIds.has(t.id);
            const isSelected = selectedTemple === t.id;
            const Icon = ICON_MAP[t.settingIcon] || Building2;

            return (
              <button
                key={`${districtSlug}-${t.id}`}
                type="button"
                role="tab"
                aria-selected={isSelected}
                className={`temple-item ${isSelected ? "selected" : ""}`}
                onClick={() => onTempleSelect(t.id)}
              >
                <div style={{ display: "flex", alignItems: "flex-start", gap: "8px", width: "100%" }}>
                  <Icon
                    size={16}
                    style={{
                      color: isSelected ? "var(--color-kumkum)" : "var(--color-aged-brass)",
                      flexShrink: 0,
                      marginTop: "2px",
                    }}
                  />
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <strong
                      style={{
                        display: "block",
                        whiteSpace: "nowrap",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        fontSize: "13px",
                        fontWeight: 600,
                        color: "var(--color-black-stone)",
                      }}
                    >
                      {locale === "en" ? t.name : t.nameTe ?? t.name}
                    </strong>
                    <small
                      style={{
                        display: "block",
                        whiteSpace: "nowrap",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        color: "var(--color-soft-stone)",
                        fontSize: "11px",
                        marginTop: "2px",
                      }}
                    >
                      {locale === "en" ? t.deity : t.deityTe ?? t.deity} · {t.locality}
                    </small>
                  </div>
                  {isSaved && (
                    <Bookmark
                      size={14}
                      style={{
                        color: "var(--color-kumkum)",
                        fill: "var(--color-kumkum)",
                        flexShrink: 0,
                      }}
                    />
                  )}
                </div>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
