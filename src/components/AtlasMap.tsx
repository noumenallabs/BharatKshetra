"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import apDistrictsGeoJSON from "@/lib/data/ap-districts";
import { DISTRICTS_DATA } from "@/data/districts";
import { TEMPLES_DATA } from "@/data/temples";
import { Temple } from "@/types";
import { useLanguage } from "@/context/LanguageContext";
import { useFilters } from "@/context/FilterContext";
import { useSavedPlaces } from "@/context/SavedPlacesContext";
import {
  ZoomIn,
  ZoomOut,
  LocateFixed,
  RotateCcw,
  Layers,
  Sparkles,
  Mountain,
  Waves,
  Trees,
  Building2,
  Bookmark,
  ArrowRight,
  Info,
} from "lucide-react";

interface AtlasMapProps {
  onTempleSelect?: (templeId: string) => void;
  onDistrictSelect?: (districtSlug: string) => void;
  className?: string;
}

const CHORO_COLORS = ["#F8EDDA", "#EED8B8", "#DFC092", "#C99D68", "#A97643"];

// Major sacred river courses in Andhra Pradesh
const SACRED_RIVERS_GEOJSON = {
  type: "FeatureCollection",
  features: [
    {
      type: "Feature",
      properties: { name: "Godavari River (గౌతమీ గోదావరి)", color: "#1D4ED8" },
      geometry: {
        type: "LineString",
        coordinates: [
          [81.0, 17.5],
          [81.4, 17.3],
          [81.78, 17.0],
          [81.82, 16.9],
          [82.05, 16.7],
          [82.35, 16.6],
        ],
      },
    },
    {
      type: "Feature",
      properties: { name: "Krishna River (కృష్ణా నది)", color: "#2563EB" },
      geometry: {
        type: "LineString",
        coordinates: [
          [78.5, 16.1],
          [78.87, 16.07],
          [79.5, 16.4],
          [80.0, 16.6],
          [80.35, 16.57],
          [80.62, 16.5],
          [81.0, 16.1],
        ],
      },
    },
    {
      type: "Feature",
      properties: { name: "Penna River (పెన్నా నది)", color: "#3B82F6" },
      geometry: {
        type: "LineString",
        coordinates: [
          [77.3, 14.2],
          [77.6, 14.6],
          [78.2, 14.8],
          [78.8, 14.5],
          [79.5, 14.4],
          [80.1, 14.6],
        ],
      },
    },
    {
      type: "Feature",
      properties: { name: "Vamsadhara River (వంశధార నది)", color: "#60A5FA" },
      geometry: {
        type: "LineString",
        coordinates: [
          [83.8, 18.9],
          [83.96, 18.59],
          [84.1, 18.3],
        ],
      },
    },
    {
      type: "Feature",
      properties: { name: "Tungabhadra River (తుంగభద్ర నది)", color: "#3B82F6" },
      geometry: {
        type: "LineString",
        coordinates: [
          [77.0, 15.6],
          [77.5, 15.8],
          [78.03, 15.82],
          [78.2, 15.9],
        ],
      },
    },
  ],
};

function getChoroplethColor(count: number, maxCount: number): string {
  if (maxCount === 0 || count === 0) return CHORO_COLORS[0];
  const ratio = count / maxCount;
  if (ratio <= 0.2) return CHORO_COLORS[0];
  if (ratio <= 0.4) return CHORO_COLORS[1];
  if (ratio <= 0.6) return CHORO_COLORS[2];
  if (ratio <= 0.8) return CHORO_COLORS[3];
  return CHORO_COLORS[4];
}

export function AtlasMap({ onTempleSelect, onDistrictSelect, className }: AtlasMapProps) {
  const mapContainer = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markersRef = useRef<maplibregl.Marker[]>([]);
  const popupRef = useRef<maplibregl.Popup | null>(null);
  const { language, t } = useLanguage();
  const {
    filteredTemples,
    selectedDistrict,
    setSelectedDistrict,
    setSelectedTempleId,
    selectedTempleId,
  } = useFilters();
  const { isSaved, toggleSave } = useSavedPlaces();
  const [showRivers, setShowRivers] = useState(true);
  const [hoveredDistrict, setHoveredDistrict] = useState<{
    nameEn: string;
    nameTe: string;
    count: number;
    headquarters: string;
  } | null>(null);

  // Initialize MapLibre
  useEffect(() => {
    if (!mapContainer.current || mapRef.current) return;

    try {
      const map = new maplibregl.Map({
        container: mapContainer.current,
        style: {
          version: 8,
          name: "Bharat Kshetra Living Sacred Atlas",
          sources: {},
          layers: [
            {
              id: "background",
              type: "background",
              paint: { "background-color": "#FBF3E5" },
            },
          ],
        },
        center: [79.9, 15.8],
        zoom: 6.3,
        minZoom: 5.5,
        maxZoom: 13,
        attributionControl: false,
        doubleClickZoom: false,
      });

      map.on("load", () => {
        // 1. Calculate max temple counts per district for choropleth
        const countMap: Record<string, { count: number; nameEn: string; nameTe: string; hq: string }> = {};
        DISTRICTS_DATA.forEach((d) => {
          countMap[d.slug] = {
            count: d.templeCount,
            nameEn: d.name.en,
            nameTe: d.name.te,
            hq: d.headquarters,
          };
        });

        const maxCount = Math.max(...DISTRICTS_DATA.map((d) => d.templeCount), 1);

        const districtFeatures = apDistrictsGeoJSON.features.map((f) => {
          const props = f.properties as Record<string, unknown>;
          const slug = (props.id as string) || (props.slug as string);
          const info = countMap[slug];
          const count = info?.count ?? 0;
          return {
            ...f,
            properties: {
              ...props,
              slug,
              nameEn: info?.nameEn ?? props.nameEn,
              nameTe: info?.nameTe ?? props.nameTe,
              templeCount: count,
              color: getChoroplethColor(count, maxCount),
              headquarters: info?.hq ?? "",
            },
          };
        });

        // 2. Add District Boundaries Layer
        map.addSource("districts", {
          type: "geojson",
          data: {
            type: "FeatureCollection",
            features: districtFeatures,
          },
        });

        // Fill layer
        map.addLayer({
          id: "district-fill",
          type: "fill",
          source: "districts",
          paint: {
            "fill-color": ["get", "color"],
            "fill-opacity": 0.85,
          },
        });

        // Outline layer
        map.addLayer({
          id: "district-line",
          type: "line",
          source: "districts",
          paint: {
            "line-color": "#B77B36",
            "line-width": 1.2,
            "line-opacity": 0.7,
          },
        });

        // Highlight line layer for selected district
        map.addLayer({
          id: "district-highlight",
          type: "line",
          source: "districts",
          paint: {
            "line-color": "#C5283D",
            "line-width": 3.0,
            "line-opacity": [
              "case",
              ["==", ["get", "slug"], selectedDistrict],
              1,
              0,
            ],
          },
        });

        // 3. Add Sacred Rivers Layer
        map.addSource("rivers", {
          type: "geojson",
          data: SACRED_RIVERS_GEOJSON as any,
        });

        map.addLayer({
          id: "rivers-line",
          type: "line",
          source: "rivers",
          paint: {
            "line-color": "#2563EB",
            "line-width": 2.2,
            "line-opacity": 0.65,
            "line-dasharray": [2, 1],
          },
        });

        // District Mouse Events
        map.on("mousemove", "district-fill", (e) => {
          if (e.features && e.features[0]) {
            map.getCanvas().style.cursor = "pointer";
            const props = e.features[0].properties as any;
            setHoveredDistrict({
              nameEn: props.nameEn,
              nameTe: props.nameTe,
              count: Number(props.templeCount || 0),
              headquarters: props.headquarters || "",
            });
          }
        });

        map.on("mouseleave", "district-fill", () => {
          map.getCanvas().style.cursor = "";
          setHoveredDistrict(null);
        });

        map.on("click", "district-fill", (e) => {
          if (e.features && e.features[0]) {
            const props = e.features[0].properties as any;
            const slug = props.slug;
            if (onDistrictSelect) {
              onDistrictSelect(slug);
            } else {
              setSelectedDistrict(slug);
            }
          }
        });
      });

      mapRef.current = map;
    } catch (err) {
      console.warn("MapLibre initialization note:", err);
    }

    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, []);

  // Update selected district highlight & zoom
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !map.isStyleLoaded()) return;

    if (map.getLayer("district-highlight")) {
      map.setPaintProperty("district-highlight", "line-opacity", [
        "case",
        ["==", ["get", "slug"], selectedDistrict],
        1,
        0,
      ]);
    }

    if (selectedDistrict && selectedDistrict !== "all") {
      const dist = DISTRICTS_DATA.find((d) => d.slug === selectedDistrict);
      if (dist) {
        map.flyTo({
          center: [dist.coordinates.lng, dist.coordinates.lat],
          zoom: dist.coordinates.zoom || 9.2,
          duration: 700,
        });
      }
    } else {
      map.flyTo({
        center: [79.9, 15.8],
        zoom: 6.3,
        duration: 700,
      });
    }
  }, [selectedDistrict]);

  // Update Rivers Visibility
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !map.isStyleLoaded()) return;
    if (map.getLayer("rivers-line")) {
      map.setLayoutProperty("rivers-line", "visibility", showRivers ? "visible" : "none");
    }
  }, [showRivers]);

  // Render Custom Temple Markers by Tradition
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    // Clear existing markers
    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];

    filteredTemples.forEach((temple) => {
      // Create DOM element for marker
      const el = document.createElement("div");
      el.className = "temple-marker group cursor-pointer transition-transform hover:scale-115";
      el.setAttribute("role", "button");
      el.setAttribute("aria-label", `${temple.name.en} marker`);

      // Tradition marker styling
      const trad = temple.tradition.toLowerCase();
      let markerBg = "#B77B36"; // Vaishnava gold/brass default
      if (trad.includes("shaiva") || trad.includes("shiva")) markerBg = "#C5283D"; // Shaiva Kumkum red
      if (trad.includes("shakta") || trad.includes("devi")) markerBg = "#9B2226"; // Shakta crimson
      if (trad.includes("saura") || trad.includes("sun")) markerBg = "#D97706"; // Solar amber

      const isCurrentSelected = temple.id === selectedTempleId;

      el.innerHTML = `
        <div style="
          width: ${isCurrentSelected ? "36px" : "30px"};
          height: ${isCurrentSelected ? "36px" : "30px"};
          background-color: ${markerBg};
          border: 2px solid #FFF8EE;
          box-shadow: 0 2px 6px rgba(0,0,0,0.3);
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
          font-size: 13px;
          font-weight: bold;
          outline: ${isCurrentSelected ? "3px solid #C5283D" : "none"};
        ">
          ✦
        </div>
      `;

      el.addEventListener("click", (e) => {
        e.stopPropagation();
        if (onTempleSelect) {
          onTempleSelect(temple.id);
        } else {
          setSelectedTempleId(temple.id);
        }
      });

      const marker = new maplibregl.Marker({ element: el })
        .setLngLat([temple.coordinates.lng, temple.coordinates.lat])
        .addTo(map);

      markersRef.current.push(marker);
    });
  }, [filteredTemples, selectedTempleId, onTempleSelect, setSelectedTempleId]);

  const handleReset = () => {
    setSelectedDistrict("all");
    if (mapRef.current) {
      mapRef.current.flyTo({
        center: [79.9, 15.8],
        zoom: 6.3,
        duration: 600,
      });
    }
  };

  const handleZoomIn = () => mapRef.current?.zoomIn();
  const handleZoomOut = () => mapRef.current?.zoomOut();

  return (
    <div
      id="atlas-map-section"
      className={`relative w-full h-[520px] md:h-[640px] rounded-sm overflow-hidden border shadow-sm ${
        className || ""
      }`}
      style={{
        backgroundColor: "var(--color-jasmine-canvas)",
        borderColor: "var(--color-light-sandalwood)",
      }}
    >
      {/* MapLibre Canvas Container */}
      <div ref={mapContainer} className="w-full h-full" />

      {/* Top Floating Controls: Map Controls (Zoom In/Out, Reset, River toggle) */}
      <div className="absolute top-4 right-4 z-10 flex flex-col gap-2">
        <div
          className="flex flex-col rounded-sm border shadow-xs overflow-hidden"
          style={{
            backgroundColor: "var(--color-jasmine-raised)",
            borderColor: "var(--color-sandalwood)",
          }}
        >
          <button
            type="button"
            onClick={handleZoomIn}
            className="p-2 border-b hover:bg-[var(--color-pale-sandalwood)] transition-colors"
            style={{ borderColor: "var(--color-light-sandalwood)" }}
            aria-label="Zoom in"
          >
            <ZoomIn size={16} />
          </button>
          <button
            type="button"
            onClick={handleZoomOut}
            className="p-2 hover:bg-[var(--color-pale-sandalwood)] transition-colors"
            aria-label="Zoom out"
          >
            <ZoomOut size={16} />
          </button>
        </div>

        <button
          type="button"
          onClick={handleReset}
          className="p-2 rounded-sm border shadow-xs hover:bg-[var(--color-pale-sandalwood)] transition-colors"
          style={{
            backgroundColor: "var(--color-jasmine-raised)",
            borderColor: "var(--color-sandalwood)",
          }}
          title="Reset to Andhra Pradesh Extent"
          aria-label="Reset Map"
        >
          <RotateCcw size={16} />
        </button>

        <button
          type="button"
          onClick={() => setShowRivers(!showRivers)}
          className={`p-2 rounded-sm border shadow-xs transition-colors ${
            showRivers ? "bg-[var(--color-pale-sandalwood)] text-blue-700 font-bold" : "bg-[var(--color-jasmine-raised)] text-stone-600"
          }`}
          style={{
            borderColor: "var(--color-sandalwood)",
          }}
          title="Toggle Sacred Rivers Overlay"
          aria-label="Toggle Sacred Rivers Layer"
        >
          <Waves size={16} />
        </button>
      </div>

      {/* Hovered District Tooltip Overlay */}
      {hoveredDistrict && (
        <div
          className="absolute top-4 left-4 z-10 p-3 rounded-sm border shadow-md animate-in fade-in duration-150"
          style={{
            backgroundColor: "rgba(255, 250, 243, 0.96)",
            borderColor: "var(--color-sandalwood)",
            color: "var(--color-black-stone)",
          }}
        >
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full" style={{ backgroundColor: "var(--color-kumkum)" }} />
            <strong className="text-sm font-bold">
              {language === "te" ? hoveredDistrict.nameTe : hoveredDistrict.nameEn}
            </strong>
          </div>
          {language !== "te" && hoveredDistrict.nameTe && (
            <p className="text-xs font-semibold" style={{ color: "var(--color-soft-stone)", fontFamily: "var(--font-telugu)" }}>
              {hoveredDistrict.nameTe}
            </p>
          )}
          <p className="text-xs mt-1" style={{ color: "var(--color-soft-stone)" }}>
            HQ: {hoveredDistrict.headquarters} · <strong>{hoveredDistrict.count}</strong> Mapped Temples
          </p>
        </div>
      )}

      {/* Bottom Choropleth Legend Dock */}
      <div
        className="absolute bottom-4 left-4 right-4 sm:right-auto z-10 p-3 rounded-sm border shadow-md flex flex-wrap items-center justify-between sm:justify-start gap-4 text-xs"
        style={{
          backgroundColor: "rgba(255, 250, 243, 0.95)",
          borderColor: "var(--color-light-sandalwood)",
        }}
      >
        <div className="space-y-1">
          <span className="text-[11px] font-bold uppercase tracking-wider block" style={{ color: "var(--color-aged-brass)" }}>
            {language === "te" ? "ఆలయ సాంద్రత (Choropleth)" : "Mapped Temple Density"}
          </span>
          <div className="flex items-center gap-1">
            <span className="text-[10px] text-stone-500 mr-1">Fewer</span>
            {CHORO_COLORS.map((c) => (
              <span
                key={c}
                className="w-5 h-3 rounded-xs border border-stone-300 inline-block"
                style={{ backgroundColor: c }}
              />
            ))}
            <span className="text-[10px] text-stone-500 ml-1">More</span>
          </div>
        </div>

        {/* Tradition Marker Legend */}
        <div className="hidden md:flex items-center gap-3 border-l pl-3" style={{ borderColor: "var(--color-light-sandalwood)" }}>
          <span className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full inline-block" style={{ backgroundColor: "#C5283D" }} />
            <span className="text-[11px]">Shaiva</span>
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full inline-block" style={{ backgroundColor: "#B77B36" }} />
            <span className="text-[11px]">Vaishnava</span>
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full inline-block" style={{ backgroundColor: "#9B2226" }} />
            <span className="text-[11px]">Shakta</span>
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full inline-block" style={{ backgroundColor: "#D97706" }} />
            <span className="text-[11px]">Saura</span>
          </span>
        </div>
      </div>
    </div>
  );
}

export const InteractiveMap = AtlasMap;
