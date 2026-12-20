"use client";

import React, { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAdmin } from "@/lib/admin/admin-context";
import { AdminTemple } from "@/lib/admin/admin-data";
import { TempleEditorForm } from "@/components/admin/TempleEditorForm";
import { AdminModal } from "../ui";
import { InlineFeedbackBanner } from "@/components/feedback/InlineFeedbackBanner";
import {
  AlertCircle,
  AlertTriangle,
  Edit2,
  Landmark,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
} from "lucide-react";

const VALID_STATUSES = new Set([
  "published",
  "review",
  "draft",
  "needs_sources",
  "ready_to_publish",
  "archived",
]);

function AdminTemplesContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const {
    temples,
    districts,
    deleteTemple,
    toggleTempleStatus,
    refreshTemples,
    loadMoreTemples,
    templesHasMore,
    templesLoading,
    templesError,
    templesTotal,
    allStates,
  } = useAdmin();

  // Filter States
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDistrict, setSelectedDistrict] = useState<string>("all");
  const [selectedDeity, setSelectedDeity] = useState<string>("all");
  const [selectedTradition, setSelectedTradition] = useState<string>("all");
  const [selectedStatus, setSelectedStatus] = useState<string>(() => {
    const paramStatus = searchParams.get("status");
    return paramStatus && VALID_STATUSES.has(paramStatus) ? paramStatus : "all";
  });
  const [selectedState, setSelectedState] = useState<string>("all");

  // Server-side search (debounced)
  const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const selectedStateRef = useRef(selectedState);
  useEffect(() => {
    selectedStateRef.current = selectedState;
  }, [selectedState]);

  const onSearchChange = (q: string) => {
    setSearchQuery(q);
    if (searchTimer.current) clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(
      () => refreshTemples(selectedStateRef.current, q),
      600,
    );
  };

  const [sortBy, setSortBy] = useState<
    "name" | "district" | "century" | "updated"
  >("name");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");

  // Slide-over Editor State
  const [editorMode, setEditorMode] = useState<"create" | "edit" | null>(() =>
    searchParams.get("action") === "new" ? "create" : null,
  );
  const [editingTemple, setEditingTemple] = useState<AdminTemple | null>(null);

  // Archive Confirmation Modal State
  const [deletingTemple, setDeletingTemple] = useState<AdminTemple | null>(
    null,
  );
  const [isArchiving, setIsArchiving] = useState(false);
  const [archiveError, setArchiveError] = useState<string | null>(null);

  // Sync URL query params (?status=... and ?action=new) on navigation
  const searchParamsKey = searchParams.toString();
  const [prevSearchParamsKey, setPrevSearchParamsKey] =
    useState(searchParamsKey);
  if (prevSearchParamsKey !== searchParamsKey) {
    setPrevSearchParamsKey(searchParamsKey);
    const paramStatus = searchParams.get("status");
    if (paramStatus && VALID_STATUSES.has(paramStatus)) {
      setSelectedStatus(paramStatus);
    }
    if (searchParams.get("action") === "new") {
      setEditingTemple(null);
      setEditorMode("create");
    }
  }

  const openCreateEditor = () => {
    setEditingTemple(null);
    setEditorMode("create");
  };

  const openEditEditor = (temple: AdminTemple) => {
    setEditingTemple(temple);
    setEditorMode("edit");
  };

  const closeEditor = () => {
    setEditorMode(null);
    setEditingTemple(null);
    if (searchParams.get("action") === "new") {
      const next = new URLSearchParams(searchParams.toString());
      next.delete("action");
      const qs = next.toString();
      router.replace(qs ? `/admin/temples?${qs}` : "/admin/temples");
    }
  };

  const clearAllFilters = () => {
    if (searchTimer.current) clearTimeout(searchTimer.current);
    setSearchQuery("");
    setSelectedState("all");
    setSelectedDistrict("all");
    setSelectedDeity("all");
    setSelectedTradition("all");
    setSelectedStatus("all");
    refreshTemples("all", "");
    if (searchParams.toString()) {
      router.replace("/admin/temples");
    }
  };

  const hasActiveFilters =
    Boolean(searchQuery.trim()) ||
    selectedState !== "all" ||
    selectedDistrict !== "all" ||
    selectedDeity !== "all" ||
    selectedTradition !== "all" ||
    selectedStatus !== "all";

  const handleConfirmArchive = async () => {
    if (!deletingTemple || isArchiving) return;
    setIsArchiving(true);
    setArchiveError(null);
    try {
      const res = await deleteTemple(deletingTemple.slug || deletingTemple.id);
      if (!res.ok) {
        setArchiveError(res.error || "Failed to archive temple record.");
        return;
      }
      if (
        editingTemple &&
        (editingTemple.id === deletingTemple.id ||
          editingTemple.slug === deletingTemple.slug)
      ) {
        closeEditor();
      }
      setDeletingTemple(null);
    } finally {
      setIsArchiving(false);
    }
  };

  // Filtered & Sorted Temples
  const filteredTemples = useMemo(() => {
    return temples
      .filter((t) => {
        const q = searchQuery.trim().toLowerCase();
        const matchesSearch =
          q === "" ||
          t.name.en.toLowerCase().includes(q) ||
          (t.name.te || "").includes(searchQuery.trim()) ||
          t.primaryDeity.toLowerCase().includes(q) ||
          (t.dynasty || "").toLowerCase().includes(q) ||
          (t.districtName || "").toLowerCase().includes(q) ||
          (t.locality?.en || "").toLowerCase().includes(q);

        const matchesDistrict =
          selectedDistrict === "all" || t.districtSlug === selectedDistrict;
        const matchesDeity =
          selectedDeity === "all" ||
          t.primaryDeity.toLowerCase() === selectedDeity.toLowerCase();
        const matchesTradition =
          selectedTradition === "all" ||
          (t.tradition || "")
            .toLowerCase()
            .includes(selectedTradition.toLowerCase());
        const matchesStatus =
          selectedStatus === "all" || t.status === selectedStatus;
        const matchesState =
          selectedState === "all" || t.stateSlug === selectedState;

        return (
          matchesSearch &&
          matchesDistrict &&
          matchesDeity &&
          matchesTradition &&
          matchesStatus &&
          matchesState
        );
      })
      .sort((a, b) => {
        let comparison = 0;
        if (sortBy === "name") {
          comparison = a.name.en.localeCompare(b.name.en);
        } else if (sortBy === "district") {
          comparison = (a.districtName || "").localeCompare(
            b.districtName || "",
          );
        } else if (sortBy === "century") {
          comparison = (a.centuryCe || 0) - (b.centuryCe || 0);
        } else {
          comparison =
            new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
        }
        return sortOrder === "asc" ? comparison : -comparison;
      });
  }, [
    temples,
    searchQuery,
    selectedDistrict,
    selectedDeity,
    selectedTradition,
    selectedStatus,
    selectedState,
    sortBy,
    sortOrder,
  ]);

  const statesList = useMemo(
    () =>
      allStates.length > 0
        ? allStates
        : Array.from(new Set(temples.map((t) => t.stateSlug).filter(Boolean)))
            .sort()
            .map((s) => ({ slug: s, name: s })),
    [allStates, temples],
  );

  const deitiesList = [
    "Vishnu",
    "Shiva",
    "Shakti",
    "Narasimha",
    "Sun",
    "Rama",
    "Ganapati",
    "Hanuman",
  ];
  const traditionsList = [
    "Shaiva",
    "Vaishnava",
    "Shakta",
    "Smarta",
    "Surya",
    "Ganapatya",
  ];
  const statusesList = [
    { label: "All Statuses", value: "all" },
    { label: "In Editorial Review", value: "review" },
    { label: "Published", value: "published" },
    { label: "Draft", value: "draft" },
    { label: "Needs Sources", value: "needs_sources" },
    { label: "Archived", value: "archived" },
  ];

  const statusBadges: Record<
    string,
    { bg: string; text: string; border: string }
  > = {
    published: {
      bg: "rgba(22, 163, 74, 0.1)",
      text: "var(--color-status-verified)",
      border: "rgba(22, 163, 74, 0.3)",
    },
    review: {
      bg: "rgba(231, 168, 42, 0.18)",
      text: "var(--color-accent-brass)",
      border: "rgba(183, 123, 54, 0.4)",
    },
    draft: {
      bg: "rgba(116, 95, 75, 0.1)",
      text: "var(--color-text-muted)",
      border: "rgba(116, 95, 75, 0.3)",
    },
    needs_sources: {
      bg: "rgba(217, 119, 6, 0.12)",
      text: "var(--color-status-unverified)",
      border: "rgba(217, 119, 6, 0.35)",
    },
    ready_to_publish: {
      bg: "rgba(2, 132, 199, 0.1)",
      text: "var(--color-map-water)",
      border: "rgba(2, 132, 199, 0.3)",
    },
    archived: {
      bg: "rgba(116, 95, 75, 0.1)",
      text: "var(--color-text-muted)",
      border: "rgba(116, 95, 75, 0.3)",
    },
  };

  return (
    <div className="flex flex-col lg:flex-row gap-6 items-start">
      {/* Main Catalog Column */}
      <div className="flex-1 min-w-0 w-full space-y-5">
        {/* Header Row */}
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div>
            <h1 className="m-0 text-[28px] font-normal text-text-primary font-telugu">
              Temple Catalog
            </h1>
            <p className="m-0 mt-1 text-[13px] text-text-muted">
              Review, edit, and publish verified temple records across India.
            </p>
          </div>

          <button
            type="button"
            onClick={openCreateEditor}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-accent text-surface border-0 text-[13px] font-semibold cursor-pointer shadow-[0_2px_6px_rgba(164,35,58,0.2)] hover:bg-accent-strong transition-colors shrink-0"
          >
            <Plus size={16} />
            <span>New Temple Record</span>
          </button>
        </div>

        {/* Inline Server Load Error Banner */}
        {templesError && (
          <div
            role="alert"
            className="p-4 rounded-md bg-[rgba(164,35,58,0.08)] border border-[rgba(164,35,58,0.35)] flex items-center justify-between gap-4 flex-wrap"
          >
            <div className="flex items-start gap-2.5 min-w-0">
              <AlertCircle size={18} className="text-accent shrink-0 mt-0.5" />
              <div className="text-[13px] text-accent-strong">
                <strong className="font-bold">
                  Unable to load temple records:
                </strong>{" "}
                {templesError}
              </div>
            </div>
            <button
              type="button"
              onClick={() => refreshTemples(selectedState, searchQuery)}
              disabled={templesLoading}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm bg-accent text-surface border-0 text-xs font-semibold cursor-pointer hover:bg-accent-strong disabled:opacity-50"
            >
              <RefreshCw size={13} />
              <span>Retry</span>
            </button>
          </div>
        )}

        {/* Compact Triage Filter Bar */}
        <section className="bg-surface border border-border rounded-lg p-3.5 space-y-3">
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Search Input */}
            <div className="relative flex-1 min-w-[200px]">
              <Search
                size={15}
                className="text-text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              />
              <input
                type="text"
                placeholder="Search temple, deity, or taluk..."
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                className="w-full pl-9 pr-8 py-1.5 rounded-md bg-canvas border border-border text-[13px] text-text-primary placeholder:text-text-muted focus:outline-none focus:border-accent"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onSearchChange("")}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 bg-transparent border-0 p-0 text-text-muted cursor-pointer"
                >
                  <X size={14} />
                </button>
              )}
            </div>

            {/* State Dropdown */}
            <select
              aria-label="Filter by State"
              value={selectedState}
              onChange={(e) => {
                setSelectedState(e.target.value);
                refreshTemples(e.target.value, searchQuery);
              }}
              className="px-3 py-1.5 rounded-md bg-canvas border border-border text-[13px] text-text-primary cursor-pointer"
            >
              <option value="all">All States ({statesList.length})</option>
              {statesList.map((s) => (
                <option key={s.slug} value={s.slug}>
                  {s.name}
                </option>
              ))}
            </select>

            {/* Status Dropdown */}
            <select
              aria-label="Filter by Status"
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="px-3 py-1.5 rounded-md bg-canvas border border-border text-[13px] text-text-primary cursor-pointer"
            >
              {statusesList.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>

            {/* District Dropdown */}
            <select
              aria-label="Filter by District"
              value={selectedDistrict}
              onChange={(e) => setSelectedDistrict(e.target.value)}
              className="px-3 py-1.5 rounded-md bg-canvas border border-border text-[13px] text-text-primary cursor-pointer"
            >
              <option value="all">All Districts</option>
              {districts.map((d) => (
                <option key={d.slug} value={d.slug}>
                  {d.name.en}
                </option>
              ))}
            </select>

            {/* Deity Dropdown */}
            <select
              aria-label="Filter by Deity"
              value={selectedDeity}
              onChange={(e) => setSelectedDeity(e.target.value)}
              className="px-3 py-1.5 rounded-md bg-canvas border border-border text-[13px] text-text-primary cursor-pointer"
            >
              <option value="all">All Deities</option>
              {deitiesList.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>

            {/* Tradition Dropdown */}
            <select
              aria-label="Filter by Tradition"
              value={selectedTradition}
              onChange={(e) => setSelectedTradition(e.target.value)}
              className="px-3 py-1.5 rounded-md bg-canvas border border-border text-[13px] text-text-primary cursor-pointer"
            >
              <option value="all">All Traditions</option>
              {traditionsList.map((tr) => (
                <option key={tr} value={tr}>
                  {tr}
                </option>
              ))}
            </select>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearAllFilters}
                className="px-2.5 py-1.5 rounded-md bg-transparent border border-border text-xs font-semibold text-accent cursor-pointer hover:bg-surface-alt transition-colors"
              >
                Clear Filters
              </button>
            )}
          </div>

          <div className="flex items-center justify-between gap-3 flex-wrap text-xs text-text-muted">
            <span>
              {templesLoading && temples.length === 0 ? (
                "Loading temple records…"
              ) : (
                <>
                  Showing{" "}
                  <strong className="text-text-primary">
                    {filteredTemples.length}
                  </strong>{" "}
                  of {temples.length} loaded
                  {templesTotal > temples.length
                    ? ` (${templesTotal.toLocaleString("en-IN")} total in catalog)`
                    : " temple records"}
                </>
              )}
              {templesHasMore && (
                <button
                  type="button"
                  onClick={loadMoreTemples}
                  disabled={templesLoading}
                  className="ml-2.5 px-2.5 py-1 rounded-sm border border-border bg-surface-alt font-semibold text-xs text-text-primary cursor-pointer disabled:opacity-50"
                >
                  {templesLoading ? "Loading…" : "Load more"}
                </button>
              )}
            </span>

            <div className="flex items-center gap-1.5">
              <span>Sort:</span>
              {(["name", "century", "updated"] as const).map((field) => (
                <button
                  key={field}
                  type="button"
                  onClick={() => {
                    if (sortBy === field)
                      setSortOrder(sortOrder === "asc" ? "desc" : "asc");
                    else setSortBy(field);
                  }}
                  className={`px-2 py-0.5 rounded-sm border border-border text-[11px] cursor-pointer ${
                    sortBy === field
                      ? "bg-surface-alt font-bold text-text-primary"
                      : "bg-transparent font-medium text-text-muted"
                  }`}
                >
                  {field === "name"
                    ? "Name"
                    : field === "century"
                      ? "Century"
                      : "Recent"}{" "}
                  {sortBy === field ? (sortOrder === "asc" ? "↑" : "↓") : ""}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Main Temple Table */}
        {filteredTemples.length === 0 ? (
          <div className="p-12 text-center bg-surface border border-border rounded-lg">
            <Landmark
              size={36}
              className="text-[var(--color-border-strong)] mx-auto mb-3"
            />
            <h2 className="m-0 mb-1.5 text-base font-semibold text-text-primary">
              {templesLoading
                ? "Loading temples…"
                : "No temples match your filter"}
            </h2>
            <p className="m-0 mb-4 text-[13px] text-text-muted">
              {templesError
                ? "Fix the connection issue above and click Retry."
                : "Try broadening your search query or clear existing filter criteria."}
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearAllFilters}
                className="px-4 py-2 rounded-md bg-accent text-surface border-0 text-[13px] font-semibold cursor-pointer hover:bg-accent-strong"
              >
                Clear Filters
              </button>
            )}
          </div>
        ) : (
          <section className="bg-surface border border-border rounded-lg overflow-hidden shadow-[0_1px_4px_rgba(51,40,32,0.05)]">
            <div className="admin-records-scroll overflow-x-auto">
              <table className="admin-records-table w-full text-left border-collapse">
                <thead>
                  <tr className="bg-surface-alt border-b border-border text-[11px] font-bold uppercase tracking-wider text-accent-brass">
                    <th className="py-3 px-4">Temple Name</th>
                    <th className="py-3 px-4">State &amp; District</th>
                    <th className="py-3 px-4">Primary Deity</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--color-surface-alt)]">
                  {filteredTemples.map((temple) => {
                    const statusStyle =
                      statusBadges[temple.status] || statusBadges.draft;
                    const isSelected =
                      editorMode === "edit" &&
                      editingTemple &&
                      (editingTemple.id === temple.id ||
                        editingTemple.slug === temple.slug);
                    const stateLabel =
                      allStates.find((s) => s.slug === temple.stateSlug)
                        ?.name ||
                      temple.stateSlug?.replace(/-/g, " ") ||
                      "";

                    return (
                      <tr
                        key={temple.id || temple.slug}
                        className={`transition-colors ${
                          isSelected
                            ? "bg-surface-alt"
                            : "hover:bg-[rgba(238,216,184,0.22)]"
                        }`}
                      >
                        <td className="py-3.5 px-4 min-w-[200px]">
                          <div className="font-semibold text-[14px] text-text-primary">
                            {temple.name.en}
                          </div>
                          <div className="text-[11px] text-text-muted mt-0.5">
                            {temple.slug}
                          </div>
                        </td>

                        <td className="py-3.5 px-4 text-[13px] text-text-muted">
                          <div className="font-medium text-text-primary">
                            {temple.districtName || "—"}
                          </div>
                          {stateLabel && (
                            <div className="text-[11px] capitalize">
                              {stateLabel}
                            </div>
                          )}
                        </td>

                        <td className="py-3.5 px-4 text-[13px] text-text-primary">
                          <div>{temple.primaryDeity}</div>
                          <div className="text-[11px] text-text-muted">
                            {temple.tradition}
                          </div>
                        </td>

                        <td className="py-3.5 px-4">
                          <select
                            aria-label={`Status for ${temple.name.en}`}
                            value={temple.status}
                            onChange={(e) => {
                              void toggleTempleStatus(
                                temple.slug || temple.id,
                                e.target.value as AdminTemple["status"],
                              );
                            }}
                            style={{
                              background: statusStyle.bg,
                              color: statusStyle.text,
                              borderColor: statusStyle.border,
                            }}
                            className="px-2.5 py-1 rounded-md border text-[11px] font-bold uppercase cursor-pointer outline-none"
                          >
                            <option value="published">Published</option>
                            <option value="review">In Editorial Review</option>
                            <option value="draft">Draft</option>
                            <option value="needs_sources">Needs Sources</option>
                            <option value="archived">Archived</option>
                          </select>
                        </td>

                        <td className="py-3.5 px-4 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEditEditor(temple)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-sm bg-canvas border border-border text-xs font-semibold text-text-primary cursor-pointer hover:bg-surface-alt transition-colors"
                            >
                              <Edit2 size={12} className="text-accent" />
                              <span>Edit</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                setArchiveError(null);
                                setDeletingTemple(temple);
                              }}
                              title="Archive temple record"
                              aria-label={`Archive ${temple.name.en}`}
                              className="p-1.5 rounded-sm bg-[rgba(164,35,58,0.08)] border border-[rgba(164,35,58,0.25)] text-accent cursor-pointer hover:bg-[rgba(164,35,58,0.16)] transition-colors"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </div>

      {/* Right Slide-Over Unified Temple Editor Panel */}
      {editorMode && (
        <aside
          aria-label={
            editorMode === "edit" ? "Edit Temple Record" : "New Temple Record"
          }
          className="w-full lg:w-[500px] xl:w-[520px] shrink-0 lg:sticky lg:top-20 lg:max-h-[calc(100vh-6rem)] rounded-lg border border-border shadow-[0_8px_30px_rgba(36,32,27,0.1)] overflow-hidden flex flex-col"
        >
          <TempleEditorForm
            key={
              editorMode === "edit"
                ? `edit-${editingTemple?.id ?? editingTemple?.slug ?? ""}`
                : `create-${selectedState}`
            }
            mode={editorMode}
            layout="drawer"
            initialTemple={editingTemple}
            defaultStateSlug={selectedState}
            onCancel={closeEditor}
            onSaved={() => closeEditor()}
            onArchive={
              editingTemple
                ? () => {
                    setArchiveError(null);
                    setDeletingTemple(editingTemple);
                  }
                : undefined
            }
          />
        </aside>
      )}

      {/* Archive Confirmation Modal */}
      <AdminModal
        open={Boolean(deletingTemple)}
        onOpenChange={(open) => {
          if (!open && !isArchiving) setDeletingTemple(null);
        }}
        title="Archive this temple?"
        titleIcon={<AlertTriangle size={20} className="text-accent shrink-0" />}
        maxWidth={440}
        showCloseButton={!isArchiving}
      >
        {deletingTemple && (
          <div className="p-6 space-y-4">
            <p className="m-0 text-[13px] leading-relaxed text-text-primary">
              <strong>&ldquo;{deletingTemple.name.en}&rdquo;</strong> will be
              archived and removed from the public atlas. Its inscriptions,
              timings, and sthala purana stay on file, and you can restore it by
              changing its status.
            </p>

            {archiveError && (
              <InlineFeedbackBanner
                variant="error"
                message={`Archive failed: ${archiveError}`}
                onDismiss={() => setArchiveError(null)}
              />
            )}

            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                disabled={isArchiving}
                onClick={() => setDeletingTemple(null)}
                className="px-3.5 py-2 rounded-sm bg-surface-alt border border-border text-[13px] text-text-primary cursor-pointer hover:bg-surface disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                disabled={isArchiving}
                onClick={() => void handleConfirmArchive()}
                className="px-4 py-2 rounded-sm bg-accent hover:bg-accent-strong text-surface border-0 text-[13px] font-semibold cursor-pointer disabled:opacity-50"
              >
                {isArchiving ? "Archiving…" : "Archive record"}
              </button>
            </div>
          </div>
        )}
      </AdminModal>
    </div>
  );
}

export default function AdminTemplesPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-sm text-text-muted">
          Loading temple catalog…
        </div>
      }
    >
      <AdminTemplesContent />
    </Suspense>
  );
}
