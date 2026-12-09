"use client";
// Grid shell: .app{display:grid; grid-template-rows:68px 1fr; min-height:100dvh}
// .map-area{position:relative; overflow:hidden} — mobile 112px 1fr via atlas.css

import { useState, useCallback, useMemo, useEffect, startTransition } from "react";
import { useRouter } from "next/navigation";
import "@/app/atlas.css";
import dynamic from "next/dynamic";
import { AppHeader } from "./app-header";
import { MapDock } from "./map-dock";
import { RouteBand } from "./route-band";
import type { DistrictWithCount } from "@/lib/queries/public";
import { ArrowLeft, Compass, MapPin, SlidersHorizontal, Bookmark, ChevronDown, X, Check } from "lucide-react";
import { useSavedPlaces } from "@/context/SavedPlacesContext";
import { IndiaSurveyMap, type SurveyPin } from "./india-survey-map";

const TempleRail = dynamic(() => import("./temple-rail").then((m) => m.TempleRail), { ssr: false });
const FiltersSheet = dynamic(() => import("./filters-sheet").then((m) => m.FiltersSheet), { ssr: false });
const SavedSheet = dynamic(() => import("./saved-sheet").then((m) => m.SavedSheet), { ssr: false });
const TempleDrawer = dynamic(() => import("./temple-drawer").then((m) => m.TempleDrawer), { ssr: false });

// P0 bundle-dynamic-imports: maplibre-gl (~300KB + pmtiles) split to separate chunk, ssr:false keeps it off initial JS
const AtlasMap = dynamic(() => import("./atlas-map").then((m) => m.AtlasMap), {
  ssr: false,
  loading: () => <div className="atlas-map-loading">Loading map…</div>,
});

// Districts carry no state slug, so only state-scoped shells can link to them.
function districtHref(stateSlug: string, districtSlug: string): string | undefined {
  return stateSlug && stateSlug !== "all" && stateSlug !== "pan-india"
    ? `/${stateSlug}/districts/${districtSlug}`
    : undefined;
}

// Survey-map pins for districts that have published temples and a usable centroid.
// Mirrors the mapping in atlas-map.tsx DistrictList.
function districtSurveyPins(districts: DistrictWithCount[], stateSlug: string): SurveyPin[] {
  return districts.flatMap((d) => {
    if (d.templeCount <= 0 || !d.centroidLat || !d.centroidLng) return [];
    return [
      {
        id: d.slug,
        lat: d.centroidLat,
        lng: d.centroidLng,
        label: `${d.nameEn} — ${d.templeCount} temples`,
        token: String(d.templeCount),
        href: districtHref(d.stateSlug ?? stateSlug, d.slug),
      },
    ];
  });
}

// Fallback 36 states & UTs — wired to /api/v1/states when available; AP is live pilot
const FALLBACK_INDIA_STATES: { slug: string; en: string; te?: string }[] = [
  { slug: "all", en: "All India", te: "అఖిల భారత" },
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

type StateOption = { slug: string; en: string; te?: string };
let cachedStatesPromise: Promise<StateOption[] | null> | null = null;

function loadIndiaStatesOnce(): Promise<StateOption[] | null> {
  if (cachedStatesPromise) return cachedStatesPromise;
  cachedStatesPromise = fetch("/api/v1/states", { headers: { accept: "application/json" } })
    .then((r) => (r.ok ? r.json() : null))
    .then((j) => {
      if (!j?.data || !Array.isArray(j.data) || j.data.length === 0) return null;
      const apiStates: StateOption[] = j.data.map(
        (s: { slug: string; name?: { en?: string }; name_en?: string; name_te?: string }) => ({
          slug: s.slug,
          en: s.name?.en ?? s.name_en ?? s.slug,
          te: s.name_te,
        })
      );
      const seen = new Set(["all", ...apiStates.map((x) => x.slug)]);
      return [
        { slug: "all", en: "All India", te: "అఖిల భారత" },
        ...apiStates.filter((s) => s.slug !== "all"),
        ...FALLBACK_INDIA_STATES.filter((f) => !seen.has(f.slug)),
      ];
    })
    .catch(() => null);
  return cachedStatesPromise;
}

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
  const [selectedDistrict, setSelectedDistrict] = useState<string | null>(initialDistrictSlug);
  const [selectedTemple, setSelectedTemple] = useState<string | null>(initialTempleSlug);
  const [urlHydrated, setUrlHydrated] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [showSaved, setShowSaved] = useState(false);
  const [showStates, setShowStates] = useState(false);
  const [stateQuery, setStateQuery] = useState("");
  const [mobileTrayCollapsed, setMobileTrayCollapsed] = useState(false);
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

  // Read ?district=&temple= on client mount + popstate without useSearchParams() SSR bailout
  useEffect(() => {
    const syncFromLocation = () => {
      const params = new URLSearchParams(window.location.search);
      const urlDistrict = params.get("district") || initialDistrictSlug;
      const urlTemple = params.get("temple") || initialTempleSlug;
      setSelectedDistrict(urlDistrict);
      setSelectedTemple(urlTemple);
    };
    syncFromLocation();
    setUrlHydrated(true);
    window.addEventListener("popstate", syncFromLocation);
    return () => window.removeEventListener("popstate", syncFromLocation);
  }, [initialDistrictSlug, initialTempleSlug]);

  // Phase 5: deep-link ?district=&temple= — update URL via history.replaceState without router re-render loop
  useEffect(() => {
    if (!urlHydrated) return;
    const current = window.location.search.replace(/^\?/, "");
    const params = new URLSearchParams(current);
    if (selectedDistrict) params.set("district", selectedDistrict);
    else params.delete("district");
    if (selectedTemple) params.set("temple", selectedTemple);
    else params.delete("temple");
    params.sort();
    const next = params.toString();
    if (next !== current) {
      const nextUrl = `${window.location.pathname}${next ? `?${next}` : ""}${window.location.hash}`;
      window.history.replaceState(window.history.state, "", nextUrl);
    }
  }, [selectedDistrict, selectedTemple, urlHydrated]);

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
    setShowStates(false);
  }, []);

  const handleToggleSaved = useCallback(() => {
    setShowSaved((v) => !v);
    setShowFilters(false);
    setShowStates(false);
  }, []);

  const handleToggleStates = useCallback(() => {
    setShowStates((v) => !v);
    setShowFilters(false);
    setShowSaved(false);
  }, []);

  const closeAllSheets = useCallback(() => {
    setShowFilters(false);
    setShowSaved(false);
    setShowStates(false);
    setSelectedTemple(null);
  }, []);

  const activeFilterCount = filters.tradition.length + filters.setting.length + filters.facility.length;
  const hasOpenMobileSheet = showFilters || showSaved || showStates || selectedTemple !== null;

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

  // 36-state wiring: deduplicated once per browser session via module-level promise
  const [indiaStates, setIndiaStates] = useState(FALLBACK_INDIA_STATES);
  useEffect(() => {
    let cancelled = false;
    loadIndiaStatesOnce().then((merged) => {
      if (!cancelled && merged) setIndiaStates(merged);
    });
    return () => { cancelled = true; };
  }, []);
  const INDIA_STATES = indiaStates;

  return (
    <div className={`atlas-root app ${selectedDistrict ? "is-district" : ""}`}>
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
        {/* Pan-India Sovereign State Switcher Strip (Desktop) */}
        <div
          className="subnav-strip subnav-strip-states"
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
          <span className="subnav-label" style={{ fontWeight: 600, color: "var(--color-black-stone)", flexShrink: 0, fontSize: 11, letterSpacing: "0.04em", textTransform: "uppercase" }}>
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
                {st.slug === "all" ? (locale === "te" ? "అఖిల భారత (All India)" : "All India") : (locale === "te" && st.te ? st.te : st.en)}
              </button>
            );
          })}
        </div>
        {/* Quick Tradition & Landscape Filter Chips (+ Mobile State Picker Pill) */}
        <div
          className="subnav-strip subnav-strip-chips"
          role="navigation"
          aria-label="Traditions and settings"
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
          <button
            type="button"
            className="mobile-state-chip"
            onClick={handleToggleStates}
            aria-label={`${stateSlug === "all" ? (locale === "en" ? "All India" : "అఖిల భారత") : (locale === "te" && stateNameTe ? stateNameTe : stateName)} — Select State or Union Territory`}
          >
            <MapPin size={12} />
            <span>{stateSlug === "all" ? (locale === "en" ? "All India" : "అఖిల భారత") : (locale === "te" && stateNameTe ? stateNameTe : stateName)}</span>
            <ChevronDown size={12} />
          </button>
          <span className="subnav-label" style={{ fontWeight: 600, color: "var(--color-black-stone)", flexShrink: 0, fontSize: 11, letterSpacing: "0.04em", textTransform: "uppercase" }}>
            {locale === "en" ? "Tradition:" : "సంప్రదాయం:"}
          </span>
          {[
            { id: "all", labelEn: "All Traditions", labelTe: "అన్ని సంప్రదాయాలు", type: "tradition" as const },
            { id: "shiva", labelEn: "Shaiva (శివ)", labelTe: "శైవ", type: "tradition" as const },
            { id: "vishnu", labelEn: "Vaishnava (విష్ణు)", labelTe: "వైష్ణవ", type: "tradition" as const },
            { id: "shakti", labelEn: "Shakta (శక్తి)", labelTe: "శాక్త", type: "tradition" as const },
            { id: "hill", labelEn: "Hill / Mountain", labelTe: "కొండ ఆలయాలు", type: "setting" as const },
            { id: "river", labelEn: "River / Coast", labelTe: "తీర / నదీ క్షేత్రాలు", type: "setting" as const },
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

      <div className="map-area">
        {showFilters && (
          <FiltersSheet
            open={showFilters}
            filters={filters}
            onFilterChange={handleFilterChange}
            onClear={handleClearFilters}
            onClose={() => setShowFilters(false)}
          />
        )}

        {showSaved && (
          <SavedSheet
            open={showSaved}
            onClose={() => setShowSaved(false)}
            savedTempleIds={savedTempleIds}
            onSelectTemple={handleSelectDistrictAndTemple}
            onRemoveSave={handleToggleSave}
            locale={locale}
          />
        )}

        {/* No-JS fallback: the survey map and district links are server-rendered. */}
        {!selectedDistrict && (
          <noscript>
            <div className="atlas-noscript">
              <div className="atlas-noscript-map">
                <IndiaSurveyMap
                  variant="full"
                  title="Districts with published temples"
                  cluster={30}
                  labels
                  pins={districtSurveyPins(districts, stateSlug)}
                />
              </div>
              <section className="atlas-noscript-list" aria-labelledby="atlas-noscript-title">
                <span className="eyebrow">
                  {stateSlug === "all" ? "Bharat Kshetra · Living Sacred Atlas of India" : `Bharat Kshetra · ${stateName} Sacred Geography`}
                </span>
                <h1 id="atlas-noscript-title">
                  {stateSlug === "all" ? "Explore National Sacred Geography" : `Explore ${stateName}`}
                </h1>
                <p>
                  {`${templeCount.toLocaleString()} documented sacred shrines across ${districtCount.toLocaleString()} districts. Pins mark districts with published temples. The list below links to each district.`}
                </p>
                <ul className="atlas-noscript-districts">
                  {districts.map((d) => {
                    const href = districtHref(d.stateSlug ?? stateSlug, d.slug);
                    const inner = (
                      <>
                        <span className="atlas-noscript-name">
                          {d.nameEn}
                          {d.nameTe ? <span className="atlas-noscript-native">{d.nameTe}</span> : null}
                        </span>
                        <span className="atlas-noscript-count">
                          {`${d.templeCount.toLocaleString()} ${d.templeCount === 1 ? "temple" : "temples"}`}
                        </span>
                      </>
                    );
                    return (
                      <li key={d.id}>
                        {href ? <a href={href}>{inner}</a> : <span className="atlas-noscript-row">{inner}</span>}
                      </li>
                    );
                  })}
                </ul>
              </section>
            </div>
          </noscript>
        )}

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
                  ? `${templeCount.toLocaleString()} documented sacred shrines across ${districtCount.toLocaleString()} districts. Select a pin or district on the map to explore.`
                  : `${districtCount.toLocaleString()} జిల్లాల్లో ${templeCount.toLocaleString()} పవిత్ర ఆలయ రికార్డులు. మ్యాప్‌లో జిల్లాను ఎంచుకోండి లేదా ఆలయాలను బ్రౌజ్ చేయండి.`}
              </p>
              <div style={{ marginTop: 12, display: "flex", gap: 8, pointerEvents: "auto", flexWrap: "wrap" }}>
                <button
                  type="button"
                  onClick={() => {
                    if (stateSlug === "all") {
                      handleTempleSelect("tirumala");
                    } else {
                      handleDistrictSelect(districts[0]?.slug || "tirupati");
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
                    whiteSpace: "nowrap",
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
                    whiteSpace: "nowrap",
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
              stateSlug={stateSlug}
              stateName={locale === "te" && stateNameTe ? stateNameTe : stateName}
              templeCount={templeCount}
              districtCount={districtCount}
              locale={locale}
              collapsed={mobileTrayCollapsed}
              onToggleCollapse={() => setMobileTrayCollapsed((v) => !v)}
              onFeaturedClick={() => {
                if (stateSlug === "all") {
                  handleTempleSelect("tirumala");
                } else {
                  handleDistrictSelect(districts[0]?.slug || "tirupati");
                }
              }}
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

        {/* Mobile dimmed backdrop behind active bottom sheet */}
        {hasOpenMobileSheet && (
          <div
            className="mobile-scrim"
            onClick={closeAllSheets}
            aria-hidden="true"
          />
        )}

        {/* Mobile-first States & Union Territories Bottom Sheet */}
        <aside
          className={`sheet states-sheet ${showStates ? "open" : ""}`}
          aria-label="Select State or Union Territory"
        >
          <div className="sheet-handle" aria-hidden="true" />
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
            <h2>{locale === "en" ? "States & UTs" : "రాష్ట్రాలు & యు.టి"}</h2>
            <button
              type="button"
              onClick={() => setShowStates(false)}
              aria-label="Close states picker"
              style={{ background: "transparent", border: 0, color: "var(--color-black-stone)", padding: 6 }}
            >
              <X size={20} />
            </button>
          </div>
          <input
            type="search"
            className="states-search-input"
            value={stateQuery}
            onChange={(e) => setStateQuery(e.target.value)}
            placeholder={locale === "en" ? "Filter 36 states & UTs…" : "రాష్ట్రాన్ని వెతకండి…"}
          />
          <div className="states-sheet-list">
            {INDIA_STATES.filter((st) => {
              const q = stateQuery.trim().toLowerCase();
              if (!q) return true;
              return st.en.toLowerCase().includes(q) || (st.te && st.te.toLowerCase().includes(q));
            }).map((st) => {
              const isCurrent = (stateSlug === "all" && st.slug === "all") || stateSlug === st.slug;
              return (
                <button
                  key={st.slug}
                  type="button"
                  className={`states-sheet-row ${isCurrent ? "is-current" : ""}`}
                  onClick={() => {
                    setShowStates(false);
                    setStateQuery("");
                    if (st.slug === "all") router.push("/");
                    else router.push(`/${st.slug}`);
                  }}
                >
                  <span>{locale === "te" && st.te ? st.te : st.en}</span>
                  {isCurrent && <Check size={16} />}
                </button>
              );
            })}
          </div>
        </aside>

        {selectedTemple !== null && (
          <TempleDrawer
            templeId={selectedTemple}
            open={true}
            onClose={handleCloseDrawer}
            locale={locale}
            savedTempleIds={savedTempleIds}
            onToggleSave={handleToggleSave}
          />
        )}
      </div>

      {/* Native Mobile-First Bottom Tab Bar (hidden on desktop and when TempleDrawer is open) */}
      <nav className={`mobile-tab-bar ${selectedTemple ? "is-hidden" : ""}`} aria-label="Mobile navigation">
        <button
          type="button"
          className={`mobile-tab ${!showStates && !showFilters && !showSaved ? "is-active" : ""}`}
          onClick={() => {
            setShowStates(false);
            setShowFilters(false);
            setShowSaved(false);
          }}
        >
          <Compass size={20} />
          <span>{locale === "en" ? "Explore" : "అన్వేషించు"}</span>
        </button>
        <button
          type="button"
          className={`mobile-tab ${showStates ? "is-active" : ""}`}
          onClick={handleToggleStates}
        >
          <MapPin size={20} />
          <span>{locale === "en" ? "States" : "రాష్ట్రాలు"}</span>
        </button>
        <button
          type="button"
          className={`mobile-tab ${showFilters ? "is-active" : ""}`}
          onClick={handleToggleFilters}
        >
          <span className="mobile-tab-icon-wrap">
            <SlidersHorizontal size={20} />
            {activeFilterCount > 0 && <i className="mobile-tab-badge">{activeFilterCount}</i>}
          </span>
          <span>{locale === "en" ? "Filters" : "ఫిల్టర్లు"}</span>
        </button>
        <button
          type="button"
          className={`mobile-tab ${showSaved ? "is-active" : ""}`}
          onClick={handleToggleSaved}
        >
          <span className="mobile-tab-icon-wrap">
            <Bookmark size={20} />
            {savedTempleIds.size > 0 && <i className="mobile-tab-badge">{savedTempleIds.size}</i>}
          </span>
          <span>{locale === "en" ? "Saved" : "దాచినవి"}</span>
        </button>
      </nav>
    </div>
  );
}
