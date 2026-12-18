"use client";

import React, { useState } from "react";
import { useAdmin } from "@/lib/admin/admin-context";
import { NotSavedNotice } from "@/app/admin/ui";
import { AdminPilgrimageRoute, RouteWaypoint } from "@/lib/admin/admin-data";
import { InlineFeedbackBanner } from "@/components/feedback/InlineFeedbackBanner";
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
  const [formError, setFormError] = useState<string | null>(null);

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
    setFormError(null);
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
    setFormError(null);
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
    if (!formData.title?.en?.trim()) {
      setFormError("Please provide the route title.");
      return;
    }
    setFormError(null);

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
    <div style={{ maxWidth: 1200 }}>
      {/* Header */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 24,
          flexWrap: "wrap",
          gap: 16,
        }}
      >
        <div>
          <h1
            style={{
              fontFamily: "var(--font-telugu), serif",
              fontSize: 28,
              fontWeight: 600,
              margin: "0 0 4px 0",
              color: "var(--color-black-stone)",
            }}
          >
            Pilgrimage Circuits & Routes
          </h1>
          <p style={{ color: "var(--color-soft-stone)", fontSize: 13, margin: 0 }}>
            Construct and sequence sacred pilgrimage circuits, waypoint stopovers, and travel itineraries.
          </p>
          <NotSavedNotice>Circuit edits aren't saved to the server yet. They stay in this tab and are lost when you reload.</NotSavedNotice>
        </div>

        <button
          onClick={openCreateModal}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            padding: "9px 18px",
            background: "var(--color-kumkum)",
            color: "#fff",
            border: "none",
            borderRadius: 6,
            fontSize: 13,
            fontWeight: 600,
            cursor: "pointer",
            boxShadow: "0 2px 6px rgba(197, 40, 61, 0.2)",
          }}
        >
          <Plus size={16} />
          <span>Create New Circuit</span>
        </button>
      </div>

      {/* Routes List Cards */}
      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        {routes.map((route) => (
          <div
            key={route.slug}
            style={{
              background: "var(--color-jasmine-raised)",
              border: "1px solid var(--color-light-sandalwood)",
              borderRadius: 8,
              padding: 20,
              display: "flex",
              flexDirection: "column",
              gap: 14,
              boxShadow: "0 1px 4px rgba(51, 40, 32, 0.05)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 12 }}>
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 4 }}>
                  <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: "var(--color-black-stone)" }}>
                    {route.title.en}
                  </h2>
                  <span
                    style={{
                      padding: "2px 8px",
                      borderRadius: 12,
                      fontSize: 11,
                      fontWeight: 700,
                      textTransform: "uppercase",
                      background: route.status === "published" ? "rgba(22, 163, 74, 0.1)" : "rgba(116, 95, 75, 0.1)",
                      color: route.status === "published" ? "#16a34a" : "var(--color-soft-stone)",
                      border: `1px solid ${route.status === "published" ? "rgba(22, 163, 74, 0.3)" : "rgba(116, 95, 75, 0.3)"}`,
                    }}
                  >
                    {route.status}
                  </span>
                </div>
                <div style={{ fontFamily: "var(--font-telugu), serif", color: "var(--color-soft-stone)", fontSize: 13 }}>
                  {route.title.te}
                </div>
              </div>

              <div style={{ display: "flex", gap: 8 }}>
                <button
                  onClick={() => openEditModal(route)}
                  style={{
                    padding: "6px 12px",
                    background: "var(--color-pale-sandalwood)",
                    border: "1px solid var(--color-light-sandalwood)",
                    borderRadius: 4,
                    color: "var(--color-black-stone)",
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 4,
                    fontSize: 12,
                    fontWeight: 600,
                  }}
                >
                  <Edit2 size={13} color="var(--color-kumkum)" />
                  <span>Edit Waypoints</span>
                </button>

                <button
                  onClick={() => setDeletingRoute(route)}
                  style={{
                    padding: "6px 8px",
                    background: "rgba(197, 40, 61, 0.08)",
                    border: "1px solid rgba(197, 40, 61, 0.2)",
                    borderRadius: 4,
                    color: "var(--color-kumkum)",
                    cursor: "pointer",
                  }}
                >
                  <Trash2 size={13} />
                </button>
              </div>
            </div>

            <p style={{ margin: 0, fontSize: 13, lineHeight: 1.5, color: "var(--color-black-stone)" }}>
              {route.description}
            </p>

            <div style={{ display: "flex", gap: 20, flexWrap: "wrap", fontSize: 12, color: "var(--color-soft-stone)" }}>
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
            <div
              style={{
                padding: "12px 16px",
                background: "var(--color-pale-sandalwood)",
                borderRadius: 6,
                border: "1px solid var(--color-light-sandalwood)",
              }}
            >
              <div style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em", color: "var(--color-aged-brass)", marginBottom: 8 }}>
                Circuit Waypoint Sequence ({route.waypoints.length} Sacred Stops)
              </div>

              <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
                {route.waypoints.map((wp, idx) => (
                  <React.Fragment key={wp.templeSlug + idx}>
                    <div
                      style={{
                        padding: "6px 12px",
                        background: "var(--color-jasmine-raised)",
                        borderRadius: 6,
                        border: "1px solid var(--color-light-sandalwood)",
                        display: "flex",
                        alignItems: "center",
                        gap: 8,
                        fontSize: 12,
                      }}
                    >
                      <span
                        style={{
                          width: 20,
                          height: 20,
                          borderRadius: "50%",
                          background: "var(--color-kumkum)",
                          color: "#fff",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          fontSize: 10,
                          fontWeight: 700,
                        }}
                      >
                        {wp.order}
                      </span>
                      <strong style={{ color: "var(--color-black-stone)" }}>{wp.templeName.en}</strong>
                      <span style={{ color: "var(--color-soft-stone)", fontSize: 11 }}>({wp.recommendedStay})</span>
                    </div>

                    {idx < route.waypoints.length - 1 && (
                      <span style={{ color: "var(--color-sandalwood)", fontWeight: 700 }}>→</span>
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
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(51, 40, 32, 0.6)",
            backdropFilter: "blur(4px)",
            zIndex: 1000,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 16,
          }}
        >
          <div
            style={{
              width: "100%",
              maxWidth: 880,
              maxHeight: "90vh",
              background: "var(--color-jasmine-canvas)",
              borderRadius: 10,
              border: "1px solid var(--color-light-sandalwood)",
              boxShadow: "0 20px 50px rgba(0, 0, 0, 0.3)",
              display: "flex",
              flexDirection: "column",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                padding: "16px 24px",
                background: "var(--color-jasmine-raised)",
                borderBottom: "1px solid var(--color-light-sandalwood)",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <div>
                <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700, display: "flex", alignItems: "center", gap: 8 }}>
                  <Route size={20} color="var(--color-kumkum)" />
                  <span>{editingRoute ? `Edit Circuit: ${editingRoute.title.en}` : "Create Pilgrimage Circuit"}</span>
                </h2>
                <small style={{ color: "var(--color-soft-stone)", fontSize: 12 }}>
                  Configure waypoint sequence, recommended duration, and route metadata
                </small>
              </div>

              <button
                onClick={() => setIsModalOpen(false)}
                style={{ background: "none", border: "none", cursor: "pointer", padding: 4, color: "var(--color-soft-stone)" }}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSave} noValidate style={{ flex: 1, overflowY: "auto", padding: 24, display: "flex", flexDirection: "column", gap: 16 }}>
              {formError && (
                <InlineFeedbackBanner
                  variant="error"
                  message={formError}
                  onDismiss={() => setFormError(null)}
                />
              )}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 6 }}>
                    Circuit Title (English) *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.title?.en || ""}
                    onChange={(e) => setFormData({ ...formData, title: { ...formData.title!, en: e.target.value } })}
                    placeholder="e.g. Pancharama Kshetras Circuit"
                    style={{ width: "100%", padding: "8px 12px", borderRadius: 6, border: "1px solid var(--color-light-sandalwood)", fontSize: 13 }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 6 }}>
                    Circuit Title (Telugu)
                  </label>
                  <input
                    type="text"
                    value={formData.title?.te || ""}
                    onChange={(e) => setFormData({ ...formData, title: { ...formData.title!, te: e.target.value } })}
                    placeholder="ఉదా: పంచారామ క్షేత్రాల యాత్ర"
                    style={{ width: "100%", padding: "8px 12px", borderRadius: 6, border: "1px solid var(--color-light-sandalwood)", fontFamily: "var(--font-telugu), serif", fontSize: 13 }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 6 }}>
                    Theme & Tradition
                  </label>
                  <input
                    type="text"
                    value={formData.theme || ""}
                    onChange={(e) => setFormData({ ...formData, theme: e.target.value })}
                    placeholder="e.g. Shaiva / Pancharama / Narasimha Yatra"
                    style={{ width: "100%", padding: "8px 12px", borderRadius: 6, border: "1px solid var(--color-light-sandalwood)", fontSize: 13 }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 6 }}>
                    Geographic Span
                  </label>
                  <input
                    type="text"
                    value={formData.geographicSpan || ""}
                    onChange={(e) => setFormData({ ...formData, geographicSpan: e.target.value })}
                    placeholder="e.g. East & West Godavari, Palnadu"
                    style={{ width: "100%", padding: "8px 12px", borderRadius: 6, border: "1px solid var(--color-light-sandalwood)", fontSize: 13 }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 6 }}>
                    Total Distance (km)
                  </label>
                  <input
                    type="number"
                    value={formData.totalDistanceKm || 300}
                    onChange={(e) => setFormData({ ...formData, totalDistanceKm: parseInt(e.target.value) || 0 })}
                    style={{ width: "100%", padding: "8px 12px", borderRadius: 6, border: "1px solid var(--color-light-sandalwood)", fontSize: 13 }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 6 }}>
                    Estimated Days
                  </label>
                  <input
                    type="number"
                    value={formData.estimatedDays || 2}
                    onChange={(e) => setFormData({ ...formData, estimatedDays: parseInt(e.target.value) || 1 })}
                    style={{ width: "100%", padding: "8px 12px", borderRadius: 6, border: "1px solid var(--color-light-sandalwood)", fontSize: 13 }}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 6 }}>
                  Circuit Description (English)
                </label>
                <textarea
                  rows={3}
                  value={formData.description || ""}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Overview of the spiritual narrative, sequence of temples, and significance..."
                  style={{ width: "100%", padding: "8px 12px", borderRadius: 6, border: "1px solid var(--color-light-sandalwood)", fontSize: 13 }}
                />
              </div>

              {/* Waypoints Sequence Builder */}
              <div style={{ background: "var(--color-pale-sandalwood)", padding: 16, borderRadius: 8, border: "1px solid var(--color-light-sandalwood)" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                  <div>
                    <strong style={{ fontSize: 13 }}>Waypoints Sequence Builder</strong>
                    <div style={{ fontSize: 11, color: "var(--color-soft-stone)" }}>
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
                    style={{
                      padding: "6px 12px",
                      background: "var(--color-kumkum)",
                      color: "#fff",
                      borderRadius: 4,
                      border: "none",
                      fontSize: 12,
                      fontWeight: 600,
                      cursor: "pointer",
                    }}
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
                  <div style={{ padding: 16, textAlign: "center", color: "var(--color-soft-stone)", fontSize: 12 }}>
                    No temples added to this circuit yet. Use the dropdown above to add waypoints.
                  </div>
                ) : (
                  <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                    {formData.waypoints?.map((wp, idx) => (
                      <div
                        key={idx}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          padding: "10px 14px",
                          background: "var(--color-jasmine-raised)",
                          borderRadius: 6,
                          border: "1px solid var(--color-light-sandalwood)",
                          gap: 12,
                        }}
                      >
                        <div style={{ display: "flex", alignItems: "center", gap: 10, flex: 1 }}>
                          <span
                            style={{
                              width: 22,
                              height: 22,
                              borderRadius: "50%",
                              background: "var(--color-aged-brass)",
                              color: "#fff",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              fontSize: 11,
                              fontWeight: 700,
                            }}
                          >
                            {wp.order}
                          </span>
                          <div>
                            <strong style={{ fontSize: 13, display: "block" }}>{wp.templeName.en}</strong>
                            <small style={{ color: "var(--color-soft-stone)" }}>{wp.districtName}</small>
                          </div>
                        </div>

                        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                          <input
                            type="text"
                            placeholder="Stay duration (e.g. 3 Hours)"
                            value={wp.recommendedStay}
                            onChange={(e) => {
                              const items = [...(formData.waypoints || [])];
                              items[idx].recommendedStay = e.target.value;
                              setFormData({ ...formData, waypoints: items });
                            }}
                            style={{ width: 140, padding: "4px 8px", borderRadius: 4, border: "1px solid var(--color-light-sandalwood)", fontSize: 12 }}
                          />

                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => handleMoveWaypoint(idx, "up")}
                            style={{
                              padding: 4,
                              background: "var(--color-pale-sandalwood)",
                              border: "1px solid var(--color-light-sandalwood)",
                              borderRadius: 4,
                              cursor: idx === 0 ? "not-allowed" : "pointer",
                              opacity: idx === 0 ? 0.4 : 1,
                            }}
                          >
                            <ArrowUp size={14} />
                          </button>

                          <button
                            type="button"
                            disabled={idx === (formData.waypoints?.length || 0) - 1}
                            onClick={() => handleMoveWaypoint(idx, "down")}
                            style={{
                              padding: 4,
                              background: "var(--color-pale-sandalwood)",
                              border: "1px solid var(--color-light-sandalwood)",
                              borderRadius: 4,
                              cursor: idx === (formData.waypoints?.length || 0) - 1 ? "not-allowed" : "pointer",
                              opacity: idx === (formData.waypoints?.length || 0) - 1 ? 0.4 : 1,
                            }}
                          >
                            <ArrowDown size={14} />
                          </button>

                          <button
                            type="button"
                            onClick={() => handleRemoveWaypoint(idx)}
                            style={{
                              padding: 4,
                              background: "none",
                              border: "1px solid var(--color-light-sandalwood)",
                              borderRadius: 4,
                              color: "var(--color-kumkum)",
                              cursor: "pointer",
                            }}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div
                style={{
                  marginTop: 16,
                  paddingTop: 16,
                  borderTop: "1px solid var(--color-light-sandalwood)",
                  display: "flex",
                  justifyContent: "flex-end",
                  gap: 10,
                }}
              >
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  style={{
                    padding: "8px 16px",
                    background: "var(--color-pale-sandalwood)",
                    border: "1px solid var(--color-light-sandalwood)",
                    borderRadius: 6,
                    fontSize: 13,
                    cursor: "pointer",
                  }}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  style={{
                    padding: "8px 20px",
                    background: "var(--color-kumkum)",
                    color: "#fff",
                    border: "none",
                    borderRadius: 6,
                    fontSize: 13,
                    fontWeight: 600,
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                  }}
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
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(51, 40, 32, 0.6)",
            backdropFilter: "blur(4px)",
            zIndex: 1000,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 16,
          }}
        >
          <div
            style={{
              width: "100%",
              maxWidth: 420,
              background: "var(--color-jasmine-raised)",
              borderRadius: 8,
              border: "1px solid var(--color-light-sandalwood)",
              padding: 24,
            }}
          >
            <h3 style={{ margin: "0 0 12px 0", fontSize: 16, fontWeight: 700 }}>Delete Pilgrimage Circuit</h3>
            <p style={{ fontSize: 13, color: "var(--color-black-stone)", marginBottom: 20 }}>
              Are you sure you want to delete the circuit <strong>"{deletingRoute.title.en}"</strong>?
            </p>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
              <button
                onClick={() => setDeletingRoute(null)}
                style={{ padding: "8px 14px", background: "var(--color-pale-sandalwood)", border: "1px solid var(--color-light-sandalwood)", borderRadius: 6, fontSize: 13 }}
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  deleteRoute(deletingRoute.slug);
                  setDeletingRoute(null);
                }}
                style={{ padding: "8px 16px", background: "var(--color-kumkum)", color: "#fff", border: "none", borderRadius: 6, fontSize: 13, fontWeight: 600 }}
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
