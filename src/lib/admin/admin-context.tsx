"use client";

import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from "react";
import {
  AdminTemple,
  AdminDistrict,
  AdminPilgrimageRoute,
  AdminSourceCitation,
  AdminCorrectionSubmission,
  AdminAuditEvent,
  AdminMediaItem,
  INITIAL_TEMPLES,
  INITIAL_DISTRICTS,
  INITIAL_ROUTES,
  INITIAL_SOURCES,
  INITIAL_CORRECTIONS,
  INITIAL_AUDIT_EVENTS,
  INITIAL_MEDIA,
} from "./admin-data";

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
    totalDistricts: number;
    totalRoutes: number;
    pendingCorrections: number;
    inReviewCorrections: number;
    totalSources: number;
    totalMedia: number;
  };
  addTemple: (temple: Omit<AdminTemple, "id" | "updatedAt">) => AdminTemple;
  updateTemple: (slug: string, updates: Partial<AdminTemple>) => void;
  deleteTemple: (slug: string) => void;
  toggleTempleStatus: (slug: string, status: AdminTemple["status"]) => void;
  updateDistrict: (slug: string, updates: Partial<AdminDistrict>) => void;
  addRoute: (route: Omit<AdminPilgrimageRoute, "id" | "updatedAt">) => AdminPilgrimageRoute;
  updateRoute: (slug: string, updates: Partial<AdminPilgrimageRoute>) => void;
  deleteRoute: (slug: string) => void;
  addSource: (source: Omit<AdminSourceCitation, "id" | "updatedAt">) => AdminSourceCitation;
  updateSource: (id: string, updates: Partial<AdminSourceCitation>) => void;
  deleteSource: (id: string) => void;
  approveCorrection: (id: string, adminNotes?: string) => void;
  rejectCorrection: (id: string, reason: string, adminNotes?: string) => void;
  markCorrectionInReview: (id: string, adminNotes?: string) => void;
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
    diffAfter?: unknown
  ) => void;
  showToast: (message: string, type?: "success" | "error" | "info") => void;
  removeToast: (id: string) => void;
  resetToSeedData: () => void;
  refreshTemples: (stateSlug?: string, search?: string) => void;
  loadMoreTemples: () => void;
  templesHasMore: boolean;
  templesLoading: boolean;
  templesScope: string;
  templesTotal: number;
  allStates: { slug: string; name: string }[];
}

const AdminContext = createContext<AdminContextValue | null>(null);

const STORAGE_KEYS = {
  TEMPLES: "dvara_admin_temples_v2",
  DISTRICTS: "dvara_admin_districts_v2",
  ROUTES: "dvara_admin_routes_v2",
  SOURCES: "dvara_admin_sources_v2",
  CORRECTIONS: "dvara_admin_corrections_v2",
  AUDIT: "dvara_admin_audit_v2",
  MEDIA: "dvara_admin_media_v2",
};

export function AdminProvider({ children }: { children: React.ReactNode }) {
  const [temples, setTemples] = useState<AdminTemple[]>(INITIAL_TEMPLES);
  const [districts, setDistricts] = useState<AdminDistrict[]>(INITIAL_DISTRICTS);
  const [routes, setRoutes] = useState<AdminPilgrimageRoute[]>(INITIAL_ROUTES);
  const [sources, setSources] = useState<AdminSourceCitation[]>(INITIAL_SOURCES);
  const [corrections, setCorrections] = useState<AdminCorrectionSubmission[]>(INITIAL_CORRECTIONS);
  const [auditLogs, setAuditLogs] = useState<AdminAuditEvent[]>(INITIAL_AUDIT_EVENTS);
  const [mediaAssets, setMediaAssets] = useState<AdminMediaItem[]>(INITIAL_MEDIA);
  const [toasts, setToasts] = useState<ToastNotification[]>([]);
  const [isHydrated, setIsHydrated] = useState(false);

  // Hydrate from localStorage once on client mount (avoids SSR hydration mismatch)
  useEffect(() => {
    try {
      const savedTemples = localStorage.getItem(STORAGE_KEYS.TEMPLES);
      if (savedTemples) {
        const parsed = JSON.parse(savedTemples);
        if (Array.isArray(parsed)) setTemples(parsed);
      }

      const savedDistricts = localStorage.getItem(STORAGE_KEYS.DISTRICTS);
      if (savedDistricts) {
        const parsed = JSON.parse(savedDistricts);
        if (Array.isArray(parsed)) setDistricts(parsed);
      }

      const savedRoutes = localStorage.getItem(STORAGE_KEYS.ROUTES);
      if (savedRoutes) {
        const parsed = JSON.parse(savedRoutes);
        if (Array.isArray(parsed)) setRoutes(parsed);
      }

      const savedSources = localStorage.getItem(STORAGE_KEYS.SOURCES);
      if (savedSources) {
        const parsed = JSON.parse(savedSources);
        if (Array.isArray(parsed)) setSources(parsed);
      }

      const savedCorrections = localStorage.getItem(STORAGE_KEYS.CORRECTIONS);
      if (savedCorrections) {
        const parsed = JSON.parse(savedCorrections);
        if (Array.isArray(parsed)) setCorrections(parsed);
      }

      const savedAudit = localStorage.getItem(STORAGE_KEYS.AUDIT);
      if (savedAudit) {
        const parsed = JSON.parse(savedAudit);
        if (Array.isArray(parsed)) setAuditLogs(parsed);
      }

      const savedMedia = localStorage.getItem(STORAGE_KEYS.MEDIA);
      if (savedMedia) {
        const parsed = JSON.parse(savedMedia);
        if (Array.isArray(parsed)) setMediaAssets(parsed);
      }
    } catch (err) {
      console.warn("Could not load from localStorage:", err);
    } finally {
      setIsHydrated(true);
    }
  }, []);

  // Server-driven temple review paging (the catalog holds ~20k drafts; the
  // client only ever holds the loaded pages for the active state scope).
  const [templesTotal, setTemplesTotal] = useState<number>(0);
  const [publishedTotal, setPublishedTotal] = useState<number>(-1);
  const [allStates, setAllStates] = useState<{ slug: string; name: string }[]>([]);
  const [templesScope, setTemplesScope] = useState<string>("all");
  const [templesCursor, setTemplesCursor] = useState<string | null>(null);
  const [templesHasMore, setTemplesHasMore] = useState(false);
  const [templesLoading, setTemplesLoading] = useState(false);
  const templesScopeRef = React.useRef("all");
  const templesCursorRef = React.useRef<string | null>(null);

  const templesSearchRef = React.useRef("");
  const fetchTemplePage = useCallback(async (scope: string, cursor: string | null, append: boolean) => {
    setTemplesLoading(true);
    try {
      const params = new URLSearchParams({ limit: "500" });
      if (scope !== "all") params.set("stateSlug", scope);
      if (templesSearchRef.current.trim()) params.set("search", templesSearchRef.current.trim());
      if (cursor) params.set("cursor", cursor);
      const r = await fetch(`/api/v1/admin/temples?${params.toString()}`, { credentials: "include" });
      const j = await (r.ok ? r.json() : null);
      if (!j?.data || !Array.isArray(j.data)) return;
      const items = j.data as AdminTemple[];
      if (typeof j.meta?.total === "number") setTemplesTotal(j.meta.total);
      setTemples((prev) => {
        if (!append) return items;
        const existing = new Set(prev.map((t) => t.slug));
        return [...prev, ...items.filter((t) => !existing.has(t.slug))];
      });
      const next = (j.meta?.nextCursor as string | null) ?? null;
      templesCursorRef.current = next;
      setTemplesCursor(next);
      setTemplesHasMore(Boolean(j.meta?.hasMore));
    } catch {
      // best-effort; seeds remain visible
    } finally {
      setTemplesLoading(false);
    }
  }, []);

  const refreshTemples = useCallback((stateSlug: string = "all", search: string = "") => {
    templesScopeRef.current = stateSlug;
    setTemplesScope(stateSlug);
    templesSearchRef.current = search;
    templesCursorRef.current = null;
    setTemplesCursor(null);
    void fetchTemplePage(stateSlug, null, false);
  }, [fetchTemplePage]);

  const loadMoreTemples = useCallback(() => {
    const cursor = templesCursorRef.current;
    if (!cursor) return;
    void fetchTemplePage(templesScopeRef.current, cursor, true);
  }, [fetchTemplePage]);

  // Rehydrate via admin API routes (client→API→service) safely without importing pg/node drivers in the browser
  useEffect(() => {
    let cancelled = false;
    void cancelled;

    // 1. Temples from /api/v1/admin/temples (all states, first page for review)
    void fetchTemplePage("all", null, false);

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
                name: { en: d.name?.en || d.nameEn || d.name_en || slug, te: d.name?.te || d.nameTe || d.name_te || "" },
                stateSlug: d.stateSlug || d.state_slug || "unknown",
                headquarters: d.name?.en || slug,
                geographicalRegion: "",
                rivers: [],
                culturalSummary: "",
                culturalSummaryTe: undefined,
                historicalSignificance: "",
                templeCount: d.templeCount ?? 0,
                coordinates: d.centroid ? { lat: d.centroid.latitude ?? 0, lng: d.centroid.longitude ?? 0 } : { lat: 0, lng: 0 },
                status: "active",
                updatedAt: new Date().toISOString(),
              });
            }
          }
          return Array.from(bySlug.values());
        });
      })
      .catch(() => {});

    // 2a. Global published count (the loaded review page is mostly drafts;
    // without this the topbar reads "0 / N Published" forever).
    fetch("/api/v1/admin/temples?status=published&limit=1", { credentials: "include" })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        if (cancelled || typeof j?.meta?.total !== "number") return;
        setPublishedTotal(j.meta.total);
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
            .map((s) => ({ slug: s.slug, name: s.name?.en || s.slug }))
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
            bySlug.set(r.slug, existing ? { ...existing, ...r } : (r as AdminPilgrimageRoute));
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
          return Array.from(byId.values()).sort((a, b) => (b.timestamp ?? "").localeCompare(a.timestamp ?? ""));
        });
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, []);

  // Save to localStorage when state changes after initial hydration
  useEffect(() => {
    if (!isHydrated) return;
    try {
      localStorage.setItem(STORAGE_KEYS.TEMPLES, JSON.stringify(temples));
      localStorage.setItem(STORAGE_KEYS.DISTRICTS, JSON.stringify(districts));
      localStorage.setItem(STORAGE_KEYS.ROUTES, JSON.stringify(routes));
      localStorage.setItem(STORAGE_KEYS.SOURCES, JSON.stringify(sources));
      localStorage.setItem(STORAGE_KEYS.CORRECTIONS, JSON.stringify(corrections));
      localStorage.setItem(STORAGE_KEYS.AUDIT, JSON.stringify(auditLogs));
      localStorage.setItem(STORAGE_KEYS.MEDIA, JSON.stringify(mediaAssets));
    } catch (err) {
      console.warn("Could not write to localStorage:", err);
    }
  }, [isHydrated, temples, districts, routes, sources, corrections, auditLogs, mediaAssets]);

  const showToast = useCallback((message: string, type: "success" | "error" | "info" = "success") => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, message, type, timestamp: Date.now() }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  }, []);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addAuditLog = useCallback(
    (
      action: AdminAuditEvent["action"],
      entityType: AdminAuditEvent["entityType"],
      entityId: string,
      entityName: string,
      summary: string,
      diffBefore?: unknown,
      diffAfter?: unknown
    ) => {
      const newEvent: AdminAuditEvent = {
        id: `aud-${Date.now()}`,
        timestamp: new Date().toISOString(),
        actor: { name: "Editorial Admin", email: "editor@dvara.heritage.in", role: "Administrator" },
        action,
        entityType,
        entityId,
        entityName,
        summary,
        diffBefore,
        diffAfter,
        ipAddress: "127.0.0.1",
      };
      setAuditLogs((prev) => [newEvent, ...prev]);
    },
    []
  );

  // Temple Actions — all mutations persist via the admin API first (fail
  // closed: on API failure local state is untouched and an error toasts).
  async function apiTemple(method: string, url: string, body?: unknown): Promise<any | null> {
    try {
      const r = await fetch(url, {
        method,
        credentials: "include",
        headers: { "content-type": "application/json" },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      const j = await r.json().catch(() => null);
      if (!r.ok || !j?.success) {
        return null;
      }
      return j.data ?? null;
    } catch {
      return null;
    }
  }

  const addTemple = useCallback(
    (templeData: Omit<AdminTemple, "id" | "updatedAt">): AdminTemple => {
      const fallback: AdminTemple = {
        ...templeData,
        id: templeData.slug || `temple-${Date.now()}`,
        updatedAt: new Date().toISOString(),
      };
      void (async () => {
        const created = await apiTemple("POST", "/api/v1/admin/temples", templeData);
        if (!created) {
          showToast(`Failed to save "${templeData.name.en}" — server rejected the record`, "error");
          return;
        }
        setTemples((prev) => [created as AdminTemple, ...prev]);
        addAuditLog("CREATE", "temple", (created as AdminTemple).slug, (created as AdminTemple).name.en, `Added new temple record: ${(created as AdminTemple).name.en}`);
        showToast(`Created temple record: "${(created as AdminTemple).name.en}"`, "success");
      })();
      return fallback;
    },
    [addAuditLog, showToast]
  );

  const updateTemple = useCallback(
    (slug: string, updates: Partial<AdminTemple>) => {
      const target = temples.find((t) => t.slug === slug);
      void (async () => {
        const saved = target?.id
          ? await apiTemple("PUT", `/api/v1/admin/temples/${encodeURIComponent(target.id)}`, updates)
          : null;
        if (!saved) {
          showToast(`Failed to save changes — server rejected the update`, "error");
          return;
        }
        setTemples((prev) =>
          prev.map((t) => (t.slug === slug ? { ...(saved as AdminTemple), slug: t.slug } : t))
        );
        addAuditLog("UPDATE", "temple", slug, (saved as AdminTemple).name?.en ?? slug, `Updated temple details`, target, updates);
        showToast(`Updated temple record successfully`, "success");
      })();
    },
    [temples, addAuditLog, showToast]
  );

  const deleteTemple = useCallback(
    (slug: string) => {
      // No hard-delete endpoint: archive instead (reversible, keeps evidence).
      const target = temples.find((t) => t.slug === slug);
      if (!target?.id) return;
      void (async () => {
        const saved = await apiTemple("PUT", `/api/v1/admin/temples/${encodeURIComponent(target.id)}`, { status: "archived" });
        if (!saved) {
          showToast(`Failed to archive "${target.name.en}"`, "error");
          return;
        }
        setTemples((prev) =>
          prev.map((t) => (t.slug === slug ? { ...t, status: "archived" as AdminTemple["status"], updatedAt: new Date().toISOString() } : t))
        );
        addAuditLog("DELETE", "temple", slug, target.name.en, `Archived temple record: ${target.name.en}`);
        showToast(`Archived temple: "${target.name.en}" (reversible via status)`, "info");
      })();
    },
    [temples, addAuditLog, showToast]
  );

  const toggleTempleStatus = useCallback(
    (slug: string, newStatus: AdminTemple["status"]) => {
      // No optimistic update: local state changes only after the server
      // confirms, so a failed gate can never look published.
      const target = temples.find((t) => t.slug === slug);
      if (!target?.id) return;
      const was = target.status;
      void (async () => {
        let ok = false;
        if (newStatus === "published") {
          const res = await apiTemple("POST", `/api/v1/admin/temples/${encodeURIComponent(target.id)}/publish`, {
            reason: "Approved in admin review queue",
          });
          ok = !!res;
          if (!res) {
            showToast(`Publish blocked — see server response`, "error");
          }
        } else if (was === "published" && newStatus === "draft") {
          ok = !!(await apiTemple("POST", `/api/v1/admin/temples/${encodeURIComponent(target.id)}/unpublish`, {
            reason: "Returned to drafts from admin review queue",
          }));
        } else {
          ok = !!(await apiTemple("PUT", `/api/v1/admin/temples/${encodeURIComponent(target.id)}`, { status: newStatus }));
        }
        if (!ok) {
          showToast(`Status change to ${newStatus.replace(/_/g, " ")} failed on server`, "error");
          return;
        }
        // Keep the global published counter in step with review actions.
        if (newStatus === "published" && was !== "published") {
          setPublishedTotal((p) => (p >= 0 ? p + 1 : p));
        } else if (was === "published" && newStatus !== "published") {
          setPublishedTotal((p) => (p > 0 ? p - 1 : p));
        }
        setTemples((prev) =>
          prev.map((t) => {
            if (t.slug === slug) {
              const actionType = newStatus === "published" ? "PUBLISH" : newStatus === "draft" ? "UNPUBLISH" : "STATUS_CHANGE";
              addAuditLog(actionType, "temple", slug, t.name.en, `Changed status of "${t.name.en}" to ${newStatus}`);
              return { ...t, status: newStatus, updatedAt: new Date().toISOString() };
            }
            return t;
          })
        );
        showToast(`Status updated to ${newStatus.replace(/_/g, " ")}`, "success");
      })();
    },
    [temples, addAuditLog, showToast]
  );

  // District Actions
  const updateDistrict = useCallback(
    (slug: string, updates: Partial<AdminDistrict>) => {
      setDistricts((prev) =>
        prev.map((d) => {
          if (d.slug === slug) {
            const updated = { ...d, ...updates, updatedAt: new Date().toISOString() };
            addAuditLog("UPDATE", "district", slug, updated.name.en, `Updated cultural summary/details for district ${updated.name.en}`);
            return updated;
          }
          return d;
        })
      );
      showToast(`Updated district: "${slug}"`, "success");
    },
    [addAuditLog, showToast]
  );

  // Route Actions
  const addRoute = useCallback(
    (routeData: Omit<AdminPilgrimageRoute, "id" | "updatedAt">): AdminPilgrimageRoute => {
      const newRoute: AdminPilgrimageRoute = {
        ...routeData,
        id: routeData.slug || `route-${Date.now()}`,
        updatedAt: new Date().toISOString(),
      };
      setRoutes((prev) => [newRoute, ...prev]);
      addAuditLog("CREATE", "route", newRoute.slug, newRoute.title.en, `Created new pilgrimage circuit: ${newRoute.title.en}`);
      showToast(`Created circuit: "${newRoute.title.en}"`, "success");
      return newRoute;
    },
    [addAuditLog, showToast]
  );

  const updateRoute = useCallback(
    (slug: string, updates: Partial<AdminPilgrimageRoute>) => {
      setRoutes((prev) =>
        prev.map((r) => {
          if (r.slug === slug) {
            const updated = { ...r, ...updates, updatedAt: new Date().toISOString() };
            addAuditLog("UPDATE", "route", slug, updated.title.en, `Updated circuit waypoints/details for ${updated.title.en}`);
            return updated;
          }
          return r;
        })
      );
      showToast(`Updated circuit successfully`, "success");
    },
    [addAuditLog, showToast]
  );

  const deleteRoute = useCallback(
    (slug: string) => {
      const target = routes.find((r) => r.slug === slug);
      if (!target) return;
      setRoutes((prev) => prev.filter((r) => r.slug !== slug));
      addAuditLog("DELETE", "route", slug, target.title.en, `Deleted pilgrimage circuit: ${target.title.en}`);
      showToast(`Deleted circuit: "${target.title.en}"`, "info");
    },
    [routes, addAuditLog, showToast]
  );

  // Source Actions
  const addSource = useCallback(
    (sourceData: Omit<AdminSourceCitation, "id" | "updatedAt">): AdminSourceCitation => {
      const newSource: AdminSourceCitation = {
        ...sourceData,
        id: `src-${Date.now()}`,
        updatedAt: new Date().toISOString(),
      };
      setSources((prev) => [newSource, ...prev]);
      addAuditLog("CREATE", "source", newSource.id, newSource.title, `Registered source citation: ${newSource.title}`);
      showToast(`Added source: "${newSource.title}"`, "success");
      return newSource;
    },
    [addAuditLog, showToast]
  );

  const updateSource = useCallback(
    (id: string, updates: Partial<AdminSourceCitation>) => {
      setSources((prev) =>
        prev.map((s) => {
          if (s.id === id) {
            const updated = { ...s, ...updates, updatedAt: new Date().toISOString() };
            addAuditLog("UPDATE", "source", id, updated.title, `Updated source citation ${updated.title}`);
            return updated;
          }
          return s;
        })
      );
      showToast(`Updated source citation`, "success");
    },
    [addAuditLog, showToast]
  );

  const deleteSource = useCallback(
    (id: string) => {
      const target = sources.find((s) => s.id === id);
      if (!target) return;
      setSources((prev) => prev.filter((s) => s.id !== id));
      addAuditLog("DELETE", "source", id, target.title, `Deleted source citation: ${target.title}`);
      showToast(`Deleted source: "${target.title}"`, "info");
    },
    [sources, addAuditLog, showToast]
  );

  // Correction Actions
  const approveCorrection = useCallback(
    (id: string, adminNotes?: string) => {
      const target = corrections.find((c) => c.id === id);
      if (!target) return;

      setCorrections((prev) =>
        prev.map((c) =>
          c.id === id
            ? { ...c, status: "approved", adminNotes: adminNotes ?? c.adminNotes, updatedAt: new Date().toISOString() }
            : c
        )
      );

      // Optionally apply changes to temple if category matches
      if (target.templeSlug) {
        setTemples((prev) =>
          prev.map((t) => {
            if (t.slug === target.templeSlug) {
              const updated = { ...t };
              if (target.category === "sthala_purana") {
                updated.sthalaPurana = target.proposedChanges;
              } else if (target.category === "logistics") {
                updated.logistics.timings = target.proposedChanges;
              }
              updated.updatedAt = new Date().toISOString();
              return updated;
            }
            return t;
          })
        );
      }

      addAuditLog("APPROVE_CORRECTION", "correction", id, target.templeName, `Approved community correction for ${target.templeName} submitted by ${target.submittedBy}`);
      showToast(`Approved and applied correction for ${target.templeName}`, "success");
    },
    [corrections, addAuditLog, showToast]
  );

  const rejectCorrection = useCallback(
    (id: string, reason: string, adminNotes?: string) => {
      const target = corrections.find((c) => c.id === id);
      if (!target) return;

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
            : c
        )
      );

      addAuditLog("REJECT_CORRECTION", "correction", id, target.templeName, `Rejected correction for ${target.templeName}. Reason: ${reason}`);
      showToast(`Rejected correction submission`, "info");
    },
    [corrections, addAuditLog, showToast]
  );

  const markCorrectionInReview = useCallback(
    (id: string, adminNotes?: string) => {
      const target = corrections.find((c) => c.id === id);
      if (!target) return;

      setCorrections((prev) =>
        prev.map((c) =>
          c.id === id
            ? { ...c, status: "in_review", adminNotes: adminNotes ?? c.adminNotes, updatedAt: new Date().toISOString() }
            : c
        )
      );

      addAuditLog("STATUS_CHANGE", "correction", id, target.templeName, `Assigned correction for ${target.templeName} to active review`);
      showToast(`Marked correction as In Review`, "info");
    },
    [corrections, addAuditLog, showToast]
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
      addAuditLog("CREATE", "media", newMedia.id, newMedia.title, `Uploaded and registered media asset: ${newMedia.title}`);
      showToast(`Uploaded media: "${newMedia.title}"`, "success");
      return newMedia;
    },
    [addAuditLog, showToast]
  );

  const updateMedia = useCallback(
    (id: string, updates: Partial<AdminMediaItem>) => {
      setMediaAssets((prev) =>
        prev.map((m) => {
          if (m.id === id) {
            const updated = { ...m, ...updates };
            addAuditLog("UPDATE", "media", id, updated.title, `Updated metadata for media asset ${updated.title}`);
            return updated;
          }
          return m;
        })
      );
      showToast(`Updated media metadata`, "success");
    },
    [addAuditLog, showToast]
  );

  const deleteMedia = useCallback(
    (id: string) => {
      const target = mediaAssets.find((m) => m.id === id);
      if (!target) return;
      setMediaAssets((prev) => prev.filter((m) => m.id !== id));
      addAuditLog("DELETE", "media", id, target.title, `Deleted media asset: ${target.title}`);
      showToast(`Deleted media asset: "${target.title}"`, "info");
    },
    [mediaAssets, addAuditLog, showToast]
  );

  const resetToSeedData = useCallback(() => {
    setTemples(INITIAL_TEMPLES);
    setDistricts(INITIAL_DISTRICTS);
    setRoutes(INITIAL_ROUTES);
    setSources(INITIAL_SOURCES);
    setCorrections(INITIAL_CORRECTIONS);
    setAuditLogs(INITIAL_AUDIT_EVENTS);
    setMediaAssets(INITIAL_MEDIA);
    showToast("Reset admin workbench to initial seed data", "info");
  }, [showToast]);

  // Derived Stats
  const stats = useMemo(() => {
    return {
      totalTemples: templesTotal > 0 ? templesTotal : temples.length,
      publishedTemples: publishedTotal >= 0 ? publishedTotal : temples.filter((t) => t.status === "published").length,
      draftTemples: temples.filter((t) => t.status === "draft").length,
      reviewTemples: temples.filter((t) => t.status === "review").length,
      needsSourcesTemples: temples.filter((t) => t.status === "needs_sources").length,
      totalDistricts: districts.length,
      totalRoutes: routes.length,
      pendingCorrections: corrections.filter((c) => c.status === "pending").length,
      inReviewCorrections: corrections.filter((c) => c.status === "in_review").length,
      totalSources: sources.length,
      totalMedia: mediaAssets.length,
    };
  }, [temples, districts, routes, corrections, sources, mediaAssets, templesTotal, publishedTotal]);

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
      loadMoreTemples,
      templesHasMore,
      templesLoading,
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
      loadMoreTemples,
      templesHasMore,
      templesLoading,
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
    ]
  );

  return <AdminContext.Provider value={value}>{children}</AdminContext.Provider>;
}

export function useAdmin() {
  const context = useContext(AdminContext);
  if (!context) {
    throw new Error("useAdmin must be used within an AdminProvider");
  }
  return context;
}
