"use client";

import { useCallback, useEffect, useState } from "react";
import { ExploreSheet } from "./explore-sheet";
import { AtlasMap, type MapViewport, type UserLocation } from "./atlas-map";
import { TempleDrawer } from "./temple-drawer";
import { useLanguage } from "@/context/LanguageContext";

interface Props {
  stateSlug?: string;
  districtSlug?: string;
}

export function AtlasShell({ stateSlug, districtSlug }: Props) {
  const { isTelugu } = useLanguage();
  const [viewport, setViewport] = useState<MapViewport | null>(null);
  const [userLocation, locate] = useState<UserLocation | null>(null);
  const [error, setError] = useState("");
  const [card, setCard] = useState<string | null>(null);
  const [slug, setSlug] = useState<string | null>(null);
  const [filters, setFilters] = useState<string>();
  useEffect(() => {
    const restore = () => {
      const query = new URLSearchParams(location.search);
      setSlug(query.get("place"));
      setCard(query.get("temple"));
      const selected = new URLSearchParams();
      for (const key of ["tradition", "setting", "has_dossier"]) {
        const value = query.get(key);
        if (value) selected.set(key, value);
      }
      setFilters(selected.toString());
    };
    restore();
    window.addEventListener("popstate", restore);
    return () => window.removeEventListener("popstate", restore);
  }, []);
  const select = useCallback((next: string | null) => {
    const url = new URL(location.href);
    url.searchParams.delete("temple");
    if (next) url.searchParams.set("place", next);
    else url.searchParams.delete("place");
    history.pushState(null, "", url);
    setCard(null);
    setSlug(next);
  }, []);
  if (filters === undefined) return null;
  const selected = new URLSearchParams(filters);
  if (stateSlug && stateSlug !== "all") selected.set("state", stateSlug);
  if (districtSlug) selected.set("district", districtSlug);

  return (
    <section aria-label="Atlas" className="map-area border-b border-stone-300">
      <div className="flex flex-wrap items-center gap-3 px-4 py-3">
        <a className="font-semibold underline" href="#place-list">
          {isTelugu ? "ఆలయాల జాబితా" : "Browse temple list"}
        </a>
        {Object.entries({
          tradition: ["vishnu", "shiva", "shakti", "narasimha", "rama", "sun"],
          setting: ["hill", "river", "coast", "town", "forest"],
          has_dossier: ["true", "false"],
        }).map(([key, values]) => (
          <select
            key={key}
            aria-label={key === "has_dossier" ? "Dossier" : key}
            className="rounded border border-stone-400 px-2 py-1 capitalize"
            value={selected.get(key) || ""}
            onChange={(event) => {
              const query = new URLSearchParams(filters);
              const url = new URL(location.href);
              for (const params of [query, url.searchParams]) {
                if (event.target.value) params.set(key, event.target.value);
                else params.delete(key);
              }
              history.replaceState(history.state, "", url);
              setFilters(query.toString());
            }}
          >
            <option value="">
              {key === "has_dossier" ? "All places" : "All " + key + "s"}
            </option>
            {values.map((value) => (
              <option value={value} key={value}>
                {value === "true"
                  ? "With dossier"
                  : value === "false"
                    ? "Without dossier"
                    : value}
              </option>
            ))}
          </select>
        ))}
      </div>
      <button
        type="button"
        className="rounded border px-3 py-1"
        onClick={() => {
          setError("");
          if (!navigator.geolocation) {
            setError("Location unavailable.");
            return;
          }
          navigator.geolocation.getCurrentPosition(
            ({ coords }) =>
              locate({ lat: coords.latitude, lng: coords.longitude }),
            () =>
              setError(
                "Location unavailable. Check your location permissions.",
              ),
            { timeout: 10000 },
          );
        }}
      >
        {userLocation ? "Recentre on my location" : "Show my location"}
      </button>
      {error && <span role="status">{error}</span>}
      <div className="relative overflow-hidden min-[900px]:pl-[380px]">
        <AtlasMap
          filters={selected.toString()}
          onSelect={select}
          onViewport={setViewport}
          userLocation={userLocation}
        />
        <ExploreSheet
          query={selected.toString()}
          viewport={viewport}
          userLocation={userLocation}
          filters={{ tradition: [], setting: [], facility: [] }}
          locale={isTelugu ? "te" : "en"}
          stateName={(stateSlug ?? "India").replaceAll("-", " ")}
          district={
            districtSlug
              ? {
                  slug: districtSlug,
                  nameEn: districtSlug.replaceAll("-", " "),
                  nameTe: null,
                }
              : null
          }
          onBackToState={() => location.assign("/" + (stateSlug ?? ""))}
          selectedTempleId={card}
          onSelect={(temple) => {
            const url = new URL(location.href);
            if (temple) url.searchParams.set("temple", temple.slug);
            else url.searchParams.delete("temple");
            history.pushState(null, "", url);
            setCard(temple?.slug ?? null);
          }}
          onOpenDetails={select}
          showRoutes={stateSlug === "andhra-pradesh"}
          onRouteSelect={(route) =>
            location.assign("/andhra-pradesh/" + route.districtSlug)
          }
        />
      </div>
      {slug && (
        <TempleDrawer key={slug} slug={slug} onClose={() => select(null)} />
      )}
    </section>
  );
}
