"use client";

import React, { useState, useMemo } from "react";
import { useAdmin } from "@/lib/admin/admin-context";
import {
  AdminFilterBar,
  AdminModal,
  AdminModalForm,
  AdminPageHeader,
  adminPrimaryButtonClass,
  Card,
  Field,
  fieldInputClass,
  fieldSelectClass,
  filterSelectClass,
  NotSavedNotice,
  Pill,
} from "@/app/admin/ui";
import { AdminMediaItem } from "@/lib/admin/admin-data";
import { ConfirmDialog } from "@/components/feedback/ConfirmDialog";
import {
  Image as ImageIcon,
  Plus,
  Edit2,
  Trash2,
  Copy,
  Grid,
  List,
} from "lucide-react";

function MediaTagList({
  tags,
  prefix = "",
}: {
  tags: string[];
  prefix?: string;
}) {
  return (
    <div className="flex flex-wrap gap-1">
      {tags.map((t) => (
        <Pill
          key={t}
          variant="default"
          className="rounded-sm border-0 px-1.5 py-0.5 text-[10px] font-normal"
        >
          {prefix}
          {t}
        </Pill>
      ))}
    </div>
  );
}

function MediaActionButtons({
  item,
  onCopyUrl,
  onEdit,
  onDelete,
  inline = false,
}: {
  item: AdminMediaItem;
  onCopyUrl: (url: string) => void;
  onEdit: (item: AdminMediaItem) => void;
  onDelete: (item: AdminMediaItem) => void;
  inline?: boolean;
}) {
  return (
    <div className={inline ? "inline-flex gap-1.5" : "flex gap-1.5"}>
      <button
        type="button"
        onClick={() => onCopyUrl(item.url)}
        className="p-1 bg-transparent border-0 cursor-pointer text-text-muted hover:text-text-primary"
        title="Copy URL"
      >
        <Copy size={14} />
      </button>

      <button
        type="button"
        onClick={() => onEdit(item)}
        className="p-1 bg-transparent border-0 cursor-pointer text-text-muted hover:text-text-primary"
        title="Edit metadata"
      >
        <Edit2 size={14} />
      </button>

      <button
        type="button"
        onClick={() => onDelete(item)}
        className="p-1 bg-transparent border-0 cursor-pointer text-accent hover:text-accent-strong"
        title="Delete asset"
      >
        <Trash2 size={14} />
      </button>
    </div>
  );
}

export default function AdminMediaPage() {
  const {
    mediaAssets,
    temples,
    districts,
    addMedia,
    updateMedia,
    deleteMedia,
    showToast,
  } = useAdmin();

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedType, setSelectedType] = useState<string>("all");
  const [selectedDistrict, setSelectedDistrict] = useState<string>("all");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingMedia, setEditingMedia] = useState<AdminMediaItem | null>(null);
  const [previewingMedia, setPreviewingMedia] = useState<AdminMediaItem | null>(
    null,
  );
  const [deletingMedia, setDeletingMedia] = useState<AdminMediaItem | null>(
    null,
  );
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

    const selectedTempleObj = temples.find(
      (t) => t.id === formData.templeId || t.slug === formData.templeId,
    );

    const payload: AdminMediaItem = {
      id: editingMedia ? editingMedia.id : `med-${Date.now()}`,
      title: formData.title,
      url: formData.url,
      type: (formData.type as any) || "photo",
      templeId: formData.templeId,
      templeName: selectedTempleObj
        ? selectedTempleObj.name.en
        : formData.templeName,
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
        (m.templeName &&
          m.templeName.toLowerCase().includes(searchQuery.toLowerCase())) ||
        m.tags.some((tag) =>
          tag.toLowerCase().includes(searchQuery.toLowerCase()),
        );

      const matchesType = selectedType === "all" || m.type === selectedType;
      const matchesDistrict =
        selectedDistrict === "all" || m.districtSlug === selectedDistrict;

      return matchesSearch && matchesType && matchesDistrict;
    });
  }, [mediaAssets, searchQuery, selectedType, selectedDistrict]);

  return (
    <div className="max-w-[1200px]">
      {/* Header */}
      <AdminPageHeader
        title="Media Asset Library"
        subtitle="Curate temple photography, lithic inscription rubbings, and architectural floor plan diagrams."
        notice={
          <NotSavedNotice>
            Media changes aren&apos;t saved to the server yet, and nothing is
            uploaded. They stay in this tab and are lost when you reload.
          </NotSavedNotice>
        }
        action={
          <button onClick={openCreateModal} className={adminPrimaryButtonClass}>
            <Plus size={16} />
            <span>Upload Media Asset</span>
          </button>
        }
      />

      {/* Filter Row */}
      <AdminFilterBar
        searchValue={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder="Search title, tag, photographer, temple..."
        trailing={
          <>
            <div className="flex border border-border rounded-sm overflow-hidden">
              <button
                type="button"
                onClick={() => setViewMode("grid")}
                className={`px-2.5 py-1.5 border-0 cursor-pointer ${
                  viewMode === "grid"
                    ? "bg-accent text-surface"
                    : "bg-surface-alt text-text-muted"
                }`}
                title="Grid View"
              >
                <Grid size={15} />
              </button>
              <button
                type="button"
                onClick={() => setViewMode("list")}
                className={`px-2.5 py-1.5 border-0 cursor-pointer ${
                  viewMode === "list"
                    ? "bg-accent text-surface"
                    : "bg-surface-alt text-text-muted"
                }`}
                title="List View"
              >
                <List size={15} />
              </button>
            </div>

            <span>
              <strong>{filteredMedia.length}</strong> items
            </span>
          </>
        }
      >
        <select
          value={selectedType}
          onChange={(e) => setSelectedType(e.target.value)}
          className={filterSelectClass}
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
          className={filterSelectClass}
        >
          <option value="all">All Districts</option>
          {districts.map((d) => (
            <option key={d.slug} value={d.slug}>
              {d.name.en}
            </option>
          ))}
        </select>
      </AdminFilterBar>

      {/* Grid View */}
      {viewMode === "grid" ? (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(280px,1fr))] gap-4">
          {filteredMedia.map((item) => (
            <Card
              key={item.id}
              padding="none"
              className="rounded-md overflow-hidden flex flex-col shadow-2xs"
            >
              <button
                type="button"
                className="relative h-[180px] w-full p-0 border-0 cursor-pointer bg-text-primary text-left"
                onClick={() => setPreviewingMedia(item)}
                aria-label={`Preview ${item.title}`}
              >
                <img
                  src={item.url}
                  alt={item.altTextEn}
                  className="w-full h-full object-cover transition-opacity duration-200"
                />
                <span className="absolute top-2 left-2 px-1.5 py-0.5 rounded-sm bg-text-primary/75 text-surface text-[10px] font-bold uppercase">
                  {item.type.replace(/_/g, " ")}
                </span>
              </button>

              <div className="p-3.5 flex flex-col gap-2 flex-1">
                <div>
                  <h3 className="mb-0.5 text-sm font-bold text-text-primary">
                    {item.title}
                  </h3>
                  <small className="text-accent-brass text-[11px]">
                    {item.templeName ||
                      item.districtSlug ||
                      "Unassociated Asset"}
                  </small>
                </div>

                <MediaTagList tags={item.tags} prefix="#" />

                <div className="mt-auto pt-2 border-t border-surface-alt flex justify-between items-center text-[11px] text-text-muted">
                  <span>{item.license}</span>

                  <MediaActionButtons
                    item={item}
                    onCopyUrl={handleCopyUrl}
                    onEdit={openEditModal}
                    onDelete={setDeletingMedia}
                  />
                </div>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        /* List View */
        <Card padding="none" className="rounded-md overflow-hidden">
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
                    <strong className="block text-text-primary">
                      {item.title}
                    </strong>
                    <small className="text-text-muted">{item.templeName}</small>
                  </td>
                  <td className="py-3 px-4 capitalize text-text-primary">
                    {item.type.replace(/_/g, " ")}
                  </td>
                  <td className="py-3 px-4 text-xs text-text-primary">
                    <div>{item.credit}</div>
                    <small className="text-text-muted">{item.license}</small>
                  </td>
                  <td className="py-3 px-4">
                    <MediaTagList tags={item.tags} />
                  </td>
                  <td className="py-3 px-4 text-right">
                    <MediaActionButtons
                      item={item}
                      onCopyUrl={handleCopyUrl}
                      onEdit={openEditModal}
                      onDelete={setDeletingMedia}
                      inline
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      {/* Add / Edit Modal */}
      <AdminModal
        open={isModalOpen}
        onOpenChange={setIsModalOpen}
        title={editingMedia ? "Edit Media Asset" : "Upload New Media Asset"}
        titleIcon={<ImageIcon size={20} className="text-accent" />}
        maxWidth={680}
      >
        <AdminModalForm
          onSubmit={handleSave}
          noValidate
          error={formError}
          onDismissError={() => setFormError(null)}
          onCancel={() => setIsModalOpen(false)}
          submitLabel="Save Media Asset"
        >
          <Field label="Asset Title" required>
            <input
              type="text"
              required
              value={formData.title || ""}
              onChange={(e) =>
                setFormData({ ...formData, title: e.target.value })
              }
              placeholder="e.g. Draksharamam Vimana and Prakara"
              className={fieldInputClass}
            />
          </Field>

          <Field label="Image URL" required>
            <input
              type="url"
              required
              value={formData.url || ""}
              onChange={(e) =>
                setFormData({ ...formData, url: e.target.value })
              }
              placeholder="/images/temple-placeholder.svg"
              className={fieldInputClass}
            />
          </Field>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Media Type">
              <select
                value={formData.type}
                onChange={(e) =>
                  setFormData({ ...formData, type: e.target.value as any })
                }
                className={fieldSelectClass}
              >
                <option value="photo">Photograph</option>
                <option value="floor_plan">Floor Plan Diagram</option>
                <option value="inscription_photo">Inscription Rubbing</option>
                <option value="diagram">Architectural Diagram</option>
              </select>
            </Field>

            <Field label="Temple Association">
              <select
                value={formData.templeId}
                onChange={(e) => {
                  const t = temples.find(
                    (item) =>
                      item.id === e.target.value ||
                      item.slug === e.target.value,
                  );
                  setFormData({
                    ...formData,
                    templeId: e.target.value,
                    templeName: t?.name.en,
                    districtSlug: t?.districtSlug,
                  });
                }}
                className={fieldSelectClass}
              >
                <option value="">(No specific temple)</option>
                {temples.map((t) => (
                  <option key={t.slug} value={t.slug}>
                    {t.name.en} ({t.districtName})
                  </option>
                ))}
              </select>
            </Field>

            <Field label="License Rights">
              <select
                value={formData.license}
                onChange={(e) =>
                  setFormData({ ...formData, license: e.target.value })
                }
                className={fieldSelectClass}
              >
                <option value="CC BY-SA 4.0">CC BY-SA 4.0</option>
                <option value="CC BY 4.0">CC BY 4.0</option>
                <option value="Public Domain">Public Domain</option>
                <option value="Devasthanam Official Rights">
                  Devasthanam Official Rights
                </option>
                <option value="ASI Copyright">ASI Copyright</option>
              </select>
            </Field>

            <Field label="Credit / Source">
              <input
                type="text"
                value={formData.credit || ""}
                onChange={(e) =>
                  setFormData({ ...formData, credit: e.target.value })
                }
                placeholder="e.g. Archaeological Survey of India"
                className={fieldInputClass}
              />
            </Field>
          </div>

          <Field label="Tags (comma separated)">
            <input
              type="text"
              value={tagsInput}
              onChange={(e) => setTagsInput(e.target.value)}
              placeholder="Vimana, Dravidian, Prakara, Inscription"
              className={fieldInputClass}
            />
          </Field>
        </AdminModalForm>
      </AdminModal>

      {/* Preview Modal */}
      <AdminModal
        open={Boolean(previewingMedia)}
        onOpenChange={(open) => {
          if (!open) setPreviewingMedia(null);
        }}
        title={previewingMedia?.title || "Media Preview"}
        closeLabel="Close preview"
        description={
          previewingMedia
            ? `${previewingMedia.credit} • ${previewingMedia.license}`
            : undefined
        }
        maxWidth={900}
      >
        {previewingMedia && (
          <div>
            <img
              src={previewingMedia.url}
              alt={previewingMedia.altTextEn}
              className="w-full max-h-[65vh] object-contain bg-text-primary"
            />
            <div className="p-4 flex justify-end items-center">
              <button
                type="button"
                onClick={() => handleCopyUrl(previewingMedia.url)}
                className="px-3 py-1.5 bg-surface-alt border border-border rounded-sm text-xs text-text-primary cursor-pointer flex items-center gap-1.5"
              >
                <Copy size={14} />
                <span>Copy URL</span>
              </button>
            </div>
          </div>
        )}
      </AdminModal>

      {/* Delete Modal */}
      <ConfirmDialog
        open={Boolean(deletingMedia)}
        onOpenChange={(open) => {
          if (!open) setDeletingMedia(null);
        }}
        title="Delete Media Asset"
        description={
          deletingMedia
            ? `Are you sure you want to delete "${deletingMedia.title}"?`
            : ""
        }
        confirmLabel="Delete Asset"
        cancelLabel="Cancel"
        onConfirm={() => {
          if (deletingMedia) {
            deleteMedia(deletingMedia.id);
            setDeletingMedia(null);
          }
        }}
      />
    </div>
  );
}
