"use client";

import React, { useState, useMemo } from "react";
import { useAdmin } from "@/lib/admin/admin-context";
import { NotSavedNotice } from "@/app/admin/ui";
import { AdminSourceCitation } from "@/lib/admin/admin-data";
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
    setFormData(JSON.parse(JSON.stringify(source)));
    setIsModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title || !formData.referenceNumber) {
      alert("Please provide the source title and reference number.");
      return;
    }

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

  const qualityBadges: Record<string, { label: string; className: string }> = {
    A: { label: "Level A: Primary / Epigraphic", className: "bg-status-verified-wash text-status-verified border-status-verified/30" },
    B: { label: "Level B: Scholarly Secondary", className: "bg-surface-alt text-map-water border-map-water/30" },
    C: { label: "Level C: Field / Survey", className: "bg-status-unverified-wash text-accent-brass border-accent-brass/30" },
    D: { label: "Level D: Unverified Local", className: "bg-surface-alt text-text-muted border-border-strong" },
  };

  return (
    <div className="max-w-[1200px]">
      {/* Header */}
      <div className="flex justify-between items-center mb-6 flex-wrap gap-4">
        <div>
          <h1 className="font-telugu text-[28px] font-semibold mb-1 text-text-primary">
            Sources & Inscription Registry
          </h1>
          <p className="text-text-muted text-[13px] m-0">
            Master bibliography of epigraphical volumes (Epigraphia Indica, South Indian Inscriptions), Mackenzie Kaifiyats, gazetteers, and puranic manuscripts.
          </p>
          <NotSavedNotice>Source edits aren't saved to the server yet. They stay in this tab and are lost when you reload.</NotSavedNotice>
        </div>

        <button
          onClick={openCreateModal}
          className="flex items-center gap-2 px-4.5 py-2 bg-accent hover:bg-accent-strong text-surface border-0 rounded-sm text-[13px] font-semibold cursor-pointer shadow-sm transition-colors"
        >
          <Plus size={16} />
          <span>Add Source Citation</span>
        </button>
      </div>

      {/* Filter Row */}
      <div className="bg-surface border border-border rounded-md px-4.5 py-3.5 mb-6 flex gap-3 flex-wrap items-center justify-between">
        <div className="flex gap-3 flex-[1_1_320px] flex-wrap">
          <div className="flex-[1_1_240px] flex items-center gap-2 bg-surface-alt border border-border rounded-sm px-3">
            <Search size={16} className="text-text-muted shrink-0" />
            <input
              type="text"
              placeholder="Search source title, inscriber, reference number..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full py-2 bg-transparent border-0 outline-none text-[13px] text-text-primary"
            />
          </div>

          <select
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value)}
            className="px-3 py-2 bg-surface-alt border border-border rounded-sm text-[13px] text-text-primary cursor-pointer"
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
            className="px-3 py-2 bg-surface-alt border border-border rounded-sm text-[13px] text-text-primary cursor-pointer"
          >
            <option value="all">All Quality Levels</option>
            <option value="A">Level A (Primary / Epigraphic)</option>
            <option value="B">Level B (Scholarly Secondary)</option>
            <option value="C">Level C (Field Survey)</option>
            <option value="D">Level D (Unverified)</option>
          </select>
        </div>

        <div className="text-xs text-text-muted">
          Showing <strong>{filteredSources.length}</strong> sources
        </div>
      </div>

      {/* Sources Grid */}
      <div className="grid grid-cols-[repeat(auto-fill,minmax(360px,1fr))] gap-4">
        {filteredSources.map((source) => {
          const qStyle = qualityBadges[source.qualityLevel] || qualityBadges.A;

          return (
            <div
              key={source.id}
              className="bg-surface border border-border rounded-md p-4.5 flex flex-col justify-between gap-3 shadow-2xs"
            >
              <div>
                <div className="flex justify-between items-start gap-2 mb-2">
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-bold border ${qStyle.className}`}
                  >
                    {qStyle.label}
                  </span>

                  <div className="flex gap-1">
                    <button
                      onClick={() => openEditModal(source)}
                      className="p-1 bg-transparent border-0 cursor-pointer text-text-muted hover:text-text-primary"
                      title="Edit source"
                    >
                      <Edit2 size={15} />
                    </button>
                    <button
                      onClick={() => setDeletingSource(source)}
                      className="p-1 bg-transparent border-0 cursor-pointer text-accent hover:text-accent-strong"
                      title="Delete source"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>

                <h3 className="mb-1 text-base font-bold text-text-primary">
                  {source.title}
                </h3>
                <div className="text-xs text-accent-brass font-semibold mb-2">
                  {source.authorOrInscriber} • {source.yearOrPeriod}
                </div>

                <p className="text-[12.5px] leading-snug text-text-muted mb-2.5">
                  "{source.excerpt}"
                </p>
              </div>

              <div className="pt-2.5 border-t border-surface-alt flex justify-between items-center text-[11px] text-text-muted">
                <code>{source.referenceNumber}</code>

                {source.url && (
                  <a
                    href={source.url}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-1 text-accent font-semibold no-underline hover:underline"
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
        <div className="fixed inset-0 bg-text-primary/60 backdrop-blur-xs z-[1000] flex items-center justify-center p-4">
          <div className="w-full max-w-[680px] max-h-[90vh] bg-canvas rounded-lg border border-border shadow-xl flex flex-col overflow-hidden">
            <div className="px-6 py-4 bg-surface border-b border-border flex items-center justify-between">
              <div>
                <h2 className="m-0 text-lg font-bold flex items-center gap-2 text-text-primary">
                  <BookOpen size={20} className="text-accent" />
                  <span>{editingSource ? "Edit Source Citation" : "Add New Source Citation"}</span>
                </h2>
                <small className="text-text-muted text-xs">
                  Register authoritative primary corpus records and historical references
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
              <div>
                <label className="block text-xs font-bold mb-1.5 text-text-primary">
                  Source Title *
                </label>
                <input
                  type="text"
                  required
                  value={formData.title || ""}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="e.g. Epigraphia Indica Vol. XXVI"
                  className="w-full px-3 py-2 rounded-sm border border-border bg-surface text-text-primary text-[13px]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold mb-1.5 text-text-primary">
                    Author / Inscriber / Institution
                  </label>
                  <input
                    type="text"
                    value={formData.authorOrInscriber || ""}
                    onChange={(e) => setFormData({ ...formData, authorOrInscriber: e.target.value })}
                    placeholder="e.g. Archaeological Survey of India"
                    className="w-full px-3 py-2 rounded-sm border border-border bg-surface text-text-primary text-[13px]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold mb-1.5 text-text-primary">
                    Year / Period of Record
                  </label>
                  <input
                    type="text"
                    value={formData.yearOrPeriod || ""}
                    onChange={(e) => setFormData({ ...formData, yearOrPeriod: e.target.value })}
                    placeholder="e.g. 1098 CE / 1941 CE"
                    className="w-full px-3 py-2 rounded-sm border border-border bg-surface text-text-primary text-[13px]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold mb-1.5 text-text-primary">
                    Source Type
                  </label>
                  <select
                    value={formData.type}
                    onChange={(e) => setFormData({ ...formData, type: e.target.value as any })}
                    className="w-full px-3 py-2 rounded-sm border border-border bg-surface text-text-primary text-[13px]"
                  >
                    <option value="epigraphical">Epigraphical</option>
                    <option value="literary">Literary</option>
                    <option value="gazetteer">Gazetteer</option>
                    <option value="field_survey">Field Survey</option>
                    <option value="scholarly_work">Scholarly Work</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold mb-1.5 text-text-primary">
                    Evidence Quality Level
                  </label>
                  <select
                    value={formData.qualityLevel}
                    onChange={(e) => setFormData({ ...formData, qualityLevel: e.target.value as any })}
                    className="w-full px-3 py-2 rounded-sm border border-border bg-surface text-text-primary text-[13px]"
                  >
                    <option value="A">Level A (Primary / Epigraphic Edition)</option>
                    <option value="B">Level B (Scholarly Secondary Source)</option>
                    <option value="C">Level C (Field Survey / Journalistic)</option>
                    <option value="D">Level D (Unverified Local Lore)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold mb-1.5 text-text-primary">
                    Reference Number / Code *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.referenceNumber || ""}
                    onChange={(e) => setFormData({ ...formData, referenceNumber: e.target.value })}
                    placeholder="e.g. ASI-EI-VOL-XXVI-P62"
                    className="w-full px-3 py-2 rounded-sm border border-border bg-surface text-text-primary text-[13px]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold mb-1.5 text-text-primary">
                    Archive URL
                  </label>
                  <input
                    type="url"
                    value={formData.url || ""}
                    onChange={(e) => setFormData({ ...formData, url: e.target.value })}
                    placeholder="https://..."
                    className="w-full px-3 py-2 rounded-sm border border-border bg-surface text-text-primary text-[13px]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold mb-1.5 text-text-primary">
                  Source Excerpt / Abstract
                </label>
                <textarea
                  rows={3}
                  value={formData.excerpt || ""}
                  onChange={(e) => setFormData({ ...formData, excerpt: e.target.value })}
                  placeholder="Key quotation, inscription translation summary, or critical findings..."
                  className="w-full px-3 py-2 rounded-sm border border-border bg-surface text-text-primary text-[13px]"
                />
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
                  <span>Save Source Citation</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Modal */}
      {deletingSource && (
        <div className="fixed inset-0 bg-text-primary/60 backdrop-blur-xs z-[1000] flex items-center justify-center p-4">
          <div className="w-full max-w-[420px] bg-surface rounded-md border border-border p-6">
            <h3 className="mb-3 text-base font-bold text-text-primary">Delete Source Citation</h3>
            <p className="text-[13px] text-text-primary mb-5">
              Are you sure you want to delete the source <strong>"{deletingSource.title}"</strong>?
            </p>
            <div className="flex justify-end gap-2.5">
              <button
                onClick={() => setDeletingSource(null)}
                className="px-3.5 py-2 bg-surface-alt border border-border rounded-sm text-[13px] text-text-primary cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  deleteSource(deletingSource.id);
                  setDeletingSource(null);
                }}
                className="px-4 py-2 bg-accent hover:bg-accent-strong text-surface border-0 rounded-sm text-[13px] font-semibold cursor-pointer"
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
