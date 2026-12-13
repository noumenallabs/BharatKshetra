"use client";

import React, { createContext, useContext, useState, useCallback, useMemo, useEffect, useRef } from "react";
interface SavedPlacesContextType {
  savedTempleIds: string[];
  isSaved: (templeId: string) => boolean;
  toggleSave: (templeId: string) => void;
  addSave: (templeId: string) => void;
  removeSave: (templeId: string) => void;
  reorderSaved: (fromIndex: number, toIndex: number) => void;
  clearAllSaved: () => void;
  customNotes: Record<string, string>;
  setCustomNote: (templeId: string, note: string) => void;
  isDrawerOpen: boolean;
  openDrawer: () => void;
  closeDrawer: () => void;
  toggleDrawer: () => void;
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
  const customNotes = state.notes;

  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  const isSaved = useCallback(
    (templeId: string): boolean => {
      return savedTempleIds.includes(templeId);
    },
    [savedTempleIds]
  );

  const addSave = useCallback(
    (templeId: string) => {
      setState((prev) => {
        if (prev.ids.includes(templeId)) return prev;
        const next: SavedState = { v: 1, ids: [...prev.ids, templeId], notes: prev.notes, updatedAt: new Date().toISOString() };
        persist(next);
        return next;
      });
    },
    [persist]
  );

  const removeSave = useCallback(
    (templeId: string) => {
      setState((prev) => {
        const nextIds = prev.ids.filter((id) => id !== templeId);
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
        const exists = prev.ids.includes(templeId);
        const nextIds = exists ? prev.ids.filter((id) => id !== templeId) : [...prev.ids, templeId];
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
        const next: SavedState = { v: 1, ids: prev.ids, notes: { ...prev.notes, [templeId]: note }, updatedAt: new Date().toISOString() };
        persist(next);
        return next;
      });
    },
    [persist]
  );

  const openDrawer = useCallback(() => setIsDrawerOpen(true), []);
  const closeDrawer = useCallback(() => setIsDrawerOpen(false), []);
  const toggleDrawer = useCallback(() => setIsDrawerOpen((prev) => !prev), []);
  const value = useMemo(
    () => ({
      savedTempleIds,
      isSaved,
      toggleSave,
      addSave,
      removeSave,
      reorderSaved,
      clearAllSaved,
      customNotes,
      setCustomNote,
      isDrawerOpen,
      openDrawer,
      closeDrawer,
      toggleDrawer,
    }),
    [
      savedTempleIds,
      isSaved,
      toggleSave,
      addSave,
      removeSave,
      reorderSaved,
      clearAllSaved,
      customNotes,
      setCustomNote,
      isDrawerOpen,
      openDrawer,
      closeDrawer,
      toggleDrawer,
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
