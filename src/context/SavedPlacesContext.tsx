"use client";

import React, { createContext, useContext, useState, useCallback, useMemo, useEffect, useRef } from "react";
import { Temple } from "@/types";
import {
  addSavedId,
  buildResolvedNotesMap,
  isTempleSaved,
  normalizeSavedState,
  removeSavedId,
  setNormalizedNote,
  toggleSavedId,
} from "@/lib/saved-places";

interface SavedPlacesContextType {
  savedTempleIds: string[];
  savedTemples: Temple[];
  isSaved: (templeId: string) => boolean;
  toggleSave: (templeId: string) => void;
  addSave: (templeId: string) => void;
  removeSave: (templeId: string) => void;
  reorderSaved: (fromIndex: number, toIndex: number) => void;
  clearAllSaved: () => void;
  customNotes: Record<string, string>;
  setCustomNote: (templeId: string, note: string) => void;
  totalDistanceKm: number;
  isDrawerOpen: boolean;
  openDrawer: () => void;
  closeDrawer: () => void;
  toggleDrawer: () => void;
  exportItineraryJson: () => void;
  exportItineraryMarkdown: () => string;
}

const SavedPlacesContext = createContext<SavedPlacesContextType | undefined>(undefined);

const STORAGE_KEY = "bharatkshetra.saved-temple-ids.v1";
const LEGACY_STORAGE_KEY = "dvara.saved-temple-ids.v1";
const LEGACY_IDS_KEY = "dvara_saved_temples";
const LEGACY_NOTES_KEY = "dvara_saved_notes";
const CHANNEL_NAME = "bharatkshetra.saved";

type SavedState = {
  v: 1;
  ids: string[];
  notes: Record<string, string>;
  updatedAt: string;
};

function isValidSavedState(v: unknown): v is SavedState {
  if (!v || typeof v !== "object") return false;
  const o = v as Record<string, unknown>;
  return o.v === 1 && Array.isArray(o.ids) && typeof o.notes === "object" && o.notes !== null && typeof o.updatedAt === "string";
}

function loadInitial(): SavedState {
  const fallback = (): SavedState => ({ v: 1, ids: [], notes: {}, updatedAt: new Date().toISOString() });
  if (typeof window === "undefined") return fallback();
  try {
    const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem(LEGACY_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (isValidSavedState(parsed)) {
        // ensure ids are strings
        const ids = parsed.ids.filter((x): x is string => typeof x === "string");
        const notes: Record<string, string> = {};
        if (parsed.notes && typeof parsed.notes === "object") {
          for (const [k, val] of Object.entries(parsed.notes as Record<string, unknown>)) {
            if (typeof val === "string") notes[k] = val;
          }
        }
        return { v: 1, ids, notes, updatedAt: parsed.updatedAt };
      }
      // legacy shape variations: { version:1, templeIds } or { ids } with v missing
      if (parsed && Array.isArray((parsed as Record<string, unknown>).templeIds)) {
        const ids = ((parsed as Record<string, unknown>).templeIds as unknown[]).filter((x): x is string => typeof x === "string");
        return { v: 1, ids, notes: {}, updatedAt: new Date().toISOString() };
      }
      if (parsed && Array.isArray((parsed as Record<string, unknown>).ids) && (parsed as Record<string, unknown>).v !== 1) {
        const ids = ((parsed as Record<string, unknown>).ids as unknown[]).filter((x): x is string => typeof x === "string");
        return { v: 1, ids, notes: {}, updatedAt: new Date().toISOString() };
      }
      if (Array.isArray(parsed)) {
        const ids = parsed.filter((x): x is string => typeof x === "string");
        return { v: 1, ids, notes: {}, updatedAt: new Date().toISOString() };
      }
    }
    // one-shot legacy migration
    const legacyIdsRaw = localStorage.getItem(LEGACY_IDS_KEY);
    const legacyNotesRaw = localStorage.getItem(LEGACY_NOTES_KEY);
    let legacyIds: string[] = [];
    const legacyNotes: Record<string, string> = {};
    let hasLegacy = false;
    if (legacyIdsRaw) {
      try {
        const arr = JSON.parse(legacyIdsRaw);
        if (Array.isArray(arr)) {
          legacyIds = arr.filter((x): x is string => typeof x === "string");
          hasLegacy = true;
        }
      } catch {}
    }
    if (legacyNotesRaw) {
      try {
        const n = JSON.parse(legacyNotesRaw);
        if (n && typeof n === "object") {
          for (const [k, val] of Object.entries(n as Record<string, unknown>)) {
            if (typeof val === "string") legacyNotes[k] = val;
          }
          if (Object.keys(legacyNotes).length > 0) hasLegacy = true;
        }
      } catch {}
    }
    // also check if canonical raw contained notes separated?
    if (hasLegacy) {
      const migrated: SavedState = { v: 1, ids: legacyIds, notes: legacyNotes, updatedAt: new Date().toISOString() };
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(migrated));
      } catch {}
      return migrated;
    }
  } catch {}
  return fallback();
}

// Haversine formula to compute great-circle distance between coordinates
function calculateDistanceBetweenPoints(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371; // Earth radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

export function SavedPlacesProvider({ children }: { children: React.ReactNode }) {
  // Init empty to match SSR, then hydrate post-mount. Reading localStorage during
  // render mismatches server HTML for users with saves → hydration failure on
  // every full page load (QA: save → reload → pageerror).
  const [state, setState] = useState<SavedState>({ v: 1, ids: [], notes: {}, updatedAt: "" });
  useEffect(() => {
    setState(loadInitial());
  }, []);
  const channelRef = useRef<BroadcastChannel | null>(null);

  const persist = useCallback((next: SavedState) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {}
    try {
      if (!channelRef.current) {
        try {
          channelRef.current = new BroadcastChannel(CHANNEL_NAME);
        } catch {}
      }
      channelRef.current?.postMessage(JSON.stringify(next));
    } catch {}
  }, []);

  // storage + BroadcastChannel sync
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key !== STORAGE_KEY) return;
      if (!e.newValue) {
        setState({ v: 1, ids: [], notes: {}, updatedAt: new Date().toISOString() });
        return;
      }
      try {
        const parsed = JSON.parse(e.newValue);
        if (isValidSavedState(parsed)) {
          setState(parsed);
        }
      } catch {}
    };
    window.addEventListener("storage", onStorage);

    let channel: BroadcastChannel | null = null;
    try {
      channel = new BroadcastChannel(CHANNEL_NAME);
      channelRef.current = channel;
      channel.onmessage = (ev) => {
        try {
          const data = typeof ev.data === "string" ? JSON.parse(ev.data) : ev.data;
          if (isValidSavedState(data)) {
            setState(data);
          }
        } catch {}
      };
    } catch {
      // BroadcastChannel not available
    }

    return () => {
      window.removeEventListener("storage", onStorage);
      try {
        channel?.close();
      } catch {}
      if (channelRef.current === channel) channelRef.current = null;
    };
  }, []);

  const savedTempleIds = state.ids;
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [resolvedTemples, setResolvedTemples] = useState<Record<string, Temple>>({});
  const resolvedTemplesRef = useRef<Record<string, Temple>>(resolvedTemples);
  const attemptedFetchRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    resolvedTemplesRef.current = resolvedTemples;
  }, [resolvedTemples]);

  const customNotes = useMemo(
    () => buildResolvedNotesMap(state.notes, resolvedTemples),
    [state.notes, resolvedTemples]
  );

  const isSaved = useCallback(
    (templeId: string): boolean => {
      return isTempleSaved(savedTempleIds, templeId, resolvedTemples);
    },
    [savedTempleIds, resolvedTemples]
  );

  const addSave = useCallback(
    (templeId: string) => {
      setState((prev) => {
        const nextIds = addSavedId(prev.ids, templeId, resolvedTemplesRef.current);
        if (nextIds.length === prev.ids.length && nextIds.every((id, i) => id === prev.ids[i])) {
          return prev;
        }
        const next: SavedState = { v: 1, ids: nextIds, notes: prev.notes, updatedAt: new Date().toISOString() };
        persist(next);
        return next;
      });
    },
    [persist]
  );

  const removeSave = useCallback(
    (templeId: string) => {
      setState((prev) => {
        const nextIds = removeSavedId(prev.ids, templeId, resolvedTemplesRef.current);
        if (nextIds.length === prev.ids.length) return prev;
        const next: SavedState = { v: 1, ids: nextIds, notes: prev.notes, updatedAt: new Date().toISOString() };
        persist(next);
        return next;
      });
    },
    [persist]
  );

  const toggleSave = useCallback(
    (templeId: string) => {
      setState((prev) => {
        const nextIds = toggleSavedId(prev.ids, templeId, resolvedTemplesRef.current);
        const next: SavedState = { v: 1, ids: nextIds, notes: prev.notes, updatedAt: new Date().toISOString() };
        persist(next);
        return next;
      });
    },
    [persist]
  );

  const reorderSaved = useCallback(
    (fromIndex: number, toIndex: number) => {
      setState((prev) => {
        if (
          fromIndex < 0 ||
          fromIndex >= prev.ids.length ||
          toIndex < 0 ||
          toIndex >= prev.ids.length ||
          fromIndex === toIndex
        ) {
          return prev;
        }
        const updated = [...prev.ids];
        const [moved] = updated.splice(fromIndex, 1);
        updated.splice(toIndex, 0, moved);
        const next: SavedState = { v: 1, ids: updated, notes: prev.notes, updatedAt: new Date().toISOString() };
        persist(next);
        return next;
      });
    },
    [persist]
  );

  const clearAllSaved = useCallback(() => {
    const next: SavedState = { v: 1, ids: [], notes: {}, updatedAt: new Date().toISOString() };
    setState(next);
    persist(next);
  }, [persist]);

  const setCustomNote = useCallback(
    (templeId: string, note: string) => {
      setState((prev) => {
        const nextNotes = setNormalizedNote(prev.notes, templeId, note, resolvedTemplesRef.current);
        const next: SavedState = { v: 1, ids: prev.ids, notes: nextNotes, updatedAt: new Date().toISOString() };
        persist(next);
        return next;
      });
    },
    [persist]
  );

  const openDrawer = useCallback(() => setIsDrawerOpen(true), []);
  const closeDrawer = useCallback(() => setIsDrawerOpen(false), []);
  const toggleDrawer = useCallback(() => setIsDrawerOpen((prev) => !prev), []);

  // Deduplicate and normalize saved IDs/notes once temple metadata resolves
  useEffect(() => {
    if (Object.keys(resolvedTemples).length === 0) return;
    setState((prev) => {
      const { next, changed } = normalizeSavedState(prev, resolvedTemples);
      if (!changed) return prev;
      persist(next);
      return next;
    });
  }, [resolvedTemples, persist]);

  // Asynchronously resolve saved temple details via /api/v1/temples for all published records
  useEffect(() => {
    let cancelled = false;
    const unresolved = savedTempleIds.filter(
      (id) => !resolvedTemples[id] && !attemptedFetchRef.current.has(id)
    );
    if (unresolved.length === 0) return;

    unresolved.forEach(async (id) => {
      attemptedFetchRef.current.add(id);
      // Resolve from the database catalog API (published records only)
      try {
        const res = await fetch(`/api/v1/temples/${encodeURIComponent(id)}`);
        if (!res.ok) return;
        const j = await res.json();
        const raw = j?.data || j;
        if (!raw || (!raw.id && !raw.slug)) return;

        const districtName = raw.district?.name || raw.districtName || "Andhra Pradesh";
        const districtSlug = raw.district?.slug || raw.districtSlug || "unknown";
        const districtNameTe = raw.district?.localName || raw.districtNameTe || null;
        const lat = typeof raw.location?.latitude === "number" ? raw.location.latitude : raw.coordinates?.lat ?? 16.0;
        const lng = typeof raw.location?.longitude === "number" ? raw.location.longitude : raw.coordinates?.lng ?? 80.0;
        const nameEn = raw.name?.primary || raw.name?.en || raw.name_en || raw.slug;
        const nameTe = raw.name?.local || raw.name?.te || raw.name_te || nameEn;
        const traditionEn = raw.tradition || raw.primaryDeity || raw.traditions?.[0]?.name || "Hindu";
        const traditionTe = raw.traditionTe || raw.deityTe || null;
        const settingName = raw.settings?.[0] || raw.setting || "Town";
        let icon: "mountain" | "waves" | "building-2" | "trees" = "building-2";
        const sLow = String(settingName).toLowerCase();
        if (sLow.includes("hill") || sLow.includes("mountain")) icon = "mountain";
        else if (sLow.includes("river") || sLow.includes("coast") || sLow.includes("water")) icon = "waves";
        else if (sLow.includes("forest") || sLow.includes("tree")) icon = "trees";

        const mapped: Temple = {
          id: raw.id,
          slug: raw.slug,
          name: { en: nameEn, te: nameTe },
          locality: {
            en: raw.locality?.en || (typeof raw.locality === "string" ? raw.locality : districtName),
            te: raw.locality?.te || raw.localityTe || (typeof raw.locality === "string" ? raw.locality : districtName),
          },
          primaryDeity: traditionEn,
          deityTe: traditionTe || undefined,
          complexType: raw.complexType || "Temple",
          tradition: traditionEn,
          traditionTe: traditionTe || undefined,
          dynasty: raw.dynasty || "Historical Andhra",
          architectureStyle: raw.architectureStyle || "Dravidian",
          century: raw.century || "Historical",
          centuryCe: raw.centuryCe || 1000,
          districtSlug,
          districtName,
          districtNameTe: districtNameTe || undefined,
          stateSlug: raw.stateSlug || "andhra-pradesh",
          setting: (settingName as any) || "Town",
          settingIcon: icon,
          coordinates: { lat, lng },
          sthalaPurana: raw.sthalaPurana || raw.overview?.summary || "",
          sthalaPuranaTe: raw.sthalaPuranaTe || raw.overview?.summaryTe || undefined,
          overview: raw.overview?.summary || raw.overview || "",
          overviewTe: raw.overview?.summaryTe || raw.overviewTe || undefined,
          architecturalHighlights: Array.isArray(raw.architecturalHighlights) ? raw.architecturalHighlights : [],
          epigraphicalRecords: Array.isArray(raw.epigraphicalRecords) ? raw.epigraphicalRecords : [],
          festivals: Array.isArray(raw.festivals) ? raw.festivals : [],
          logistics: {
            dressCode: raw.logistics?.dressCode || "Traditional attire recommended",
            timings: raw.logistics?.timings || "6:00 AM - 8:30 PM",
            nearestRail: raw.logistics?.nearestRail || `${districtName} Railway Station`,
            nearestAirport: raw.logistics?.nearestAirport || "Vijayawada Airport",
            accommodationAvailable: Boolean(raw.logistics?.accommodationAvailable),
          },
          sources: Array.isArray(raw.sources) ? raw.sources : [],
          status: "published",
          prominence: (raw.prominence as any) || "standard",
          images: raw.thumbnail
            ? [{ url: raw.thumbnail.url, caption: raw.thumbnail.alt || "", credit: "", isPrimary: true }]
            : [],
          tags: Array.isArray(raw.tags) ? raw.tags : [],
        };

        if (!cancelled) {
          setResolvedTemples((prev) => {
            const next = { ...prev, [id]: mapped };
            if (mapped.id) next[mapped.id] = mapped;
            if (mapped.slug) next[mapped.slug] = mapped;
            return next;
          });
        }
      } catch {
        // Fallback swallow
      }
    });

    return () => {
      cancelled = true;
    };
  }, [savedTempleIds, resolvedTemples]);

  // Map savedTempleIds to resolved published temples (deduped by canonical id/slug)
  const savedTemples = useMemo(() => {
    const seen = new Set<string>();
    const list: Temple[] = [];
    for (const id of savedTempleIds) {
      const temple = resolvedTemples[id];
      if (!temple) continue;
      const key = temple.id || temple.slug;
      if (seen.has(key)) continue;
      seen.add(key);
      list.push(temple);
    }
    return list;
  }, [savedTempleIds, resolvedTemples]);

  // Compute total road distance between consecutive waypoints
  const totalDistanceKm = useMemo(() => {
    if (savedTemples.length < 2) return 0;
    let distance = 0;
    for (let i = 0; i < savedTemples.length - 1; i++) {
      const p1 = savedTemples[i].coordinates;
      const p2 = savedTemples[i + 1].coordinates;
      if (p1 && p2) {
        // Approximate driving distance factor (1.25x geodesic)
        const geodesic = calculateDistanceBetweenPoints(p1.lat, p1.lng, p2.lat, p2.lng);
        distance += Math.round(geodesic * 1.25);
      }
    }
    return distance;
  }, [savedTemples]);

  const exportItineraryJson = useCallback(() => {
    const data = {
      title: "Bharat Kshetra Sacred Pilgrimage Itinerary",
      generatedAt: new Date().toISOString(),
      totalTemples: savedTemples.length,
      estimatedDistanceKm: totalDistanceKm,
      waypoints: savedTemples.map((t, idx) => ({
        stop: idx + 1,
        name: t.name.en,
        nameTe: t.name.te,
        deity: t.primaryDeity,
        district: t.districtName,
        locality: t.locality.en,
        coordinates: t.coordinates,
        timings: t.logistics.timings,
        dressCode: t.logistics.dressCode,
        notes: customNotes[t.id] || customNotes[t.slug] || "",
      })),
    };

    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `bharatkshetra-pilgrimage-itinerary-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }, [savedTemples, totalDistanceKm, customNotes]);

  const exportItineraryMarkdown = useCallback((): string => {
    let md = `# Bharat Kshetra Sacred Pilgrimage Itinerary\n\n`;
    md += `*Generated on ${new Date().toLocaleDateString('en-IN', { dateStyle: 'full' })}*\n\n`;
    md += `**Total Sacred Stops**: ${savedTemples.length} | **Estimated Travel Distance**: ~${totalDistanceKm} km\n\n---\n\n`;

    savedTemples.forEach((t, index) => {
      md += `### ${index + 1}. ${t.name.en} (${t.name.te})\n`;
      md += `- **Primary Deity**: ${t.primaryDeity}\n`;
      md += `- **Location**: ${t.locality.en}, ${t.districtName} District\n`;
      md += `- **Tradition & Era**: ${t.tradition} · ${t.century}\n`;
      md += `- **Visiting Hours**: ${t.logistics.timings}\n`;
      md += `- **Dress Code**: ${t.logistics.dressCode}\n`;
      const note = customNotes[t.id] || customNotes[t.slug];
      if (note) {
        md += `- **Pilgrim Notes**: ${note}\n`;
      }
      md += `\n`;
    });

    md += `---\n*Documented with care by Bharat Kshetra: The Living Temple Atlas.*`;
    return md;
  }, [savedTemples, totalDistanceKm, customNotes]);

  const value = useMemo(
    () => ({
      savedTempleIds,
      savedTemples,
      isSaved,
      toggleSave,
      addSave,
      removeSave,
      reorderSaved,
      clearAllSaved,
      customNotes,
      setCustomNote,
      totalDistanceKm,
      isDrawerOpen,
      openDrawer,
      closeDrawer,
      toggleDrawer,
      exportItineraryJson,
      exportItineraryMarkdown,
    }),
    [
      savedTempleIds,
      savedTemples,
      isSaved,
      toggleSave,
      addSave,
      removeSave,
      reorderSaved,
      clearAllSaved,
      customNotes,
      setCustomNote,
      totalDistanceKm,
      isDrawerOpen,
      openDrawer,
      closeDrawer,
      toggleDrawer,
      exportItineraryJson,
      exportItineraryMarkdown,
    ]
  );

  return <SavedPlacesContext.Provider value={value}>{children}</SavedPlacesContext.Provider>;
}

export function useSavedPlaces() {
  const context = useContext(SavedPlacesContext);
  if (!context) {
    throw new Error("useSavedPlaces must be used within a SavedPlacesProvider");
  }
  return context;
}
