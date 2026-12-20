"use client";

import React, {
  createContext,
  useContext,
  useState,
  useCallback,
  useMemo,
  useEffect,
  useSyncExternalStore,
} from "react";
import { Temple } from "@/types";
import {
  CHANNEL_NAME,
  STORAGE_KEY_V1,
  STORAGE_KEY_V2,
  type ExportableTemple,
  type SavedPlacesStateV2,
  type SavedTripList,
  addSaveInState,
  buildItineraryJson,
  buildItineraryMarkdown,
  calculateRouteDistanceKm,
  clearActiveListInState,
  createEmptyState,
  createListInState,
  deleteListInState,
  getActiveList,
  getAllSavedTempleIds,
  getTempleNote,
  isTempleSavedInList,
  isTempleVisitedInList,
  isValidV2State,
  loadAndMigrateState,
  moveTempleToListInState,
  registerTempleIdentityInState,
  removeSaveFromAllListsInState,
  removeSaveInState,
  renameListInState,
  reorderSavedInState,
  sanitizeV2State,
  setActiveListInState,
  setCustomNoteInState,
  setVisitedInState,
  toggleSaveInState,
  toggleVisitedInState,
} from "@/lib/saved-places/store";

export type { ExportableTemple, SavedTripList };

interface SavedPlacesContextType {
  // Backward-compatible active-list API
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
  exportItineraryJson: (
    overrideTemples?: ExportableTemple[],
    overrideListName?: string,
  ) => void;
  exportItineraryMarkdown: (
    overrideTemples?: ExportableTemple[],
    overrideListName?: string,
  ) => string;

  // Named trip lists (v2)
  lists: SavedTripList[];
  activeListId: string;
  activeList: SavedTripList;
  allSavedTempleIds: string[];
  setActiveList: (listId: string) => void;
  createList: (name: string) => SavedTripList | null;
  renameList: (listId: string, newName: string) => void;
  deleteList: (listId: string) => void;
  addTempleToList: (templeId: string, targetListId: string) => void;
  moveTempleToList: (
    templeId: string,
    targetListId: string,
    sourceListId?: string,
  ) => void;
  removeSaveFromAllLists: (templeId: string) => void;

  // Visited status (v2)
  visitedMap: Record<string, boolean>;
  isVisited: (templeId: string, listId?: string) => boolean;
  toggleVisited: (templeId: string, listId?: string) => void;
  setVisited: (templeId: string, visited: boolean, listId?: string) => void;

  // Canonical ID normalization & note lookup
  registerTempleIdentity: (canonicalId: string, slug: string) => void;
  getCustomNote: (templeId: string, aliasSlug?: string) => string;
}

const SavedPlacesContext = createContext<SavedPlacesContextType | undefined>(
  undefined,
);

function templeToExportable(t: Temple): ExportableTemple {
  return {
    id: t.id,
    slug: t.slug,
    name: t.name.en,
    nameTe: t.name.te,
    deity: t.primaryDeity ?? "Sacred Kshetram",
    tradition: t.tradition,
    century: t.century,
    districtName: t.districtName ?? "India",
    locality: t.locality.en,
    coordinates: t.coordinates ?? null,
    timings: t.logistics.timings,
    dressCode: t.logistics.dressCode,
  };
}

const SERVER_SNAPSHOT: SavedPlacesStateV2 = createEmptyState("");

let cachedSavedPlacesState: SavedPlacesStateV2 | null = null;
const savedPlacesListeners = new Set<() => void>();
let savedPlacesChannel: BroadcastChannel | null = null;
let storageListenerAttached = false;

function emitSavedPlacesChange() {
  savedPlacesListeners.forEach((listener) => listener());
}

function getSavedPlacesServerSnapshot(): SavedPlacesStateV2 {
  return SERVER_SNAPSHOT;
}

function getSavedPlacesSnapshot(): SavedPlacesStateV2 {
  if (typeof window === "undefined") {
    return SERVER_SNAPSHOT;
  }
  if (cachedSavedPlacesState === null) {
    cachedSavedPlacesState = loadAndMigrateState(window.localStorage);
  }
  return cachedSavedPlacesState;
}

function handleStorageEvent(e: StorageEvent) {
  if (e.key !== STORAGE_KEY_V2 && e.key !== STORAGE_KEY_V1) return;
  if (!e.newValue) {
    if (e.key === STORAGE_KEY_V2) {
      cachedSavedPlacesState = createEmptyState(new Date().toISOString());
      emitSavedPlacesChange();
    }
    return;
  }
  try {
    const parsed = JSON.parse(e.newValue);
    if (isValidV2State(parsed)) {
      cachedSavedPlacesState = sanitizeV2State(parsed);
      emitSavedPlacesChange();
    } else if (e.key === STORAGE_KEY_V1) {
      cachedSavedPlacesState = loadAndMigrateState(window.localStorage);
      emitSavedPlacesChange();
    }
  } catch {}
}

function subscribeToSavedPlaces(listener: () => void): () => void {
  savedPlacesListeners.add(listener);
  if (typeof window !== "undefined" && !storageListenerAttached) {
    storageListenerAttached = true;
    window.addEventListener("storage", handleStorageEvent);
    try {
      const channel = new BroadcastChannel(CHANNEL_NAME);
      savedPlacesChannel = channel;
      channel.onmessage = (ev) => {
        try {
          const data =
            typeof ev.data === "string" ? JSON.parse(ev.data) : ev.data;
          if (isValidV2State(data)) {
            cachedSavedPlacesState = sanitizeV2State(data);
            emitSavedPlacesChange();
          }
        } catch {}
      };
    } catch {
      // BroadcastChannel not available
    }
  }

  return () => {
    savedPlacesListeners.delete(listener);
    if (
      savedPlacesListeners.size === 0 &&
      typeof window !== "undefined" &&
      storageListenerAttached
    ) {
      storageListenerAttached = false;
      window.removeEventListener("storage", handleStorageEvent);
      try {
        savedPlacesChannel?.close();
      } catch {}
      savedPlacesChannel = null;
    }
  };
}

function persistSavedPlacesState(next: SavedPlacesStateV2) {
  try {
    localStorage.setItem(STORAGE_KEY_V2, JSON.stringify(next));
  } catch {}
  try {
    if (!savedPlacesChannel) {
      try {
        savedPlacesChannel = new BroadcastChannel(CHANNEL_NAME);
      } catch {}
    }
    savedPlacesChannel?.postMessage(JSON.stringify(next));
  } catch {}
}

function updateSavedPlacesStore(
  updater: (prev: SavedPlacesStateV2) => SavedPlacesStateV2,
) {
  const prev = getSavedPlacesSnapshot();
  const next = updater(prev);
  if (next === prev) return;
  cachedSavedPlacesState = next;
  persistSavedPlacesState(next);
  emitSavedPlacesChange();
}

export function SavedPlacesProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  // useSyncExternalStore returns SERVER_SNAPSHOT during SSR and initial hydration,
  // then seamlessly reconciles with localStorage + BroadcastChannel on the client.
  const state = useSyncExternalStore(
    subscribeToSavedPlaces,
    getSavedPlacesSnapshot,
    getSavedPlacesServerSnapshot,
  );

  const activeList = useMemo(() => getActiveList(state), [state]);
  const savedTempleIds = activeList.templeIds;
  const customNotes = state.notes;
  const visitedMap = activeList.visited;
  const allSavedTempleIds = useMemo(() => getAllSavedTempleIds(state), [state]);

  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  const isSaved = useCallback(
    (templeId: string): boolean => isTempleSavedInList(state, templeId),
    [state],
  );

  const addSave = useCallback((templeId: string) => {
    updateSavedPlacesStore((prev) => addSaveInState(prev, templeId));
  }, []);

  const removeSave = useCallback((templeId: string) => {
    updateSavedPlacesStore((prev) => removeSaveInState(prev, templeId));
  }, []);

  const removeSaveFromAllLists = useCallback((templeId: string) => {
    updateSavedPlacesStore((prev) =>
      removeSaveFromAllListsInState(prev, templeId),
    );
  }, []);

  const toggleSave = useCallback((templeId: string) => {
    updateSavedPlacesStore((prev) => toggleSaveInState(prev, templeId));
  }, []);

  const reorderSaved = useCallback((fromIndex: number, toIndex: number) => {
    updateSavedPlacesStore((prev) =>
      reorderSavedInState(prev, fromIndex, toIndex),
    );
  }, []);

  const clearAllSaved = useCallback(() => {
    updateSavedPlacesStore((prev) => clearActiveListInState(prev));
  }, []);

  const setCustomNote = useCallback((templeId: string, note: string) => {
    updateSavedPlacesStore((prev) =>
      setCustomNoteInState(prev, templeId, note),
    );
  }, []);

  const getCustomNote = useCallback(
    (templeId: string, aliasSlug?: string): string =>
      getTempleNote(state, templeId, aliasSlug),
    [state],
  );

  const setActiveList = useCallback((listId: string) => {
    updateSavedPlacesStore((prev) => setActiveListInState(prev, listId));
  }, []);

  const createList = useCallback((name: string): SavedTripList | null => {
    let createdList: SavedTripList | null = null;
    updateSavedPlacesStore((prev) => {
      const { state: next, created } = createListInState(prev, name);
      createdList = created;
      return created ? next : prev;
    });
    return createdList;
  }, []);

  const renameList = useCallback((listId: string, newName: string) => {
    updateSavedPlacesStore((prev) => renameListInState(prev, listId, newName));
  }, []);

  const deleteList = useCallback((listId: string) => {
    updateSavedPlacesStore((prev) => deleteListInState(prev, listId));
  }, []);

  const addTempleToList = useCallback(
    (templeId: string, targetListId: string) => {
      updateSavedPlacesStore((prev) =>
        addSaveInState(prev, templeId, targetListId),
      );
    },
    [],
  );

  const moveTempleToList = useCallback(
    (templeId: string, targetListId: string, sourceListId?: string) => {
      updateSavedPlacesStore((prev) =>
        moveTempleToListInState(prev, templeId, targetListId, sourceListId),
      );
    },
    [],
  );

  const isVisited = useCallback(
    (templeId: string, listId?: string): boolean =>
      isTempleVisitedInList(state, templeId, listId),
    [state],
  );

  const setVisited = useCallback(
    (templeId: string, visited: boolean, listId?: string) => {
      updateSavedPlacesStore((prev) =>
        setVisitedInState(prev, templeId, visited, listId),
      );
    },
    [],
  );

  const toggleVisited = useCallback((templeId: string, listId?: string) => {
    updateSavedPlacesStore((prev) =>
      toggleVisitedInState(prev, templeId, listId),
    );
  }, []);

  const registerTempleIdentity = useCallback(
    (canonicalId: string, slug: string) => {
      updateSavedPlacesStore((prev) =>
        registerTempleIdentityInState(prev, canonicalId, slug),
      );
    },
    [],
  );

  const openDrawer = useCallback(() => setIsDrawerOpen(true), []);
  const closeDrawer = useCallback(() => setIsDrawerOpen(false), []);
  const toggleDrawer = useCallback(() => setIsDrawerOpen((prev) => !prev), []);
  const [resolvedTemples, setResolvedTemples] = useState<
    Record<string, Temple>
  >({});

  // Asynchronously resolve saved temple details via /api/v1/temples for all published records
  useEffect(() => {
    let cancelled = false;
    const unresolved = savedTempleIds.filter((id) => !resolvedTemples[id]);
    if (unresolved.length === 0) return;

    unresolved.forEach(async (id) => {
      try {
        const res = await fetch(`/api/v1/temples/${encodeURIComponent(id)}`);
        if (!res.ok) return;
        const j = await res.json();
        const raw = j?.data || j;
        if (!raw || (!raw.id && !raw.slug)) return;

        const districtName =
          raw.district?.name || raw.districtName || "Andhra Pradesh";
        const districtSlug =
          raw.district?.slug || raw.districtSlug || "unknown";
        const districtNameTe =
          raw.district?.localName || raw.districtNameTe || null;
        const lat =
          typeof raw.location?.latitude === "number"
            ? raw.location.latitude
            : (raw.coordinates?.lat ?? 16.0);
        const lng =
          typeof raw.location?.longitude === "number"
            ? raw.location.longitude
            : (raw.coordinates?.lng ?? 80.0);
        const nameEn =
          raw.name?.primary || raw.name?.en || raw.name_en || raw.slug;
        const nameTe = raw.name?.local || raw.name?.te || raw.name_te || nameEn;
        const traditionEn =
          raw.tradition ||
          raw.primaryDeity ||
          raw.traditions?.[0]?.name ||
          "Hindu";
        const traditionTe = raw.traditionTe || raw.deityTe || null;
        const settingName = raw.settings?.[0] || raw.setting || "Town";
        let icon: "mountain" | "waves" | "building-2" | "trees" = "building-2";
        const sLow = String(settingName).toLowerCase();
        if (sLow.includes("hill") || sLow.includes("mountain"))
          icon = "mountain";
        else if (
          sLow.includes("river") ||
          sLow.includes("coast") ||
          sLow.includes("water")
        )
          icon = "waves";
        else if (sLow.includes("forest") || sLow.includes("tree"))
          icon = "trees";

        const mapped: Temple = {
          id: raw.id,
          slug: raw.slug,
          name: { en: nameEn, te: nameTe },
          locality: {
            en:
              raw.locality?.en ||
              (typeof raw.locality === "string" ? raw.locality : districtName),
            te:
              raw.locality?.te ||
              raw.localityTe ||
              (typeof raw.locality === "string" ? raw.locality : districtName),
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
          setting: (settingName as Temple["setting"]) || "Town",
          settingIcon: icon,
          coordinates: { lat, lng },
          sthalaPurana: raw.sthalaPurana || raw.overview?.summary || "",
          sthalaPuranaTe:
            raw.sthalaPuranaTe || raw.overview?.summaryTe || undefined,
          overview: raw.overview?.summary || raw.overview || "",
          overviewTe: raw.overview?.summaryTe || raw.overviewTe || undefined,
          architecturalHighlights: Array.isArray(raw.architecturalHighlights)
            ? raw.architecturalHighlights
            : [],
          epigraphicalRecords: Array.isArray(raw.epigraphicalRecords)
            ? raw.epigraphicalRecords
            : [],
          festivals: Array.isArray(raw.festivals) ? raw.festivals : [],
          logistics: {
            dressCode:
              raw.logistics?.dressCode || "Traditional attire recommended",
            timings: raw.logistics?.timings || "6:00 AM - 8:30 PM",
            nearestRail:
              raw.logistics?.nearestRail || `${districtName} Railway Station`,
            nearestAirport:
              raw.logistics?.nearestAirport || "Vijayawada Airport",
            accommodationAvailable: Boolean(
              raw.logistics?.accommodationAvailable,
            ),
          },
          sources: Array.isArray(raw.sources) ? raw.sources : [],
          status: "published",
          prominence: (raw.prominence as Temple["prominence"]) || "standard",
          images: raw.thumbnail
            ? [
                {
                  url: raw.thumbnail.url,
                  caption: raw.thumbnail.alt || "",
                  credit: "",
                  isPrimary: true,
                },
              ]
            : [],
          tags: Array.isArray(raw.tags) ? raw.tags : [],
        };

        if (!cancelled) {
          setResolvedTemples((prev) => ({
            ...prev,
            [id]: mapped,
            ...(mapped.id ? { [mapped.id]: mapped } : {}),
            ...(mapped.slug ? { [mapped.slug]: mapped } : {}),
          }));
          if (mapped.id && mapped.slug && mapped.id !== mapped.slug) {
            registerTempleIdentity(mapped.id, mapped.slug);
          }
        }
      } catch {
        // Fallback swallow
      }
    });

    return () => {
      cancelled = true;
    };
  }, [savedTempleIds, resolvedTemples, registerTempleIdentity]);

  // Map savedTempleIds to resolved published temples
  const savedTemples = useMemo(() => {
    return savedTempleIds
      .map((id) => resolvedTemples[id])
      .filter((t): t is Temple => Boolean(t));
  }, [savedTempleIds, resolvedTemples]);

  // Compute total road distance between consecutive waypoints
  const totalDistanceKm = useMemo(
    () => calculateRouteDistanceKm(savedTemples),
    [savedTemples],
  );

  const exportItineraryJson = useCallback(
    (overrideTemples?: ExportableTemple[], overrideListName?: string) => {
      const templesToExport =
        overrideTemples ?? savedTemples.map(templeToExportable);
      const listName = overrideListName ?? activeList.name;
      const data = buildItineraryJson({
        listName,
        temples: templesToExport,
        isVisited: (id, slug) =>
          isTempleVisitedInList(state, id) ||
          (slug ? isTempleVisitedInList(state, slug) : false),
        getNote: (id, slug) => getTempleNote(state, id, slug),
      });

      const sluggedName = listName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 40);
      const fileSlug = sluggedName || "pilgrimage-itinerary";

      const blob = new Blob([JSON.stringify(data, null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `bharatkshetra-${fileSlug}-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
    },
    [savedTemples, activeList.name, state],
  );

  const exportItineraryMarkdown = useCallback(
    (
      overrideTemples?: ExportableTemple[],
      overrideListName?: string,
    ): string => {
      const templesToExport =
        overrideTemples ?? savedTemples.map(templeToExportable);
      const listName = overrideListName ?? activeList.name;
      return buildItineraryMarkdown({
        listName,
        temples: templesToExport,
        isVisited: (id, slug) =>
          isTempleVisitedInList(state, id) ||
          (slug ? isTempleVisitedInList(state, slug) : false),
        getNote: (id, slug) => getTempleNote(state, id, slug),
      });
    },
    [savedTemples, activeList.name, state],
  );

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
      lists: state.lists,
      activeListId: state.activeListId,
      activeList,
      allSavedTempleIds,
      setActiveList,
      createList,
      renameList,
      deleteList,
      addTempleToList,
      moveTempleToList,
      removeSaveFromAllLists,
      visitedMap,
      isVisited,
      toggleVisited,
      setVisited,
      registerTempleIdentity,
      getCustomNote,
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
      state.lists,
      state.activeListId,
      activeList,
      allSavedTempleIds,
      setActiveList,
      createList,
      renameList,
      deleteList,
      addTempleToList,
      moveTempleToList,
      removeSaveFromAllLists,
      visitedMap,
      isVisited,
      toggleVisited,
      setVisited,
      registerTempleIdentity,
      getCustomNote,
    ],
  );

  return (
    <SavedPlacesContext.Provider value={value}>
      {children}
    </SavedPlacesContext.Provider>
  );
}

export function useSavedPlaces() {
  const context = useContext(SavedPlacesContext);
  if (!context) {
    throw new Error("useSavedPlaces must be used within a SavedPlacesProvider");
  }
  return context;
}
