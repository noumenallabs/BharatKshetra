"use client";

import React, { useEffect, useMemo, useState } from "react";
import { AdminMutationResult, useAdmin } from "@/lib/admin/admin-context";
import { AdminCorrectionSubmission, AdminTemple } from "@/lib/admin/admin-data";
import { TempleEditorTab } from "@/lib/corrections-helpers";
import {
  Field,
  fieldInputClass,
  fieldSelectClass,
  fieldTextareaClass,
} from "@/app/admin/ui";
import {
  AlertCircle,
  ExternalLink,
  FileDiff,
  Plus,
  Save,
  Send,
  Trash2,
  X,
} from "lucide-react";

type EditorTab = TempleEditorTab;

export interface TempleEditorFormProps {
  mode: "create" | "edit";
  layout?: "drawer" | "page";
  initialTemple?: AdminTemple | null;
  initialTab?: EditorTab;
  activeCorrection?: AdminCorrectionSubmission | null;
  defaultStateSlug?: string;
  onCancel?: () => void;
  onSaved?: (temple: AdminTemple) => void;
  onArchive?: () => void;
}

function buildDefaultFormData(
  defaultStateSlug: string,
  districts: {
    slug: string;
    name: { en: string; te: string };
    stateSlug: string;
  }[],
): Partial<AdminTemple> {
  const scopeState =
    defaultStateSlug && defaultStateSlug !== "all"
      ? defaultStateSlug
      : "andhra-pradesh";
  const scopeDistrict =
    districts.find((d) => d.stateSlug === scopeState) || districts[0];

  return {
    name: { en: "", te: "" },
    locality: { en: "", te: "" },
    slug: "",
    primaryDeity: "Shiva",
    deityTe: "",
    complexType: "Standalone Temple Complex",
    tradition: "Shaiva",
    traditionTe: "",
    dynasty: "",
    architectureStyle: "Dravidian Style",
    century: "",
    centuryCe: 1000,
    districtSlug: scopeDistrict?.slug || "",
    districtName: scopeDistrict?.name.en || "",
    districtNameTe: scopeDistrict?.name.te || "",
    stateSlug: scopeState,
    setting: "Town",
    settingIcon: "building-2",
    coordinates: { lat: 16.5, lng: 80.5 },
    sthalaPurana: "",
    sthalaPuranaTe: "",
    sthalaVriksha: "",
    sacredTirtha: "",
    overview: "",
    overviewTe: "",
    architecturalHighlights: [],
    epigraphicalRecords: [],
    festivals: [],
    logistics: {
      dressCode: "Traditional attire recommended.",
      timings: "06:00 AM – 12:30 PM & 04:00 PM – 08:30 PM",
      morning: "06:00 AM – 12:30 PM",
      evening: "04:00 PM – 08:30 PM",
      nearestRail: "",
      nearestAirport: "",
      accommodationAvailable: true,
      annadanamAvailable: true,
      stepFreeApproach: true,
      photographyPolicy: "Prohibited inside inner sanctum.",
    },
    sources: [],
    status: "draft",
    prominence: "standard",
    images: [],
    tags: [],
  };
}

export function TempleEditorForm({
  mode,
  layout = "drawer",
  initialTemple = null,
  initialTab = "general",
  activeCorrection = null,
  defaultStateSlug = "all",
  onCancel,
  onSaved,
  onArchive,
}: TempleEditorFormProps) {
  const { districts, allStates, addTemple, updateTemple, toggleTempleStatus } =
    useAdmin();

  const [activeTab, setActiveTab] = useState<EditorTab>(initialTab);
  const [formData, setFormData] = useState<Partial<AdminTemple>>(() =>
    mode === "edit" && initialTemple
      ? JSON.parse(JSON.stringify(initialTemple))
      : buildDefaultFormData(defaultStateSlug, districts),
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitAction, setSubmitAction] = useState<"save" | "publish" | null>(
    null,
  );
  const [errorBanner, setErrorBanner] = useState<{
    title: string;
    message: string;
  } | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  // Auxiliary inputs for list builders
  const [highlightInput, setHighlightInput] = useState("");
  const [sourceInput, setSourceInput] = useState("");
  const [tagInput, setTagInput] = useState("");

  // Sync form when switching edited temple or opening create mode
  useEffect(() => {
    setErrorBanner(null);
    setFieldErrors({});
    setActiveTab(initialTab);
    if (mode === "edit" && initialTemple) {
      setFormData(JSON.parse(JSON.stringify(initialTemple)));
    } else if (mode === "create") {
      setFormData(buildDefaultFormData(defaultStateSlug, districts));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    mode,
    initialTemple?.id,
    initialTemple?.slug,
    initialTemple?.updatedAt,
    defaultStateSlug,
  ]);

  // Sync active tab when initialTab changes (e.g. async correction load)
  useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    }
  }, [initialTab]);

  const statesOptions = useMemo(() => {
    if (allStates.length > 0) return allStates;
    const seen = new Set<string>();
    const list: { slug: string; name: string }[] = [];
    for (const d of districts) {
      if (d.stateSlug && !seen.has(d.stateSlug)) {
        seen.add(d.stateSlug);
        list.push({ slug: d.stateSlug, name: d.stateSlug.replace(/-/g, " ") });
      }
    }
    if (formData.stateSlug && !seen.has(formData.stateSlug)) {
      list.unshift({
        slug: formData.stateSlug,
        name: formData.stateSlug.replace(/-/g, " "),
      });
    }
    return list;
  }, [allStates, districts, formData.stateSlug]);

  const filteredDistricts = useMemo(() => {
    if (!formData.stateSlug) return districts;
    const matching = districts.filter(
      (d) => d.stateSlug === formData.stateSlug,
    );
    return matching.length > 0 ? matching : districts;
  }, [districts, formData.stateSlug]);

  const handleStateChange = (newStateSlug: string) => {
    const firstInState = districts.find((d) => d.stateSlug === newStateSlug);
    setFormData((prev) => ({
      ...prev,
      stateSlug: newStateSlug,
      ...(firstInState
        ? {
            districtSlug: firstInState.slug,
            districtName: firstInState.name.en,
            districtNameTe: firstInState.name.te,
          }
        : {}),
    }));
  };

  const handleDistrictChange = (districtSlug: string) => {
    const selected = districts.find((d) => d.slug === districtSlug);
    setFormData((prev) => ({
      ...prev,
      districtSlug,
      districtName: selected
        ? selected.name.en
        : prev.districtName || districtSlug,
      districtNameTe: selected ? selected.name.te : prev.districtNameTe,
      stateSlug: selected?.stateSlug || prev.stateSlug,
    }));
  };

  const buildPayload = (
    statusOverride?: AdminTemple["status"],
  ): Omit<AdminTemple, "id" | "updatedAt"> & { id?: string } => {
    const nameEn = (formData.name?.en || "").trim();
    const generatedSlug =
      (formData.slug || "").trim() ||
      nameEn
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "");

    const selectedDistrictObj = districts.find(
      (d) => d.slug === formData.districtSlug,
    );
    const resolvedState =
      formData.stateSlug || selectedDistrictObj?.stateSlug || "andhra-pradesh";

    return {
      ...(mode === "edit" && initialTemple?.id ? { id: initialTemple.id } : {}),
      slug: generatedSlug,
      name: { en: nameEn, te: formData.name?.te || nameEn },
      locality: {
        en: formData.locality?.en || "",
        te: formData.locality?.te || "",
      },
      primaryDeity: formData.primaryDeity || "Shiva",
      deityTe: formData.deityTe,
      complexType: formData.complexType || "Standalone Temple Complex",
      tradition: formData.tradition || "Shaiva",
      traditionTe: formData.traditionTe,
      dynasty: formData.dynasty || "",
      architectureStyle: formData.architectureStyle || "Dravidian Style",
      century: formData.century || "",
      centuryCe: Number(formData.centuryCe) || 1000,
      districtSlug: formData.districtSlug || selectedDistrictObj?.slug || "",
      districtName: selectedDistrictObj
        ? selectedDistrictObj.name.en
        : formData.districtName || "",
      districtNameTe: selectedDistrictObj
        ? selectedDistrictObj.name.te
        : formData.districtNameTe,
      stateSlug: resolvedState,
      setting: (formData.setting as AdminTemple["setting"]) || "Town",
      settingIcon:
        (formData.settingIcon as AdminTemple["settingIcon"]) || "building-2",
      coordinates: formData.coordinates || { lat: 16.5, lng: 80.5 },
      sthalaPurana: formData.sthalaPurana || "",
      sthalaPuranaTe: formData.sthalaPuranaTe,
      sthalaVriksha: formData.sthalaVriksha,
      sacredTirtha: formData.sacredTirtha,
      overview: formData.overview || "",
      overviewTe: formData.overviewTe,
      architecturalHighlights: (formData.architecturalHighlights || []).filter(
        Boolean,
      ),
      epigraphicalRecords: formData.epigraphicalRecords || [],
      festivals: formData.festivals || [],
      logistics: formData.logistics || {
        dressCode: "Traditional attire recommended.",
        timings: "06:00 AM – 12:30 PM & 04:00 PM – 08:30 PM",
        nearestRail: "",
        nearestAirport: "",
        accommodationAvailable: true,
      },
      sources: (formData.sources || []).filter(Boolean),
      status: statusOverride ?? (formData.status || "draft"),
      prominence: formData.prominence || "standard",
      images: formData.images || [],
      tags: formData.tags || [],
      rating: formData.rating,
      isFeatured: formData.isFeatured || false,
    };
  };

  const validateClient = (): boolean => {
    const nextFieldErrors: Record<string, string> = {};
    if (!formData.name?.en?.trim()) {
      nextFieldErrors.nameEn = "English temple name is required.";
    }
    if (!formData.districtSlug?.trim()) {
      nextFieldErrors.districtSlug = "Please select a district.";
    }
    if (Object.keys(nextFieldErrors).length > 0) {
      setFieldErrors(nextFieldErrors);
      setErrorBanner({
        title: "Missing required fields",
        message:
          "Please provide at least the English temple name and district. Your edits are still here.",
      });
      setActiveTab("general");
      return false;
    }
    return true;
  };

  const handleSaveAction = async (intent: "save" | "publish") => {
    if (isSubmitting) return;
    setErrorBanner(null);
    setFieldErrors({});
    if (!validateClient()) return;

    setIsSubmitting(true);
    setSubmitAction(intent);
    try {
      const targetStatus =
        intent === "publish"
          ? mode === "create"
            ? "draft"
            : formData.status === "published"
              ? initialTemple?.status || "review"
              : formData.status || "review"
          : mode === "create"
            ? formData.status === "published"
              ? "draft"
              : formData.status || "draft"
            : formData.status || "draft";

      const payload = buildPayload(targetStatus);
      let saveRes: AdminMutationResult<AdminTemple>;

      if (mode === "edit" && initialTemple) {
        const identifier = initialTemple.slug || initialTemple.id;
        const updatePayload = activeCorrection?.id
          ? { ...payload, correctionId: activeCorrection.id }
          : payload;
        saveRes = await updateTemple(identifier, updatePayload);
      } else {
        saveRes = await addTemple(payload);
      }

      if (!saveRes.ok || !saveRes.data) {
        if (saveRes.fieldErrors) setFieldErrors(saveRes.fieldErrors);
        setErrorBanner({
          title: "Save failed",
          message: `${saveRes.error || "The server could not save this record."} Your edits are still here.`,
        });
        return;
      }

      const savedTemple = saveRes.data;

      if (intent === "publish") {
        const publishIdentifier = savedTemple.id || savedTemple.slug;
        const pubRes = await toggleTempleStatus(publishIdentifier, "published");
        if (!pubRes.ok) {
          if (pubRes.fieldErrors) setFieldErrors(pubRes.fieldErrors);
          setErrorBanner({
            title: "Publish blocked",
            message: `${pubRes.error || "Publishing requirements were not met."} Your edits are still here.`,
          });
          return;
        }
        onSaved?.({ ...savedTemple, status: "published" });
        return;
      }

      onSaved?.(savedTemple);
    } finally {
      setIsSubmitting(false);
      setSubmitAction(null);
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void handleSaveAction("save");
  };

  const tabs: { id: EditorTab; label: string }[] = [
    { id: "general", label: "General" },
    { id: "purana", label: "Sthala Purana" },
    { id: "architecture", label: "Architecture" },
    {
      id: "epigraphy",
      label: `Epigraphy${formData.epigraphicalRecords?.length ? ` (${formData.epigraphicalRecords.length})` : ""}`,
    },
    { id: "logistics", label: "Logistics" },
    { id: "media", label: "Media & Geo" },
  ];

  const isDrawer = layout === "drawer";
  const publicHref =
    mode === "edit" && formData.slug
      ? `/${formData.stateSlug || "andhra-pradesh"}/temples/${formData.slug}`
      : null;

  return (
    <div
      className={
        isDrawer
          ? "flex flex-col h-full bg-surface text-text-primary"
          : "flex flex-col rounded-md border border-border bg-surface text-text-primary shadow-[0_1px_4px_rgba(51,40,32,0.06)] overflow-hidden"
      }
    >
      {/* Header */}
      <div className="px-6 py-4 border-b border-border flex items-start justify-between gap-4 shrink-0 bg-surface">
        <div className="min-w-0">
          <h2 className="m-0 text-lg font-semibold tracking-tight text-text-primary truncate">
            {mode === "edit" ? "Edit Temple Record" : "New Temple Record"}
          </h2>
          <p className="m-0 mt-0.5 text-xs text-text-muted truncate">
            {mode === "edit" && initialTemple
              ? `Record ID: ${initialTemple.slug || initialTemple.id}`
              : "Starts as Draft — publish after citations and facts are verified"}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {publicHref && (
            <a
              href={publicHref}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-sm border border-border bg-canvas text-xs font-semibold text-accent-brass no-underline hover:bg-surface-alt transition-colors"
            >
              <ExternalLink size={13} />
              <span>Public Page</span>
            </a>
          )}
          {onCancel && isDrawer && (
            <button
              type="button"
              onClick={onCancel}
              aria-label="Close editor"
              className="p-1.5 rounded-sm text-text-muted hover:bg-surface-alt hover:text-text-primary transition-colors"
            >
              <X size={18} />
            </button>
          )}
        </div>
      </div>

      {/* Community Correction Handoff Banner */}
      {activeCorrection && (
        <div
          role="region"
          aria-label="Community correction handoff"
          className="mx-6 mt-4 p-3.5 rounded-sm bg-[rgba(183,123,54,0.08)] border border-[rgba(183,123,54,0.4)] space-y-1.5 shrink-0"
        >
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-accent-brass">
              <FileDiff size={15} />
              <span>
                Applying Community Correction:{" "}
                {activeCorrection.category.replace(/_/g, " ")}
              </span>
            </div>
            <span className="text-[11px] text-text-muted">
              Submitted by {activeCorrection.submittedBy}
            </span>
          </div>
          <p className="m-0 text-xs leading-relaxed text-text-primary">
            <strong>Proposed change:</strong> {activeCorrection.proposedChanges}
          </p>
          {activeCorrection.sourceReferences && (
            <p className="m-0 text-[11px] text-text-muted">
              <strong>Source cited:</strong> {activeCorrection.sourceReferences}
            </p>
          )}
          <p className="m-0 text-[11px] text-accent-brass">
            This correction stays open in review until you save your edits to
            this temple record.
          </p>
        </div>
      )}

      {/* Inline Crimson Error Banner */}
      {errorBanner && (
        <div
          role="alert"
          className="mx-6 mt-4 p-3.5 rounded-sm bg-[rgba(164,35,58,0.09)] border border-[rgba(164,35,58,0.4)] flex items-start gap-2.5 shrink-0"
        >
          <AlertCircle size={18} className="text-accent shrink-0 mt-0.5" />
          <div className="space-y-1 text-xs leading-relaxed text-accent-strong">
            <p className="m-0">
              <span className="font-bold">{errorBanner.title}:</span>{" "}
              {errorBanner.message}
            </p>
            {Object.keys(fieldErrors).length > 0 && (
              <ul className="m-0 pl-4 space-y-0.5 list-disc">
                {Object.entries(fieldErrors).map(([field, msg]) => (
                  <li key={field}>
                    <code className="font-mono text-[11px]">{field}</code>:{" "}
                    {msg}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {/* Tabs */}
      <div
        role="tablist"
        className="px-6 mt-3 border-b border-border flex items-center gap-5 shrink-0 overflow-x-auto"
      >
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveTab(tab.id)}
              className={`pb-2.5 pt-1 text-[13px] whitespace-nowrap border-b-2 transition-colors bg-transparent cursor-pointer ${
                isActive
                  ? "border-accent text-text-primary font-semibold"
                  : "border-transparent text-text-muted font-medium hover:text-text-primary"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Form Body */}
      <form
        id="temple-editor-form"
        onSubmit={handleFormSubmit}
        className="flex-1 overflow-y-auto p-6 space-y-5"
      >
        {activeTab === "general" && (
          <div className="space-y-4">
            <Field
              label="English Name"
              htmlFor="temple-name-en"
              required
              error={fieldErrors.nameEn}
            >
              <input
                id="temple-name-en"
                type="text"
                required
                placeholder="e.g. Sri Amaralingeswara Swamy Temple"
                value={formData.name?.en || ""}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    name: { en: e.target.value, te: prev.name?.te || "" },
                  }))
                }
                className={fieldInputClass}
              />
            </Field>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Local / Regional Name" htmlFor="temple-name-te">
                <input
                  id="temple-name-te"
                  type="text"
                  placeholder="Optional native script name"
                  value={formData.name?.te || ""}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      name: { en: prev.name?.en || "", te: e.target.value },
                    }))
                  }
                  className={fieldInputClass}
                />
              </Field>

              <Field label="Locality / Town" htmlFor="temple-locality-en">
                <input
                  id="temple-locality-en"
                  type="text"
                  placeholder="e.g. Amaravati"
                  value={formData.locality?.en || ""}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      locality: {
                        en: e.target.value,
                        te: prev.locality?.te || "",
                      },
                    }))
                  }
                  className={fieldInputClass}
                />
              </Field>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="State" htmlFor="temple-state">
                <select
                  id="temple-state"
                  value={formData.stateSlug || ""}
                  onChange={(e) => handleStateChange(e.target.value)}
                  className={fieldSelectClass}
                >
                  {statesOptions.map((s) => (
                    <option key={s.slug} value={s.slug}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </Field>

              <Field
                label="District"
                htmlFor="temple-district"
                required
                error={fieldErrors.districtSlug}
              >
                <select
                  id="temple-district"
                  value={formData.districtSlug || ""}
                  onChange={(e) => handleDistrictChange(e.target.value)}
                  className={fieldSelectClass}
                >
                  <option value="">Select district…</option>
                  {filteredDistricts.map((d) => (
                    <option key={d.slug} value={d.slug}>
                      {d.name.en}
                    </option>
                  ))}
                </select>
              </Field>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Status" htmlFor="temple-status">
                <select
                  id="temple-status"
                  value={formData.status || "draft"}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      status: e.target.value as AdminTemple["status"],
                    }))
                  }
                  className={fieldSelectClass}
                >
                  <option value="draft">Draft</option>
                  <option value="review">In Editorial Review</option>
                  <option value="needs_sources">Needs Sources</option>
                  <option value="published">Published</option>
                  <option value="archived">Archived</option>
                </select>
              </Field>

              <Field label="Primary Deity" htmlFor="temple-deity">
                <input
                  id="temple-deity"
                  type="text"
                  placeholder="e.g. Shiva, Vishnu, Shakti"
                  value={formData.primaryDeity || ""}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      primaryDeity: e.target.value,
                    }))
                  }
                  className={fieldInputClass}
                />
              </Field>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Field label="Tradition" htmlFor="temple-tradition">
                <input
                  id="temple-tradition"
                  type="text"
                  placeholder="e.g. Shaiva"
                  value={formData.tradition || ""}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      tradition: e.target.value,
                    }))
                  }
                  className={fieldInputClass}
                />
              </Field>

              <Field label="Dynasty" htmlFor="temple-dynasty">
                <input
                  id="temple-dynasty"
                  type="text"
                  placeholder="e.g. Eastern Chalukya"
                  value={formData.dynasty || ""}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      dynasty: e.target.value,
                    }))
                  }
                  className={fieldInputClass}
                />
              </Field>

              <Field label="Century / Era" htmlFor="temple-century">
                <input
                  id="temple-century"
                  type="text"
                  placeholder="e.g. 10th Century CE"
                  value={formData.century || ""}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      century: e.target.value,
                    }))
                  }
                  className={fieldInputClass}
                />
              </Field>
            </div>

            <Field
              label="Overview"
              htmlFor="temple-overview"
              error={fieldErrors.overview}
            >
              <textarea
                id="temple-overview"
                rows={4}
                placeholder="Concise, evidence-grounded summary of the temple's location, sanctum, and historical layers..."
                value={formData.overview || ""}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, overview: e.target.value }))
                }
                className={fieldTextareaClass}
              />
            </Field>
          </div>
        )}

        {activeTab === "purana" && (
          <div className="space-y-4">
            <Field
              label="Sthala Purana Narrative (English)"
              htmlFor="temple-purana-en"
            >
              <textarea
                id="temple-purana-en"
                rows={5}
                placeholder="Traditional sacred narrative, oral lore, and puranic associations..."
                value={formData.sthalaPurana || ""}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    sthalaPurana: e.target.value,
                  }))
                }
                className={fieldTextareaClass}
              />
            </Field>

            <Field
              label="Sthala Purana Narrative (Regional Script)"
              htmlFor="temple-purana-te"
            >
              <textarea
                id="temple-purana-te"
                rows={3}
                value={formData.sthalaPuranaTe || ""}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    sthalaPuranaTe: e.target.value,
                  }))
                }
                className={fieldTextareaClass}
              />
            </Field>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field
                label="Sthala Vriksha (Sacred Tree)"
                htmlFor="temple-vriksha"
              >
                <input
                  id="temple-vriksha"
                  type="text"
                  placeholder="e.g. Bilva Vriksha"
                  value={formData.sthalaVriksha || ""}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      sthalaVriksha: e.target.value,
                    }))
                  }
                  className={fieldInputClass}
                />
              </Field>

              <Field label="Sacred Tirtha / Tank" htmlFor="temple-tirtha">
                <input
                  id="temple-tirtha"
                  type="text"
                  placeholder="e.g. Pushkarini Tank"
                  value={formData.sacredTirtha || ""}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      sacredTirtha: e.target.value,
                    }))
                  }
                  className={fieldInputClass}
                />
              </Field>
            </div>
          </div>
        )}

        {activeTab === "architecture" && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Architecture Style" htmlFor="temple-arch-style">
                <input
                  id="temple-arch-style"
                  type="text"
                  placeholder="e.g. Dravidian / Vesara / Nagara"
                  value={formData.architectureStyle || ""}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      architectureStyle: e.target.value,
                    }))
                  }
                  className={fieldInputClass}
                />
              </Field>

              <Field label="Geographic Setting" htmlFor="temple-setting">
                <select
                  id="temple-setting"
                  value={formData.setting || "Town"}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      setting: e.target.value as AdminTemple["setting"],
                    }))
                  }
                  className={fieldSelectClass}
                >
                  <option value="Town">Town</option>
                  <option value="Hill">Hill</option>
                  <option value="River">River</option>
                  <option value="Coast">Coast</option>
                  <option value="Forest">Forest</option>
                  <option value="Cave">Cave</option>
                  <option value="Island">Island</option>
                  <option value="Rural">Rural</option>
                </select>
              </Field>
            </div>

            <Field
              label="Architectural Highlights"
              htmlFor="temple-highlight-add"
            >
              <div className="flex gap-2">
                <input
                  id="temple-highlight-add"
                  type="text"
                  placeholder="e.g. Two-tiered sanctum with granite vimana"
                  value={highlightInput}
                  onChange={(e) => setHighlightInput(e.target.value)}
                  className={fieldInputClass}
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!highlightInput.trim()) return;
                    setFormData((prev) => ({
                      ...prev,
                      architecturalHighlights: [
                        ...(prev.architecturalHighlights || []),
                        highlightInput.trim(),
                      ],
                    }));
                    setHighlightInput("");
                  }}
                  className="px-3.5 py-2 rounded-sm bg-accent text-surface text-xs font-semibold border-0 cursor-pointer shrink-0 hover:bg-accent-strong transition-colors"
                >
                  Add
                </button>
              </div>
            </Field>

            {(formData.architecturalHighlights || []).length > 0 && (
              <ul className="m-0 p-0 list-none space-y-2">
                {formData.architecturalHighlights?.map((hl, idx) => (
                  <li
                    key={`${hl}-${idx}`}
                    className="flex items-center justify-between gap-2 px-3 py-2 rounded-sm bg-surface-alt border border-border text-xs"
                  >
                    <span>{hl}</span>
                    <button
                      type="button"
                      onClick={() =>
                        setFormData((prev) => ({
                          ...prev,
                          architecturalHighlights:
                            prev.architecturalHighlights?.filter(
                              (_, i) => i !== idx,
                            ),
                        }))
                      }
                      aria-label="Remove highlight"
                      className="bg-transparent border-0 text-accent cursor-pointer p-0.5"
                    >
                      <Trash2 size={14} />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {activeTab === "epigraphy" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="m-0 text-sm font-semibold text-text-primary">
                  Epigraphical Records &amp; Citations
                </h3>
                <p className="m-0 text-xs text-text-muted">
                  Verified stone or copper-plate inscriptions and gazetteer
                  sources.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  const nextRecord = {
                    inscriptionId: `INS-${Date.now().toString().slice(-4)}`,
                    ruler: "",
                    year: "",
                    centuryCe: 1200,
                    language: "Sanskrit / Regional",
                    summary: "",
                    sourceReference: "",
                  };
                  setFormData((prev) => ({
                    ...prev,
                    epigraphicalRecords: [
                      ...(prev.epigraphicalRecords || []),
                      nextRecord,
                    ],
                  }));
                }}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-sm bg-accent text-surface text-xs font-semibold border-0 cursor-pointer hover:bg-accent-strong transition-colors"
              >
                <Plus size={14} />
                <span>Add Inscription</span>
              </button>
            </div>

            {(formData.epigraphicalRecords || []).length === 0 ? (
              <div className="p-5 text-center rounded-sm bg-surface-alt border border-border text-xs text-text-muted">
                No inscriptions recorded yet. Add an inscription or gazetteer
                citation below.
              </div>
            ) : (
              <div className="space-y-3">
                {formData.epigraphicalRecords?.map((ins, idx) => (
                  <div
                    key={`${ins.inscriptionId}-${idx}`}
                    className="p-3.5 rounded-sm bg-surface-alt border border-border space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-text-primary">
                        {ins.inscriptionId || `Inscription #${idx + 1}`}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setFormData((prev) => ({
                            ...prev,
                            epigraphicalRecords:
                              prev.epigraphicalRecords?.filter(
                                (_, i) => i !== idx,
                              ),
                          }))
                        }
                        aria-label="Remove inscription"
                        className="bg-transparent border-0 text-accent cursor-pointer p-0.5"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <input
                        type="text"
                        placeholder="Ruler / Patron"
                        value={ins.ruler || ""}
                        onChange={(e) => {
                          const updated = [
                            ...(formData.epigraphicalRecords || []),
                          ];
                          updated[idx] = {
                            ...updated[idx],
                            ruler: e.target.value,
                          };
                          setFormData((prev) => ({
                            ...prev,
                            epigraphicalRecords: updated,
                          }));
                        }}
                        className={fieldInputClass}
                      />
                      <input
                        type="text"
                        placeholder="Date / Year (e.g. 1150 CE)"
                        value={ins.year || ""}
                        onChange={(e) => {
                          const updated = [
                            ...(formData.epigraphicalRecords || []),
                          ];
                          updated[idx] = {
                            ...updated[idx],
                            year: e.target.value,
                          };
                          setFormData((prev) => ({
                            ...prev,
                            epigraphicalRecords: updated,
                          }));
                        }}
                        className={fieldInputClass}
                      />
                    </div>
                    <textarea
                      rows={2}
                      placeholder="Summary of inscription text..."
                      value={ins.summary || ""}
                      onChange={(e) => {
                        const updated = [
                          ...(formData.epigraphicalRecords || []),
                        ];
                        updated[idx] = {
                          ...updated[idx],
                          summary: e.target.value,
                        };
                        setFormData((prev) => ({
                          ...prev,
                          epigraphicalRecords: updated,
                        }));
                      }}
                      className={fieldTextareaClass}
                    />
                    <input
                      type="text"
                      placeholder="Source citation (e.g. Epigraphia Indica Vol. VI)"
                      value={ins.sourceReference || ""}
                      onChange={(e) => {
                        const updated = [
                          ...(formData.epigraphicalRecords || []),
                        ];
                        updated[idx] = {
                          ...updated[idx],
                          sourceReference: e.target.value,
                        };
                        setFormData((prev) => ({
                          ...prev,
                          epigraphicalRecords: updated,
                        }));
                      }}
                      className={fieldInputClass}
                    />
                  </div>
                ))}
              </div>
            )}

            <Field
              label="Bibliographic & Gazetteer Citations"
              htmlFor="temple-source-add"
            >
              <div className="flex gap-2">
                <input
                  id="temple-source-add"
                  type="text"
                  placeholder="e.g. ASI Annual Report on Indian Epigraphy"
                  value={sourceInput}
                  onChange={(e) => setSourceInput(e.target.value)}
                  className={fieldInputClass}
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!sourceInput.trim()) return;
                    setFormData((prev) => ({
                      ...prev,
                      sources: [...(prev.sources || []), sourceInput.trim()],
                    }));
                    setSourceInput("");
                  }}
                  className="px-3.5 py-2 rounded-sm bg-accent text-surface text-xs font-semibold border-0 cursor-pointer shrink-0 hover:bg-accent-strong transition-colors"
                >
                  Add
                </button>
              </div>
            </Field>

            {(formData.sources || []).length > 0 && (
              <ul className="m-0 p-0 list-none space-y-1.5">
                {formData.sources?.map((src, idx) => (
                  <li
                    key={`${src}-${idx}`}
                    className="flex items-center justify-between gap-2 px-3 py-2 rounded-sm bg-surface-alt border border-border text-xs"
                  >
                    <span>{src}</span>
                    <button
                      type="button"
                      onClick={() =>
                        setFormData((prev) => ({
                          ...prev,
                          sources: prev.sources?.filter((_, i) => i !== idx),
                        }))
                      }
                      aria-label="Remove citation"
                      className="bg-transparent border-0 text-accent cursor-pointer p-0.5"
                    >
                      <Trash2 size={14} />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {activeTab === "logistics" && (
          <div className="space-y-4">
            <Field label="Visiting Hours / Timings" htmlFor="temple-timings">
              <input
                id="temple-timings"
                type="text"
                value={formData.logistics?.timings || ""}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    logistics: {
                      ...(prev.logistics || {
                        dressCode: "",
                        timings: "",
                        nearestRail: "",
                        nearestAirport: "",
                        accommodationAvailable: true,
                      }),
                      timings: e.target.value,
                    },
                  }))
                }
                className={fieldInputClass}
              />
            </Field>

            <Field label="Dress Code Guidance" htmlFor="temple-dress">
              <input
                id="temple-dress"
                type="text"
                value={formData.logistics?.dressCode || ""}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    logistics: {
                      ...(prev.logistics || {
                        dressCode: "",
                        timings: "",
                        nearestRail: "",
                        nearestAirport: "",
                        accommodationAvailable: true,
                      }),
                      dressCode: e.target.value,
                    },
                  }))
                }
                className={fieldInputClass}
              />
            </Field>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Nearest Railway Station" htmlFor="temple-rail">
                <input
                  id="temple-rail"
                  type="text"
                  value={formData.logistics?.nearestRail || ""}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      logistics: {
                        ...(prev.logistics || {
                          dressCode: "",
                          timings: "",
                          nearestRail: "",
                          nearestAirport: "",
                          accommodationAvailable: true,
                        }),
                        nearestRail: e.target.value,
                      },
                    }))
                  }
                  className={fieldInputClass}
                />
              </Field>

              <Field label="Nearest Airport" htmlFor="temple-airport">
                <input
                  id="temple-airport"
                  type="text"
                  value={formData.logistics?.nearestAirport || ""}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      logistics: {
                        ...(prev.logistics || {
                          dressCode: "",
                          timings: "",
                          nearestRail: "",
                          nearestAirport: "",
                          accommodationAvailable: true,
                        }),
                        nearestAirport: e.target.value,
                      },
                    }))
                  }
                  className={fieldInputClass}
                />
              </Field>
            </div>
          </div>
        )}

        {activeTab === "media" && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Latitude" htmlFor="temple-lat">
                <input
                  id="temple-lat"
                  type="number"
                  step="any"
                  value={formData.coordinates?.lat ?? 16.5}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      coordinates: {
                        lat: parseFloat(e.target.value) || 0,
                        lng: prev.coordinates?.lng ?? 0,
                      },
                    }))
                  }
                  className={fieldInputClass}
                />
              </Field>

              <Field label="Longitude" htmlFor="temple-lng">
                <input
                  id="temple-lng"
                  type="number"
                  step="any"
                  value={formData.coordinates?.lng ?? 80.5}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      coordinates: {
                        lat: prev.coordinates?.lat ?? 0,
                        lng: parseFloat(e.target.value) || 0,
                      },
                    }))
                  }
                  className={fieldInputClass}
                />
              </Field>
            </div>

            <Field
              label="Canonical Slug"
              htmlFor="temple-slug"
              hint="Auto-generated from English name if left blank."
            >
              <input
                id="temple-slug"
                type="text"
                placeholder="e.g. sri-amaralingeswara-swamy-temple"
                value={formData.slug || ""}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, slug: e.target.value }))
                }
                className={fieldInputClass}
              />
            </Field>

            <Field label="Tags" htmlFor="temple-tag-add">
              <div className="flex gap-2">
                <input
                  id="temple-tag-add"
                  type="text"
                  placeholder="e.g. Pancharama, Riverbank"
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  className={fieldInputClass}
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!tagInput.trim()) return;
                    setFormData((prev) => ({
                      ...prev,
                      tags: [...(prev.tags || []), tagInput.trim()],
                    }));
                    setTagInput("");
                  }}
                  className="px-3.5 py-2 rounded-sm bg-accent text-surface text-xs font-semibold border-0 cursor-pointer shrink-0 hover:bg-accent-strong transition-colors"
                >
                  Add
                </button>
              </div>
            </Field>

            {(formData.tags || []).length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {formData.tags?.map((tag, idx) => (
                  <span
                    key={`${tag}-${idx}`}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-surface-alt border border-border text-xs"
                  >
                    <span>{tag}</span>
                    <button
                      type="button"
                      onClick={() =>
                        setFormData((prev) => ({
                          ...prev,
                          tags: prev.tags?.filter((_, i) => i !== idx),
                        }))
                      }
                      aria-label={`Remove tag ${tag}`}
                      className="bg-transparent border-0 text-text-muted hover:text-accent cursor-pointer p-0 leading-none"
                    >
                      <X size={12} />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>
        )}
      </form>

      {/* Sticky Bottom Action Bar */}
      <div className="px-6 py-4 border-t border-border bg-surface-alt flex items-center justify-between gap-3 shrink-0 flex-wrap">
        <div className="flex items-center gap-2">
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              disabled={isSubmitting}
              className="px-3.5 py-2 rounded-sm bg-transparent border-0 text-[13px] font-medium text-text-muted hover:text-text-primary hover:bg-canvas cursor-pointer disabled:opacity-50 transition-colors"
            >
              Cancel
            </button>
          )}
          {mode === "edit" && onArchive && (
            <button
              type="button"
              onClick={onArchive}
              disabled={isSubmitting}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-sm bg-[rgba(164,35,58,0.08)] border border-[rgba(164,35,58,0.28)] text-xs font-semibold text-accent cursor-pointer hover:bg-[rgba(164,35,58,0.14)] disabled:opacity-50 transition-colors"
            >
              <Trash2 size={14} />
              <span>Archive</span>
            </button>
          )}
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="submit"
            form="temple-editor-form"
            disabled={isSubmitting}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-sm bg-surface border border-border text-[13px] font-semibold text-text-primary cursor-pointer hover:bg-canvas disabled:opacity-50 transition-colors"
          >
            <Save size={14} />
            <span>
              {isSubmitting && submitAction === "save"
                ? "Saving…"
                : mode === "create"
                  ? "Save Draft"
                  : "Save Draft"}
            </span>
          </button>

          <button
            type="button"
            disabled={isSubmitting}
            onClick={() => void handleSaveAction("publish")}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-sm bg-accent text-surface border-0 text-[13px] font-semibold cursor-pointer hover:bg-accent-strong disabled:opacity-50 transition-colors shadow-[0_2px_6px_rgba(164,35,58,0.2)]"
          >
            <Send size={14} />
            <span>
              {isSubmitting && submitAction === "publish"
                ? "Publishing…"
                : "Save & Publish"}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
