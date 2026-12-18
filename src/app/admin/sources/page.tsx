"use client";

import React, { useState, useMemo } from "react";
import { useAdmin } from "@/lib/admin/admin-context";
import { NotSavedNotice } from "@/app/admin/ui";
import { AdminSourceCitation } from "@/lib/admin/admin-data";
import { InlineFeedbackBanner } from "@/components/feedback/InlineFeedbackBanner";
import {
  BookOpen,
  Plus,
  Edit2,
  Trash2,
  Search,
  ExternalLink,
  X,
  Save,
  ShieldCheck,
  FileText,
  Bookmark,
  Scroll,
} from "lucide-react";

export default function AdminSourcesPage() {
  const { sources, addSource, updateSource, deleteSource } = useAdmin();

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedType, setSelectedType] = useState<string>("all");
  const [selectedQuality, setSelectedQuality] = useState<string>("all");

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSource, setEditingSource] = useState<AdminSourceCitation | null>(null);
  const [deletingSource, setDeletingSource] = useState<AdminSourceCitation | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const [formData, setFormData] = useState<Partial<AdminSourceCitation>>({
    title: "",
    authorOrInscriber: "",
    type: "epigraphical",
    yearOrPeriod: "",
    referenceNumber: "",
    excerpt: "",
    url: "",
    qualityLevel: "A",
  });

  const openCreateModal = () => {
    setEditingSource(null);
    setFormError(null);
    setFormData({
      title: "",
      authorOrInscriber: "",
      type: "epigraphical",
      yearOrPeriod: "Early Medieval CE",
      referenceNumber: `ASI-REF-${Date.now().toString().slice(-4)}`,
      excerpt: "",
      url: "",
      qualityLevel: "A",
    });
    setIsModalOpen(true);
  };

  const openEditModal = (source: AdminSourceCitation) => {
    setEditingSource(source);
    setFormError(null);
    setFormData(JSON.parse(JSON.stringify(source)));
    setIsModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title?.trim() || !formData.referenceNumber?.trim()) {
      setFormError("Please provide the source title and reference number.");
      return;
    }
    setFormError(null);

    const payload: AdminSourceCitation = {
      id: editingSource ? editingSource.id : `src-${Date.now()}`,
      title: formData.title,
      authorOrInscriber: formData.authorOrInscriber || "Archaeological Survey / Scholarly Authors",
      type: (formData.type as any) || "epigraphical",
      yearOrPeriod: formData.yearOrPeriod || "Historical Era",
      referenceNumber: formData.referenceNumber,
      excerpt: formData.excerpt || "Scholarly citation excerpt documenting temple antiquity.",
      url: formData.url,
      qualityLevel: (formData.qualityLevel as any) || "A",
      templeCount: formData.templeCount || 0,
      updatedAt: new Date().toISOString(),
    };

    if (editingSource) {
      updateSource(editingSource.id, payload);
    } else {
      addSource(payload);
    }

    setIsModalOpen(false);
  };

  const filteredSources = useMemo(() => {
    return sources.filter((s) => {
      const matchesSearch =
        searchQuery.trim() === "" ||
        s.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        s.authorOrInscriber.toLowerCase().includes(searchQuery.toLowerCase()) ||
        s.referenceNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
        s.excerpt.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesType = selectedType === "all" || s.type === selectedType;
      const matchesQuality = selectedQuality === "all" || s.qualityLevel === selectedQuality;

      return matchesSearch && matchesType && matchesQuality;
    });
  }, [sources, searchQuery, selectedType, selectedQuality]);

  const qualityBadges: Record<string, { label: string; bg: string; text: string; border: string }> = {
    A: { label: "Level A: Primary / Epigraphic", bg: "rgba(22, 163, 74, 0.1)", text: "#16a34a", border: "rgba(22, 163, 74, 0.3)" },
    B: { label: "Level B: Scholarly Secondary", bg: "rgba(2, 132, 199, 0.1)", text: "#0284c7", border: "rgba(2, 132, 199, 0.3)" },
    C: { label: "Level C: Field / Survey", bg: "rgba(183, 123, 54, 0.1)", text: "var(--color-aged-brass)", border: "rgba(183, 123, 54, 0.3)" },
    D: { label: "Level D: Unverified Local", bg: "rgba(116, 95, 75, 0.1)", text: "var(--color-soft-stone)", border: "rgba(116, 95, 75, 0.3)" },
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
            Sources & Inscription Registry
          </h1>
          <p style={{ color: "var(--color-soft-stone)", fontSize: 13, margin: 0 }}>
            Master bibliography of epigraphical volumes (Epigraphia Indica, South Indian Inscriptions), Mackenzie Kaifiyats, gazetteers, and puranic manuscripts.
          </p>
          <NotSavedNotice>Source edits aren't saved to the server yet. They stay in this tab and are lost when you reload.</NotSavedNotice>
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
          <span>Add Source Citation</span>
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
              flex: "1 1 240px",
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
              placeholder="Search source title, inscriber, reference number..."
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
            <option value="all">All Source Types</option>
            <option value="epigraphical">Epigraphical Corpus</option>
            <option value="literary">Classical Literary Text</option>
            <option value="gazetteer">British Gazetteer</option>
            <option value="field_survey">Field Survey / Kaifiyat</option>
            <option value="scholarly_work">Scholarly Academic Work</option>
          </select>

          <select
            value={selectedQuality}
            onChange={(e) => setSelectedQuality(e.target.value)}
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
            <option value="all">All Quality Levels</option>
            <option value="A">Level A (Primary / Epigraphic)</option>
            <option value="B">Level B (Scholarly Secondary)</option>
            <option value="C">Level C (Field Survey)</option>
            <option value="D">Level D (Unverified)</option>
          </select>
        </div>

        <div style={{ fontSize: 12, color: "var(--color-soft-stone)" }}>
          Showing <strong>{filteredSources.length}</strong> sources
        </div>
      </div>

      {/* Sources Grid */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(360px, 1fr))", gap: 16 }}>
        {filteredSources.map((source) => {
          const qStyle = qualityBadges[source.qualityLevel] || qualityBadges.A;

          return (
            <div
              key={source.id}
              style={{
                background: "var(--color-jasmine-raised)",
                border: "1px solid var(--color-light-sandalwood)",
                borderRadius: 8,
                padding: 18,
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                gap: 12,
                boxShadow: "0 1px 3px rgba(51, 40, 32, 0.05)",
              }}
            >
              <div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8, marginBottom: 8 }}>
                  <span
                    style={{
                      padding: "2px 8px",
                      borderRadius: 12,
                      fontSize: 11,
                      fontWeight: 700,
                      background: qStyle.bg,
                      color: qStyle.text,
                      border: `1px solid ${qStyle.border}`,
                    }}
                  >
                    {qStyle.label}
                  </span>

                  <div style={{ display: "flex", gap: 4 }}>
                    <button
                      onClick={() => openEditModal(source)}
                      style={{ padding: 4, background: "none", border: "none", cursor: "pointer", color: "var(--color-soft-stone)" }}
                      title="Edit source"
                    >
                      <Edit2 size={15} />
                    </button>
                    <button
                      onClick={() => setDeletingSource(source)}
                      style={{ padding: 4, background: "none", border: "none", cursor: "pointer", color: "var(--color-kumkum)" }}
                      title="Delete source"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>

                <h3 style={{ margin: "0 0 4px 0", fontSize: 16, fontWeight: 700, color: "var(--color-black-stone)" }}>
                  {source.title}
                </h3>
                <div style={{ fontSize: 12, color: "var(--color-aged-brass)", fontWeight: 600, marginBottom: 8 }}>
                  {source.authorOrInscriber} • {source.yearOrPeriod}
                </div>

                <p style={{ fontSize: 12.5, lineHeight: 1.45, color: "var(--color-soft-stone)", margin: "0 0 10px 0" }}>
                  "{source.excerpt}"
                </p>
              </div>

              <div
                style={{
                  paddingTop: 10,
                  borderTop: "1px solid var(--color-pale-sandalwood)",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  fontSize: 11,
                  color: "var(--color-soft-stone)",
                }}
              >
                <code>{source.referenceNumber}</code>

                {source.url && (
                  <a
                    href={source.url}
                    target="_blank"
                    rel="noreferrer"
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 4,
                      color: "var(--color-kumkum)",
                      fontWeight: 600,
                      textDecoration: "none",
                    }}
                  >
                    <span>View Archive</span>
                    <ExternalLink size={12} />
                  </a>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Add / Edit Source Modal */}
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
              <div>
                <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700, display: "flex", alignItems: "center", gap: 8 }}>
                  <BookOpen size={20} color="var(--color-kumkum)" />
                  <span>{editingSource ? "Edit Source Citation" : "Add New Source Citation"}</span>
                </h2>
                <small style={{ color: "var(--color-soft-stone)", fontSize: 12 }}>
                  Register authoritative primary corpus records and historical references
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
              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 6 }}>
                  Source Title *
                </label>
                <input
                  type="text"
                  required
                  value={formData.title || ""}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="e.g. Epigraphia Indica Vol. XXVI"
                  style={{ width: "100%", padding: "8px 12px", borderRadius: 6, border: "1px solid var(--color-light-sandalwood)", fontSize: 13 }}
                />
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 6 }}>
                    Author / Inscriber / Institution
                  </label>
                  <input
                    type="text"
                    value={formData.authorOrInscriber || ""}
                    onChange={(e) => setFormData({ ...formData, authorOrInscriber: e.target.value })}
                    placeholder="e.g. Archaeological Survey of India"
                    style={{ width: "100%", padding: "8px 12px", borderRadius: 6, border: "1px solid var(--color-light-sandalwood)", fontSize: 13 }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 6 }}>
                    Year / Period of Record
                  </label>
                  <input
                    type="text"
                    value={formData.yearOrPeriod || ""}
                    onChange={(e) => setFormData({ ...formData, yearOrPeriod: e.target.value })}
                    placeholder="e.g. 1098 CE / 1941 CE"
                    style={{ width: "100%", padding: "8px 12px", borderRadius: 6, border: "1px solid var(--color-light-sandalwood)", fontSize: 13 }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 6 }}>
                    Source Type
                  </label>
                  <select
                    value={formData.type}
                    onChange={(e) => setFormData({ ...formData, type: e.target.value as any })}
                    style={{ width: "100%", padding: "8px 12px", borderRadius: 6, border: "1px solid var(--color-light-sandalwood)", fontSize: 13 }}
                  >
                    <option value="epigraphical">Epigraphical</option>
                    <option value="literary">Literary</option>
                    <option value="gazetteer">Gazetteer</option>
                    <option value="field_survey">Field Survey</option>
                    <option value="scholarly_work">Scholarly Work</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 6 }}>
                    Evidence Quality Level
                  </label>
                  <select
                    value={formData.qualityLevel}
                    onChange={(e) => setFormData({ ...formData, qualityLevel: e.target.value as any })}
                    style={{ width: "100%", padding: "8px 12px", borderRadius: 6, border: "1px solid var(--color-light-sandalwood)", fontSize: 13 }}
                  >
                    <option value="A">Level A (Primary / Epigraphic Edition)</option>
                    <option value="B">Level B (Scholarly Secondary Source)</option>
                    <option value="C">Level C (Field Survey / Journalistic)</option>
                    <option value="D">Level D (Unverified Local Lore)</option>
                  </select>
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 6 }}>
                    Reference Number / Code *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.referenceNumber || ""}
                    onChange={(e) => setFormData({ ...formData, referenceNumber: e.target.value })}
                    placeholder="e.g. ASI-EI-VOL-XXVI-P62"
                    style={{ width: "100%", padding: "8px 12px", borderRadius: 6, border: "1px solid var(--color-light-sandalwood)", fontSize: 13 }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 6 }}>
                    Archive URL
                  </label>
                  <input
                    type="url"
                    value={formData.url || ""}
                    onChange={(e) => setFormData({ ...formData, url: e.target.value })}
                    placeholder="https://..."
                    style={{ width: "100%", padding: "8px 12px", borderRadius: 6, border: "1px solid var(--color-light-sandalwood)", fontSize: 13 }}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 6 }}>
                  Source Excerpt / Abstract
                </label>
                <textarea
                  rows={3}
                  value={formData.excerpt || ""}
                  onChange={(e) => setFormData({ ...formData, excerpt: e.target.value })}
                  placeholder="Key quotation, inscription translation summary, or critical findings..."
                  style={{ width: "100%", padding: "8px 12px", borderRadius: 6, border: "1px solid var(--color-light-sandalwood)", fontSize: 13 }}
                />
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
                  style={{ padding: "8px 16px", background: "var(--color-pale-sandalwood)", border: "1px solid var(--color-light-sandalwood)", borderRadius: 6, fontSize: 13, cursor: "pointer" }}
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
                  <span>Save Source Citation</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Modal */}
      {deletingSource && (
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
            <h3 style={{ margin: "0 0 12px 0", fontSize: 16, fontWeight: 700 }}>Delete Source Citation</h3>
            <p style={{ fontSize: 13, color: "var(--color-black-stone)", marginBottom: 20 }}>
              Are you sure you want to delete the source <strong>"{deletingSource.title}"</strong>?
            </p>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
              <button
                onClick={() => setDeletingSource(null)}
                style={{ padding: "8px 14px", background: "var(--color-pale-sandalwood)", border: "1px solid var(--color-light-sandalwood)", borderRadius: 6, fontSize: 13 }}
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  deleteSource(deletingSource.id);
                  setDeletingSource(null);
                }}
                style={{ padding: "8px 16px", background: "var(--color-kumkum)", color: "#fff", border: "none", borderRadius: 6, fontSize: 13, fontWeight: 600 }}
              >
                Delete Source
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
