"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import "maplibre-gl/dist/maplibre-gl.css";
import { Map as MapIcon, Minus, Plus } from "lucide-react";
import { mapPalette, palette } from "@/lib/design/tokens";

export interface CircuitMapStop {
  order: number;
  name: string;
  lat: number;
  lng: number;
}

interface CircuitRouteMapProps {
  stops: CircuitMapStop[];
  totalStopCount: number;
  selectedStopOrder: number | null;
  onSelectStop: (order: number) => void;
  title?: string;
  height?: number;
  hideHeader?: boolean;
  noMarginBottom?: boolean;
  emptyMessage?: string;
  ariaLabel?: string;
}

const ROUTE_SOURCE_ID = "circuit-route-line";
const ROUTE_LAYER_ID = "circuit-route-line-layer";

const FALLBACK_STYLE = {
  version: 8 as const,
  name: "Bharat Kshetra Circuit Fallback",
  sources: {},
  layers: [
    {
      id: "background",
      type: "background" as const,
      paint: { "background-color": mapPalette.land },
    },
  ],
};

function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches)
  );
}

function buildRouteGeoJson(stops: CircuitMapStop[]) {
  return {
    type: "FeatureCollection" as const,
    features:
      stops.length >= 2
        ? [
            {
              type: "Feature" as const,
              properties: {},
              geometry: {
                type: "LineString" as const,
                coordinates: stops.map((s) => [s.lng, s.lat]),
              },
            },
          ]
        : [],
  };
}

function applyMarkerStyle(btn: HTMLButtonElement, isSelected: boolean) {
  const badge = btn.querySelector<HTMLSpanElement>("[data-marker-badge]");
  if (!badge) return;
  badge.style.width = isSelected ? "30px" : "26px";
  badge.style.height = isSelected ? "30px" : "26px";
  badge.style.boxShadow = isSelected
    ? "0 0 0 6px rgba(164, 35, 58, 0.24), 0 2px 6px rgba(36, 32, 27, 0.28)"
    : "0 2px 5px rgba(36, 32, 27, 0.22)";
  btn.style.zIndex = isSelected ? "20" : "10";
  btn.setAttribute("aria-pressed", isSelected ? "true" : "false");
}

function FallbackSvgMap({
  stops,
  selectedStopOrder,
  onSelectStop,
  height = 320,
}: {
  stops: CircuitMapStop[];
  selectedStopOrder: number | null;
  onSelectStop: (order: number) => void;
  height?: number;
}) {
  const width = 900;
  const viewHeight = 320;
  const padX = 72;
  const padY = 54;

  const projected = useMemo(() => {
    if (stops.length === 0) return [];
    const lats = stops.map((s) => s.lat);
    const lngs = stops.map((s) => s.lng);
    const minLat = Math.min(...lats);
    const maxLat = Math.max(...lats);
    const minLng = Math.min(...lngs);
    const maxLng = Math.max(...lngs);
    const spanLng = Math.max(maxLng - minLng, 0.05);
    const spanLat = Math.max(maxLat - minLat, 0.05);

    return stops.map((stop) => {
      const x =
        stops.length === 1
          ? width / 2
          : padX + ((stop.lng - minLng) / spanLng) * (width - padX * 2);
      const y =
        stops.length === 1
          ? viewHeight / 2
          : padY + ((maxLat - stop.lat) / spanLat) * (viewHeight - padY * 2);
      return { ...stop, x, y };
    });
  }, [stops]);

  const pointsAttr = projected.map((p) => `${p.x},${p.y}`).join(" ");

  return (
    <div
      style={{
        position: "relative",
        width: "100%",
        height,
        background: palette.paperSunk,
        overflow: "hidden",
      }}
    >
      <svg
        role="img"
        aria-label={`Circuit route map showing ${stops.length} mapped shrines`}
        viewBox={`0 0 ${width} ${viewHeight}`}
        preserveAspectRatio="xMidYMid meet"
        style={{ width: "100%", height: "100%", display: "block" }}
      >
        <g stroke={palette.hairline} strokeDasharray="3 3" strokeWidth="0.75">
          <line x1="0" x2={width} y1="80" y2="80" />
          <line x1="0" x2={width} y1="160" y2="160" />
          <line x1="0" x2={width} y1="240" y2="240" />
          <line x1="225" x2="225" y1="0" y2={viewHeight} />
          <line x1="450" x2="450" y1="0" y2={viewHeight} />
          <line x1="675" x2="675" y1="0" y2={viewHeight} />
        </g>

        {projected.length >= 2 && (
          <polyline
            fill="none"
            points={pointsAttr}
            stroke={mapPalette.route}
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2.5"
          />
        )}

        {projected.map((stop) => {
          const isSelected = selectedStopOrder === stop.order;
          const shortLabel =
            stop.name.length > 26 ? `${stop.name.slice(0, 24)}…` : stop.name;
          return (
            <g
              key={stop.order}
              transform={`translate(${stop.x}, ${stop.y})`}
              onClick={() => onSelectStop(stop.order)}
              role="button"
              tabIndex={0}
              aria-label={`Stop ${stop.order}: ${stop.name}`}
              data-stop-marker={stop.order}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onSelectStop(stop.order);
                }
              }}
              style={{ cursor: "pointer" }}
            >
              {isSelected && (
                <circle fill={palette.kumkum} fillOpacity="0.22" r="20" />
              )}
              <circle
                fill={palette.kumkum}
                r={isSelected ? 14 : 12}
                stroke={palette.paperRaised}
                strokeWidth="2"
              />
              <text
                fill="var(--color-surface)"
                fontSize="11.5"
                fontWeight="700"
                textAnchor="middle"
                y="4"
              >
                {stop.order}
              </text>
              <text
                fill={palette.ink}
                fontSize="11"
                fontWeight="600"
                textAnchor="middle"
                y="28"
              >
                {shortLabel}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export function CircuitRouteMap({
  stops,
  totalStopCount,
  selectedStopOrder,
  onSelectStop,
  title = "Circuit Route Map",
  height = 320,
  hideHeader = false,
  noMarginBottom = false,
  emptyMessage = "Verified coordinates are not yet available for the stops on this circuit. Individual shrine directions remain available below.",
  ariaLabel = "Circuit Route Map",
}: CircuitRouteMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<any>(null);
  const markersRef = useRef<
    Map<number, { marker: any; btn: HTMLButtonElement }>
  >(new Map());
  const onSelectStopRef = useRef(onSelectStop);
  const [useFallbackSvg, setUseFallbackSvg] = useState(false);

  useEffect(() => {
    onSelectStopRef.current = onSelectStop;
  }, [onSelectStop]);

  // Serialize stop coordinates so MapLibre only re-initializes if stops actually change.
  const stopsKey = useMemo(
    () => stops.map((s) => `${s.order}:${s.lat},${s.lng}:${s.name}`).join("|"),
    [stops],
  );

  useEffect(() => {
    if (stops.length === 0 || useFallbackSvg) return;
    let cancelled = false;
    let mapInstance: any = null;
    let switchedToFallbackStyle = false;
    const activeMarkers = markersRef.current;

    const addRouteLineLayer = (map: any) => {
      try {
        if (!map.getSource(ROUTE_SOURCE_ID)) {
          map.addSource(ROUTE_SOURCE_ID, {
            type: "geojson",
            data: buildRouteGeoJson(stops),
          });
        } else {
          const src = map.getSource(ROUTE_SOURCE_ID);
          src?.setData?.(buildRouteGeoJson(stops));
        }
        if (!map.getLayer(ROUTE_LAYER_ID)) {
          map.addLayer({
            id: ROUTE_LAYER_ID,
            type: "line",
            source: ROUTE_SOURCE_ID,
            layout: {
              "line-cap": "round",
              "line-join": "round",
            },
            paint: {
              "line-color": mapPalette.route,
              "line-width": 2.5,
              "line-opacity": 0.9,
            },
          });
        }
      } catch {
        // Style may still be transitioning; style.load will re-invoke this safely.
      }
    };

    import("maplibre-gl")
      .then((mod: any) => {
        if (cancelled || !containerRef.current) return;
        const maplibregl = mod.default ?? mod;
        if (
          typeof maplibregl.supported === "function" &&
          !maplibregl.supported()
        ) {
          setUseFallbackSvg(true);
          return;
        }

        const basemapStyle =
          process.env.NEXT_PUBLIC_BASEMAP_STYLE ||
          "https://tiles.openfreemap.org/styles/positron";

        const first = stops[0];
        mapInstance = new maplibregl.Map({
          container: containerRef.current,
          style: basemapStyle,
          center: [first.lng, first.lat],
          zoom: 8,
          minZoom: 3,
          maxZoom: 16,
          maxPitch: 0,
          touchPitch: false,
          renderWorldCopies: false,
          attributionControl: { compact: true },
          fadeDuration: 0,
        });
        mapRef.current = mapInstance;

        mapInstance.on("error", (e: any) => {
          const msg = String(e?.error?.message || e?.message || "");
          if (
            !switchedToFallbackStyle &&
            (msg.includes("Failed to fetch") ||
              msg.includes("openfreemap") ||
              msg.includes("style") ||
              msg.includes("Load failed"))
          ) {
            switchedToFallbackStyle = true;
            try {
              mapInstance.setStyle(FALLBACK_STYLE);
            } catch {
              if (!cancelled) setUseFallbackSvg(true);
            }
          }
        });

        const fitCamera = () => {
          if (!mapInstance) return;
          const duration = prefersReducedMotion() ? 0 : 400;
          if (stops.length >= 2) {
            const bounds = new maplibregl.LngLatBounds();
            stops.forEach((s) => bounds.extend([s.lng, s.lat]));
            mapInstance.fitBounds(bounds, {
              padding: 56,
              maxZoom: 12,
              duration,
            });
          } else {
            mapInstance.easeTo({
              center: [first.lng, first.lat],
              zoom: 11,
              duration,
            });
          }
        };

        mapInstance.on("style.load", () => {
          addRouteLineLayer(mapInstance);
        });

        mapInstance.on("load", () => {
          addRouteLineLayer(mapInstance);
          fitCamera();
        });

        // Create numbered Gazetteer markers for each geocoded stop.
        activeMarkers.forEach(({ marker }) => marker.remove());
        activeMarkers.clear();

        stops.forEach((stop) => {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.setAttribute("aria-label", `Stop ${stop.order}: ${stop.name}`);
          btn.setAttribute("data-stop-marker", String(stop.order));
          btn.style.display = "flex";
          btn.style.flexDirection = "column";
          btn.style.alignItems = "center";
          btn.style.gap = "4px";
          btn.style.background = "transparent";
          btn.style.border = "none";
          btn.style.padding = "0";
          btn.style.cursor = "pointer";

          const badge = document.createElement("span");
          badge.setAttribute("data-marker-badge", "true");
          badge.textContent = String(stop.order);
          badge.style.display = "flex";
          badge.style.alignItems = "center";
          badge.style.justifyContent = "center";
          badge.style.borderRadius = "9999px";
          badge.style.background = palette.kumkum;
          badge.style.color = "var(--color-surface)";
          badge.style.border = `2px solid ${palette.paperRaised}`;
          badge.style.fontSize = "12px";
          badge.style.fontWeight = "700";
          badge.style.fontVariantNumeric = "tabular-nums";
          badge.style.transition =
            "width var(--duration-fast) var(--ease-atlas), height var(--duration-fast) var(--ease-atlas)";

          const label = document.createElement("span");
          const shortName =
            stop.name.length > 22 ? `${stop.name.slice(0, 20)}…` : stop.name;
          label.textContent = shortName;
          label.style.background = "rgba(251, 248, 241, 0.92)";
          label.style.color = palette.ink;
          label.style.border = `1px solid ${palette.hairline}`;
          label.style.borderRadius = "4px";
          label.style.padding = "1px 6px";
          label.style.fontSize = "10.5px";
          label.style.fontWeight = "600";
          label.style.whiteSpace = "nowrap";
          label.style.pointerEvents = "none";

          btn.appendChild(badge);
          btn.appendChild(label);
          applyMarkerStyle(btn, selectedStopOrder === stop.order);

          btn.addEventListener("click", (ev) => {
            ev.stopPropagation();
            onSelectStopRef.current(stop.order);
          });

          const marker = new maplibregl.Marker({
            element: btn,
            anchor: "top",
            offset: [0, -13],
          })
            .setLngLat([stop.lng, stop.lat])
            .addTo(mapInstance);

          activeMarkers.set(stop.order, { marker, btn });
        });

        fitCamera();
      })
      .catch(() => {
        if (!cancelled) setUseFallbackSvg(true);
      });

    return () => {
      cancelled = true;
      activeMarkers.forEach(({ marker }) => marker.remove());
      activeMarkers.clear();
      if (mapInstance) {
        try {
          mapInstance.remove();
        } catch {}
      }
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stopsKey, useFallbackSvg]);

  // Update active marker styling without re-mounting MapLibre.
  useEffect(() => {
    markersRef.current.forEach(({ btn }, order) => {
      applyMarkerStyle(btn, selectedStopOrder === order);
    });
  }, [selectedStopOrder]);

  const handleZoomIn = () => {
    mapRef.current?.zoomIn?.({ duration: prefersReducedMotion() ? 0 : 200 });
  };

  const handleZoomOut = () => {
    mapRef.current?.zoomOut?.({ duration: prefersReducedMotion() ? 0 : 200 });
  };

  const countLabel =
    stops.length === 0
      ? `0 of ${totalStopCount} Shrines Mapped`
      : stops.length === totalStopCount
        ? `${stops.length} Mapped ${stops.length === 1 ? "Shrine" : "Shrines"} · Straight-line path`
        : `${stops.length} of ${totalStopCount} Shrines Mapped · Straight-line path`;

  return (
    <section
      aria-label={ariaLabel}
      style={{
        background: "var(--color-surface)",
        border: hideHeader ? "none" : "1px solid var(--color-border)",
        borderRadius: hideHeader ? 0 : 8,
        overflow: "hidden",
        marginBottom: noMarginBottom ? 0 : 32,
        boxShadow: hideHeader ? "none" : "0 4px 16px rgba(51, 40, 32, 0.05)",
      }}
    >
      {!hideHeader && (
        <div
          style={{
            padding: "14px 24px",
            borderBottom: "1px solid var(--color-border)",
            background: "var(--color-canvas)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 10,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <MapIcon size={18} color="var(--color-accent)" aria-hidden="true" />
            <h2
              style={{
                fontFamily: "var(--font-display), serif",
                fontSize: 19,
                fontWeight: 400,
                margin: 0,
                color: "var(--color-text-primary)",
              }}
            >
              {title}
            </h2>
          </div>
          <span
            style={{
              fontSize: 12.5,
              fontWeight: 600,
              color: "var(--color-text-muted)",
              fontVariantNumeric: "tabular-nums",
            }}
          >
            {countLabel}
          </span>
        </div>
      )}

      {stops.length === 0 ? (
        <div
          style={{
            padding: "40px 24px",
            textAlign: "center",
            background: palette.paperSunk,
            color: "var(--color-text-muted)",
            fontSize: 13.5,
            minHeight: Math.min(height, 220),
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {emptyMessage}
        </div>
      ) : useFallbackSvg ? (
        <FallbackSvgMap
          stops={stops}
          selectedStopOrder={selectedStopOrder}
          onSelectStop={onSelectStop}
          height={height}
        />
      ) : (
        <div
          style={{
            position: "relative",
            width: "100%",
            height,
            background: palette.paperSunk,
          }}
        >
          <div
            ref={containerRef}
            style={{ width: "100%", height: "100%" }}
            aria-label={`Interactive map showing ${stops.length} circuit shrines`}
          />

          {/* Minimal Zoom Controls */}
          <div
            style={{
              position: "absolute",
              bottom: 14,
              right: 14,
              display: "flex",
              flexDirection: "column",
              background: "var(--color-surface)",
              border: "1px solid var(--color-border)",
              borderRadius: 6,
              overflow: "hidden",
              boxShadow: "0 2px 8px rgba(36, 32, 27, 0.12)",
              zIndex: 30,
            }}
          >
            <button
              type="button"
              onClick={handleZoomIn}
              aria-label="Zoom in"
              style={{
                width: 32,
                height: 32,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                border: "none",
                borderBottom: "1px solid var(--color-border)",
                background: "transparent",
                color: "var(--color-text-primary)",
                cursor: "pointer",
              }}
            >
              <Plus size={16} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={handleZoomOut}
              aria-label="Zoom out"
              style={{
                width: 32,
                height: 32,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                border: "none",
                background: "transparent",
                color: "var(--color-text-primary)",
                cursor: "pointer",
              }}
            >
              <Minus size={16} aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
