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
  fieldTextareaClass,
  filterSelectClass,
  NotSavedNotice,
  Pill,
} from "@/app/admin/ui";
import { AdminSourceCitation } from "@/lib/admin/admin-data";
import { ConfirmDialog } from "@/components/feedback/ConfirmDialog";
import { BookOpen, Plus, Edit2, Trash2, ExternalLink } from "lucide-react";

export default function AdminSourcesPage() {
  const { sources, addSource, updateSource, deleteSource } = useAdmin();

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedType, setSelectedType] = useState<string>("all");
  const [selectedQuality, setSelectedQuality] = useState<string>("all");

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSource, setEditingSource] =
    useState<AdminSourceCitation | null>(null);
  const [deletingSource, setDeletingSource] =
    useState<AdminSourceCitation | null>(null);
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
      authorOrInscriber:
        formData.authorOrInscriber ||
        "Archaeological Survey / Scholarly Authors",
      type: (formData.type as any) || "epigraphical",
      yearOrPeriod: formData.yearOrPeriod || "Historical Era",
      referenceNumber: formData.referenceNumber,
      excerpt:
        formData.excerpt ||
        "Scholarly citation excerpt documenting temple antiquity.",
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
      const matchesQuality =
        selectedQuality === "all" || s.qualityLevel === selectedQuality;

      return matchesSearch && matchesType && matchesQuality;
    });
  }, [sources, searchQuery, selectedType, selectedQuality]);

  const qualityBadges: Record<string, { label: string; className: string }> = {
    A: {
      label: "Level A: Primary / Epigraphic",
      className:
        "bg-status-verified-wash text-status-verified border-status-verified/30",
    },
    B: {
      label: "Level B: Scholarly Secondary",
      className: "bg-surface-alt text-map-water border-map-water/30",
    },
    C: {
      label: "Level C: Field / Survey",
      className:
        "bg-status-unverified-wash text-accent-brass border-accent-brass/30",
    },
    D: {
      label: "Level D: Unverified Local",
      className: "bg-surface-alt text-text-muted border-border-strong",
    },
  };

  return (
    <div className="max-w-[1200px]">
      {/* Header */}
      <AdminPageHeader
        title="Sources & Inscription Registry"
        subtitle="Master bibliography of epigraphical volumes (Epigraphia Indica, South Indian Inscriptions), Mackenzie Kaifiyats, gazetteers, and puranic manuscripts."
        notice={
          <NotSavedNotice>
            Source edits aren&apos;t saved to the server yet. They stay in this
            tab and are lost when you reload.
          </NotSavedNotice>
        }
        action={
          <button onClick={openCreateModal} className={adminPrimaryButtonClass}>
            <Plus size={16} />
            <span>Add Source Citation</span>
          </button>
        }
      />

      {/* Filter Row */}
      <AdminFilterBar
        searchValue={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder="Search source title, inscriber, reference number..."
        trailing={
          <span>
            Showing <strong>{filteredSources.length}</strong> sources
          </span>
        }
      >
        <select
          value={selectedType}
          onChange={(e) => setSelectedType(e.target.value)}
          className={filterSelectClass}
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
          className={filterSelectClass}
        >
          <option value="all">All Quality Levels</option>
          <option value="A">Level A (Primary / Epigraphic)</option>
          <option value="B">Level B (Scholarly Secondary)</option>
          <option value="C">Level C (Field Survey)</option>
          <option value="D">Level D (Unverified)</option>
        </select>
      </AdminFilterBar>

      {/* Sources Grid */}
      <div className="grid grid-cols-[repeat(auto-fill,minmax(360px,1fr))] gap-4">
        {filteredSources.map((source) => {
          const qStyle = qualityBadges[source.qualityLevel] || qualityBadges.A;

          return (
            <Card
              key={source.id}
              padding="none"
              className="rounded-md p-4.5 flex flex-col justify-between gap-3 shadow-2xs"
            >
              <div>
                <div className="flex justify-between items-start gap-2 mb-2">
                  <Pill
                    variant="custom"
                    className={`font-bold ${qStyle.className}`}
                  >
                    {qStyle.label}
                  </Pill>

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
                  &ldquo;{source.excerpt}&rdquo;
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
            </Card>
          );
        })}
      </div>

      {/* Add / Edit Source Modal */}
      <AdminModal
        open={isModalOpen}
        onOpenChange={setIsModalOpen}
        title={
          editingSource ? "Edit Source Citation" : "Add New Source Citation"
        }
        titleIcon={<BookOpen size={20} className="text-accent" />}
        description="Register authoritative primary corpus records and historical references"
        maxWidth={680}
      >
        <AdminModalForm
          onSubmit={handleSave}
          noValidate
          error={formError}
          onDismissError={() => setFormError(null)}
          onCancel={() => setIsModalOpen(false)}
          submitLabel="Save Source Citation"
        >
          <Field label="Source Title" required>
            <input
              type="text"
              required
              value={formData.title || ""}
              onChange={(e) =>
                setFormData({ ...formData, title: e.target.value })
              }
              placeholder="e.g. Epigraphia Indica Vol. XXVI"
              className={fieldInputClass}
            />
          </Field>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Author / Inscriber / Institution">
              <input
                type="text"
                value={formData.authorOrInscriber || ""}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    authorOrInscriber: e.target.value,
                  })
                }
                placeholder="e.g. Archaeological Survey of India"
                className={fieldInputClass}
              />
            </Field>

            <Field label="Year / Period of Record">
              <input
                type="text"
                value={formData.yearOrPeriod || ""}
                onChange={(e) =>
                  setFormData({ ...formData, yearOrPeriod: e.target.value })
                }
                placeholder="e.g. 1098 CE / 1941 CE"
                className={fieldInputClass}
              />
            </Field>

            <Field label="Source Type">
              <select
                value={formData.type}
                onChange={(e) =>
                  setFormData({ ...formData, type: e.target.value as any })
                }
                className={fieldSelectClass}
              >
                <option value="epigraphical">Epigraphical</option>
                <option value="literary">Literary</option>
                <option value="gazetteer">Gazetteer</option>
                <option value="field_survey">Field Survey</option>
                <option value="scholarly_work">Scholarly Work</option>
              </select>
            </Field>

            <Field label="Evidence Quality Level">
              <select
                value={formData.qualityLevel}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    qualityLevel: e.target.value as any,
                  })
                }
                className={fieldSelectClass}
              >
                <option value="A">
                  Level A (Primary / Epigraphic Edition)
                </option>
                <option value="B">Level B (Scholarly Secondary Source)</option>
                <option value="C">Level C (Field Survey / Journalistic)</option>
                <option value="D">Level D (Unverified Local Lore)</option>
              </select>
            </Field>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Reference Number / Code" required>
              <input
                type="text"
                required
                value={formData.referenceNumber || ""}
                onChange={(e) =>
                  setFormData({ ...formData, referenceNumber: e.target.value })
                }
                placeholder="e.g. ASI-EI-VOL-XXVI-P62"
                className={fieldInputClass}
              />
            </Field>

            <Field label="Archive URL">
              <input
                type="url"
                value={formData.url || ""}
                onChange={(e) =>
                  setFormData({ ...formData, url: e.target.value })
                }
                placeholder="https://..."
                className={fieldInputClass}
              />
            </Field>
          </div>

          <Field label="Source Excerpt / Abstract">
            <textarea
              rows={3}
              value={formData.excerpt || ""}
              onChange={(e) =>
                setFormData({ ...formData, excerpt: e.target.value })
              }
              placeholder="Key quotation, inscription translation summary, or critical findings..."
              className={fieldTextareaClass}
            />
          </Field>
        </AdminModalForm>
      </AdminModal>

      {/* Delete Modal */}
      <ConfirmDialog
        open={Boolean(deletingSource)}
        onOpenChange={(open) => {
          if (!open) setDeletingSource(null);
        }}
        title="Delete Source Citation"
        description={
          deletingSource
            ? `Are you sure you want to delete the source "${deletingSource.title}"?`
            : ""
        }
        confirmLabel="Delete Source"
        cancelLabel="Cancel"
        onConfirm={() => {
          if (deletingSource) {
            deleteSource(deletingSource.id);
            setDeletingSource(null);
          }
        }}
      />
    </div>
  );
}
