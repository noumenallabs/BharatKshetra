"use client";

import React, { createContext, useContext, useCallback, useEffect, useMemo, useState, useRef } from "react";

const STORAGE_KEY = "bharatkshetra.saved-temple-ids.v1";
const LEGACY_STORAGE_KEY = "dvara.saved-temple-ids.v1";
const LEGACY_KEYS = ["dvara_saved_temples", "dvara_saved_notes"] as const;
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
  if (typeof window === "undefined") return { v: 1, ids: [], notes: {}, updatedAt: new Date().toISOString() };
  try {
    const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem(LEGACY_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (isValidSavedState(parsed)) {
        const ids = parsed.ids.filter((x): x is string => typeof x === "string");
        const notes: Record<string, string> = {};
        if (parsed.notes && typeof parsed.notes === "object") {
          for (const [k, val] of Object.entries(parsed.notes as Record<string, unknown>)) {
            if (typeof val === "string") notes[k] = val;
          }
        }
        return { v: 1, ids, notes, updatedAt: parsed.updatedAt };
      }
      if (parsed && Array.isArray((parsed as Record<string, unknown>).templeIds)) {
        const ids = ((parsed as Record<string, unknown>).templeIds as unknown[]).filter((x): x is string => typeof x === "string");
        return { v: 1, ids, notes: {}, updatedAt: new Date().toISOString() };
      }
      if (Array.isArray(parsed)) {
        const ids = parsed.filter((x): x is string => typeof x === "string");
        return { v: 1, ids, notes: {}, updatedAt: new Date().toISOString() };
      }
    }
    // One-shot legacy migration
    const legacy = localStorage.getItem(LEGACY_KEYS[0]);
    if (legacy) {
      const arr = JSON.parse(legacy);
      if (Array.isArray(arr)) {
        const ids = arr.filter((x): x is string => typeof x === "string");
        const notes: Record<string, string> = {};
        try {
          const n = localStorage.getItem(LEGACY_KEYS[1]);
          if (n) {
            const parsedNotes = JSON.parse(n);
            if (parsedNotes && typeof parsedNotes === "object") {
              for (const [k, val] of Object.entries(parsedNotes as Record<string, unknown>)) {
                if (typeof val === "string") notes[k] = val;
              }
            }
          }
        } catch {}
        const migrated: SavedState = { v: 1, ids, notes, updatedAt: new Date().toISOString() };
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(migrated));
        } catch {}
        return migrated;
      }
    }
  } catch {}
  return { v: 1, ids: [], notes: {}, updatedAt: new Date().toISOString() };
}

interface Ctx {
  ids: Set<string>;
  notes: Record<string, string>;
  has: (id: string) => boolean;
  toggle: (id: string) => void;
  setNote: (id: string, note: string) => void;
  count: number;
  // compat with canonical
  savedTempleIds: string[];
  isSaved: (id: string) => boolean;
  toggleSave: (id: string) => void;
  addSave: (id: string) => void;
  removeSave: (id: string) => void;
  clearAllSaved: () => void;
  customNotes: Record<string, string>;
  setCustomNote: (id: string, note: string) => void;
}

const SavedCtx = createContext<Ctx | null>(null);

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

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key !== STORAGE_KEY) return;
      if (!e.newValue) {
        setState({ v: 1, ids: [], notes: {}, updatedAt: new Date().toISOString() });
        return;
      }
      try {
        const parsed = JSON.parse(e.newValue);
        if (isValidSavedState(parsed)) setState(parsed);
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
          if (isValidSavedState(data)) setState(data);
        } catch {}
      };
    } catch {}
    return () => {
      window.removeEventListener("storage", onStorage);
      try {
        channel?.close();
      } catch {}
      if (channelRef.current === channel) channelRef.current = null;
    };
  }, []);

  const toggle = useCallback((id: string) => {
    setState((prev) => {
      const exists = prev.ids.includes(id);
      const nextIds = exists ? prev.ids.filter((x) => x !== id) : [...prev.ids, id];
      const next: SavedState = { v: 1, ids: nextIds, notes: prev.notes, updatedAt: new Date().toISOString() };
      persist(next);
      return next;
    });
  }, [persist]);

  const setNote = useCallback((id: string, note: string) => {
    setState((prev) => {
      const next: SavedState = { v: 1, ids: prev.ids, notes: { ...prev.notes, [id]: note }, updatedAt: new Date().toISOString() };
      persist(next);
      return next;
    });
  }, [persist]);

  const addSave = useCallback((id: string) => {
    setState((prev) => {
      if (prev.ids.includes(id)) return prev;
      const next: SavedState = { v: 1, ids: [...prev.ids, id], notes: prev.notes, updatedAt: new Date().toISOString() };
      persist(next);
      return next;
    });
  }, [persist]);

  const removeSave = useCallback((id: string) => {
    setState((prev) => {
      const nextIds = prev.ids.filter((x) => x !== id);
      if (nextIds.length === prev.ids.length) return prev;
      const next: SavedState = { v: 1, ids: nextIds, notes: prev.notes, updatedAt: new Date().toISOString() };
      persist(next);
      return next;
    });
  }, [persist]);

  const clearAllSaved = useCallback(() => {
    const next: SavedState = { v: 1, ids: [], notes: {}, updatedAt: new Date().toISOString() };
    setState(next);
    persist(next);
  }, [persist]);

  const has = useCallback((id: string) => state.ids.includes(id), [state.ids]);

  const value = useMemo<Ctx>(
    () => ({
      ids: new Set(state.ids),
      notes: state.notes,
      has,
      toggle,
      setNote,
      count: state.ids.length,
      savedTempleIds: state.ids,
      isSaved: has,
      toggleSave: toggle,
      addSave,
      removeSave,
      clearAllSaved,
      customNotes: state.notes,
      setCustomNote: setNote,
    }),
    [state, has, toggle, setNote, addSave, removeSave, clearAllSaved]
  );

  return <SavedCtx.Provider value={value}>{children}</SavedCtx.Provider>;
}

export function useSavedPlaces(): Ctx {
  const ctx = useContext(SavedCtx);
  if (!ctx) throw new Error("useSavedPlaces must be inside SavedPlacesProvider");
  return ctx;
}

export type SavedStateType = SavedState;
