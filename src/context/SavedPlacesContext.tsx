"use client";

import React, { createContext, useContext, useState, useCallback, useMemo, useEffect, useRef } from "react";
import { Temple } from "@/types";
import {
  type SavedState,
  isUuid,
  dedupePreserveOrder,
  migrateSavedStateToSlugs,
  extractCanonicalSlug,
  mapApiTempleToSavedTemple,
  computeTotalDistanceKm,
  buildItineraryJson,
  buildItineraryMarkdown,
} from "@/lib/saved-places";

interface SavedPlacesContextType {
  savedTempleIds: string[];
  savedTemples: Temple[];
  isHydrated: boolean;
  isLoading: boolean;
  isSaved: (templeSlug: string) => boolean;
  toggleSave: (templeSlug: string) => void;
  addSave: (templeSlug: string) => void;
  removeSave: (templeSlug: string) => void;
  reorderSaved: (fromIndex: number, toIndex: number) => void;
  clearAllSaved: () => void;
  customNotes: Record<string, string>;
  setCustomNote: (templeSlug: string, note: string) => void;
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

function isValidSavedState(v: unknown): v is SavedState {
  if (!v || typeof v !== "object") return false;
  const o = v as Record<string, unknown>;
  return (
    o.v === 1 &&
    Array.isArray(o.ids) &&
    typeof o.notes === "object" &&
    o.notes !== null &&
    typeof o.updatedAt === "string"
  );
}

function loadInitial(): SavedState {
  const fallback = (): SavedState => ({ v: 1, ids: [], notes: {}, updatedAt: new Date().toISOString() });
  if (typeof window === "undefined") return fallback();
  try {
    const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem(LEGACY_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (isValidSavedState(parsed)) {
        const ids = dedupePreserveOrder(parsed.ids.filter((x): x is string => typeof x === "string"));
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
        const ids = dedupePreserveOrder(
          ((parsed as Record<string, unknown>).templeIds as unknown[]).filter((x): x is string => typeof x === "string")
        );
        return { v: 1, ids, notes: {}, updatedAt: new Date().toISOString() };
      }
      if (
        parsed &&
        Array.isArray((parsed as Record<string, unknown>).ids) &&
        (parsed as Record<string, unknown>).v !== 1
      ) {
        const ids = dedupePreserveOrder(
          ((parsed as Record<string, unknown>).ids as unknown[]).filter((x): x is string => typeof x === "string")
        );
        return { v: 1, ids, notes: {}, updatedAt: new Date().toISOString() };
      }
      if (Array.isArray(parsed)) {
        const ids = dedupePreserveOrder(parsed.filter((x): x is string => typeof x === "string"));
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
          legacyIds = dedupePreserveOrder(arr.filter((x): x is string => typeof x === "string"));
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
    if (hasLegacy) {
      const migrated: SavedState = {
        v: 1,
        ids: legacyIds,
        notes: legacyNotes,
        updatedAt: new Date().toISOString(),
      };
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(migrated));
      } catch {}
      return migrated;
    }
  } catch {}
  return fallback();
}

export function SavedPlacesProvider({ children }: { children: React.ReactNode }) {
  // Init empty to match SSR, then hydrate post-mount. Reading localStorage during
  // render mismatches server HTML for users with saves → hydration failure on
  // every full page load (QA: save → reload → pageerror).
  const [state, setState] = useState<SavedState>({ v: 1, ids: [], notes: {}, updatedAt: "" });
  const [isHydrated, setIsHydrated] = useState(false);
  const [isMigrating, setIsMigrating] = useState(false);
  const [inFlightFetches, setInFlightFetches] = useState(0);
  const [resolvedTemples, setResolvedTemples] = useState<Record<string, Temple>>({});

  const channelRef = useRef<BroadcastChannel | null>(null);
  const attemptedMigrationUuidsRef = useRef<Set<string>>(new Set());
  const attemptedResolveIdsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    setState(loadInitial());
    setIsHydrated(true);
  }, []);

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
  const customNotes = state.notes;

  // One-time background migration for legacy UUID entries in savedTempleIds and customNotes
  useEffect(() => {
    if (!isHydrated) return;

    const candidateUuids = new Set<string>();
    for (const id of savedTempleIds) {
      if (isUuid(id) && !attemptedMigrationUuidsRef.current.has(id)) {
        candidateUuids.add(id);
      }
    }
    for (const noteKey of Object.keys(customNotes)) {
      if (isUuid(noteKey) && !attemptedMigrationUuidsRef.current.has(noteKey)) {
        candidateUuids.add(noteKey);
      }
    }

    if (candidateUuids.size === 0) return;

    const uuidsToMigrate = Array.from(candidateUuids);
    uuidsToMigrate.forEach((uuid) => attemptedMigrationUuidsRef.current.add(uuid));

    let cancelled = false;
    setIsMigrating(true);

    Promise.allSettled(
      uuidsToMigrate.map(async (uuid) => {
        const res = await fetch(`/api/v1/temples/${encodeURIComponent(uuid)}`);
        if (!res.ok) return null;
        const j = await res.json();
        const raw = (j?.data || j) as Record<string, unknown> | null;
        if (!raw || typeof raw !== "object") return null;
        const slug = extractCanonicalSlug(raw);
        if (!slug) return null;
        const mapped = mapApiTempleToSavedTemple(raw);
        return { uuid, slug, mapped };
      })
    )
      .then((results) => {
        if (cancelled) return;
        const uuidToSlug: Record<string, string> = {};
        const newlyResolved: Record<string, Temple> = {};

        for (const r of results) {
          if (r.status === "fulfilled" && r.value) {
            const { uuid, slug, mapped } = r.value;
            uuidToSlug[uuid] = slug;
            if (mapped) {
              newlyResolved[slug] = mapped;
              attemptedResolveIdsRef.current.add(slug);
            }
          }
        }

        if (Object.keys(newlyResolved).length > 0) {
          setResolvedTemples((prev) => ({ ...prev, ...newlyResolved }));
        }

        if (Object.keys(uuidToSlug).length > 0) {
          setState((prev) => {
            const { next, changed } = migrateSavedStateToSlugs(prev, uuidToSlug);
            if (!changed) return prev;
            persist(next);
            return next;
          });
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsMigrating(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [isHydrated, savedTempleIds, customNotes, persist]);

  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  const isSaved = useCallback(
    (templeSlug: string): boolean => {
      if (!templeSlug) return false;
      return savedTempleIds.includes(templeSlug);
    },
    [savedTempleIds]
  );

  const addSave = useCallback(
    (templeSlug: string) => {
      const normalized = templeSlug.trim();
      if (!normalized) return;
      setState((prev) => {
        if (prev.ids.includes(normalized)) return prev;
        const next: SavedState = {
          v: 1,
          ids: [...prev.ids, normalized],
          notes: prev.notes,
          updatedAt: new Date().toISOString(),
        };
        persist(next);
        return next;
      });
    },
    [persist]
  );

  const removeSave = useCallback(
    (templeSlug: string) => {
      const normalized = templeSlug.trim();
      if (!normalized) return;
      setState((prev) => {
        const nextIds = prev.ids.filter((id) => id !== normalized);
        if (nextIds.length === prev.ids.length) return prev;
        const next: SavedState = {
          v: 1,
          ids: nextIds,
          notes: prev.notes,
          updatedAt: new Date().toISOString(),
        };
        persist(next);
        return next;
      });
    },
    [persist]
  );

  const toggleSave = useCallback(
    (templeSlug: string) => {
      const normalized = templeSlug.trim();
      if (!normalized) return;
      setState((prev) => {
        const exists = prev.ids.includes(normalized);
        const nextIds = exists
          ? prev.ids.filter((id) => id !== normalized)
          : [...prev.ids, normalized];
        const next: SavedState = {
          v: 1,
          ids: nextIds,
          notes: prev.notes,
          updatedAt: new Date().toISOString(),
        };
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
        const next: SavedState = {
          v: 1,
          ids: updated,
          notes: prev.notes,
          updatedAt: new Date().toISOString(),
        };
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
    (templeSlug: string, note: string) => {
      const normalized = templeSlug.trim();
      if (!normalized) return;
      setState((prev) => {
        const next: SavedState = {
          v: 1,
          ids: prev.ids,
          notes: { ...prev.notes, [normalized]: note },
          updatedAt: new Date().toISOString(),
        };
        persist(next);
        return next;
      });
    },
    [persist]
  );

  const openDrawer = useCallback(() => setIsDrawerOpen(true), []);
  const closeDrawer = useCallback(() => setIsDrawerOpen(false), []);
  const toggleDrawer = useCallback(() => setIsDrawerOpen((prev) => !prev), []);

  // Asynchronously resolve saved temple details via /api/v1/temples for all published records
  useEffect(() => {
    if (!isHydrated) return;

    const unresolved = savedTempleIds.filter(
      (id) => !isUuid(id) && !resolvedTemples[id] && !attemptedResolveIdsRef.current.has(id)
    );
    if (unresolved.length === 0) return;

    unresolved.forEach((id) => attemptedResolveIdsRef.current.add(id));

    let cancelled = false;
    setInFlightFetches((c) => c + 1);

    Promise.allSettled(
      unresolved.map(async (id) => {
        const res = await fetch(`/api/v1/temples/${encodeURIComponent(id)}`);
        if (!res.ok) return null;
        const j = await res.json();
        const raw = (j?.data || j) as Record<string, unknown> | null;
        if (!raw || typeof raw !== "object") return null;
        const mapped = mapApiTempleToSavedTemple(raw);
        if (!mapped) return null;
        return { id, mapped };
      })
    )
      .then((results) => {
        if (cancelled) return;
        const batch: Record<string, Temple> = {};
        for (const r of results) {
          if (r.status === "fulfilled" && r.value) {
            batch[r.value.id] = r.value.mapped;
            if (r.value.mapped.slug && r.value.mapped.slug !== r.value.id) {
              batch[r.value.mapped.slug] = r.value.mapped;
            }
          }
        }
        if (Object.keys(batch).length > 0) {
          setResolvedTemples((prev) => ({ ...prev, ...batch }));
        }
      })
      .finally(() => {
        setInFlightFetches((c) => Math.max(0, c - 1));
      });

    return () => {
      cancelled = true;
    };
  }, [isHydrated, savedTempleIds, resolvedTemples]);

  const isLoading = !isHydrated || isMigrating || inFlightFetches > 0;

  // Map savedTempleIds to resolved published temples
  const savedTemples = useMemo(() => {
    return savedTempleIds
      .map((id) => resolvedTemples[id])
      .filter((t): t is Temple => Boolean(t));
  }, [savedTempleIds, resolvedTemples]);

  // Compute total road distance between consecutive waypoints with verified coordinates
  const totalDistanceKm = useMemo(() => computeTotalDistanceKm(savedTemples), [savedTemples]);

  const exportItineraryJson = useCallback(() => {
    const data = buildItineraryJson(savedTemples, totalDistanceKm, customNotes);
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `bharatkshetra-pilgrimage-itinerary-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }, [savedTemples, totalDistanceKm, customNotes]);

  const exportItineraryMarkdown = useCallback((): string => {
    return buildItineraryMarkdown(savedTemples, totalDistanceKm, customNotes);
  }, [savedTemples, totalDistanceKm, customNotes]);

  const value = useMemo(
    () => ({
      savedTempleIds,
      savedTemples,
      isHydrated,
      isLoading,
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
      isHydrated,
      isLoading,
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
