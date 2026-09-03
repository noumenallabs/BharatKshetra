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
  const [temples, setTemples] = useState<AdminTemple[]>(() => {
    if (typeof window === "undefined") return INITIAL_TEMPLES;
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.TEMPLES);
      return saved ? JSON.parse(saved) : INITIAL_TEMPLES;
    } catch {
      return INITIAL_TEMPLES;
    }
  });
  const [districts, setDistricts] = useState<AdminDistrict[]>(() => {
    if (typeof window === "undefined") return INITIAL_DISTRICTS;
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.DISTRICTS);
      return saved ? JSON.parse(saved) : INITIAL_DISTRICTS;
    } catch {
      return INITIAL_DISTRICTS;
    }
  });
  const [routes, setRoutes] = useState<AdminPilgrimageRoute[]>(() => {
    if (typeof window === "undefined") return INITIAL_ROUTES;
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.ROUTES);
      return saved ? JSON.parse(saved) : INITIAL_ROUTES;
    } catch {
      return INITIAL_ROUTES;
    }
  });
  const [sources, setSources] = useState<AdminSourceCitation[]>(() => {
    if (typeof window === "undefined") return INITIAL_SOURCES;
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.SOURCES);
      return saved ? JSON.parse(saved) : INITIAL_SOURCES;
    } catch {
      return INITIAL_SOURCES;
    }
  });
  const [corrections, setCorrections] = useState<AdminCorrectionSubmission[]>(() => {
    if (typeof window === "undefined") return INITIAL_CORRECTIONS;
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.CORRECTIONS);
      return saved ? JSON.parse(saved) : INITIAL_CORRECTIONS;
    } catch {
      return INITIAL_CORRECTIONS;
    }
  });
  const [auditLogs, setAuditLogs] = useState<AdminAuditEvent[]>(() => {
    if (typeof window === "undefined") return INITIAL_AUDIT_EVENTS;
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.AUDIT);
      return saved ? JSON.parse(saved) : INITIAL_AUDIT_EVENTS;
    } catch {
      return INITIAL_AUDIT_EVENTS;
    }
  });
  const [mediaAssets, setMediaAssets] = useState<AdminMediaItem[]>(() => {
    if (typeof window === "undefined") return INITIAL_MEDIA;
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.MEDIA);
      return saved ? JSON.parse(saved) : INITIAL_MEDIA;
    } catch {
      return INITIAL_MEDIA;
    }
  });
  const [toasts, setToasts] = useState<ToastNotification[]>([]);

  // Rehydrate via admin API routes (client→API→service) safely without importing pg/node drivers in the browser
  useEffect(() => {
    let cancelled = false;

    // 1. Temples from /api/v1/admin/temples
    fetch("/api/v1/admin/temples", { credentials: "include" })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        if (cancelled || !j?.data || !Array.isArray(j.data)) return;
        setTemples((prev) => {
          const existing = new Set(prev.map((t) => t.slug));
          const toAdd = (j.data as AdminTemple[]).filter((t) => !existing.has(t.slug));
          return toAdd.length ? [...prev, ...toAdd] : prev;
        });
      })
      .catch(() => {});

    // 2. Districts from /api/v1/districts
    fetch("/api/v1/districts")
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        if (cancelled || !j?.data || !Array.isArray(j.data)) return;
        setDistricts((prev) => {
          const bySlug = new Map(prev.map((d) => [d.slug, d]));
          for (const d of j.data) {
            const existing = bySlug.get(d.slug);
            if (existing) {
              bySlug.set(d.slug, {
                ...existing,
                templeCount: d.templeCount ?? existing.templeCount,
                name: { en: d.nameEn || d.name_en || existing.name.en, te: d.nameTe || d.name_te || existing.name.te },
              });
            }
          }
          return Array.from(bySlug.values());
        });
      })
      .catch(() => {});

    // 3. Routes from /api/v1/routes
    fetch("/api/v1/routes")
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        if (cancelled || !j?.data || !Array.isArray(j.data)) return;
        setRoutes((prev) => {
          const bySlug = new Map(prev.map((r) => [r.slug, r]));
          for (const r of j.data) bySlug.set(r.slug, r);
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

  // Save to localStorage when state changes
  useEffect(() => {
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
  }, [temples, districts, routes, sources, corrections, auditLogs, mediaAssets]);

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

  // Temple Actions
  const addTemple = useCallback(
    (templeData: Omit<AdminTemple, "id" | "updatedAt">): AdminTemple => {
      const newTemple: AdminTemple = {
        ...templeData,
        id: templeData.slug || `temple-${Date.now()}`,
        updatedAt: new Date().toISOString(),
      };
      setTemples((prev) => [newTemple, ...prev]);
      addAuditLog("CREATE", "temple", newTemple.slug, newTemple.name.en, `Added new temple record: ${newTemple.name.en}`);
      showToast(`Created temple record: "${newTemple.name.en}"`, "success");
      return newTemple;
    },
    [addAuditLog, showToast]
  );

  const updateTemple = useCallback(
    (slug: string, updates: Partial<AdminTemple>) => {
      setTemples((prev) =>
        prev.map((t) => {
          if (t.slug === slug) {
            const updated = { ...t, ...updates, updatedAt: new Date().toISOString() };
            addAuditLog("UPDATE", "temple", slug, updated.name.en, `Updated temple details for ${updated.name.en}`, t, updates);
            return updated;
          }
          return t;
        })
      );
      showToast(`Updated temple record successfully`, "success");
    },
    [addAuditLog, showToast]
  );

  const deleteTemple = useCallback(
    (slug: string) => {
      const target = temples.find((t) => t.slug === slug);
      if (!target) return;
      setTemples((prev) => prev.filter((t) => t.slug !== slug));
      addAuditLog("DELETE", "temple", slug, target.name.en, `Deleted temple record: ${target.name.en}`);
      showToast(`Deleted temple: "${target.name.en}"`, "info");
    },
    [temples, addAuditLog, showToast]
  );

  const toggleTempleStatus = useCallback(
    (slug: string, newStatus: AdminTemple["status"]) => {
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
    },
    [addAuditLog, showToast]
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
      totalTemples: temples.length,
      publishedTemples: temples.filter((t) => t.status === "published").length,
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
  }, [temples, districts, routes, corrections, sources, mediaAssets]);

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
