"use client";

import React, { useState, useMemo } from "react";
import { useAdmin } from "@/lib/admin/admin-context";
import { NotSavedNotice } from "@/app/admin/ui";
import { AdminMediaItem } from "@/lib/admin/admin-data";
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
    setFormData(JSON.parse(JSON.stringify(media)));
    setTagsInput(media.tags.join(", "));
    setIsModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title || !formData.url) {
      alert("Please provide the media title and valid image URL.");
      return;
    }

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
    <div className="max-w-[1200px]">
      {/* Header */}
      <div className="flex justify-between items-center mb-6 flex-wrap gap-4">
        <div>
          <h1 className="font-telugu text-[28px] font-semibold mb-1 text-text-primary">
            Media Asset Library
          </h1>
          <p className="text-text-muted text-[13px] m-0">
            Curate temple photography, lithic inscription rubbings, and architectural floor plan diagrams.
          </p>
          <NotSavedNotice>Media changes aren't saved to the server yet, and nothing is uploaded. They stay in this tab and are lost when you reload.</NotSavedNotice>
        </div>

        <button
          onClick={openCreateModal}
          className="flex items-center gap-2 px-4.5 py-2 bg-accent hover:bg-accent-strong text-surface border-0 rounded-sm text-[13px] font-semibold cursor-pointer shadow-sm transition-colors"
        >
          <Plus size={16} />
          <span>Upload Media Asset</span>
        </button>
      </div>

      {/* Filter Row */}
      <div className="bg-surface border border-border rounded-md px-4.5 py-3.5 mb-6 flex gap-3 flex-wrap items-center justify-between">
        <div className="flex gap-3 flex-[1_1_320px] flex-wrap">
          <div className="flex-[1_1_220px] flex items-center gap-2 bg-surface-alt border border-border rounded-sm px-3">
            <Search size={16} className="text-text-muted shrink-0" />
            <input
              type="text"
              placeholder="Search title, tag, photographer, temple..."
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
            <option value="all">All Media Types</option>
            <option value="photo">Photographs</option>
            <option value="floor_plan">Floor Plans</option>
            <option value="inscription_photo">Inscription Rubbings</option>
            <option value="diagram">Diagrams</option>
          </select>

          <select
            value={selectedDistrict}
            onChange={(e) => setSelectedDistrict(e.target.value)}
            className="px-3 py-2 bg-surface-alt border border-border rounded-sm text-[13px] text-text-primary cursor-pointer"
          >
            <option value="all">All Districts</option>
            {districts.map((d) => (
              <option key={d.slug} value={d.slug}>
                {d.name.en}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex border border-border rounded-sm overflow-hidden">
            <button
              onClick={() => setViewMode("grid")}
              className={`px-2.5 py-1.5 border-0 cursor-pointer ${
                viewMode === "grid" ? "bg-accent text-surface" : "bg-surface-alt text-text-muted"
              }`}
              title="Grid View"
            >
              <Grid size={15} />
            </button>
            <button
              onClick={() => setViewMode("list")}
              className={`px-2.5 py-1.5 border-0 cursor-pointer ${
                viewMode === "list" ? "bg-accent text-surface" : "bg-surface-alt text-text-muted"
              }`}
              title="List View"
            >
              <List size={15} />
            </button>
          </div>

          <div className="text-xs text-text-muted">
            <strong>{filteredMedia.length}</strong> items
          </div>
        </div>
      </div>

      {/* Grid View */}
      {viewMode === "grid" ? (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(280px,1fr))] gap-4">
          {filteredMedia.map((item) => (
            <div
              key={item.id}
              className="bg-surface border border-border rounded-md overflow-hidden flex flex-col shadow-2xs"
            >
              <div
                className="relative h-[180px] cursor-pointer bg-text-primary"
                onClick={() => setPreviewingMedia(item)}
              >
                <img
                  src={item.url}
                  alt={item.altTextEn}
                  className="w-full h-full object-cover transition-opacity duration-200"
                />
                <span className="absolute top-2 left-2 px-1.5 py-0.5 rounded-sm bg-text-primary/75 text-surface text-[10px] font-bold uppercase">
                  {item.type.replace(/_/g, " ")}
                </span>
              </div>

              <div className="p-3.5 flex flex-col gap-2 flex-1">
                <div>
                  <h3 className="mb-0.5 text-sm font-bold text-text-primary">
                    {item.title}
                  </h3>
                  <small className="text-accent-brass text-[11px]">
                    {item.templeName || item.districtSlug || "Unassociated Asset"}
                  </small>
                </div>

                <div className="flex flex-wrap gap-1">
                  {item.tags.map((t) => (
                    <span
                      key={t}
                      className="px-1.5 py-0.5 rounded-sm bg-surface-alt text-[10px] text-text-muted"
                    >
                      #{t}
                    </span>
                  ))}
                </div>

                <div className="mt-auto pt-2 border-t border-surface-alt flex justify-between items-center text-[11px] text-text-muted">
                  <span>{item.license}</span>

                  <div className="flex gap-1.5">
                    <button
                      onClick={() => handleCopyUrl(item.url)}
                      className="p-1 bg-transparent border-0 cursor-pointer text-text-muted hover:text-text-primary"
                      title="Copy URL"
                    >
                      <Copy size={14} />
                    </button>

                    <button
                      onClick={() => openEditModal(item)}
                      className="p-1 bg-transparent border-0 cursor-pointer text-text-muted hover:text-text-primary"
                      title="Edit metadata"
                    >
                      <Edit2 size={14} />
                    </button>

                    <button
                      onClick={() => setDeletingMedia(item)}
                      className="p-1 bg-transparent border-0 cursor-pointer text-accent hover:text-accent-strong"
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
        <div className="bg-surface border border-border rounded-md overflow-hidden">
          <table className="w-full border-collapse text-left text-[13px]">
            <thead>
              <tr className="bg-surface-alt border-b border-border text-[11px] font-bold uppercase text-accent-brass">
                <th className="py-3 px-4 w-[60px]">Asset</th>
                <th className="py-3 px-4">Title & Temple</th>
                <th className="py-3 px-4">Type</th>
                <th className="py-3 px-4">Credit & Rights</th>
                <th className="py-3 px-4">Tags</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredMedia.map((item) => (
                <tr key={item.id} className="border-b border-surface-alt">
                  <td className="py-3 px-4">
                    <img
                      src={item.url}
                      alt={item.title}
                      className="w-11 h-11 rounded-sm object-cover"
                    />
                  </td>
                  <td className="py-3 px-4">
                    <strong className="block text-text-primary">{item.title}</strong>
                    <small className="text-text-muted">{item.templeName}</small>
                  </td>
                  <td className="py-3 px-4 capitalize text-text-primary">{item.type.replace(/_/g, " ")}</td>
                  <td className="py-3 px-4 text-xs text-text-primary">
                    <div>{item.credit}</div>
                    <small className="text-text-muted">{item.license}</small>
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex gap-1 flex-wrap">
                      {item.tags.map((t) => (
                        <span key={t} className="text-[10px] px-1.5 py-0.5 bg-surface-alt text-text-muted rounded-sm">
                          {t}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <div className="inline-flex gap-1.5">
                      <button onClick={() => handleCopyUrl(item.url)} className="p-1 bg-transparent border-0 cursor-pointer text-text-muted hover:text-text-primary">
                        <Copy size={14} />
                      </button>
                      <button onClick={() => openEditModal(item)} className="p-1 bg-transparent border-0 cursor-pointer text-text-muted hover:text-text-primary">
                        <Edit2 size={14} />
                      </button>
                      <button onClick={() => setDeletingMedia(item)} className="p-1 bg-transparent border-0 cursor-pointer text-accent hover:text-accent-strong">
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
        <div className="fixed inset-0 bg-text-primary/60 backdrop-blur-xs z-[1000] flex items-center justify-center p-4">
          <div className="w-full max-w-[680px] max-h-[90vh] bg-canvas rounded-lg border border-border shadow-xl flex flex-col overflow-hidden">
            <div className="px-6 py-4 bg-surface border-b border-border flex items-center justify-between">
              <h2 className="m-0 text-lg font-bold flex items-center gap-2 text-text-primary">
                <ImageIcon size={20} className="text-accent" />
                <span>{editingMedia ? "Edit Media Asset" : "Upload New Media Asset"}</span>
              </h2>

              <button onClick={() => setIsModalOpen(false)} className="bg-transparent border-0 cursor-pointer text-text-muted hover:text-text-primary">
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSave} className="flex-1 overflow-y-auto p-6 flex flex-col gap-4">
              <div>
                <label className="block text-xs font-bold mb-1.5 text-text-primary">
                  Asset Title *
                </label>
                <input
                  type="text"
                  required
                  value={formData.title || ""}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="e.g. Draksharamam Vimana and Prakara"
                  className="w-full px-3 py-2 rounded-sm border border-border bg-surface text-text-primary text-[13px]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold mb-1.5 text-text-primary">
                  Image URL *
                </label>
                <input
                  type="url"
                  required
                  value={formData.url || ""}
                  onChange={(e) => setFormData({ ...formData, url: e.target.value })}
                  placeholder="/images/temple-placeholder.svg"
                  className="w-full px-3 py-2 rounded-sm border border-border bg-surface text-text-primary text-[13px]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold mb-1.5 text-text-primary">
                    Media Type
                  </label>
                  <select
                    value={formData.type}
                    onChange={(e) => setFormData({ ...formData, type: e.target.value as any })}
                    className="w-full px-3 py-2 rounded-sm border border-border bg-surface text-text-primary text-[13px]"
                  >
                    <option value="photo">Photograph</option>
                    <option value="floor_plan">Floor Plan Diagram</option>
                    <option value="inscription_photo">Inscription Rubbing</option>
                    <option value="diagram">Architectural Diagram</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold mb-1.5 text-text-primary">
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
                    className="w-full px-3 py-2 rounded-sm border border-border bg-surface text-text-primary text-[13px]"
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
                  <label className="block text-xs font-bold mb-1.5 text-text-primary">
                    License Rights
                  </label>
                  <select
                    value={formData.license}
                    onChange={(e) => setFormData({ ...formData, license: e.target.value })}
                    className="w-full px-3 py-2 rounded-sm border border-border bg-surface text-text-primary text-[13px]"
                  >
                    <option value="CC BY-SA 4.0">CC BY-SA 4.0</option>
                    <option value="CC BY 4.0">CC BY 4.0</option>
                    <option value="Public Domain">Public Domain</option>
                    <option value="Devasthanam Official Rights">Devasthanam Official Rights</option>
                    <option value="ASI Copyright">ASI Copyright</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold mb-1.5 text-text-primary">
                    Credit / Source
                  </label>
                  <input
                    type="text"
                    value={formData.credit || ""}
                    onChange={(e) => setFormData({ ...formData, credit: e.target.value })}
                    placeholder="e.g. Archaeological Survey of India"
                    className="w-full px-3 py-2 rounded-sm border border-border bg-surface text-text-primary text-[13px]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold mb-1.5 text-text-primary">
                  Tags (comma separated)
                </label>
                <input
                  type="text"
                  value={tagsInput}
                  onChange={(e) => setTagsInput(e.target.value)}
                  placeholder="Vimana, Dravidian, Prakara, Inscription"
                  className="w-full px-3 py-2 rounded-sm border border-border bg-surface text-text-primary text-[13px]"
                />
              </div>

              <div className="flex justify-end gap-2.5 mt-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 bg-surface-alt border border-border rounded-sm text-[13px] text-text-primary cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-accent hover:bg-accent-strong text-surface border-0 rounded-sm text-[13px] font-semibold flex items-center gap-1.5 cursor-pointer"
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
          className="fixed inset-0 bg-text-primary/80 backdrop-blur-sm z-[1000] flex items-center justify-center p-4"
          onClick={() => setPreviewingMedia(null)}
        >
          <div
            className="max-w-[900px] w-full bg-surface rounded-md overflow-hidden border border-border"
            onClick={(e) => e.stopPropagation()}
          >
            <img src={previewingMedia.url} alt={previewingMedia.altTextEn} className="w-full max-h-[65vh] object-contain bg-text-primary" />
            <div className="p-4 flex justify-between items-center">
              <div>
                <strong className="text-[15px] block text-text-primary">{previewingMedia.title}</strong>
                <small className="text-text-muted">
                  {previewingMedia.credit} • {previewingMedia.license}
                </small>
              </div>
              <button
                onClick={() => handleCopyUrl(previewingMedia.url)}
                className="px-3 py-1.5 bg-surface-alt border border-border rounded-sm text-xs text-text-primary cursor-pointer flex items-center gap-1.5"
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
        <div className="fixed inset-0 bg-text-primary/60 backdrop-blur-xs z-[1000] flex items-center justify-center p-4">
          <div className="w-full max-w-[420px] bg-surface rounded-md border border-border p-6">
            <h3 className="mb-3 text-base font-bold text-text-primary">Delete Media Asset</h3>
            <p className="text-[13px] text-text-primary mb-5">
              Are you sure you want to delete <strong>"{deletingMedia.title}"</strong>?
            </p>
            <div className="flex justify-end gap-2.5">
              <button onClick={() => setDeletingMedia(null)} className="px-3.5 py-2 bg-surface-alt border border-border rounded-sm text-[13px] text-text-primary cursor-pointer">
                Cancel
              </button>
              <button
                onClick={() => {
                  deleteMedia(deletingMedia.id);
                  setDeletingMedia(null);
                }}
                className="px-4 py-2 bg-accent hover:bg-accent-strong text-surface border-0 rounded-sm text-[13px] font-semibold cursor-pointer"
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
