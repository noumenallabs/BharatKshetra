"use client";

import React, { useState } from "react";
import { useAdmin } from "@/lib/admin/admin-context";
import { NotSavedNotice } from "@/app/admin/ui";
import { AdminPilgrimageRoute, RouteWaypoint } from "@/lib/admin/admin-data";
import {
  Route,
  Plus,
  Edit2,
  Trash2,
  MapPin,
  Clock,
  ArrowUp,
  ArrowDown,
  X,
  Save,
  Compass,
  AlertTriangle,
  Sparkles,
  Layers,
} from "lucide-react";

export default function AdminRoutesPage() {
  const { routes, temples, addRoute, updateRoute, deleteRoute } = useAdmin();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingRoute, setEditingRoute] = useState<AdminPilgrimageRoute | null>(null);
  const [deletingRoute, setDeletingRoute] = useState<AdminPilgrimageRoute | null>(null);

  const [formData, setFormData] = useState<Partial<AdminPilgrimageRoute>>({
    title: { en: "", te: "" },
    slug: "",
    theme: "Shaiva Pilgrimage / Pancharama",
    geographicSpan: "",
    description: "",
    descriptionTe: "",
    totalDistanceKm: 300,
    estimatedDays: 2,
    transportAdvice: "",
    status: "published",
    waypoints: [],
  });

  const openCreateModal = () => {
    setEditingRoute(null);
    setFormData({
      title: { en: "", te: "" },
      slug: "",
      theme: "Heritage & Spiritual Circuit",
      geographicSpan: "Andhra Pradesh",
      description: "",
      descriptionTe: "",
      totalDistanceKm: 350,
      estimatedDays: 2,
      transportAdvice: "Dedicated bus / private vehicle recommended.",
      status: "draft",
      waypoints: [],
    });
    setIsModalOpen(true);
  };

  const openEditModal = (route: AdminPilgrimageRoute) => {
    setEditingRoute(route);
    setFormData(JSON.parse(JSON.stringify(route)));
    setIsModalOpen(true);
  };

  const handleAddWaypoint = (templeSlug: string) => {
    const temple = temples.find((t) => t.slug === templeSlug);
    if (!temple) return;

    const newWaypoint: RouteWaypoint = {
      templeId: temple.id,
      templeSlug: temple.slug,
      templeName: temple.name,
      districtName: temple.districtName,
      order: (formData.waypoints?.length || 0) + 1,
      recommendedStay: "3 Hours",
      coordinates: temple.coordinates,
      notes: `Darshan of ${temple.primaryDeity}.`,
    };

    setFormData({
      ...formData,
      waypoints: [...(formData.waypoints || []), newWaypoint],
    });
  };

  const handleMoveWaypoint = (index: number, direction: "up" | "down") => {
    if (!formData.waypoints) return;
    const items = [...formData.waypoints];
    const targetIndex = direction === "up" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= items.length) return;

    const temp = items[index];
    items[index] = items[targetIndex];
    items[targetIndex] = temp;

    // re-index order
    items.forEach((item, idx) => {
      item.order = idx + 1;
    });

    setFormData({ ...formData, waypoints: items });
  };

  const handleRemoveWaypoint = (index: number) => {
    if (!formData.waypoints) return;
    const items = formData.waypoints.filter((_, idx) => idx !== index);
    items.forEach((item, idx) => {
      item.order = idx + 1;
    });
    setFormData({ ...formData, waypoints: items });
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title?.en) {
      alert("Please provide the route title.");
      return;
    }

    const generatedSlug =
      formData.slug ||
      formData.title.en
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "");

    const payload: AdminPilgrimageRoute = {
      id: editingRoute ? editingRoute.id : `route-${Date.now()}`,
      slug: generatedSlug,
      title: { en: formData.title.en, te: formData.title.te || formData.title.en },
      theme: formData.theme || "Pilgrimage",
      geographicSpan: formData.geographicSpan || "Andhra Pradesh",
      description: formData.description || "Curated spiritual journey connecting key sacred spots.",
      descriptionTe: formData.descriptionTe,
      waypoints: formData.waypoints || [],
      totalDistanceKm: Number(formData.totalDistanceKm) || 250,
      estimatedDays: Number(formData.estimatedDays) || 2,
      transportAdvice: formData.transportAdvice,
      status: (formData.status as any) || "published",
      isFeatured: formData.isFeatured || false,
      updatedAt: new Date().toISOString(),
    };

    if (editingRoute) {
      updateRoute(editingRoute.slug, payload);
    } else {
      addRoute(payload);
    }

    setIsModalOpen(false);
  };

  return (
    <div className="max-w-[1200px]">
      {/* Header */}
      <div className="flex justify-between items-center mb-6 flex-wrap gap-4">
        <div>
          <h1 className="font-telugu text-[28px] font-semibold mb-1 text-text-primary">
            Pilgrimage Circuits & Routes
          </h1>
          <p className="text-text-muted text-[13px] m-0">
            Construct and sequence sacred pilgrimage circuits, waypoint stopovers, and travel itineraries.
          </p>
          <NotSavedNotice>Circuit edits aren't saved to the server yet. They stay in this tab and are lost when you reload.</NotSavedNotice>
        </div>

        <button
          onClick={openCreateModal}
          className="flex items-center gap-2 px-4.5 py-2 bg-accent hover:bg-accent-strong text-surface border-0 rounded-sm text-[13px] font-semibold cursor-pointer shadow-sm transition-colors"
        >
          <Plus size={16} />
          <span>Create New Circuit</span>
        </button>
      </div>

      {/* Routes List Cards */}
      <div className="flex flex-col gap-4">
        {routes.map((route) => (
          <div
            key={route.slug}
            className="bg-surface border border-border rounded-md p-5 flex flex-col gap-3.5 shadow-2xs"
          >
            <div className="flex justify-between items-start flex-wrap gap-3">
              <div>
                <div className="flex items-center gap-2.5 mb-1">
                  <h2 className="m-0 text-lg font-bold text-text-primary">
                    {route.title.en}
                  </h2>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-bold uppercase border ${
                      route.status === "published"
                        ? "bg-status-verified-wash text-status-verified border-status-verified/30"
                        : "bg-surface-alt text-text-muted border-border-strong"
                    }`}
                  >
                    {route.status}
                  </span>
                </div>
                <div lang="te" className="font-telugu text-text-muted text-[13px]">
                  {route.title.te}
                </div>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={() => openEditModal(route)}
                  className="px-3 py-1.5 bg-surface-alt border border-border rounded-sm text-text-primary cursor-pointer inline-flex items-center gap-1 text-xs font-semibold hover:border-border-strong transition-colors"
                >
                  <Edit2 size={13} className="text-accent" />
                  <span>Edit Waypoints</span>
                </button>

                <button
                  onClick={() => setDeletingRoute(route)}
                  className="px-2 py-1.5 bg-accent-soft border border-accent/20 rounded-sm text-accent cursor-pointer hover:bg-accent/15 transition-colors"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            </div>

            <p className="m-0 text-[13px] leading-relaxed text-text-primary">
              {route.description}
            </p>

            <div className="flex gap-5 flex-wrap text-xs text-text-muted">
              <span>
                <strong>Theme:</strong> {route.theme}
              </span>
              <span>
                <strong>Span:</strong> {route.geographicSpan}
              </span>
              <span>
                <strong>Distance:</strong> {route.totalDistanceKm} km
              </span>
              <span>
                <strong>Duration:</strong> {route.estimatedDays} Days
              </span>
            </div>

            {/* Waypoints Sequence Display */}
            <div className="px-4 py-3 bg-surface-alt rounded-sm border border-border">
              <div className="text-[11px] font-bold uppercase tracking-wider text-accent-brass mb-2">
                Circuit Waypoint Sequence ({route.waypoints.length} Sacred Stops)
              </div>

              <div className="flex flex-wrap gap-2 items-center">
                {route.waypoints.map((wp, idx) => (
                  <React.Fragment key={wp.templeSlug + idx}>
                    <div className="px-3 py-1.5 bg-surface rounded-sm border border-border flex items-center gap-2 text-xs">
                      <span className="w-5 h-5 rounded-full bg-accent text-surface flex items-center justify-center text-[10px] font-bold">
                        {wp.order}
                      </span>
                      <strong className="text-text-primary">{wp.templeName.en}</strong>
                      <span className="text-text-muted text-[11px]">({wp.recommendedStay})</span>
                    </div>

                    {idx < route.waypoints.length - 1 && (
                      <span className="text-border-strong font-bold">→</span>
                    )}
                  </React.Fragment>
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Create / Edit Circuit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-text-primary/60 backdrop-blur-xs z-[1000] flex items-center justify-center p-4">
          <div className="w-full max-w-[880px] max-h-[90vh] bg-canvas rounded-lg border border-border shadow-xl flex flex-col overflow-hidden">
            <div className="px-6 py-4 bg-surface border-b border-border flex items-center justify-between">
              <div>
                <h2 className="m-0 text-lg font-bold flex items-center gap-2 text-text-primary">
                  <Route size={20} className="text-accent" />
                  <span>{editingRoute ? `Edit Circuit: ${editingRoute.title.en}` : "Create Pilgrimage Circuit"}</span>
                </h2>
                <small className="text-text-muted text-xs">
                  Configure waypoint sequence, recommended duration, and route metadata
                </small>
              </div>

              <button
                onClick={() => setIsModalOpen(false)}
                className="bg-transparent border-0 cursor-pointer p-1 text-text-muted hover:text-text-primary"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSave} className="flex-1 overflow-y-auto p-6 flex flex-col gap-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold mb-1.5 text-text-primary">
                    Circuit Title (English) *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.title?.en || ""}
                    onChange={(e) => setFormData({ ...formData, title: { ...formData.title!, en: e.target.value } })}
                    placeholder="e.g. Pancharama Kshetras Circuit"
                    className="w-full px-3 py-2 rounded-sm border border-border bg-surface text-text-primary text-[13px]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold mb-1.5 text-text-primary">
                    Circuit Title (Telugu)
                  </label>
                  <input
                    type="text"
                    lang="te"
                    value={formData.title?.te || ""}
                    onChange={(e) => setFormData({ ...formData, title: { ...formData.title!, te: e.target.value } })}
                    placeholder="ఉదా: పంచారామ క్షేత్రాల యాత్ర"
                    className="w-full px-3 py-2 rounded-sm border border-border bg-surface text-text-primary font-telugu text-[13px]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold mb-1.5 text-text-primary">
                    Theme & Tradition
                  </label>
                  <input
                    type="text"
                    value={formData.theme || ""}
                    onChange={(e) => setFormData({ ...formData, theme: e.target.value })}
                    placeholder="e.g. Shaiva / Pancharama / Narasimha Yatra"
                    className="w-full px-3 py-2 rounded-sm border border-border bg-surface text-text-primary text-[13px]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold mb-1.5 text-text-primary">
                    Geographic Span
                  </label>
                  <input
                    type="text"
                    value={formData.geographicSpan || ""}
                    onChange={(e) => setFormData({ ...formData, geographicSpan: e.target.value })}
                    placeholder="e.g. East & West Godavari, Palnadu"
                    className="w-full px-3 py-2 rounded-sm border border-border bg-surface text-text-primary text-[13px]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold mb-1.5 text-text-primary">
                    Total Distance (km)
                  </label>
                  <input
                    type="number"
                    value={formData.totalDistanceKm || 300}
                    onChange={(e) => setFormData({ ...formData, totalDistanceKm: parseInt(e.target.value) || 0 })}
                    className="w-full px-3 py-2 rounded-sm border border-border bg-surface text-text-primary text-[13px]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold mb-1.5 text-text-primary">
                    Estimated Days
                  </label>
                  <input
                    type="number"
                    value={formData.estimatedDays || 2}
                    onChange={(e) => setFormData({ ...formData, estimatedDays: parseInt(e.target.value) || 1 })}
                    className="w-full px-3 py-2 rounded-sm border border-border bg-surface text-text-primary text-[13px]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold mb-1.5 text-text-primary">
                  Circuit Description (English)
                </label>
                <textarea
                  rows={3}
                  value={formData.description || ""}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Overview of the spiritual narrative, sequence of temples, and significance..."
                  className="w-full px-3 py-2 rounded-sm border border-border bg-surface text-text-primary text-[13px]"
                />
              </div>

              {/* Waypoints Sequence Builder */}
              <div className="bg-surface-alt p-4 rounded-md border border-border">
                <div className="flex justify-between items-center mb-3">
                  <div>
                    <strong className="text-[13px] text-text-primary">Waypoints Sequence Builder</strong>
                    <div className="text-[11px] text-text-muted">
                      Add temples from the registry and arrange stop order
                    </div>
                  </div>

                  {/* Add Temple Selector */}
                  <select
                    onChange={(e) => {
                      if (e.target.value) {
                        handleAddWaypoint(e.target.value);
                        e.target.value = "";
                      }
                    }}
                    className="px-3 py-1.5 bg-accent text-surface rounded-sm border-0 text-xs font-semibold cursor-pointer"
                  >
                    <option value="">+ Add Temple Stop...</option>
                    {temples.map((t) => (
                      <option key={t.slug} value={t.slug}>
                        {t.name.en} ({t.districtName})
                      </option>
                    ))}
                  </select>
                </div>

                {formData.waypoints?.length === 0 ? (
                  <div className="p-4 text-center text-text-muted text-xs">
                    No temples added to this circuit yet. Use the dropdown above to add waypoints.
                  </div>
                ) : (
                  <div className="flex flex-col gap-2">
                    {formData.waypoints?.map((wp, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between px-3.5 py-2.5 bg-surface rounded-sm border border-border gap-3"
                      >
                        <div className="flex items-center gap-2.5 flex-1">
                          <span className="w-5.5 h-5.5 rounded-full bg-accent-brass text-surface flex items-center justify-center text-[11px] font-bold">
                            {wp.order}
                          </span>
                          <div>
                            <strong className="text-[13px] block text-text-primary">{wp.templeName.en}</strong>
                            <small className="text-text-muted">{wp.districtName}</small>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            placeholder="Stay duration (e.g. 3 Hours)"
                            value={wp.recommendedStay}
                            onChange={(e) => {
                              const items = [...(formData.waypoints || [])];
                              items[idx].recommendedStay = e.target.value;
                              setFormData({ ...formData, waypoints: items });
                            }}
                            className="w-[140px] px-2 py-1 rounded-sm border border-border bg-canvas text-text-primary text-xs"
                          />

                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => handleMoveWaypoint(idx, "up")}
                            className={`p-1 bg-surface-alt border border-border rounded-sm text-text-primary ${
                              idx === 0 ? "cursor-not-allowed opacity-40" : "cursor-pointer"
                            }`}
                          >
                            <ArrowUp size={14} />
                          </button>

                          <button
                            type="button"
                            disabled={idx === (formData.waypoints?.length || 0) - 1}
                            onClick={() => handleMoveWaypoint(idx, "down")}
                            className={`p-1 bg-surface-alt border border-border rounded-sm text-text-primary ${
                              idx === (formData.waypoints?.length || 0) - 1 ? "cursor-not-allowed opacity-40" : "cursor-pointer"
                            }`}
                          >
                            <ArrowDown size={14} />
                          </button>

                          <button
                            type="button"
                            onClick={() => handleRemoveWaypoint(idx)}
                            className="p-1 bg-transparent border border-border rounded-sm text-accent cursor-pointer hover:bg-accent-soft"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="mt-4 pt-4 border-t border-border flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 bg-surface-alt border border-border rounded-sm text-[13px] text-text-primary cursor-pointer"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="px-5 py-2 bg-accent hover:bg-accent-strong text-surface border-0 rounded-sm text-[13px] font-semibold cursor-pointer flex items-center gap-1.5"
                >
                  <Save size={15} />
                  <span>Save Circuit</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Modal */}
      {deletingRoute && (
        <div className="fixed inset-0 bg-text-primary/60 backdrop-blur-xs z-[1000] flex items-center justify-center p-4">
          <div className="w-full max-w-[420px] bg-surface rounded-md border border-border p-6">
            <h3 className="mb-3 text-base font-bold text-text-primary">Delete Pilgrimage Circuit</h3>
            <p className="text-[13px] text-text-primary mb-5">
              Are you sure you want to delete the circuit <strong>"{deletingRoute.title.en}"</strong>?
            </p>
            <div className="flex justify-end gap-2.5">
              <button
                onClick={() => setDeletingRoute(null)}
                className="px-3.5 py-2 bg-surface-alt border border-border rounded-sm text-[13px] text-text-primary cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  deleteRoute(deletingRoute.slug);
                  setDeletingRoute(null);
                }}
                className="px-4 py-2 bg-accent hover:bg-accent-strong text-surface border-0 rounded-sm text-[13px] font-semibold cursor-pointer"
              >
                Delete Circuit
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
