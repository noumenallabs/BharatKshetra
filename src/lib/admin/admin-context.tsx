"use client";

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
  useSyncExternalStore,
} from "react";
import {
  AdminTemple,
  AdminDistrict,
  AdminPilgrimageRoute,
  AdminSourceCitation,
  AdminCorrectionSubmission,
  AdminAuditEvent,
  AdminMediaItem,
  INITIAL_DISTRICTS,
  INITIAL_ROUTES,
  INITIAL_SOURCES,
  INITIAL_CORRECTIONS,
  INITIAL_MEDIA,
} from "./admin-data";
import {
  apiAdminRequest,
  AdminMutationResult,
  parseAdminApiResponse,
} from "./admin-api";
import {
  buildAdminTemplesQueryParams,
  type AdminCatalogStats,
  type AdminStateCoverageItem,
  type AdminTempleFilters,
} from "./admin-catalog-filters";

export type { AdminMutationResult, AdminTempleFilters, AdminCatalogStats };

export interface ToastNotification {
  id: string;
  message: string;
  type: "success" | "error" | "info";
  timestamp: number;
}

interface AdminContextValue {
  temples: AdminTemple[];
  districts: AdminDistrict[];
  routes: AdminPilgrimageRoute[];
  sources: AdminSourceCitation[];
  corrections: AdminCorrectionSubmission[];
  auditLogs: AdminAuditEvent[];
  mediaAssets: AdminMediaItem[];
  toasts: ToastNotification[];
  isHydrated: boolean;
  stats: {
    totalTemples: number;
    publishedTemples: number;
    draftTemples: number;
    reviewTemples: number;
    needsSourcesTemples: number;
    readyToPublishTemples: number;
    archivedTemples: number;
    stateCoverage: AdminStateCoverageItem[];
    totalDistricts: number;
    totalRoutes: number;
    pendingCorrections: number;
    inReviewCorrections: number;
    totalSources: number;
    totalMedia: number;
  };
  addTemple: (
    temple: Omit<AdminTemple, "id" | "updatedAt">,
  ) => Promise<AdminMutationResult<AdminTemple>>;
  updateTemple: (
    idOrSlug: string,
    updates: Partial<AdminTemple>,
  ) => Promise<AdminMutationResult<AdminTemple>>;
  deleteTemple: (idOrSlug: string) => Promise<AdminMutationResult<AdminTemple>>;
  toggleTempleStatus: (
    idOrSlug: string,
    status: AdminTemple["status"],
  ) => Promise<AdminMutationResult<AdminTemple | null>>;
  updateDistrict: (slug: string, updates: Partial<AdminDistrict>) => void;
  addRoute: (
    route: Omit<AdminPilgrimageRoute, "id" | "updatedAt">,
  ) => AdminPilgrimageRoute;
  updateRoute: (slug: string, updates: Partial<AdminPilgrimageRoute>) => void;
  deleteRoute: (slug: string) => void;
  addSource: (
    source: Omit<AdminSourceCitation, "id" | "updatedAt">,
  ) => AdminSourceCitation;
  updateSource: (id: string, updates: Partial<AdminSourceCitation>) => void;
  deleteSource: (id: string) => void;
  approveCorrection: (
    id: string,
    adminNotes?: string,
  ) => Promise<AdminMutationResult<AdminCorrectionSubmission>>;
  rejectCorrection: (
    id: string,
    reason: string,
    adminNotes?: string,
  ) => Promise<AdminMutationResult<AdminCorrectionSubmission>>;
  markCorrectionInReview: (
    id: string,
    adminNotes?: string,
  ) => Promise<AdminMutationResult<AdminCorrectionSubmission>>;
  addMedia: (media: Omit<AdminMediaItem, "id" | "createdAt">) => AdminMediaItem;
  updateMedia: (id: string, updates: Partial<AdminMediaItem>) => void;
  deleteMedia: (id: string) => void;
  addAuditLog: (
    action: AdminAuditEvent["action"],
    entityType: AdminAuditEvent["entityType"],
    entityId: string,
    entityName: string,
    summary: string,
    diffBefore?: unknown,
    diffAfter?: unknown,
  ) => void;
  showToast: (message: string, type?: "success" | "error" | "info") => void;
  removeToast: (id: string) => void;
  resetToSeedData: () => void;
  refreshTemples: (filters?: AdminTempleFilters) => void;
  refreshStats: () => Promise<void>;
  loadMoreTemples: () => void;
  templesHasMore: boolean;
  templesLoading: boolean;
  templesError: string | null;
  statsLoading: boolean;
  statsError: string | null;
  templesScope: string;
  templesTotal: number;
  allStates: { slug: string; name: string }[];
}

const AdminContext = createContext<AdminContextValue | null>(null);
const emptySubscribe = () => () => {};

type TemplePageFetchResult =
  | {
      kind: "ok";
      items: AdminTemple[];
      total?: number;
      nextCursor: string | null;
      hasMore: boolean;
    }
  | { kind: "error"; error: string }
  | { kind: "aborted" };

async function fetchTemplePagePayload(
  filters: AdminTempleFilters,
  cursor: string | null,
  signal: AbortSignal,
): Promise<TemplePageFetchResult> {
  try {
    const params = buildAdminTemplesQueryParams(filters, cursor, 500);
    const r = await fetch(`/api/v1/admin/temples?${params.toString()}`, {
      credentials: "include",
      signal,
    });
    const j = await r.json().catch(() => null);
    if (!r.ok || !j?.data || !Array.isArray(j.data)) {
      const parsed = parseAdminApiResponse(r.ok, r.status, j);
      return {
        kind: "error",
        error: parsed.error || "Failed to load temple records from the server.",
      };
    }
    return {
      kind: "ok",
      items: j.data as AdminTemple[],
      total: typeof j.meta?.total === "number" ? j.meta.total : undefined,
      nextCursor: (j.meta?.nextCursor as string | null) ?? null,
      hasMore: Boolean(j.meta?.hasMore),
    };
  } catch (err) {
    if (
      (err instanceof DOMException && err.name === "AbortError") ||
      (err instanceof Error && err.name === "AbortError")
    ) {
      return { kind: "aborted" };
    }
    return {
      kind: "error",
      error:
        err instanceof Error && err.message
          ? `Could not load temple records: ${err.message}`
          : "Could not load temple records from the server.",
    };
  }
}

type CatalogStatsFetchResult =
  { kind: "ok"; stats: AdminCatalogStats } | { kind: "error"; error: string };

async function fetchCatalogStatsPayload(): Promise<CatalogStatsFetchResult> {
  try {
    const r = await fetch("/api/v1/admin/stats", {
      credentials: "include",
    });
    const j = await r.json().catch(() => null);
    if (!r.ok || !j?.data) {
      const parsed = parseAdminApiResponse(r.ok, r.status, j);
      return {
        kind: "error",
        error: parsed.error || "Failed to load catalog stats from the server.",
      };
    }
    return { kind: "ok", stats: j.data as AdminCatalogStats };
  } catch (err) {
    return {
      kind: "error",
      error:
        err instanceof Error && err.message
          ? `Could not load catalog stats: ${err.message}`
          : "Could not load catalog stats from the server.",
    };
  }
}

export function AdminProvider({ children }: { children: React.ReactNode }) {
  const [temples, setTemples] = useState<AdminTemple[]>([]);
  const [districts, setDistricts] =
    useState<AdminDistrict[]>(INITIAL_DISTRICTS);
  const [routes, setRoutes] = useState<AdminPilgrimageRoute[]>(INITIAL_ROUTES);
  const [sources, setSources] =
    useState<AdminSourceCitation[]>(INITIAL_SOURCES);
  const [corrections, setCorrections] =
    useState<AdminCorrectionSubmission[]>(INITIAL_CORRECTIONS);
  const [auditLogs, setAuditLogs] = useState<AdminAuditEvent[]>([]);
  const [mediaAssets, setMediaAssets] =
    useState<AdminMediaItem[]>(INITIAL_MEDIA);
  const [toasts, setToasts] = useState<ToastNotification[]>([]);
  const isHydrated = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );

  // Server-driven temple review paging (the catalog holds ~20k records; the
  // client only ever holds the loaded pages for the active filter set).
  const [templesTotal, setTemplesTotal] = useState<number>(0);
  const [catalogStats, setCatalogStats] = useState<AdminCatalogStats | null>(
    null,
  );
  const [statsLoading, setStatsLoading] = useState(true);
  const [statsError, setStatsError] = useState<string | null>(null);
  const [allStates, setAllStates] = useState<{ slug: string; name: string }[]>(
    [],
  );
  const [templesScope, setTemplesScope] = useState<string>("all");
  const [templesCursor, setTemplesCursor] = useState<string | null>(null);
  const [templesHasMore, setTemplesHasMore] = useState(false);
  const [templesLoading, setTemplesLoading] = useState(true);
  const [templesError, setTemplesError] = useState<string | null>(null);
  const templesFiltersRef = React.useRef<AdminTempleFilters>({});
  const templesCursorRef = React.useRef<string | null>(null);
  const templesAbortRef = React.useRef<AbortController | null>(null);
  const templesRequestIdRef = React.useRef(0);
  const statsRequestIdRef = React.useRef(0);

  const applyCatalogStatsResult = useCallback(
    (requestId: number, result: CatalogStatsFetchResult) => {
      if (requestId !== statsRequestIdRef.current) return;
      if (result.kind === "ok") {
        setCatalogStats(result.stats);
      } else {
        setStatsError(result.error);
      }
      setStatsLoading(false);
    },
    [],
  );

  const refreshStats = useCallback(async () => {
    const requestId = ++statsRequestIdRef.current;
    setStatsLoading(true);
    setStatsError(null);
    const result = await fetchCatalogStatsPayload();
    applyCatalogStatsResult(requestId, result);
  }, [applyCatalogStatsResult]);

  const applyTemplePageResult = useCallback(
    (requestId: number, append: boolean, result: TemplePageFetchResult) => {
      if (requestId !== templesRequestIdRef.current) return;
      if (result.kind === "aborted") return;
      if (result.kind === "error") {
        setTemplesError(result.error);
        if (!append) {
          setTemples([]);
          setTemplesHasMore(false);
        }
        setTemplesLoading(false);
        return;
      }
      if (typeof result.total === "number") setTemplesTotal(result.total);
      setTemples((prev) => {
        if (!append) return result.items;
        const existing = new Set(prev.map((t) => t.slug));
        return [...prev, ...result.items.filter((t) => !existing.has(t.slug))];
      });
      templesCursorRef.current = result.nextCursor;
      setTemplesCursor(result.nextCursor);
      setTemplesHasMore(result.hasMore);
      setTemplesLoading(false);
    },
    [],
  );

  const fetchTemplePage = useCallback(
    async (
      filters: AdminTempleFilters,
      cursor: string | null,
      append: boolean,
    ) => {
      if (templesAbortRef.current) {
        templesAbortRef.current.abort();
      }
      const controller = new AbortController();
      templesAbortRef.current = controller;
      const requestId = ++templesRequestIdRef.current;

      setTemplesLoading(true);
      setTemplesError(null);
      const result = await fetchTemplePagePayload(
        filters,
        cursor,
        controller.signal,
      );
      applyTemplePageResult(requestId, append, result);
    },
    [applyTemplePageResult],
  );

  const refreshTemples = useCallback(
    (filters: AdminTempleFilters = {}) => {
      const nextFilters: AdminTempleFilters = { ...filters };
      const nextScope = nextFilters.stateSlug || "all";
      templesFiltersRef.current = nextFilters;
      setTemplesScope(nextScope);
      templesCursorRef.current = null;
      setTemplesCursor(null);
      void fetchTemplePage(nextFilters, null, false);
    },
    [fetchTemplePage],
  );

  const loadMoreTemples = useCallback(() => {
    const cursor = templesCursorRef.current;
    if (!cursor) return;
    void fetchTemplePage(templesFiltersRef.current, cursor, true);
  }, [fetchTemplePage]);

  // Rehydrate via admin API routes (client→API→service) safely without importing pg/node drivers in the browser
  useEffect(() => {
    let cancelled = false;
    void cancelled;

    // 1. Temples from /api/v1/admin/temples (all states, first page for review)
    if (templesAbortRef.current) {
      templesAbortRef.current.abort();
    }
    const initialController = new AbortController();
    templesAbortRef.current = initialController;
    const initialTemplesRequestId = ++templesRequestIdRef.current;
    void fetchTemplePagePayload({}, null, initialController.signal).then(
      (result) => {
        if (cancelled) return;
        applyTemplePageResult(initialTemplesRequestId, false, result);
      },
    );

    // 1b. Catalog-wide stats from /api/v1/admin/stats
    const initialStatsRequestId = ++statsRequestIdRef.current;
    void fetchCatalogStatsPayload().then((result) => {
      if (cancelled) return;
      applyCatalogStatsResult(initialStatsRequestId, result);
    });

    // 2. Districts from /api/v1/districts (shape: {items:[...]}, all states)
    fetch("/api/v1/districts")
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        const list = j?.data?.items ?? j?.items ?? j?.data ?? [];
        if (cancelled || !Array.isArray(list)) return;
        setDistricts((prev) => {
          const bySlug = new Map(prev.map((d) => [d.slug, d]));
          for (const d of list) {
            const slug = d.slug;
            if (!slug) continue;
            const existing = bySlug.get(slug);
            if (existing) {
              bySlug.set(slug, {
                ...existing,
                stateSlug: d.stateSlug || d.state_slug || existing.stateSlug,
                templeCount: d.templeCount ?? existing.templeCount,
                name: {
                  en: d.name?.en || d.nameEn || d.name_en || existing.name.en,
                  te: d.name?.te || d.nameTe || d.name_te || existing.name.te,
                },
              });
            } else {
              bySlug.set(slug, {
                id: d.id || slug,
                code: d.code || slug.slice(0, 3).toUpperCase(),
                slug,
                name: {
                  en: d.name?.en || d.nameEn || d.name_en || slug,
                  te: d.name?.te || d.nameTe || d.name_te || "",
                },
                stateSlug: d.stateSlug || d.state_slug || "unknown",
                headquarters: d.name?.en || slug,
                geographicalRegion: "",
                rivers: [],
                culturalSummary: "",
                culturalSummaryTe: undefined,
                historicalSignificance: "",
                templeCount: d.templeCount ?? 0,
                coordinates: d.centroid
                  ? {
                      lat: d.centroid.latitude ?? 0,
                      lng: d.centroid.longitude ?? 0,
                    }
                  : { lat: 0, lng: 0 },
                status: "active",
                updatedAt: new Date().toISOString(),
              });
            }
          }
          return Array.from(bySlug.values());
        });
      })
      .catch(() => {});

    // 2b. All states from /api/v1/states (drives the state filter for every state)
    fetch("/api/v1/states")
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        const list = j?.data ?? [];
        if (cancelled || !Array.isArray(list)) return;
        setAllStates(
          list
            .filter((s) => s?.slug)
            .map((s) => ({ slug: s.slug, name: s.name?.en || s.slug })),
        );
      })
      .catch(() => {});

    // 3. Routes from /api/v1/routes (shape: {items:[...]})
    fetch("/api/v1/routes")
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        const list = j?.data?.items ?? j?.items ?? j?.data ?? [];
        if (cancelled || !Array.isArray(list)) return;
        setRoutes((prev) => {
          const bySlug = new Map(prev.map((r) => [r.slug, r]));
          for (const r of list) {
            if (!r?.slug) continue;
            const existing = bySlug.get(r.slug);
            bySlug.set(
              r.slug,
              existing ? { ...existing, ...r } : (r as AdminPilgrimageRoute),
            );
          }
          return Array.from(bySlug.values());
        });
      })
      .catch(() => {});

    // 4. Corrections from /api/v1/admin/corrections
    fetch("/api/v1/admin/corrections", { credentials: "include" })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        if (cancelled || !j?.data || !Array.isArray(j.data)) return;
        setCorrections((prev) => {
          const byId = new Map(prev.map((c) => [c.id, c]));
          for (const c of j.data) byId.set(c.id, c);
          return Array.from(byId.values());
        });
      })
      .catch(() => {});

    // 5. Audit logs from /api/v1/admin/audit
    fetch("/api/v1/admin/audit", { credentials: "include" })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        if (cancelled || !j?.data || !Array.isArray(j.data)) return;
        setAuditLogs((prev) => {
          const byId = new Map(prev.map((a) => [a.id, a]));
          for (const a of j.data) byId.set(a.id, a);
          return Array.from(byId.values()).sort((a, b) =>
            (b.timestamp ?? "").localeCompare(a.timestamp ?? ""),
          );
        });
      })
      .catch(() => {});

    return () => {
      cancelled = true;
      templesAbortRef.current?.abort();
    };
  }, [fetchTemplePage, refreshStats]);

  // Persistence is handled server-side via /api/v1/admin/* endpoints (no localStorage).

  const showToast = useCallback(
    (message: string, type: "success" | "error" | "info" = "success") => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [
        ...prev,
        { id, message, type, timestamp: Date.now() },
      ]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4000);
    },
    [],
  );

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // The audit trail is written by the server when a change is persisted. Rather than
  // inventing a local entry (with a made-up actor and IP), re-read the real trail.
  const refreshAuditLogs = useCallback(() => {
    fetch("/api/v1/admin/audit", { credentials: "include" })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        if (!j?.data || !Array.isArray(j.data)) return;
        setAuditLogs(
          (j.data as AdminAuditEvent[])
            .slice()
            .sort((a, b) =>
              (b.timestamp ?? "").localeCompare(a.timestamp ?? ""),
            ),
        );
      })
      .catch(() => {});
  }, []);

  const addAuditLog = useCallback(
    (
      ..._event: [
        AdminAuditEvent["action"],
        AdminAuditEvent["entityType"],
        string,
        string,
        string,
        unknown?,
        unknown?,
      ]
    ) => {
      refreshAuditLogs();
    },
    [refreshAuditLogs],
  );

  // Temple Actions — all mutations persist via the admin API first (fail
  // closed: on API failure local state is untouched and callers receive exact errors).
  const addTemple = useCallback(
    async (
      templeData: Omit<AdminTemple, "id" | "updatedAt">,
    ): Promise<AdminMutationResult<AdminTemple>> => {
      const res = await apiAdminRequest<AdminTemple>(
        "POST",
        "/api/v1/admin/temples",
        templeData,
      );
      if (!res.ok || !res.data) {
        const message =
          res.error ||
          `Failed to save "${templeData.name.en}" — server rejected the record`;
        showToast(message, "error");
        return { ...res, ok: false, data: null, error: message };
      }
      const created = res.data;
      setTemples((prev) => [created, ...prev]);
      setTemplesTotal((prev) => (prev > 0 ? prev + 1 : prev));
      void refreshStats();
      addAuditLog(
        "CREATE",
        "temple",
        created.slug,
        created.name.en,
        `Added new temple record: ${created.name.en}`,
      );
      showToast(`Created temple record: "${created.name.en}"`, "success");
      return { ok: true, data: created, error: null };
    },
    [addAuditLog, showToast, refreshStats],
  );

  const updateTemple = useCallback(
    async (
      idOrSlug: string,
      updates: Partial<AdminTemple>,
    ): Promise<AdminMutationResult<AdminTemple>> => {
      const target = temples.find(
        (t) => t.slug === idOrSlug || t.id === idOrSlug,
      );
      const apiIdentifier = target?.id || updates.id || idOrSlug;
      if (!apiIdentifier) {
        const message = "Cannot update temple: missing temple identifier.";
        showToast(message, "error");
        return { ok: false, data: null, error: message };
      }
      const res = await apiAdminRequest<AdminTemple>(
        "PUT",
        `/api/v1/admin/temples/${encodeURIComponent(apiIdentifier)}`,
        updates,
      );
      if (!res.ok || !res.data) {
        const message =
          res.error || "Failed to save changes — server rejected the update";
        showToast(message, "error");
        return { ...res, ok: false, data: null, error: message };
      }
      const saved = res.data;
      setTemples((prev) => {
        const idx = prev.findIndex(
          (t) => t.id === saved.id || t.slug === idOrSlug || t.id === idOrSlug,
        );
        if (idx === -1) return prev;
        const next = prev.slice();
        next[idx] = { ...saved, slug: saved.slug || prev[idx].slug };
        return next;
      });
      void refreshStats();
      addAuditLog(
        "UPDATE",
        "temple",
        saved.slug || idOrSlug,
        saved.name?.en ?? idOrSlug,
        "Updated temple details",
        target,
        updates,
      );
      showToast("Updated temple record successfully", "success");
      return { ok: true, data: saved, error: null };
    },
    [temples, addAuditLog, showToast, refreshStats],
  );

  const deleteTemple = useCallback(
    async (idOrSlug: string): Promise<AdminMutationResult<AdminTemple>> => {
      // No hard-delete endpoint: archive instead (reversible, keeps evidence).
      const target = temples.find(
        (t) => t.slug === idOrSlug || t.id === idOrSlug,
      );
      const apiIdentifier = target?.id || idOrSlug;
      if (!apiIdentifier) {
        const message = "Cannot archive temple: missing temple identifier.";
        showToast(message, "error");
        return { ok: false, data: null, error: message };
      }
      const res = await apiAdminRequest<AdminTemple>(
        "PUT",
        `/api/v1/admin/temples/${encodeURIComponent(apiIdentifier)}`,
        { status: "archived" },
      );
      if (!res.ok) {
        const message =
          res.error || `Failed to archive "${target?.name.en || idOrSlug}"`;
        showToast(message, "error");
        return { ...res, ok: false, data: null, error: message };
      }
      const nowIso = new Date().toISOString();
      setTemples((prev) =>
        prev.map((t) =>
          t.slug === idOrSlug ||
          t.id === idOrSlug ||
          (res.data?.id && t.id === res.data.id)
            ? {
                ...t,
                status: "archived" as AdminTemple["status"],
                updatedAt: nowIso,
              }
            : t,
        ),
      );
      void refreshStats();
      const label = target?.name.en || res.data?.name?.en || idOrSlug;
      addAuditLog(
        "DELETE",
        "temple",
        target?.slug || idOrSlug,
        label,
        `Archived temple record: ${label}`,
      );
      showToast(`Archived temple: "${label}" (reversible via status)`, "info");
      return { ok: true, data: res.data, error: null };
    },
    [temples, addAuditLog, showToast, refreshStats],
  );

  const toggleTempleStatus = useCallback(
    async (
      idOrSlug: string,
      newStatus: AdminTemple["status"],
    ): Promise<AdminMutationResult<AdminTemple | null>> => {
      // No optimistic update: local state changes only after the server
      // confirms, so a failed gate can never look published.
      const target = temples.find(
        (t) => t.slug === idOrSlug || t.id === idOrSlug,
      );
      const apiIdentifier = target?.id || idOrSlug;
      if (!apiIdentifier) {
        const message = "Cannot update status: missing temple identifier.";
        showToast(message, "error");
        return { ok: false, data: null, error: message };
      }
      const was = target?.status;
      let res: AdminMutationResult<AdminTemple | null>;

      if (newStatus === "published") {
        res = await apiAdminRequest<AdminTemple | null>(
          "POST",
          `/api/v1/admin/temples/${encodeURIComponent(apiIdentifier)}/publish`,
          { reason: "Approved in admin review queue" },
        );
      } else if (was === "published" && newStatus === "draft") {
        res = await apiAdminRequest<AdminTemple | null>(
          "POST",
          `/api/v1/admin/temples/${encodeURIComponent(apiIdentifier)}/unpublish`,
          { reason: "Returned to drafts from admin review queue" },
        );
      } else {
        res = await apiAdminRequest<AdminTemple | null>(
          "PUT",
          `/api/v1/admin/temples/${encodeURIComponent(apiIdentifier)}`,
          { status: newStatus },
        );
      }

      if (!res.ok) {
        const message =
          res.error ||
          `Status change to ${newStatus.replace(/_/g, " ")} failed on server`;
        showToast(message, "error");
        return { ...res, ok: false, data: null, error: message };
      }

      const nowIso = new Date().toISOString();
      setTemples((prev) =>
        prev.map((t) => {
          if (t.slug === idOrSlug || t.id === idOrSlug) {
            return { ...t, status: newStatus, updatedAt: nowIso };
          }
          return t;
        }),
      );
      void refreshStats();
      const actionType =
        newStatus === "published"
          ? "PUBLISH"
          : newStatus === "draft"
            ? "UNPUBLISH"
            : "STATUS_CHANGE";
      const label = target?.name.en || idOrSlug;
      addAuditLog(
        actionType,
        "temple",
        target?.slug || idOrSlug,
        label,
        `Changed status of "${label}" to ${newStatus}`,
      );
      showToast(`Status updated to ${newStatus.replace(/_/g, " ")}`, "success");
      return { ok: true, data: res.data, error: null };
    },
    [temples, addAuditLog, showToast, refreshStats],
  );

  // District Actions
  const updateDistrict = useCallback(
    (slug: string, updates: Partial<AdminDistrict>) => {
      setDistricts((prev) =>
        prev.map((d) => {
          if (d.slug === slug) {
            const updated = {
              ...d,
              ...updates,
              updatedAt: new Date().toISOString(),
            };
            return updated;
          }
          return d;
        }),
      );
      showToast(
        `District changes kept in this tab only. Saving districts isn't built yet.`,
        "info",
      );
    },
    [showToast],
  );

  // Route Actions
  const addRoute = useCallback(
    (
      routeData: Omit<AdminPilgrimageRoute, "id" | "updatedAt">,
    ): AdminPilgrimageRoute => {
      const newRoute: AdminPilgrimageRoute = {
        ...routeData,
        id: routeData.slug || `route-${Date.now()}`,
        updatedAt: new Date().toISOString(),
      };
      setRoutes((prev) => [newRoute, ...prev]);
      showToast(
        `Circuit "${newRoute.title.en}" added in this tab only. Saving circuits isn't built yet.`,
        "info",
      );
      return newRoute;
    },
    [showToast],
  );

  const updateRoute = useCallback(
    (slug: string, updates: Partial<AdminPilgrimageRoute>) => {
      setRoutes((prev) =>
        prev.map((r) => {
          if (r.slug === slug) {
            const updated = {
              ...r,
              ...updates,
              updatedAt: new Date().toISOString(),
            };
            return updated;
          }
          return r;
        }),
      );
      showToast(
        `Circuit changes kept in this tab only. Saving circuits isn't built yet.`,
        "info",
      );
    },
    [showToast],
  );

  const deleteRoute = useCallback(
    (slug: string) => {
      const target = routes.find((r) => r.slug === slug);
      if (!target) return;
      setRoutes((prev) => prev.filter((r) => r.slug !== slug));
      showToast(
        `Circuit "${target.title.en}" hidden in this tab only. Nothing was deleted on the server.`,
        "info",
      );
    },
    [routes, showToast],
  );

  // Source Actions
  const addSource = useCallback(
    (
      sourceData: Omit<AdminSourceCitation, "id" | "updatedAt">,
    ): AdminSourceCitation => {
      const newSource: AdminSourceCitation = {
        ...sourceData,
        id: `src-${Date.now()}`,
        updatedAt: new Date().toISOString(),
      };
      setSources((prev) => [newSource, ...prev]);
      showToast(
        `Source "${newSource.title}" added in this tab only. Saving sources isn't built yet.`,
        "info",
      );
      return newSource;
    },
    [showToast],
  );

  const updateSource = useCallback(
    (id: string, updates: Partial<AdminSourceCitation>) => {
      setSources((prev) =>
        prev.map((s) => {
          if (s.id === id) {
            const updated = {
              ...s,
              ...updates,
              updatedAt: new Date().toISOString(),
            };
            return updated;
          }
          return s;
        }),
      );
      showToast(
        `Source changes kept in this tab only. Saving sources isn't built yet.`,
        "info",
      );
    },
    [showToast],
  );

  const deleteSource = useCallback(
    (id: string) => {
      const target = sources.find((s) => s.id === id);
      if (!target) return;
      setSources((prev) => prev.filter((s) => s.id !== id));
      showToast(
        `Source "${target.title}" hidden in this tab only. Nothing was deleted on the server.`,
        "info",
      );
    },
    [sources, showToast],
  );

  // Correction Actions — persisted to PostgreSQL via PATCH /api/v1/admin/corrections/:id (fail-closed)
  const approveCorrection = useCallback(
    async (
      id: string,
      adminNotes?: string,
    ): Promise<AdminMutationResult<AdminCorrectionSubmission>> => {
      const target = corrections.find((c) => c.id === id);
      if (!target) {
        return {
          ok: false,
          data: null,
          error: "Correction submission not found.",
        };
      }

      const res = await apiAdminRequest<AdminCorrectionSubmission>(
        "PATCH",
        `/api/v1/admin/corrections/${encodeURIComponent(id)}`,
        {
          status: "approved",
          notes: adminNotes ?? target.adminNotes,
        },
      );
      if (!res.ok) {
        const message =
          res.error || `Failed to approve correction for ${target.templeName}`;
        showToast(message, "error");
        return { ...res, ok: false, data: null, error: message };
      }
      setCorrections((prev) =>
        prev.map((c) =>
          c.id === id
            ? {
                ...c,
                status: "approved",
                adminNotes: adminNotes ?? c.adminNotes,
                updatedAt: new Date().toISOString(),
              }
            : c,
        ),
      );
      addAuditLog(
        "APPROVE_CORRECTION",
        "correction",
        id,
        target.templeName,
        `Approved community correction for ${target.templeName} submitted by ${target.submittedBy}`,
      );
      showToast(
        `Approved and applied correction for ${target.templeName}`,
        "success",
      );
      return { ok: true, data: res.data, error: null };
    },
    [corrections, addAuditLog, showToast],
  );

  const rejectCorrection = useCallback(
    async (
      id: string,
      reason: string,
      adminNotes?: string,
    ): Promise<AdminMutationResult<AdminCorrectionSubmission>> => {
      const target = corrections.find((c) => c.id === id);
      if (!target) {
        return {
          ok: false,
          data: null,
          error: "Correction submission not found.",
        };
      }

      const combinedNotes = [reason, adminNotes ?? target.adminNotes]
        .filter(Boolean)
        .join(" — ");
      const res = await apiAdminRequest<AdminCorrectionSubmission>(
        "PATCH",
        `/api/v1/admin/corrections/${encodeURIComponent(id)}`,
        {
          status: "rejected",
          notes: combinedNotes || undefined,
        },
      );
      if (!res.ok) {
        const message =
          res.error || `Failed to reject correction for ${target.templeName}`;
        showToast(message, "error");
        return { ...res, ok: false, data: null, error: message };
      }
      setCorrections((prev) =>
        prev.map((c) =>
          c.id === id
            ? {
                ...c,
                status: "rejected",
                rejectionReason: reason,
                adminNotes: adminNotes ?? c.adminNotes,
                updatedAt: new Date().toISOString(),
              }
            : c,
        ),
      );
      addAuditLog(
        "REJECT_CORRECTION",
        "correction",
        id,
        target.templeName,
        `Rejected correction for ${target.templeName}. Reason: ${reason}`,
      );
      showToast("Rejected correction submission", "info");
      return { ok: true, data: res.data, error: null };
    },
    [corrections, addAuditLog, showToast],
  );

  const markCorrectionInReview = useCallback(
    async (
      id: string,
      adminNotes?: string,
    ): Promise<AdminMutationResult<AdminCorrectionSubmission>> => {
      const target = corrections.find((c) => c.id === id);
      if (!target) {
        return {
          ok: false,
          data: null,
          error: "Correction submission not found.",
        };
      }

      const res = await apiAdminRequest<AdminCorrectionSubmission>(
        "PATCH",
        `/api/v1/admin/corrections/${encodeURIComponent(id)}`,
        {
          status: "in_review",
          notes: adminNotes ?? target.adminNotes,
        },
      );
      if (!res.ok) {
        const message = res.error || "Failed to mark correction as In Review";
        showToast(message, "error");
        return { ...res, ok: false, data: null, error: message };
      }
      setCorrections((prev) =>
        prev.map((c) =>
          c.id === id
            ? {
                ...c,
                status: "in_review",
                adminNotes: adminNotes ?? c.adminNotes,
                updatedAt: new Date().toISOString(),
              }
            : c,
        ),
      );
      addAuditLog(
        "STATUS_CHANGE",
        "correction",
        id,
        target.templeName,
        `Assigned correction for ${target.templeName} to active review`,
      );
      showToast("Marked correction as In Review", "info");
      return { ok: true, data: res.data, error: null };
    },
    [corrections, addAuditLog, showToast],
  );

  // Media Actions
  const addMedia = useCallback(
    (mediaData: Omit<AdminMediaItem, "id" | "createdAt">): AdminMediaItem => {
      const newMedia: AdminMediaItem = {
        ...mediaData,
        id: `med-${Date.now()}`,
        createdAt: new Date().toISOString(),
      };
      setMediaAssets((prev) => [newMedia, ...prev]);
      showToast(
        `Media "${newMedia.title}" added in this tab only. Nothing was uploaded.`,
        "info",
      );
      return newMedia;
    },
    [showToast],
  );

  const updateMedia = useCallback(
    (id: string, updates: Partial<AdminMediaItem>) => {
      setMediaAssets((prev) =>
        prev.map((m) => {
          if (m.id === id) {
            const updated = { ...m, ...updates };
            return updated;
          }
          return m;
        }),
      );
      showToast(
        `Media changes kept in this tab only. Saving media isn't built yet.`,
        "info",
      );
    },
    [showToast],
  );

  const deleteMedia = useCallback(
    (id: string) => {
      const target = mediaAssets.find((m) => m.id === id);
      if (!target) return;
      setMediaAssets((prev) => prev.filter((m) => m.id !== id));
      showToast(
        `Media "${target.title}" hidden in this tab only. Nothing was deleted on the server.`,
        "info",
      );
    },
    [mediaAssets, showToast],
  );

  const resetToSeedData = useCallback(() => {
    setTemples([]);
    setDistricts(INITIAL_DISTRICTS);
    setRoutes(INITIAL_ROUTES);
    setSources(INITIAL_SOURCES);
    setCorrections(INITIAL_CORRECTIONS);
    setAuditLogs([]);
    setMediaAssets(INITIAL_MEDIA);
    void fetchTemplePage(templesFiltersRef.current, null, false);
    void refreshStats();
    showToast("Reloading temple catalog from server", "info");
  }, [fetchTemplePage, refreshStats, showToast]);

  // Server-backed catalog stats combined with local entity counts
  const stats = useMemo(() => {
    return {
      totalTemples:
        catalogStats?.totalTemples ??
        (templesTotal > 0 ? templesTotal : temples.length),
      publishedTemples: catalogStats?.byStatus.published ?? 0,
      draftTemples: catalogStats?.byStatus.draft ?? 0,
      reviewTemples: catalogStats?.byStatus.review ?? 0,
      needsSourcesTemples: catalogStats?.byStatus.needs_sources ?? 0,
      readyToPublishTemples: catalogStats?.byStatus.ready_to_publish ?? 0,
      archivedTemples: catalogStats?.byStatus.archived ?? 0,
      stateCoverage: catalogStats?.stateCoverage ?? [],
      totalDistricts: districts.length,
      totalRoutes: routes.length,
      pendingCorrections: corrections.filter((c) => c.status === "pending")
        .length,
      inReviewCorrections: corrections.filter((c) => c.status === "in_review")
        .length,
      totalSources: sources.length,
      totalMedia: mediaAssets.length,
    };
  }, [
    catalogStats,
    temples.length,
    districts.length,
    routes.length,
    corrections,
    sources.length,
    mediaAssets.length,
    templesTotal,
  ]);

  const value = useMemo(
    () => ({
      temples,
      districts,
      routes,
      sources,
      corrections,
      auditLogs,
      mediaAssets,
      toasts,
      isHydrated,
      stats,
      addTemple,
      updateTemple,
      deleteTemple,
      toggleTempleStatus,
      updateDistrict,
      addRoute,
      updateRoute,
      deleteRoute,
      addSource,
      updateSource,
      deleteSource,
      approveCorrection,
      rejectCorrection,
      markCorrectionInReview,
      addMedia,
      updateMedia,
      deleteMedia,
      addAuditLog,
      showToast,
      removeToast,
      resetToSeedData,
      refreshTemples,
      refreshStats,
      loadMoreTemples,
      templesHasMore,
      templesLoading,
      templesError,
      statsLoading,
      statsError,
      templesScope,
      templesTotal,
      allStates,
    }),
    [
      temples,
      districts,
      routes,
      sources,
      corrections,
      auditLogs,
      mediaAssets,
      toasts,
      isHydrated,
      stats,
      refreshTemples,
      refreshStats,
      loadMoreTemples,
      templesHasMore,
      templesLoading,
      templesError,
      statsLoading,
      statsError,
      templesScope,
      templesTotal,
      allStates,
      addTemple,
      updateTemple,
      deleteTemple,
      toggleTempleStatus,
      updateDistrict,
      addRoute,
      updateRoute,
      deleteRoute,
      addSource,
      updateSource,
      deleteSource,
      approveCorrection,
      rejectCorrection,
      markCorrectionInReview,
      addMedia,
      updateMedia,
      deleteMedia,
      addAuditLog,
      showToast,
      removeToast,
      resetToSeedData,
    ],
  );

  return (
    <AdminContext.Provider value={value}>{children}</AdminContext.Provider>
  );
}

export function useAdmin() {
  const context = useContext(AdminContext);
  if (!context) {
    throw new Error("useAdmin must be used within an AdminProvider");
  }
  return context;
}
