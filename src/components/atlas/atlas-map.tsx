"use client";

import { useEffect, useRef, useState } from "react";
import type { Map as LibreMap, StyleSpecification } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { catalogVersionSchema } from "@/lib/domain/place";
import { mapPalette } from "@/lib/design/tokens";

type MapPadding = { top: number; bottom: number; left: number; right: number };

const OVERLAY_GAP = 24;

/**
 * Padding that keeps a fitted view clear of the panels drawn over the map
 * (title card, stats dock, route band, district rail, temple drawer, zoom
 * tools). Measured from the DOM so it follows the real layout at every width
 * instead of guessing numbers per breakpoint.
 */
function measureOverlayPadding(
  container: HTMLElement | null,
  fallback: MapPadding,
): MapPadding {
  const area = container?.closest(".map-area") as HTMLElement | null;
  if (!area) return fallback;
  const box = area.getBoundingClientRect();
  if (box.width === 0 || box.height === 0) return fallback;
  const pad: MapPadding = {
    top: OVERLAY_GAP,
    bottom: OVERLAY_GAP,
    left: OVERLAY_GAP,
    right: OVERLAY_GAP,
  };
  const shown = (el: Element) => {
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0 ? r : null;
  };

  area.querySelectorAll(".map-dock, .route-band, .rail").forEach((el) => {
    const r = shown(el);
    if (r) pad.bottom = Math.max(pad.bottom, box.bottom - r.top + OVERLAY_GAP);
  });

  // A card in a corner can be cleared from the side or from the top: reserve whichever costs less map.
  area.querySelectorAll(".map-title, .focus-head").forEach((el) => {
    const r = shown(el);
    if (!r) return;
    const fromLeft = r.right - box.left + OVERLAY_GAP;
    const fromTop = r.bottom - box.top + OVERLAY_GAP;
    if (fromLeft / box.width <= fromTop / box.height)
      pad.left = Math.max(pad.left, fromLeft);
    else pad.top = Math.max(pad.top, fromTop);
  });

  area.querySelectorAll(".map-tools").forEach((el) => {
    const r = shown(el);
    if (r && r.top - box.top < box.height / 2)
      pad.right = Math.max(pad.right, box.right - r.left + 8);
  });

  // The drawer slides in with a transform, so read its laid-out size rather than its current rect.
  const drawer = area.querySelector(".drawer.open") as HTMLElement | null;
  if (drawer && drawer.offsetWidth > 0) {
    if (drawer.offsetWidth < box.width * 0.6) {
      const right = parseFloat(getComputedStyle(drawer).right) || 0;
      pad.right = Math.max(pad.right, drawer.offsetWidth + right + OVERLAY_GAP);
    } else {
      // Phone layout: the drawer is a bottom sheet.
      pad.bottom = Math.max(pad.bottom, drawer.offsetHeight + OVERLAY_GAP);
    }
  }

  // Always leave at least 30% of each axis for the map itself.
  const fit = (a: number, b: number, size: number): [number, number] => {
    const max = size * 0.7;
    if (a + b <= max) return [a, b];
    const k = max / (a + b);
    return [Math.round(a * k), Math.round(b * k)];
  };
  [pad.left, pad.right] = fit(pad.left, pad.right, box.width);
  [pad.top, pad.bottom] = fit(pad.top, pad.bottom, box.height);
  return pad;
}

const ALL_INDIA_BOUNDS: [[number, number], [number, number]] = [
  [68.0, 6.5],
  [97.5, 37.2],
];
const AP_BOUNDS: [[number, number], [number, number]] = [
  [76.7, 12.6],
  [84.8, 19.2],
];

export interface MapViewport {
  bbox: number[];
  zoom: number;
}
export interface UserLocation {
  lat: number;
  lng: number;
}
interface Props {
  onViewport: (view: MapViewport) => void;
  userLocation: UserLocation | null;
  filters: string;
  onSelect: (slug: string) => void;
}

function cameraFromUrl() {
  const query = new URLSearchParams(location.search);
  const [lat, lng, zoom] = ["lat", "lng", "z"].map((key) =>
    Number(query.get(key) ?? NaN),
  );
  if (!(Math.abs(lat) <= 85 && Math.abs(lng) <= 180 && zoom >= 0 && zoom <= 18))
    return;
  return { center: [lng, lat] as [number, number], zoom };
}

async function loadStyle(signal: AbortSignal): Promise<StyleSpecification> {
  const url =
    process.env.NEXT_PUBLIC_BASEMAP_STYLE ||
    "https://tiles.openfreemap.org/styles/positron";
  const response = await fetch(url, {
    signal: AbortSignal.any([signal, AbortSignal.timeout(4500)]),
  });
  if (!response.ok) throw new Error("Basemap unavailable");
  return response.json();
}

export function AtlasMap({
  filters,
  onSelect,
  onViewport,
  userLocation,
}: Props) {
  const container = useRef<HTMLDivElement>(null);
  const live = useRef<LibreMap | null>(null);
  const [message, setMessage] = useState("");
  useEffect(() => {
    if (userLocation)
      live.current?.easeTo({
        center: [userLocation.lng, userLocation.lat],
        zoom: 12,
      });
  }, [userLocation]);
  useEffect(() => {
    const element = container.current;
    if (!element) return;
    const controller = new AbortController();
    const { signal } = controller;
    let map: LibreMap | undefined;
    const restore = () => {
      const camera = cameraFromUrl();
      if (camera) map?.jumpTo(camera);
    };
    async function init(target: HTMLDivElement) {
      setMessage("");
      const [libre, versionResponse, style] = await Promise.all([
        import("maplibre-gl"),
        fetch("/api/v1/catalog-version", { signal, cache: "no-store" }),
        loadStyle(signal).catch((): StyleSpecification => ({
          version: 8,
          sources: {},
          layers: [
            {
              id: "paper",
              type: "background",
              paint: { "background-color": mapPalette.land },
            },
          ],
        })),
      ]);
      if (!versionResponse.ok) throw new Error("Catalog unavailable");
      const version = catalogVersionSchema.parse(await versionResponse.json())
        .data.version;
      if (signal.aborted) return;
      const params = new URLSearchParams(filters);
      params.set("v", version);
      const padding = measureOverlayPadding(target, {
        top: 32,
        bottom: 32,
        left: 32,
        right: 32,
      });
      const bounds =
        params.get("state") === "andhra-pradesh" ? AP_BOUNDS : ALL_INDIA_BOUNDS;
      const atlas = new libre.Map({
        container: target,
        style,
        maxZoom: 18,
        renderWorldCopies: false,
        ...(cameraFromUrl() ?? { bounds, fitBoundsOptions: { padding } }),
      });
      map = atlas;
      live.current = atlas;
      const report = () => {
        const b = atlas.getBounds();
        onViewport({
          zoom: atlas.getZoom(),
          bbox: [
            Math.max(-180, b.getWest()),
            b.getSouth(),
            Math.min(180, b.getEast()),
            b.getNorth(),
          ],
        });
      };
      report();
      atlas.on("moveend", report);
      atlas.addControl(
        new libre.NavigationControl({ showCompass: false }),
        "top-right",
      );
      atlas.on("error", (event) => {
        if ("sourceId" in event && event.sourceId === "places")
          setMessage("Map data unavailable. Reload or browse the list below.");
      });
      atlas.on("moveend", () => {
        const url = new URL(location.href);
        const { lat, lng } = atlas.getCenter();
        url.searchParams.set("lat", lat.toFixed(5));
        url.searchParams.set("lng", lng.toFixed(5));
        url.searchParams.set("z", atlas.getZoom().toFixed(2));
        history.replaceState(history.state, "", url);
      });
      window.addEventListener("popstate", restore);
      atlas.on("load", () => {
        atlas.addSource("places", {
          type: "vector",
          maxzoom: 18,
          tiles: [
            location.origin + "/api/v1/tiles/{z}/{x}/{y}?" + params.toString(),
          ],
          attribution:
            '<a href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors · ODbL</a>',
        });
        const source = { source: "places", "source-layer": "places" };
        atlas.addLayer({
          ...source,
          id: "pins",
          type: "circle",
          paint: {
            "circle-radius": ["case", ["has", "point_count"], 14, 7],
            "circle-color": [
              "case",
              ["has", "point_count"],
              mapPalette.cluster,
              ["==", ["get", "has_dossier"], true],
              mapPalette.selected,
              mapPalette.labelMuted,
            ],
            "circle-stroke-color": mapPalette.pin,
            "circle-stroke-width": 2,
          },
        });
        if (style.glyphs) {
          atlas.addLayer({
            ...source,
            id: "pin-counts",
            type: "symbol",
            filter: ["has", "point_count"],
            layout: {
              "text-field": ["to-string", ["get", "point_count"]],
              "text-size": 11,
              "text-allow-overlap": true,
            },
            paint: { "text-color": mapPalette.clusterText },
          });
        } else setMessage("Basemap unavailable. Showing places only.");
        atlas.on("mouseenter", "pins", () => {
          atlas.getCanvas().style.cursor = "pointer";
        });
        atlas.on("mouseleave", "pins", () => {
          atlas.getCanvas().style.cursor = "";
        });
        atlas.on("click", "pins", (event) => {
          const feature = event.features?.[0];
          if (!feature || feature.geometry.type !== "Point") return;
          const [lng, lat] = feature.geometry.coordinates;
          if (feature.properties.point_count) {
            atlas.easeTo({
              center: [lng, lat],
              zoom: Math.min(18, atlas.getZoom() + 2),
            });
          } else if (feature.properties.slug) {
            atlas.getCanvas().focus();
            onSelect(feature.properties.slug);
          }
        });
      });
      // The dialog can open via a URL, keyboard navigation, or a map click.
      target.addEventListener(
        "atlas-focus",
        (event) => {
          const center = (event as CustomEvent<[number, number]>).detail;
          const panel = document
            .querySelector("[data-place-drawer]")
            ?.getBoundingClientRect();
          const offset: [number, number] = !panel
            ? [0, 0]
            : panel.width < innerWidth * 0.65
              ? [-Math.min(target.clientWidth * 0.3, panel.width / 2), 0]
              : [0, -Math.min(target.clientHeight * 0.3, panel.height / 2)];
          atlas.easeTo({
            center,
            offset,
            zoom: Math.max(10, atlas.getZoom()),
            duration: 450,
          });
        },
        { signal },
      );
    }
    init(element).catch(() => {
      if (!signal.aborted)
        setMessage("Map unavailable. Browse the list below.");
    });
    return () => {
      controller.abort();
      window.removeEventListener("popstate", restore);
      live.current = null;
      map?.remove();
    };
  }, [filters, onSelect, onViewport]);

  return (
    <div className="relative">
      <div
        ref={container}
        id="place-map"
        aria-label="Temple map"
        role="region"
        className="h-[80svh] min-h-80 w-full"
      />
      {message && (
        <p
          role="status"
          className="absolute bottom-8 left-3 bg-white p-2 text-sm"
        >
          {message}
        </p>
      )}
    </div>
  );
}
