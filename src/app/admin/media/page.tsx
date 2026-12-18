"use client";

import React, { useState, useMemo } from "react";
import { useAdmin } from "@/lib/admin/admin-context";
import { NotSavedNotice } from "@/app/admin/ui";
import { AdminMediaItem } from "@/lib/admin/admin-data";
import { InlineFeedbackBanner } from "@/components/feedback/InlineFeedbackBanner";
import {
  Image as ImageIcon,
  Plus,
  Edit2,
  Trash2,
  Search,
  Copy,
  ExternalLink,
  X,
  Save,
  Check,
  Tag,
  Grid,
  List,
  ShieldCheck,
} from "lucide-react";

export default function AdminMediaPage() {
  const { mediaAssets, temples, districts, addMedia, updateMedia, deleteMedia, showToast } = useAdmin();

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedType, setSelectedType] = useState<string>("all");
  const [selectedDistrict, setSelectedDistrict] = useState<string>("all");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingMedia, setEditingMedia] = useState<AdminMediaItem | null>(null);
  const [previewingMedia, setPreviewingMedia] = useState<AdminMediaItem | null>(null);
  const [deletingMedia, setDeletingMedia] = useState<AdminMediaItem | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const [formData, setFormData] = useState<Partial<AdminMediaItem>>({
    title: "",
    url: "",
    type: "photo",
    templeId: "",
    templeName: "",
    districtSlug: "",
    license: "CC BY-SA 4.0",
    credit: "Archaeological Survey Archives",
    altTextEn: "",
    altTextTe: "",
    caption: "",
    tags: [],
  });

  const [tagsInput, setTagsInput] = useState("");

  const openCreateModal = () => {
    setEditingMedia(null);
    setFormError(null);
    setFormData({
      title: "",
      url: "",
      type: "photo",
      templeId: temples[0]?.id || "",
      templeName: temples[0]?.name.en || "",
      districtSlug: districts[0]?.slug || "",
      license: "CC BY-SA 4.0",
      credit: "Archaeological Survey of India / State Devasthanam Archives",
      altTextEn: "",
      altTextTe: "",
      caption: "",
      tags: [],
    });
    setTagsInput("Vimana, Architecture, Heritage");
    setIsModalOpen(true);
  };

  const openEditModal = (media: AdminMediaItem) => {
    setEditingMedia(media);
    setFormError(null);
    setFormData(JSON.parse(JSON.stringify(media)));
    setTagsInput(media.tags.join(", "));
    setIsModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title?.trim() || !formData.url?.trim()) {
      setFormError("Please provide the media title and valid image URL.");
      return;
    }
    setFormError(null);

    const tagsArray = tagsInput
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);

    const selectedTempleObj = temples.find((t) => t.id === formData.templeId || t.slug === formData.templeId);

    const payload: AdminMediaItem = {
      id: editingMedia ? editingMedia.id : `med-${Date.now()}`,
      title: formData.title,
      url: formData.url,
      type: (formData.type as any) || "photo",
      templeId: formData.templeId,
      templeName: selectedTempleObj ? selectedTempleObj.name.en : formData.templeName,
      districtSlug: formData.districtSlug || selectedTempleObj?.districtSlug,
      license: formData.license || "CC BY-SA 4.0",
      credit: formData.credit || "Public Archives",
      altTextEn: formData.altTextEn || formData.title,
      altTextTe: formData.altTextTe,
      caption: formData.caption,
      tags: tagsArray,
      width: formData.width || 1920,
      height: formData.height || 1080,
      bytes: formData.bytes || 1200000,
      moderationStatus: "approved",
      createdAt: editingMedia?.createdAt || new Date().toISOString(),
    };

    if (editingMedia) {
      updateMedia(editingMedia.id, payload);
    } else {
      addMedia(payload);
    }

    setIsModalOpen(false);
  };

  const handleCopyUrl = (url: string) => {
    navigator.clipboard.writeText(url);
    showToast("Copied image URL to clipboard", "info");
  };

  const filteredMedia = useMemo(() => {
    return mediaAssets.filter((m) => {
      const matchesSearch =
        searchQuery.trim() === "" ||
        m.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        m.credit.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (m.templeName && m.templeName.toLowerCase().includes(searchQuery.toLowerCase())) ||
        m.tags.some((tag) => tag.toLowerCase().includes(searchQuery.toLowerCase()));

      const matchesType = selectedType === "all" || m.type === selectedType;
      const matchesDistrict = selectedDistrict === "all" || m.districtSlug === selectedDistrict;

      return matchesSearch && matchesType && matchesDistrict;
    });
  }, [mediaAssets, searchQuery, selectedType, selectedDistrict]);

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
            Media Asset Library
          </h1>
          <p style={{ color: "var(--color-soft-stone)", fontSize: 13, margin: 0 }}>
            Curate temple photography, lithic inscription rubbings, and architectural floor plan diagrams.
          </p>
          <NotSavedNotice>Media changes aren't saved to the server yet, and nothing is uploaded. They stay in this tab and are lost when you reload.</NotSavedNotice>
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
          <span>Upload Media Asset</span>
        </button>
      </div>

      {/* Filter Row */}
      <div
        style={{
          background: "var(--color-jasmine-raised)",
          border: "1px solid var(--color-light-sandalwood)",
          borderRadius: 8,
          padding: "14px 18px",
          marginBottom: 24,
          display: "flex",
          gap: 12,
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <div style={{ display: "flex", gap: 12, flex: "1 1 320px", flexWrap: "wrap" }}>
          <div
            style={{
              flex: "1 1 220px",
              display: "flex",
              alignItems: "center",
              gap: 8,
              background: "var(--color-pale-sandalwood)",
              border: "1px solid var(--color-light-sandalwood)",
              borderRadius: 6,
              padding: "0 12px",
            }}
          >
            <Search size={16} color="var(--color-soft-stone)" />
            <input
              type="text"
              placeholder="Search title, tag, photographer, temple..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{
                width: "100%",
                padding: "8px 0",
                background: "transparent",
                border: "none",
                outline: "none",
                fontSize: 13,
                color: "var(--color-black-stone)",
              }}
            />
          </div>

          <select
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value)}
            style={{
              padding: "8px 12px",
              background: "var(--color-pale-sandalwood)",
              border: "1px solid var(--color-light-sandalwood)",
              borderRadius: 6,
              fontSize: 13,
              color: "var(--color-black-stone)",
              cursor: "pointer",
            }}
          >
            <option value="all">All Media Types</option>
            <option value="photo">Photographs</option>
            <option value="floor_plan">Floor Plans</option>
            <option value="inscription_photo">Inscription Rubbings</option>
            <option value="diagram">Diagrams</option>
          </select>

          <select
            value={selectedDistrict}
            onChange={(e) => setSelectedDistrict(e.target.value)}
            style={{
              padding: "8px 12px",
              background: "var(--color-pale-sandalwood)",
              border: "1px solid var(--color-light-sandalwood)",
              borderRadius: 6,
              fontSize: 13,
              color: "var(--color-black-stone)",
              cursor: "pointer",
            }}
          >
            <option value="all">All Districts</option>
            {districts.map((d) => (
              <option key={d.slug} value={d.slug}>
                {d.name.en}
              </option>
            ))}
          </select>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ display: "flex", border: "1px solid var(--color-light-sandalwood)", borderRadius: 6, overflow: "hidden" }}>
            <button
              onClick={() => setViewMode("grid")}
              style={{
                padding: "6px 10px",
                background: viewMode === "grid" ? "var(--color-kumkum)" : "var(--color-pale-sandalwood)",
                color: viewMode === "grid" ? "#fff" : "var(--color-soft-stone)",
                border: "none",
                cursor: "pointer",
              }}
              title="Grid View"
            >
              <Grid size={15} />
            </button>
            <button
              onClick={() => setViewMode("list")}
              style={{
                padding: "6px 10px",
                background: viewMode === "list" ? "var(--color-kumkum)" : "var(--color-pale-sandalwood)",
                color: viewMode === "list" ? "#fff" : "var(--color-soft-stone)",
                border: "none",
                cursor: "pointer",
              }}
              title="List View"
            >
              <List size={15} />
            </button>
          </div>

          <div style={{ fontSize: 12, color: "var(--color-soft-stone)" }}>
            <strong>{filteredMedia.length}</strong> items
          </div>
        </div>
      </div>

      {/* Grid View */}
      {viewMode === "grid" ? (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 16 }}>
          {filteredMedia.map((item) => (
            <div
              key={item.id}
              style={{
                background: "var(--color-jasmine-raised)",
                border: "1px solid var(--color-light-sandalwood)",
                borderRadius: 8,
                overflow: "hidden",
                display: "flex",
                flexDirection: "column",
                boxShadow: "0 1px 3px rgba(51, 40, 32, 0.05)",
              }}
            >
              <div
                style={{ position: "relative", height: 180, cursor: "pointer", background: "#000" }}
                onClick={() => setPreviewingMedia(item)}
              >
                <img
                  src={item.url}
                  alt={item.altTextEn}
                  style={{ width: "100%", height: "100%", objectFit: "cover", transition: "opacity 0.2s" }}
                />
                <span
                  style={{
                    position: "absolute",
                    top: 8,
                    left: 8,
                    padding: "2px 6px",
                    borderRadius: 4,
                    background: "rgba(51, 40, 32, 0.75)",
                    color: "#fff",
                    fontSize: 10,
                    fontWeight: 700,
                    textTransform: "uppercase",
                  }}
                >
                  {item.type.replace(/_/g, " ")}
                </span>
              </div>

              <div style={{ padding: 14, display: "flex", flexDirection: "column", gap: 8, flex: 1 }}>
                <div>
                  <h3 style={{ margin: "0 0 2px 0", fontSize: 14, fontWeight: 700, color: "var(--color-black-stone)" }}>
                    {item.title}
                  </h3>
                  <small style={{ color: "var(--color-aged-brass)", fontSize: 11 }}>
                    {item.templeName || item.districtSlug || "Unassociated Asset"}
                  </small>
                </div>

                <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
                  {item.tags.map((t) => (
                    <span
                      key={t}
                      style={{
                        padding: "1px 6px",
                        borderRadius: 4,
                        background: "var(--color-pale-sandalwood)",
                        fontSize: 10,
                        color: "var(--color-soft-stone)",
                      }}
                    >
                      #{t}
                    </span>
                  ))}
                </div>

                <div
                  style={{
                    marginTop: "auto",
                    paddingTop: 8,
                    borderTop: "1px solid var(--color-pale-sandalwood)",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    fontSize: 11,
                    color: "var(--color-soft-stone)",
                  }}
                >
                  <span>{item.license}</span>

                  <div style={{ display: "flex", gap: 6 }}>
                    <button
                      onClick={() => handleCopyUrl(item.url)}
                      style={{ padding: 4, background: "none", border: "none", cursor: "pointer", color: "var(--color-soft-stone)" }}
                      title="Copy URL"
                    >
                      <Copy size={14} />
                    </button>

                    <button
                      onClick={() => openEditModal(item)}
                      style={{ padding: 4, background: "none", border: "none", cursor: "pointer", color: "var(--color-soft-stone)" }}
                      title="Edit metadata"
                    >
                      <Edit2 size={14} />
                    </button>

                    <button
                      onClick={() => setDeletingMedia(item)}
                      style={{ padding: 4, background: "none", border: "none", cursor: "pointer", color: "var(--color-kumkum)" }}
                      title="Delete asset"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        /* List View */
        <div
          style={{
            background: "var(--color-jasmine-raised)",
            border: "1px solid var(--color-light-sandalwood)",
            borderRadius: 8,
            overflow: "hidden",
          }}
        >
          <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left", fontSize: 13 }}>
            <thead>
              <tr
                style={{
                  background: "var(--color-pale-sandalwood)",
                  borderBottom: "1px solid var(--color-light-sandalwood)",
                  fontSize: 11,
                  fontWeight: 700,
                  textTransform: "uppercase",
                  color: "var(--color-aged-brass)",
                }}
              >
                <th style={{ padding: "12px 16px", width: 60 }}>Asset</th>
                <th style={{ padding: "12px 16px" }}>Title & Temple</th>
                <th style={{ padding: "12px 16px" }}>Type</th>
                <th style={{ padding: "12px 16px" }}>Credit & Rights</th>
                <th style={{ padding: "12px 16px" }}>Tags</th>
                <th style={{ padding: "12px 16px", textAlign: "right" }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredMedia.map((item) => (
                <tr key={item.id} style={{ borderBottom: "1px solid var(--color-pale-sandalwood)" }}>
                  <td style={{ padding: "12px 16px" }}>
                    <img
                      src={item.url}
                      alt={item.title}
                      style={{ width: 44, height: 44, borderRadius: 4, objectFit: "cover" }}
                    />
                  </td>
                  <td style={{ padding: "12px 16px" }}>
                    <strong style={{ display: "block" }}>{item.title}</strong>
                    <small style={{ color: "var(--color-soft-stone)" }}>{item.templeName}</small>
                  </td>
                  <td style={{ padding: "12px 16px", textTransform: "capitalize" }}>{item.type.replace(/_/g, " ")}</td>
                  <td style={{ padding: "12px 16px", fontSize: 12 }}>
                    <div>{item.credit}</div>
                    <small style={{ color: "var(--color-soft-stone)" }}>{item.license}</small>
                  </td>
                  <td style={{ padding: "12px 16px" }}>
                    <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
                      {item.tags.map((t) => (
                        <span key={t} style={{ fontSize: 10, padding: "1px 5px", background: "var(--color-pale-sandalwood)", borderRadius: 3 }}>
                          {t}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td style={{ padding: "12px 16px", textAlign: "right" }}>
                    <div style={{ display: "inline-flex", gap: 6 }}>
                      <button onClick={() => handleCopyUrl(item.url)} style={{ padding: 4, background: "none", border: "none", cursor: "pointer" }}>
                        <Copy size={14} />
                      </button>
                      <button onClick={() => openEditModal(item)} style={{ padding: 4, background: "none", border: "none", cursor: "pointer" }}>
                        <Edit2 size={14} />
                      </button>
                      <button onClick={() => setDeletingMedia(item)} style={{ padding: 4, background: "none", border: "none", cursor: "pointer", color: "var(--color-kumkum)" }}>
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Add / Edit Modal */}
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
              maxWidth: 680,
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
              <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700, display: "flex", alignItems: "center", gap: 8 }}>
                <ImageIcon size={20} color="var(--color-kumkum)" />
                <span>{editingMedia ? "Edit Media Asset" : "Upload New Media Asset"}</span>
              </h2>

              <button onClick={() => setIsModalOpen(false)} style={{ background: "none", border: "none", cursor: "pointer" }}>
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
              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 6 }}>
                  Asset Title *
                </label>
                <input
                  type="text"
                  required
                  value={formData.title || ""}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="e.g. Draksharamam Vimana and Prakara"
                  style={{ width: "100%", padding: "8px 12px", borderRadius: 6, border: "1px solid var(--color-light-sandalwood)", fontSize: 13 }}
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 6 }}>
                  Image URL *
                </label>
                <input
                  type="url"
                  required
                  value={formData.url || ""}
                  onChange={(e) => setFormData({ ...formData, url: e.target.value })}
                  placeholder="/images/temple-placeholder.svg"
                  style={{ width: "100%", padding: "8px 12px", borderRadius: 6, border: "1px solid var(--color-light-sandalwood)", fontSize: 13 }}
                />
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 6 }}>
                    Media Type
                  </label>
                  <select
                    value={formData.type}
                    onChange={(e) => setFormData({ ...formData, type: e.target.value as any })}
                    style={{ width: "100%", padding: "8px 12px", borderRadius: 6, border: "1px solid var(--color-light-sandalwood)", fontSize: 13 }}
                  >
                    <option value="photo">Photograph</option>
                    <option value="floor_plan">Floor Plan Diagram</option>
                    <option value="inscription_photo">Inscription Rubbing</option>
                    <option value="diagram">Architectural Diagram</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 6 }}>
                    Temple Association
                  </label>
                  <select
                    value={formData.templeId}
                    onChange={(e) => {
                      const t = temples.find((item) => item.id === e.target.value || item.slug === e.target.value);
                      setFormData({
                        ...formData,
                        templeId: e.target.value,
                        templeName: t?.name.en,
                        districtSlug: t?.districtSlug,
                      });
                    }}
                    style={{ width: "100%", padding: "8px 12px", borderRadius: 6, border: "1px solid var(--color-light-sandalwood)", fontSize: 13 }}
                  >
                    <option value="">(No specific temple)</option>
                    {temples.map((t) => (
                      <option key={t.slug} value={t.slug}>
                        {t.name.en} ({t.districtName})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 6 }}>
                    License Rights
                  </label>
                  <select
                    value={formData.license}
                    onChange={(e) => setFormData({ ...formData, license: e.target.value })}
                    style={{ width: "100%", padding: "8px 12px", borderRadius: 6, border: "1px solid var(--color-light-sandalwood)", fontSize: 13 }}
                  >
                    <option value="CC BY-SA 4.0">CC BY-SA 4.0</option>
                    <option value="CC BY 4.0">CC BY 4.0</option>
                    <option value="Public Domain">Public Domain</option>
                    <option value="Devasthanam Official Rights">Devasthanam Official Rights</option>
                    <option value="ASI Copyright">ASI Copyright</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 6 }}>
                    Credit / Source
                  </label>
                  <input
                    type="text"
                    value={formData.credit || ""}
                    onChange={(e) => setFormData({ ...formData, credit: e.target.value })}
                    placeholder="e.g. Archaeological Survey of India"
                    style={{ width: "100%", padding: "8px 12px", borderRadius: 6, border: "1px solid var(--color-light-sandalwood)", fontSize: 13 }}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 6 }}>
                  Tags (comma separated)
                </label>
                <input
                  type="text"
                  value={tagsInput}
                  onChange={(e) => setTagsInput(e.target.value)}
                  placeholder="Vimana, Dravidian, Prakara, Inscription"
                  style={{ width: "100%", padding: "8px 12px", borderRadius: 6, border: "1px solid var(--color-light-sandalwood)", fontSize: 13 }}
                />
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 12 }}>
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  style={{ padding: "8px 16px", background: "var(--color-pale-sandalwood)", border: "1px solid var(--color-light-sandalwood)", borderRadius: 6, fontSize: 13 }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  style={{ padding: "8px 20px", background: "var(--color-kumkum)", color: "#fff", border: "none", borderRadius: 6, fontSize: 13, fontWeight: 600, display: "flex", alignItems: "center", gap: 6 }}
                >
                  <Save size={15} />
                  <span>Save Media Asset</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Preview Modal */}
      {previewingMedia && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(51, 40, 32, 0.8)",
            backdropFilter: "blur(6px)",
            zIndex: 1000,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 16,
          }}
          onClick={() => setPreviewingMedia(null)}
        >
          <div
            style={{
              maxWidth: 900,
              width: "100%",
              background: "var(--color-jasmine-raised)",
              borderRadius: 8,
              overflow: "hidden",
              border: "1px solid var(--color-light-sandalwood)",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <img src={previewingMedia.url} alt={previewingMedia.altTextEn} style={{ width: "100%", maxHeight: "65vh", objectFit: "contain", background: "#111" }} />
            <div style={{ padding: 16, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div>
                <strong style={{ fontSize: 15, display: "block" }}>{previewingMedia.title}</strong>
                <small style={{ color: "var(--color-soft-stone)" }}>
                  {previewingMedia.credit} • {previewingMedia.license}
                </small>
              </div>
              <button
                onClick={() => handleCopyUrl(previewingMedia.url)}
                style={{ padding: "6px 12px", background: "var(--color-pale-sandalwood)", border: "1px solid var(--color-light-sandalwood)", borderRadius: 4, fontSize: 12, cursor: "pointer", display: "flex", alignItems: "center", gap: 6 }}
              >
                <Copy size={14} />
                <span>Copy URL</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Modal */}
      {deletingMedia && (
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
          <div style={{ width: "100%", maxWidth: 420, background: "var(--color-jasmine-raised)", borderRadius: 8, border: "1px solid var(--color-light-sandalwood)", padding: 24 }}>
            <h3 style={{ margin: "0 0 12px 0", fontSize: 16, fontWeight: 700 }}>Delete Media Asset</h3>
            <p style={{ fontSize: 13, color: "var(--color-black-stone)", marginBottom: 20 }}>
              Are you sure you want to delete <strong>"{deletingMedia.title}"</strong>?
            </p>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
              <button onClick={() => setDeletingMedia(null)} style={{ padding: "8px 14px", background: "var(--color-pale-sandalwood)", border: "1px solid var(--color-light-sandalwood)", borderRadius: 6, fontSize: 13 }}>
                Cancel
              </button>
              <button
                onClick={() => {
                  deleteMedia(deletingMedia.id);
                  setDeletingMedia(null);
                }}
                style={{ padding: "8px 16px", background: "var(--color-kumkum)", color: "#fff", border: "none", borderRadius: 6, fontSize: 13, fontWeight: 600 }}
              >
                Delete Asset
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
