"use client";
// Grid shell: .app{display:grid; grid-template-rows:68px 1fr; min-height:100dvh}
// .map-area{position:relative; overflow:hidden} — mobile 112px 1fr via atlas.css

import { useState, useCallback, useMemo, useEffect, startTransition } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import { AppHeader } from "./app-header";
import { MapDock } from "./map-dock";
import { RouteBand } from "./route-band";
import { TempleRail } from "./temple-rail";
import { FiltersSheet } from "./filters-sheet";
import { SavedSheet } from "./saved-sheet";
import { TempleDrawer } from "./temple-drawer";
import type { DistrictWithCount } from "@/lib/queries/public";
import { ArrowLeft } from "lucide-react";
import { useSavedPlaces } from "@/context/SavedPlacesContext";

// P0 bundle-dynamic-imports: maplibre-gl (~300KB + pmtiles) split to separate chunk, ssr:false keeps it off initial JS
const AtlasMap = dynamic(() => import("./atlas-map").then((m) => m.AtlasMap), {
  ssr: false,
  loading: () => <div style={{ padding: 40, textAlign: "center", color: "var(--color-soft-stone)" }}>Loading map…</div>,
});

// Fallback 36 states & UTs — wired to /api/v1/states when available; AP is live pilot
const FALLBACK_INDIA_STATES: { slug: string; en: string; te?: string }[] = [
  { slug: "all", en: "🇮🇳 All India", te: "🇮🇳 అఖిల భారత" },
  { slug: "andhra-pradesh", en: "Andhra Pradesh", te: "ఆంధ్ర ప్రదేశ్" },
  { slug: "arunachal-pradesh", en: "Arunachal Pradesh" },
  { slug: "assam", en: "Assam" },
  { slug: "bihar", en: "Bihar" },
  { slug: "chhattisgarh", en: "Chhattisgarh" },
  { slug: "goa", en: "Goa" },
  { slug: "gujarat", en: "Gujarat" },
  { slug: "haryana", en: "Haryana" },
  { slug: "himachal-pradesh", en: "Himachal Pradesh" },
  { slug: "jharkhand", en: "Jharkhand" },
  { slug: "karnataka", en: "Karnataka", te: "కర్ణాటక" },
  { slug: "kerala", en: "Kerala" },
  { slug: "madhya-pradesh", en: "Madhya Pradesh" },
  { slug: "maharashtra", en: "Maharashtra" },
  { slug: "manipur", en: "Manipur" },
  { slug: "meghalaya", en: "Meghalaya" },
  { slug: "mizoram", en: "Mizoram" },
  { slug: "nagaland", en: "Nagaland" },
  { slug: "odisha", en: "Odisha", te: "ఒడిశా" },
  { slug: "punjab", en: "Punjab" },
  { slug: "rajasthan", en: "Rajasthan" },
  { slug: "sikkim", en: "Sikkim" },
  { slug: "tamil-nadu", en: "Tamil Nadu", te: "తమిళనాడు" },
  { slug: "telangana", en: "Telangana", te: "తెలంగాణ" },
  { slug: "tripura", en: "Tripura" },
  { slug: "uttar-pradesh", en: "Uttar Pradesh" },
  { slug: "uttarakhand", en: "Uttarakhand" },
  { slug: "west-bengal", en: "West Bengal" },
  { slug: "andaman-and-nicobar-islands", en: "Andaman & Nicobar Islands" },
  { slug: "chandigarh", en: "Chandigarh" },
  { slug: "dadra-and-nagar-haveli-and-daman-and-diu", en: "Dadra & Nagar Haveli & Daman & Diu" },
  { slug: "delhi", en: "Delhi" },
  { slug: "jammu-and-kashmir", en: "Jammu & Kashmir", te: "జమ్మూ & కాశ్మీర్" },
  { slug: "ladakh", en: "Ladakh" },
  { slug: "lakshadweep", en: "Lakshadweep" },
  { slug: "puducherry", en: "Puducherry" },
];

interface AtlasShellProps {
  stateName: string;
  stateNameTe: string | null;
  stateSlug?: string;
  districtCount: number;
  templeCount: number;
  districts: DistrictWithCount[];
  initialDistrictSlug?: string | null;
  initialTempleSlug?: string | null;
}

export function AtlasShell({
  stateName,
  stateNameTe,
  stateSlug = "andhra-pradesh",
  districtCount,
  templeCount,
  districts,
  initialDistrictSlug = null,
  initialTempleSlug = null,
}: AtlasShellProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [selectedDistrict, setSelectedDistrict] = useState<string | null>(
    () => searchParams.get("district") || initialDistrictSlug
  );
  const [selectedTemple, setSelectedTemple] = useState<string | null>(
    () => searchParams.get("temple") || initialTempleSlug
  );
  const [showFilters, setShowFilters] = useState(false);
  const [showSaved, setShowSaved] = useState(false);
  const { savedTempleIds: savedIds, toggleSave } = useSavedPlaces();
  const savedTempleIds = useMemo(() => new Set(savedIds), [savedIds]);
  const [locale, setLocale] = useState<"en" | "te">("en");
  const [filters, setFilters] = useState<{
    tradition: string[];
    setting: string[];
    facility: string[];
  }>({ tradition: [], setting: [], facility: [] });

  const handleToggleSave = useCallback((templeId: string) => {
    toggleSave(templeId);
  }, [toggleSave]);

  // Synchronize state when browser back/forward or external navigation occurs
  const urlDistrict = searchParams.get("district") || null;
  const urlTemple = searchParams.get("temple") || null;

  useEffect(() => {
    setSelectedDistrict(urlDistrict);
    setSelectedTemple(urlTemple);
  }, [urlDistrict, urlTemple]);

  // Phase 5: deep-link ?district=&temple= — replace without loop (guard + preserve other params)
  const searchString = searchParams.toString();
  useEffect(() => {
    const current = searchString;
    const params = new URLSearchParams(current);
    if (selectedDistrict) params.set("district", selectedDistrict);
    else params.delete("district");
    if (selectedTemple) params.set("temple", selectedTemple);
    else params.delete("temple");
    params.sort();
    const next = params.toString();
    // Only push when actually different — prevents infinite 30ms loop seen in dev logs
    if (next !== current) {
      router.replace(next ? `?${next}` : "?", { scroll: false });
    }
  }, [selectedDistrict, selectedTemple, router, searchString]);

  const preloadDistrict = useCallback((slug: string) => {
    fetch(`/api/v1/temples?district=${encodeURIComponent(slug)}&limit=100`, {
      headers: { accept: "application/json" },
    }).catch(() => {});
  }, []);

  const handleDistrictSelect = useCallback(
    (districtSlug: string) => {
      startTransition(() => {
        setSelectedDistrict(districtSlug);
        setSelectedTemple(null);
      });
    },
    []
  );

  const handleTempleSelect = useCallback((templeId: string) => {
    startTransition(() => {
      setSelectedTemple(templeId);
    });
  }, []);

  const handleSelectDistrictAndTemple = useCallback(
    (districtSlug: string, templeId: string) => {
      startTransition(() => {
        setSelectedDistrict(districtSlug);
        setSelectedTemple(templeId);
      });
    },
    []
  );

  const handleBackToState = useCallback(() => {
    startTransition(() => {
      setSelectedDistrict(null);
      setSelectedTemple(null);
    });
  }, []);

  const handleCloseDrawer = useCallback(() => {
    startTransition(() => {
      setSelectedTemple(null);
    });
  }, []);

  const handleToggleFilters = useCallback(() => {
    setShowFilters((v) => !v);
    setShowSaved(false);
  }, []);

  const handleToggleSaved = useCallback(() => {
    setShowSaved((v) => !v);
    setShowFilters(false);
  }, []);

  const handleToggleLocale = useCallback(() => {
    setLocale((l) => (l === "en" ? "te" : "en"));
  }, []);

  const handleFilterChange = useCallback(
    (category: "tradition" | "setting" | "facility", value: string) => {
      setFilters((prev) => {
        const current = prev[category];
        const next = current.includes(value)
          ? current.filter((v) => v !== value)
          : [...current, value];
        return { ...prev, [category]: next };
      });
    },
    []
  );

  const handleClearFilters = useCallback(() => {
    setFilters({ tradition: [], setting: [], facility: [] });
  }, []);

  // Correctly match by slug or ID
  const selectedDistrictData = selectedDistrict
    ? districts.find(
        (d) => d.slug === selectedDistrict || d.id === selectedDistrict
      ) ?? null
    : null;

  // 36-state wiring: wire strip to /api/v1/states, fallback to FALLBACK_INDIA_STATES; AP active via stateSlug prop
  const [indiaStates, setIndiaStates] = useState(FALLBACK_INDIA_STATES);
  useEffect(() => {
    let cancelled = false;
    // Wire to real API — if /api/v1/states returns 36, use it; else keep fallback (offline/build)
    fetch("/api/v1/states", { headers: { accept: "application/json" } })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        if (cancelled || !j?.data || !Array.isArray(j.data) || j.data.length === 0) return;
        const apiStates = j.data.map((s: { slug: string; name?: { en?: string }; name_en?: string; code?: string }) => ({
          slug: s.slug,
          en: s.name?.en ?? s.name_en ?? s.slug,
          te: (s as { name_te?: string }).name_te,
        }));
        // Ensure 36 coverage + All India at top: merge API + fallback deduped by slug
        if (apiStates.length >= 1) {
          const seen = new Set(["all", ...apiStates.map((x: { slug: string }) => x.slug)]);
          const merged = [
            { slug: "all", en: "🇮🇳 All India", te: "🇮🇳 అఖిల భారత" },
            ...apiStates.filter((s: any) => s.slug !== "all"),
            ...FALLBACK_INDIA_STATES.filter((f) => !seen.has(f.slug)),
          ];
          setIndiaStates(merged);
        }
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, []);
  const INDIA_STATES = indiaStates;

  return (
    <div className={`app ${selectedDistrict ? "is-district" : ""}`}>
      <AppHeader
        locale={locale}
        savedCount={savedTempleIds.size}
        showFilters={showFilters}
        showSaved={showSaved}
        onToggleFilters={handleToggleFilters}
        onToggleSaved={handleToggleSaved}
        onToggleLocale={handleToggleLocale}
        onSelectDistrict={handleDistrictSelect}
        onSelectTemple={handleSelectDistrictAndTemple}
      />
      {/* Subnav Bars: State Switcher + Tradition Filter Chips */}
      <div
        className="atlas-subnav-bars"
        style={{
          display: "flex",
          flexDirection: "column",
          flexShrink: 0,
          zIndex: 10,
          width: "100%",
          maxWidth: "100%",
          minWidth: 0,
          overflow: "hidden",
        }}
      >
        {/* Pan-India Sovereign State Switcher Strip */}
        <div
          role="navigation"
          aria-label="India States & Union Territories"
          style={{
            display: "flex",
            alignItems: "center",
            flexWrap: "nowrap",
            gap: 6,
            padding: "6px 16px",
            background: "var(--color-jasmine-raised)",
            borderBottom: "1px solid var(--color-light-sandalwood)",
            overflowX: "auto",
            overflowY: "hidden",
            width: "100%",
            maxWidth: "100%",
            minWidth: 0,
            scrollbarWidth: "none",
            whiteSpace: "nowrap",
            fontSize: 12,
          }}
        >
          <span style={{ fontWeight: 600, color: "var(--color-black-stone)", flexShrink: 0, fontSize: 11, letterSpacing: "0.04em", textTransform: "uppercase" }}>
            {locale === "en" ? "State / UT:" : "రాష్ట్రం / యు.టి:"}
          </span>
          {INDIA_STATES.map((st) => {
            const isCurrent = (stateSlug === "all" && st.slug === "all") || (stateSlug === st.slug);
            return (
              <button
                key={st.slug}
                type="button"
                onClick={() => {
                  if (st.slug === "all") {
                    router.push("/");
                  } else {
                    router.push(`/${st.slug}`);
                  }
                }}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 4,
                  padding: "3px 9px",
                  borderRadius: 999,
                  fontSize: 11,
                  fontWeight: isCurrent ? 600 : 500,
                  border: isCurrent ? "1px solid var(--color-kumkum)" : "1px solid var(--color-light-sandalwood)",
                  background: isCurrent ? "var(--color-kumkum)" : "#fff",
                  color: isCurrent ? "#fff" : "var(--color-black-stone)",
                  cursor: "pointer",
                  transition: "all 0.15s ease",
                  flexShrink: 0,
                }}
              >
                {st.slug === "all" ? (locale === "te" ? "🇮🇳 అఖిల భారత (All India)" : "🇮🇳 All India") : (locale === "te" && st.te ? st.te : st.en)}
              </button>
            );
          })}
        </div>
        {/* Quick Tradition & Landscape Filter Chips for Direct Practical Discovery */}
        <div
          role="navigation"
          aria-label="Traditions and settings"
          style={{
            display: "flex",
            alignItems: "center",
            flexWrap: "nowrap",
            gap: 8,
            padding: "6px 16px",
            background: "var(--color-jasmine-raised)",
            borderBottom: "1px solid var(--color-light-sandalwood)",
            overflowX: "auto",
            overflowY: "hidden",
            width: "100%",
            maxWidth: "100%",
            minWidth: 0,
            scrollbarWidth: "none",
            whiteSpace: "nowrap",
            fontSize: 12,
          }}
        >
          <span style={{ fontWeight: 600, color: "var(--color-black-stone)", flexShrink: 0, fontSize: 11, letterSpacing: "0.04em", textTransform: "uppercase" }}>
            {locale === "en" ? "Tradition:" : "సంప్రదాయం:"}
          </span>
          {[
            { id: "all", labelEn: "All Traditions", labelTe: "అన్ని సంప్రదాయాలు", type: "tradition" as const },
            { id: "shiva", labelEn: "Shaiva (శివ)", labelTe: "శైవ", type: "tradition" as const },
            { id: "vishnu", labelEn: "Vaishnava (విష్ణు)", labelTe: "వైష్ణవ", type: "tradition" as const },
            { id: "shakti", labelEn: "Shakta (శక్తి)", labelTe: "శాక్త", type: "tradition" as const },
            { id: "hill", labelEn: "⛰️ Hill / Mountain", labelTe: "కొండ ఆలయాలు", type: "setting" as const },
            { id: "river", labelEn: "🌊 River / Coast", labelTe: "తీర / నదీ క్షేత్రాలు", type: "setting" as const },
          ].map((chip) => {
            const isSelected = chip.id === "all"
              ? (chip.type === "tradition" ? filters.tradition.length === 0 : filters.setting.length === 0)
              : (chip.type === "tradition" ? filters.tradition.includes(chip.id) : filters.setting.includes(chip.id));
            return (
              <button
                key={chip.id}
                type="button"
                onClick={() => {
                  if (chip.id === "all") {
                    setFilters((prev) => ({ ...prev, [chip.type]: [] }));
                  } else {
                    handleFilterChange(chip.type, chip.id);
                  }
                }}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 4,
                  padding: "4px 10px",
                  borderRadius: 999,
                  fontSize: 11,
                  fontWeight: isSelected ? 600 : 500,
                  border: isSelected ? "1px solid var(--color-kumkum)" : "1px solid var(--color-light-sandalwood)",
                  background: isSelected ? "var(--color-kumkum)" : "var(--color-pale-sandalwood)",
                  color: isSelected ? "#fff" : "var(--color-black-stone)",
                  cursor: "pointer",
                  transition: "all 0.15s ease",
                  flexShrink: 0,
                }}
              >
                {locale === "te" ? chip.labelTe : chip.labelEn}
              </button>
            );
          })}
        </div>
      </div>

      <main className="map-area">
        <FiltersSheet
          open={showFilters}
          filters={filters}
          onFilterChange={handleFilterChange}
          onClear={handleClearFilters}
          onClose={() => setShowFilters(false)}
        />

        <SavedSheet
          open={showSaved}
          onClose={() => setShowSaved(false)}
          savedTempleIds={savedTempleIds}
          onSelectTemple={handleSelectDistrictAndTemple}
          onRemoveSave={handleToggleSave}
          locale={locale}
        />

        <AtlasMap
          districts={districts}
          selectedDistrict={selectedDistrict}
          selectedTemple={selectedTemple}
          onDistrictSelect={handleDistrictSelect}
          onTempleSelect={handleTempleSelect}
          onResetView={handleBackToState}
          filters={filters}
          stateSlug={stateSlug}
        />

        {!selectedDistrict ? (
          <>
            <div className="map-title">
              <span className="eyebrow">
                {locale === "en"
                  ? (stateSlug === "all" ? "Bharat Kshetra · Living Sacred Atlas of India" : `Bharat Kshetra · ${stateName} Sacred Geography`)
                  : (stateSlug === "all" ? "భారత క్షేత్ర · అఖిల భారత పవిత్ర ఆలయ పటం" : `భారత క్షేత్ర · ${stateNameTe || stateName} పవిత్ర భౌగోళికం`)}
              </span>
              <h1>
                {locale === "en"
                  ? (stateSlug === "all" ? "Explore National Sacred Geography" : `Explore ${stateName}`)
                  : (stateSlug === "all" ? "అఖిల భారత జీవించే ఆలయ పటం" : `${stateNameTe || stateName} ఆలయ పటం`)}
              </h1>
              <p>
                {locale === "en"
                  ? `${templeCount} documented sacred shrines across ${districtCount} districts. Select a district on the map or tap below to explore national kshetras.`
                  : `${districtCount} జిల్లాల్లో ${templeCount} పవిత్ర ఆలయ రికార్డులు. మ్యాప్‌లో జిల్లాను ఎంచుకోండి లేదా ఆలయాలను బ్రౌజ్ చేయండి.`}
              </p>
              <div style={{ marginTop: 12, display: "flex", gap: 8, pointerEvents: "auto" }}>
                <button
                  type="button"
                  onClick={() => {
                    const target = stateSlug === "all" ? "brihadisvara-temple" : (districts[0]?.slug || "tirupati");
                    if (stateSlug === "all") {
                      handleTempleSelect(target);
                    } else {
                      handleDistrictSelect(target);
                    }
                  }}
                  style={{
                    background: "var(--color-kumkum)",
                    color: "#fff",
                    border: 0,
                    borderRadius: 6,
                    padding: "7px 14px",
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 6,
                    boxShadow: "0 2px 8px rgba(197, 40, 61, 0.25)",
                  }}
                >
                  {locale === "en" ? "Browse Featured Temples →" : "ప్రముఖ ఆలయాలను చూడండి →"}
                </button>
                <button
                  type="button"
                  onClick={() => setShowFilters(true)}
                  style={{
                    background: "var(--color-jasmine-raised)",
                    color: "var(--color-black-stone)",
                    border: "1px solid var(--color-light-sandalwood)",
                    borderRadius: 6,
                    padding: "7px 12px",
                    fontSize: 12,
                    fontWeight: 500,
                    cursor: "pointer",
                  }}
                >
                  {locale === "en" ? "Filter Criteria" : "వడపోత"}
                </button>
              </div>
            </div>

            <MapDock
              districtCount={districtCount}
              templeCount={templeCount}
              locale={locale}
              stateName={stateName}
              stateNameTe={stateNameTe}
            />

            <RouteBand
              onDistrictSelect={handleDistrictSelect}
              onTempleSelect={handleTempleSelect}
            />
          </>
        ) : (
          selectedDistrictData && (
            <>
              <div className="focus-head">
                <button
                  type="button"
                  className="back"
                  onClick={handleBackToState}
                  aria-label={locale === "en" ? `Back to ${stateName}` : `${stateNameTe || stateName} కి తిరిగి వెళ్ళు`}
                >
                  <ArrowLeft size={16} />
                  <span>{locale === "en" ? stateName : (stateNameTe || stateName)}</span>
                </button>
                <span className="eyebrow">
                  {locale === "en" ? "District focus" : "జిల్లా దృష్టి"}
                </span>
                <h2>
                  {locale === "en"
                    ? selectedDistrictData.nameEn
                    : selectedDistrictData.nameTe ?? selectedDistrictData.nameEn}
                </h2>
                {locale === "en" && selectedDistrictData.nameTe && (
                  <p className="telugu">{selectedDistrictData.nameTe}</p>
                )}
                <small>
                  <strong>{selectedDistrictData.templeCount}</strong>{" "}
                  {locale === "en" ? "published temple records" : "ప్రచురిత ఆలయ రికార్డులు"}
                </small>
              </div>

              <TempleRail
                districtSlug={selectedDistrictData.slug}
                districtName={selectedDistrictData.nameEn}
                districtNameTe={selectedDistrictData.nameTe}
                selectedTemple={selectedTemple}
                onTempleSelect={handleTempleSelect}
                filters={filters}
                onClearFilters={handleClearFilters}
                savedTempleIds={savedTempleIds}
                locale={locale}
              />
            </>
          )
        )}

        <TempleDrawer
          templeId={selectedTemple}
          open={selectedTemple !== null}
          onClose={handleCloseDrawer}
          locale={locale}
          savedTempleIds={savedTempleIds}
          onToggleSave={handleToggleSave}
        />
      </main>
    </div>
  );
}
