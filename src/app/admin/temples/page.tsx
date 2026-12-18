"use client";

import React, { useState, useMemo, useRef, useEffect } from "react";
import { useAdmin } from "@/lib/admin/admin-context";
import { AdminTemple } from "@/lib/admin/admin-data";
import {
  Landmark,
  Search,
  Plus,
  Edit2,
  Trash2,
  X,
  Save,
  Layers,
  BookOpen,
  Calendar,
  Image as ImageIcon,
  Sparkles,
  AlertTriangle,
} from "lucide-react";

export default function AdminTemplesPage() {
  const { temples, districts, addTemple, updateTemple, deleteTemple, toggleTempleStatus, refreshTemples, loadMoreTemples, templesHasMore, templesLoading, templesTotal, allStates } = useAdmin();

  // Filter States
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDistrict, setSelectedDistrict] = useState<string>("all");
  const [selectedDeity, setSelectedDeity] = useState<string>("all");
  const [selectedTradition, setSelectedTradition] = useState<string>("all");
  const [selectedStatus, setSelectedStatus] = useState<string>("all");
  const [selectedState, setSelectedState] = useState<string>("all");
  // Server-side search (debounced): the catalog holds ~20k drafts, far more
  // than the loaded page, so searching only loaded rows would hide matches.
  const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onSearchChange = (q: string) => {
    setSearchQuery(q);
    if (searchTimer.current) clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(() => refreshTemples(selectedStateRef.current, q), 600);
  };
  const selectedStateRef = useRef(selectedState);
  useEffect(() => {
    selectedStateRef.current = selectedState;
  }, [selectedState]);
  const [sortBy, setSortBy] = useState<"name" | "district" | "century" | "updated">("name");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");

  // Modal / Drawer Editor States
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [editingTemple, setEditingTemple] = useState<AdminTemple | null>(null);
  const [activeTab, setActiveTab] = useState<"general" | "purana" | "architecture" | "epigraphy" | "logistics" | "geo_media">("general");

  // Delete Modal State
  const [deletingTemple, setDeletingTemple] = useState<AdminTemple | null>(null);

  // Form State
  const [formData, setFormData] = useState<Partial<AdminTemple>>({
    name: { en: "", te: "" },
    locality: { en: "", te: "" },
    slug: "",
    primaryDeity: "Shiva",
    deityTe: "",
    complexType: "Standalone Temple Complex",
    tradition: "Shaiva",
    traditionTe: "శైవ",
    dynasty: "Eastern Chalukya",
    architectureStyle: "Dravidian Style",
    century: "10th Century CE",
    centuryCe: 950,
    districtSlug: "srikakulam",
    districtName: "Srikakulam",
    stateSlug: "andhra-pradesh",
    setting: "Town",
    settingIcon: "building-2",
    coordinates: { lat: 16.5, lng: 81.0 },
    sthalaPurana: "",
    sthalaPuranaTe: "",
    sthalaVriksha: "",
    sacredTirtha: "",
    overview: "",
    overviewTe: "",
    architecturalHighlights: [""],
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
    status: "published",
    prominence: "standard",
    images: [],
    tags: [],
  });

  // Open Create Modal (defaults follow the active state scope, not AP)
  const openCreateModal = () => {
    setEditingTemple(null);
    const scopeState = selectedState !== "all" ? selectedState : "andhra-pradesh";
    const scopeDistrict =
      districts.find((d) => d.stateSlug === scopeState) || districts[0];
    setFormData({
      name: { en: "", te: "" },
      locality: { en: "", te: "" },
      slug: "",
      primaryDeity: "Shiva",
      deityTe: "శివ",
      complexType: "Pancharama / Heritage Complex",
      tradition: "Shaiva",
      traditionTe: "శైవ",
      dynasty: "Eastern Chalukya",
      architectureStyle: "Dravidian Temple Style",
      century: "10th Century CE",
      centuryCe: 950,
      districtSlug: scopeDistrict?.slug || "srikakulam",
      districtName: scopeDistrict?.name.en || "Srikakulam",
      stateSlug: scopeState,
      setting: "Town",
      settingIcon: "building-2",
      coordinates: { lat: 16.5, lng: 80.5 },
      sthalaPurana: "",
      sthalaPuranaTe: "",
      sthalaVriksha: "Bilva Vriksha",
      sacredTirtha: "Pushkarini Tank",
      overview: "",
      overviewTe: "",
      architecturalHighlights: ["Carved granite vimana superstructure", "Pillared ardhamandapa hall"],
      epigraphicalRecords: [],
      festivals: [
        {
          name: "Annual Brahmotsavam",
          nameTe: "వార్షిక బ్రహ్మోత్సవాలు",
          tithiOrMonth: "Magha Masam",
          description: "Seven day celestial festival and rathotsavam car procession.",
        },
      ],
      logistics: {
        dressCode: "Traditional Indian attire required.",
        timings: "06:00 AM – 12:30 PM & 04:00 PM – 08:30 PM",
        morning: "06:00 AM – 12:30 PM",
        evening: "04:00 PM – 08:30 PM",
        nearestRail: "Nearest Railway Hub (15 km)",
        nearestAirport: "Nearest Airport Hub (60 km)",
        accommodationAvailable: true,
        annadanamAvailable: true,
        stepFreeApproach: true,
        photographyPolicy: "Prohibited in sanctum.",
      },
      sources: ["Epigraphia Indica", "State Archaeology Records"],
      status: "draft",
      prominence: "standard",
      images: [
        {
          url: "/images/temple-placeholder.svg",
          caption: "Main Temple Tower View",
          credit: "Archaeological Survey Archives",
          isPrimary: true,
        },
      ],
      tags: ["Heritage Temple", "Andhra Pradesh", "Sculpture"],
    });
    setActiveTab("general");
    setIsEditorOpen(true);
  };

  // Open Edit Modal
  const openEditModal = (temple: AdminTemple) => {
    setEditingTemple(temple);
    setFormData(JSON.parse(JSON.stringify(temple)));
    setActiveTab("general");
    setIsEditorOpen(true);
  };

  // Handle Save
  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.name?.en || !formData.districtSlug) {
      alert("Please provide at least the English temple name and district.");
      return;
    }

    const generatedSlug =
      formData.slug ||
      formData.name.en
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "");

    const selectedDistrictObj = districts.find((d) => d.slug === formData.districtSlug);

    const payload: AdminTemple = {
      id: editingTemple ? editingTemple.id : "",
      slug: generatedSlug,
      name: { en: formData.name.en, te: formData.name.te || formData.name.en },
      locality: { en: formData.locality?.en || "", te: formData.locality?.te || "" },
      primaryDeity: formData.primaryDeity || "Shiva",
      deityTe: formData.deityTe,
      complexType: formData.complexType || "Standalone Temple Complex",
      tradition: formData.tradition || "Shaiva",
      traditionTe: formData.traditionTe,
      dynasty: formData.dynasty || "Eastern Chalukya",
      architectureStyle: formData.architectureStyle || "Dravidian Style",
      century: formData.century || "10th Century CE",
      centuryCe: Number(formData.centuryCe) || 1000,
      districtSlug: formData.districtSlug || "srikakulam",
      districtName: selectedDistrictObj ? selectedDistrictObj.name.en : formData.districtName || "Srikakulam",
      districtNameTe: selectedDistrictObj ? selectedDistrictObj.name.te : formData.districtNameTe,
      stateSlug: formData.stateSlug || selectedDistrictObj?.stateSlug || "andhra-pradesh",
      setting: formData.setting || "Town",
      settingIcon: formData.settingIcon || "building-2",
      coordinates: formData.coordinates || { lat: 16.5, lng: 80.5 },
      sthalaPurana: formData.sthalaPurana || "Ancient sthala purana narrative recorded in local puranic lore.",
      sthalaPuranaTe: formData.sthalaPuranaTe,
      sthalaVriksha: formData.sthalaVriksha,
      sacredTirtha: formData.sacredTirtha,
      overview: formData.overview || "Historic temple complex preserving rich sacred rituals and sculptural art.",
      overviewTe: formData.overviewTe,
      architecturalHighlights: formData.architecturalHighlights?.filter(Boolean) || ["Ornate stone vimana"],
      epigraphicalRecords: formData.epigraphicalRecords || [],
      festivals: formData.festivals || [],
      logistics: formData.logistics || {
        dressCode: "Traditional attire required.",
        timings: "06:00 AM – 12:30 PM & 04:00 PM – 08:30 PM",
        nearestRail: "Nearby Hub",
        nearestAirport: "Nearby Airport",
        accommodationAvailable: true,
      },
      sources: formData.sources || [],
      status: formData.status || "published",
      prominence: formData.prominence || "standard",
      images: formData.images || [],
      tags: formData.tags || [],
      rating: formData.rating || 4.8,
      isFeatured: formData.isFeatured || false,
      updatedAt: new Date().toISOString(),
    };

    if (editingTemple) {
      updateTemple(editingTemple.slug, payload);
    } else {
      addTemple(payload);
    }

    setIsEditorOpen(false);
  };

  // Filtered & Sorted Temples
  const filteredTemples = useMemo(() => {
    return temples
      .filter((t) => {
        const matchesSearch =
          searchQuery.trim() === "" ||
          t.name.en.toLowerCase().includes(searchQuery.toLowerCase()) ||
          t.name.te.includes(searchQuery) ||
          t.primaryDeity.toLowerCase().includes(searchQuery.toLowerCase()) ||
          t.dynasty.toLowerCase().includes(searchQuery.toLowerCase()) ||
          t.districtName.toLowerCase().includes(searchQuery.toLowerCase());

        const matchesDistrict = selectedDistrict === "all" || t.districtSlug === selectedDistrict;
        const matchesDeity = selectedDeity === "all" || t.primaryDeity.toLowerCase() === selectedDeity.toLowerCase();
        const matchesTradition = selectedTradition === "all" || t.tradition.toLowerCase().includes(selectedTradition.toLowerCase());
        const matchesStatus = selectedStatus === "all" || t.status === selectedStatus;
        const matchesState = selectedState === "all" || t.stateSlug === selectedState;

        return matchesSearch && matchesDistrict && matchesDeity && matchesTradition && matchesStatus && matchesState;
      })
      .sort((a, b) => {
        let comparison = 0;
        if (sortBy === "name") {
          comparison = a.name.en.localeCompare(b.name.en);
        } else if (sortBy === "district") {
          comparison = a.districtName.localeCompare(b.districtName);
        } else if (sortBy === "century") {
          comparison = a.centuryCe - b.centuryCe;
        } else {
          comparison = new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
        }
        return sortOrder === "asc" ? comparison : -comparison;
      });
  }, [temples, searchQuery, selectedDistrict, selectedDeity, selectedTradition, selectedStatus, selectedState, sortBy, sortOrder]);

  // Prefer the full catalog state list; fall back to states seen in loaded rows.
  const statesList = useMemo(
    () =>
      allStates.length > 0
        ? allStates
        : Array.from(new Set(temples.map((t) => t.stateSlug).filter(Boolean)))
            .sort()
            .map((s) => ({ slug: s, name: s })),
    [allStates, temples]
  );

  const deitiesList = ["Vishnu", "Shiva", "Shakti", "Narasimha", "Sun", "Rama", "Ganapati", "Hanuman"];
  const statusesList = [
    { label: "All Statuses", value: "all" },
    { label: "Published", value: "published" },
    { label: "In Review", value: "review" },
    { label: "Draft", value: "draft" },
    { label: "Needs Sources", value: "needs_sources" },
  ];

  const statusBadgeClasses: Record<string, string> = {
    published: "bg-ev-scholarship/10 text-ev-scholarship border border-ev-scholarship/30",
    review: "bg-accent-brass/10 text-accent-brass border border-accent-brass/30",
    draft: "bg-surface-alt text-text-muted border border-border",
    needs_sources: "bg-status-unverified-wash text-accent-brass border border-status-unverified/40",
    ready_to_publish: "bg-map-water/10 text-map-water border border-map-water/30",
    archived: "bg-surface-alt text-text-muted border border-border",
  };

  const selectFilterCls =
    "px-3 py-2 bg-surface-alt border border-border rounded-sm text-[13px] text-text-primary cursor-pointer";
  const modalInputCls =
    "w-full px-3 py-2 rounded-sm border border-border bg-surface text-text-primary text-[13px]";
  const modalTeluguInputCls = `${modalInputCls} font-sacred`;
  const modalLabelCls = "block text-xs font-bold mb-1.5 text-text-primary";

  return (
    <div className="max-w-[1300px]">
      {/* Header Row */}
      <div className="flex justify-between items-center mb-6 flex-wrap gap-4">
        <div>
          <h1 className="font-display text-[28px] font-semibold m-0 mb-1 text-text-primary">
            Temple Records Manager
          </h1>
          <p className="text-text-muted text-[13px] m-0">
            Inspect, edit, publish, and curate epigraphical data for sacred shrines across all of India.
          </p>
        </div>

        <button
          onClick={openCreateModal}
          className="flex items-center gap-2 px-4.5 py-2.25 bg-accent hover:bg-accent-strong text-surface border-0 rounded-sm text-[13px] font-semibold cursor-pointer shadow-xs"
        >
          <Plus size={16} />
          <span>Add Temple Record</span>
        </button>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-surface border border-border rounded-md px-5 py-4 mb-6 flex flex-col gap-3">
        <div className="flex gap-3 flex-wrap">
          {/* Search Input */}
          <div className="flex-[1_1_280px] flex items-center gap-2 bg-surface-alt border border-border rounded-sm px-3">
            <Search size={16} className="text-text-muted shrink-0" />
            <input
              type="text"
              placeholder="Search temple name, Telugu title, deity, dynasty, locality..."
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              className="w-full py-2 bg-transparent border-0 outline-none text-[13px] text-text-primary"
            />
            {searchQuery && (
              <button
                onClick={() => onSearchChange("")}
                className="bg-transparent border-0 cursor-pointer p-0 text-text-muted"
              >
                <X size={14} />
              </button>
            )}
          </div>

          {/* District Dropdown */}
          <select
            value={selectedDistrict}
            onChange={(e) => setSelectedDistrict(e.target.value)}
            className={selectFilterCls}
          >
            <option value="all">All Districts ({districts.length})</option>
            {districts.map((d) => (
              <option key={d.slug} value={d.slug}>
                {d.name.en} ({d.name.te})
              </option>
            ))}
          </select>

          {/* Deity Dropdown */}
          <select
            value={selectedDeity}
            onChange={(e) => setSelectedDeity(e.target.value)}
            className={selectFilterCls}
          >
            <option value="all">All Deities</option>
            {deitiesList.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>

          {/* State Dropdown (server-driven: loads that state's review queue) */}
          <select
            value={selectedState}
            onChange={(e) => { setSelectedState(e.target.value); refreshTemples(e.target.value, searchQuery); }}
            className={selectFilterCls}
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
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className={selectFilterCls}
          >
            {statusesList.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>

          {/* Reset Filters Button */}
          {(searchQuery || selectedDistrict !== "all" || selectedDeity !== "all" || selectedStatus !== "all" || selectedState !== "all") && (
            <button
              onClick={() => {
                onSearchChange("");
                setSelectedDistrict("all");
                setSelectedDeity("all");
                setSelectedStatus("all");
                setSelectedState("all");
                refreshTemples("all", "");
              }}
              className="px-3 py-2 bg-transparent border border-border rounded-sm text-xs text-accent cursor-pointer font-semibold hover:bg-surface-alt"
            >
              Reset Filters
            </button>
          )}
        </div>

        <div className="flex justify-between items-center text-xs text-text-muted flex-wrap gap-2">
          <span>
            Showing <strong>{filteredTemples.length}</strong> of {temples.length} loaded
            {templesTotal > temples.length ? ` (${templesTotal.toLocaleString("en-IN")} total in catalog)` : " temple records"}
            {templesHasMore && (
              <button
                onClick={loadMoreTemples}
                disabled={templesLoading}
                className={`ml-2.5 px-3 py-1 rounded-sm border border-border bg-surface-alt font-bold text-xs text-text-primary ${
                  templesLoading ? "cursor-wait opacity-70" : "cursor-pointer hover:bg-surface"
                }`}
              >
                {templesLoading ? "Loading…" : "Load more"}
              </button>
            )}
          </span>

          <div className="flex items-center gap-2">
            <span>Sort by:</span>
            <button
              onClick={() => {
                if (sortBy === "name") setSortOrder(sortOrder === "asc" ? "desc" : "asc");
                else setSortBy("name");
              }}
              className={`border border-border px-2 py-0.5 rounded-sm cursor-pointer text-[11px] text-text-primary ${
                sortBy === "name" ? "bg-surface-alt font-bold" : "bg-transparent font-medium"
              }`}
            >
              Name {sortBy === "name" && (sortOrder === "asc" ? "↑" : "↓")}
            </button>
            <button
              onClick={() => {
                if (sortBy === "century") setSortOrder(sortOrder === "asc" ? "desc" : "asc");
                else setSortBy("century");
              }}
              className={`border border-border px-2 py-0.5 rounded-sm cursor-pointer text-[11px] text-text-primary ${
                sortBy === "century" ? "bg-surface-alt font-bold" : "bg-transparent font-medium"
              }`}
            >
              Century {sortBy === "century" && (sortOrder === "asc" ? "↑" : "↓")}
            </button>
            <button
              onClick={() => {
                if (sortBy === "updated") setSortOrder(sortOrder === "asc" ? "desc" : "asc");
                else setSortBy("updated");
              }}
              className={`border border-border px-2 py-0.5 rounded-sm cursor-pointer text-[11px] text-text-primary ${
                sortBy === "updated" ? "bg-surface-alt font-bold" : "bg-transparent font-medium"
              }`}
            >
              Recent {sortBy === "updated" && (sortOrder === "asc" ? "↑" : "↓")}
            </button>
          </div>
        </div>
      </div>

      {/* Main Temple Data Table */}
      {filteredTemples.length === 0 ? (
        <div className="p-12 text-center bg-surface border border-border rounded-md">
          <Landmark size={36} className="text-border-hover mx-auto mb-3" />
          <h3 className="text-base font-semibold m-0 mb-1.5 text-text-primary">No temples match your filter</h3>
          <p className="text-text-muted text-[13px] m-0 mb-4">
            Try broadening your search query or clear existing filter criteria.
          </p>
          <button
            onClick={() => {
              setSearchQuery("");
              setSelectedDistrict("all");
              setSelectedDeity("all");
              setSelectedStatus("all");
            }}
            className="px-4 py-2 bg-accent hover:bg-accent-strong text-surface border-0 rounded-sm text-[13px] font-semibold cursor-pointer"
          >
            Clear Filters
          </button>
        </div>
      ) : (
        <div className="bg-surface border border-border rounded-md overflow-hidden shadow-xs">
          <div className="admin-records-scroll">
            <table className="admin-records-table">
              <thead>
                <tr className="bg-surface-alt border-b border-border text-[11px] font-bold uppercase tracking-[0.06em] text-accent-brass">
                  <th className="col-media px-4 py-3 w-[50px]">Media</th>
                  <th className="col-identity px-4 py-3">Temple Name & Locality</th>
                  <th className="px-4 py-3">Deity & Setting</th>
                  <th className="px-4 py-3">District</th>
                  <th className="px-4 py-3">Dynasty & Period</th>
                  <th className="px-4 py-3">Epigraphy</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredTemples.map((temple) => {
                  const statusCls = statusBadgeClasses[temple.status] || statusBadgeClasses.draft;
                  const thumb = temple.images?.[0]?.url || "/images/temple-placeholder.svg";

                  return (
                    <tr
                      key={temple.slug}
                      className="border-b border-surface-alt transition-colors duration-100 hover:bg-surface-alt/50"
                    >
                      {/* Media Thumbnail */}
                      <td className="col-media px-4 py-3">
                        <img
                          src={thumb}
                          alt={temple.name.en}
                          className="w-[42px] h-[42px] rounded-sm object-cover border border-border"
                        />
                      </td>

                      {/* Name & Locality */}
                      <td className="col-identity px-4 py-3 min-w-[220px]">
                        <div className="font-semibold text-text-primary text-sm">
                          {temple.name.en}
                        </div>
                        <div lang="te" className="font-sacred text-text-muted text-xs">
                          {temple.name.te}
                        </div>
                        <small className="text-accent-brass text-[11px]">
                          {temple.locality?.en || temple.districtName}
                        </small>
                      </td>

                      {/* Deity & Setting */}
                      <td className="px-4 py-3">
                        <div className="font-medium text-text-primary">{temple.primaryDeity}</div>
                        <span className="inline-block px-1.5 py-0.5 rounded-sm bg-surface-alt text-[10px] text-text-muted">
                          {temple.setting}
                        </span>
                      </td>

                      {/* District */}
                      <td className="px-4 py-3">
                        <span className="font-medium text-text-primary">{temple.districtName}</span>
                      </td>

                      {/* Dynasty & Period */}
                      <td className="px-4 py-3">
                        <div className="text-xs text-text-primary">{temple.dynasty}</div>
                        <small className="text-text-muted text-[11px]">{temple.century}</small>
                      </td>

                      {/* Inscriptions Badge */}
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex items-center gap-1 whitespace-nowrap px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                            temple.epigraphicalRecords.length > 0
                              ? "bg-ev-scholarship/10 text-ev-scholarship"
                              : "bg-surface-alt text-text-muted"
                          }`}
                        >
                          <BookOpen size={12} />
                          <span>{temple.epigraphicalRecords.length} recorded</span>
                        </span>
                      </td>

                      {/* Quick Status Toggle */}
                      <td className="px-4 py-3">
                        <select
                          value={temple.status}
                          onChange={(e) => toggleTempleStatus(temple.slug, e.target.value as AdminTemple["status"])}
                          className={`px-2 py-0.5 rounded-full text-[11px] font-bold uppercase cursor-pointer outline-none ${statusCls}`}
                        >
                          <option value="published">Published</option>
                          <option value="review">In Review</option>
                          <option value="draft">Draft</option>
                          <option value="needs_sources">Needs Sources</option>
                          <option value="archived">Archived</option>
                        </select>
                      </td>

                      {/* Action Buttons */}
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex gap-1.5">
                          <button
                            onClick={() => openEditModal(temple)}
                            title="Edit full temple record"
                            className="px-2.5 py-1.5 bg-surface-alt border border-border rounded-sm text-text-primary cursor-pointer flex items-center gap-1 text-xs font-semibold hover:bg-surface"
                          >
                            <Edit2 size={13} className="text-accent" />
                            <span>Edit</span>
                          </button>

                          <button
                            onClick={() => setDeletingTemple(temple)}
                            title="Archive temple record"
                            className="px-2 py-1.5 bg-accent-soft border border-accent/25 rounded-sm text-accent cursor-pointer hover:bg-accent/20"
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
        </div>
      )}

      {/* Rich Multi-Tab Temple Editor Modal */}
      {isEditorOpen && (
        <div className="fixed inset-0 bg-text-primary/60 backdrop-blur-xs z-[1000] flex items-center justify-center p-4">
          <div className="w-full max-w-[960px] max-h-[90vh] bg-canvas rounded-lg border border-border shadow-xl flex flex-col overflow-hidden">
            {/* Modal Header */}
            <div className="px-6 py-4 bg-surface border-b border-border flex items-center justify-between">
              <div>
                <h2 className="m-0 text-lg font-bold text-text-primary flex items-center gap-2">
                  <Landmark size={20} className="text-accent" />
                  <span>{editingTemple ? `Edit Record: ${editingTemple.name.en}` : "Add New Temple Record"}</span>
                </h2>
                <small className="text-text-muted text-xs">
                  Comprehensive cultural, epigraphical, and logistics curation
                </small>
              </div>

              <button
                onClick={() => setIsEditorOpen(false)}
                className="bg-transparent border-0 cursor-pointer p-1 text-text-muted hover:text-text-primary"
              >
                <X size={20} />
              </button>
            </div>

            {/* Editor Tabs Navigation */}
            <div className="flex bg-surface-alt border-b border-border overflow-x-auto px-4">
              {[
                { id: "general", label: "1. General Info", icon: Landmark },
                { id: "purana", label: "2. Sthala Purana & Lore", icon: Sparkles },
                { id: "architecture", label: "3. Architecture & History", icon: Layers },
                { id: "epigraphy", label: `4. Epigraphy (${formData.epigraphicalRecords?.length || 0})`, icon: BookOpen },
                { id: "logistics", label: "5. Festivals & Logistics", icon: Calendar },
                { id: "geo_media", label: "6. Coordinates & Media", icon: ImageIcon },
              ].map((tab) => {
                const isActive = activeTab === tab.id;
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id as typeof activeTab)}
                    className={`px-4 py-3 bg-transparent border-0 border-b-[3px] text-[13px] cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
                      isActive
                        ? "border-b-accent text-accent font-bold"
                        : "border-b-transparent text-text-primary font-medium hover:text-accent"
                    }`}
                  >
                    <Icon size={15} className={isActive ? "text-accent" : "text-text-muted"} />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Modal Form Body */}
            <form onSubmit={handleSave} className="flex-1 overflow-y-auto p-6">
              {/* TAB 1: GENERAL INFO */}
              {activeTab === "general" && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className={modalLabelCls}>Temple Name (English) *</label>
                    <input
                      type="text"
                      required
                      value={formData.name?.en || ""}
                      onChange={(e) => setFormData({ ...formData, name: { en: e.target.value, te: formData.name?.te || "" } })}
                      placeholder="e.g. Arasavalli Sun Temple"
                      className={modalInputCls}
                    />
                  </div>

                  <div>
                    <label className={modalLabelCls}>Temple Name (Telugu)</label>
                    <input
                      type="text"
                      lang="te"
                      value={formData.name?.te || ""}
                      onChange={(e) => setFormData({ ...formData, name: { en: formData.name?.en || "", te: e.target.value } })}
                      placeholder="ఉదా: అరసవల్లి సూర్యనారాయణ స్వామి ఆలయం"
                      className={modalTeluguInputCls}
                    />
                  </div>

                  <div>
                    <label className={modalLabelCls}>Canonical Slug</label>
                    <input
                      type="text"
                      value={formData.slug || ""}
                      onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
                      placeholder="arasavalli-sun-temple"
                      className={modalInputCls}
                    />
                  </div>

                  <div>
                    <label className={modalLabelCls}>District *</label>
                    <select
                      value={formData.districtSlug}
                      onChange={(e) => {
                        const dist = districts.find((d) => d.slug === e.target.value);
                        setFormData({
                          ...formData,
                          districtSlug: e.target.value,
                          districtName: dist?.name.en || e.target.value,
                          districtNameTe: dist?.name.te,
                        });
                      }}
                      className={modalInputCls}
                    >
                      {districts.map((d) => (
                        <option key={d.slug} value={d.slug}>
                          {d.name.en} ({d.name.te})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className={modalLabelCls}>Primary Deity</label>
                    <input
                      type="text"
                      value={formData.primaryDeity || ""}
                      onChange={(e) => setFormData({ ...formData, primaryDeity: e.target.value })}
                      placeholder="e.g. Shiva / Vishnu / Narasimha / Sun"
                      className={modalInputCls}
                    />
                  </div>

                  <div>
                    <label className={modalLabelCls}>Tradition / Sampradaya</label>
                    <input
                      type="text"
                      value={formData.tradition || ""}
                      onChange={(e) => setFormData({ ...formData, tradition: e.target.value })}
                      placeholder="e.g. Vaishnava / Shaiva / Smartha"
                      className={modalInputCls}
                    />
                  </div>

                  <div>
                    <label className={modalLabelCls}>Setting</label>
                    <select
                      value={formData.setting}
                      onChange={(e) => setFormData({ ...formData, setting: e.target.value as AdminTemple["setting"] })}
                      className={modalInputCls}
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
                  </div>

                  <div>
                    <label className={modalLabelCls}>Status</label>
                    <select
                      value={formData.status}
                      onChange={(e) => setFormData({ ...formData, status: e.target.value as AdminTemple["status"] })}
                      className={modalInputCls}
                    >
                      <option value="published">Published (Live)</option>
                      <option value="review">In Editorial Review</option>
                      <option value="draft">Draft</option>
                      <option value="needs_sources">Needs Sources</option>
                    </select>
                  </div>
                </div>
              )}

              {/* TAB 2: STHALA PURANA & LORE */}
              {activeTab === "purana" && (
                <div className="flex flex-col gap-4">
                  <div>
                    <label className={modalLabelCls}>Sthala Purana Narrative (English)</label>
                    <textarea
                      rows={5}
                      value={formData.sthalaPurana || ""}
                      onChange={(e) => setFormData({ ...formData, sthalaPurana: e.target.value })}
                      placeholder="Sacred origin story, divine manifestion lore, and puranic associations..."
                      className={`${modalInputCls} py-2.5`}
                    />
                  </div>

                  <div>
                    <label className={modalLabelCls}>Sthala Purana (Telugu)</label>
                    <textarea
                      rows={4}
                      lang="te"
                      value={formData.sthalaPuranaTe || ""}
                      onChange={(e) => setFormData({ ...formData, sthalaPuranaTe: e.target.value })}
                      placeholder="స్థల పురాణ గాథ మరియు క్షేత్ర మహత్యం..."
                      className={`${modalTeluguInputCls} py-2.5`}
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className={modalLabelCls}>Sacred Tirtha / Pushkarini</label>
                      <input
                        type="text"
                        value={formData.sacredTirtha || ""}
                        onChange={(e) => setFormData({ ...formData, sacredTirtha: e.target.value })}
                        placeholder="e.g. Indra Pushkarini / Sapta Godavari"
                        className={modalInputCls}
                      />
                    </div>

                    <div>
                      <label className={modalLabelCls}>Sthala Vriksha (Sacred Tree)</label>
                      <input
                        type="text"
                        value={formData.sthalaVriksha || ""}
                        onChange={(e) => setFormData({ ...formData, sthalaVriksha: e.target.value })}
                        placeholder="e.g. Bilva / Kadamba / Arka"
                        className={modalInputCls}
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 3: ARCHITECTURE & HISTORY */}
              {activeTab === "architecture" && (
                <div className="flex flex-col gap-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className={modalLabelCls}>Dynasty / Royal Patron</label>
                      <input
                        type="text"
                        value={formData.dynasty || ""}
                        onChange={(e) => setFormData({ ...formData, dynasty: e.target.value })}
                        placeholder="e.g. Eastern Chalukya / Vijayanagara / Eastern Ganga"
                        className={modalInputCls}
                      />
                    </div>

                    <div>
                      <label className={modalLabelCls}>Architecture Style</label>
                      <input
                        type="text"
                        value={formData.architectureStyle || ""}
                        onChange={(e) => setFormData({ ...formData, architectureStyle: e.target.value })}
                        placeholder="e.g. Kalinga Deula / Dravidian Two-Tiered"
                        className={modalInputCls}
                      />
                    </div>

                    <div>
                      <label className={modalLabelCls}>Century Era</label>
                      <input
                        type="text"
                        value={formData.century || ""}
                        onChange={(e) => setFormData({ ...formData, century: e.target.value })}
                        placeholder="e.g. 7th Century CE"
                        className={modalInputCls}
                      />
                    </div>

                    <div>
                      <label className={modalLabelCls}>Century CE (Year Number)</label>
                      <input
                        type="number"
                        value={formData.centuryCe || 1000}
                        onChange={(e) => setFormData({ ...formData, centuryCe: parseInt(e.target.value) || 1000 })}
                        placeholder="650"
                        className={modalInputCls}
                      />
                    </div>
                  </div>

                  {/* Architectural Highlights List */}
                  <div>
                    <div className="flex justify-between items-center mb-2">
                      <label className="text-xs font-bold text-text-primary">Architectural Highlights</label>
                      <button
                        type="button"
                        onClick={() =>
                          setFormData({
                            ...formData,
                            architecturalHighlights: [...(formData.architecturalHighlights || []), ""],
                          })
                        }
                        className="px-2 py-1 bg-surface-alt border border-border rounded-sm text-[11px] font-semibold text-text-primary cursor-pointer hover:bg-surface"
                      >
                        + Add Highlight
                      </button>
                    </div>

                    {formData.architecturalHighlights?.map((item, idx) => (
                      <div key={idx} className="flex gap-2 mb-2">
                        <input
                          type="text"
                          value={item}
                          onChange={(e) => {
                            const updated = [...(formData.architecturalHighlights || [])];
                            updated[idx] = e.target.value;
                            setFormData({ ...formData, architecturalHighlights: updated });
                          }}
                          placeholder="e.g. Ornate 96-pillared kalyana mandapa"
                          className={`flex-1 ${modalInputCls}`}
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const updated = formData.architecturalHighlights?.filter((_, i) => i !== idx);
                            setFormData({ ...formData, architecturalHighlights: updated });
                          }}
                          className="px-2.5 py-1.5 bg-transparent border border-border rounded-sm text-accent cursor-pointer hover:bg-accent-soft"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* TAB 4: EPIGRAPHY & INSCRIPTIONS */}
              {activeTab === "epigraphy" && (
                <div className="flex flex-col gap-4">
                  <div className="flex justify-between items-center">
                    <div>
                      <h3 className="m-0 text-sm font-bold text-text-primary">Epigraphical Inscriptions Registry</h3>
                      <small className="text-text-muted">
                        Primary lithic and copper-plate records found at this temple site
                      </small>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        const newRecord = {
                          inscriptionId: `INS-${Date.now().toString().slice(-4)}`,
                          ruler: "Ruler / Monarch",
                          dynasty: formData.dynasty || "Eastern Chalukya",
                          year: "1100 CE",
                          centuryCe: 1100,
                          language: "Telugu & Sanskrit",
                          summary: "Grant of land and perpetual lamps for the temple deity.",
                          sourceReference: "South Indian Inscriptions",
                        };
                        setFormData({
                          ...formData,
                          epigraphicalRecords: [...(formData.epigraphicalRecords || []), newRecord],
                        });
                      }}
                      className="px-3 py-1.5 bg-accent hover:bg-accent-strong text-surface border-0 rounded-sm text-xs font-semibold cursor-pointer"
                    >
                      + Add Inscription Record
                    </button>
                  </div>

                  {formData.epigraphicalRecords?.length === 0 ? (
                    <div className="p-6 text-center text-text-muted text-[13px]">
                      No epigraphical records added yet. Click "+ Add Inscription Record" to attach primary citations.
                    </div>
                  ) : (
                    formData.epigraphicalRecords?.map((rec, idx) => (
                      <div
                        key={idx}
                        className="p-4 bg-surface-alt rounded-md border border-border flex flex-col gap-2.5"
                      >
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                          <div>
                            <label className="text-[11px] font-bold text-text-primary">Inscription ID</label>
                            <input
                              type="text"
                              value={rec.inscriptionId}
                              onChange={(e) => {
                                const updated = [...(formData.epigraphicalRecords || [])];
                                updated[idx].inscriptionId = e.target.value;
                                setFormData({ ...formData, epigraphicalRecords: updated });
                              }}
                              className="w-full px-2 py-1.5 rounded-sm border border-border bg-surface text-text-primary text-xs"
                            />
                          </div>

                          <div>
                            <label className="text-[11px] font-bold text-text-primary">Ruler / Inscriber</label>
                            <input
                              type="text"
                              value={rec.ruler}
                              onChange={(e) => {
                                const updated = [...(formData.epigraphicalRecords || [])];
                                updated[idx].ruler = e.target.value;
                                setFormData({ ...formData, epigraphicalRecords: updated });
                              }}
                              className="w-full px-2 py-1.5 rounded-sm border border-border bg-surface text-text-primary text-xs"
                            />
                          </div>

                          <div>
                            <label className="text-[11px] font-bold text-text-primary">Year / Period</label>
                            <input
                              type="text"
                              value={rec.year}
                              onChange={(e) => {
                                const updated = [...(formData.epigraphicalRecords || [])];
                                updated[idx].year = e.target.value;
                                setFormData({ ...formData, epigraphicalRecords: updated });
                              }}
                              className="w-full px-2 py-1.5 rounded-sm border border-border bg-surface text-text-primary text-xs"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="text-[11px] font-bold text-text-primary">Epigraph Content Summary</label>
                          <textarea
                            rows={2}
                            value={rec.summary}
                            onChange={(e) => {
                              const updated = [...(formData.epigraphicalRecords || [])];
                              updated[idx].summary = e.target.value;
                              setFormData({ ...formData, epigraphicalRecords: updated });
                            }}
                            className="w-full px-2 py-1.5 rounded-sm border border-border bg-surface text-text-primary text-xs"
                          />
                        </div>

                        <div className="flex justify-between items-center gap-2">
                          <input
                            type="text"
                            placeholder="Source Citation (e.g. Epigraphia Indica Vol XXVI, pp. 62-67)"
                            value={rec.sourceReference || ""}
                            onChange={(e) => {
                              const updated = [...(formData.epigraphicalRecords || [])];
                              updated[idx].sourceReference = e.target.value;
                              setFormData({ ...formData, epigraphicalRecords: updated });
                            }}
                            className="flex-1 max-w-[400px] px-2 py-1.5 rounded-sm border border-border bg-surface text-text-primary text-xs"
                          />

                          <button
                            type="button"
                            onClick={() => {
                              const updated = formData.epigraphicalRecords?.filter((_, i) => i !== idx);
                              setFormData({ ...formData, epigraphicalRecords: updated });
                            }}
                            className="px-2 py-1 bg-transparent border border-border rounded-sm text-accent cursor-pointer text-[11px] hover:bg-accent-soft"
                          >
                            Delete Record
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* TAB 5: FESTIVALS & LOGISTICS */}
              {activeTab === "logistics" && (
                <div className="flex flex-col gap-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className={modalLabelCls}>Darshan Timings</label>
                      <input
                        type="text"
                        value={formData.logistics?.timings || ""}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            logistics: { ...formData.logistics!, timings: e.target.value },
                          })
                        }
                        placeholder="06:00 AM – 12:30 PM & 04:00 PM – 08:30 PM"
                        className={modalInputCls}
                      />
                    </div>

                    <div>
                      <label className={modalLabelCls}>Dress Code Policy</label>
                      <input
                        type="text"
                        value={formData.logistics?.dressCode || ""}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            logistics: { ...formData.logistics!, dressCode: e.target.value },
                          })
                        }
                        placeholder="Traditional attire required (Dhoti/Kurta for men, Saree for women)"
                        className={modalInputCls}
                      />
                    </div>

                    <div>
                      <label className={modalLabelCls}>Nearest Railway Station</label>
                      <input
                        type="text"
                        value={formData.logistics?.nearestRail || ""}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            logistics: { ...formData.logistics!, nearestRail: e.target.value },
                          })
                        }
                        placeholder="e.g. Samalkot Junction (12 km)"
                        className={modalInputCls}
                      />
                    </div>

                    <div>
                      <label className={modalLabelCls}>Nearest Airport</label>
                      <input
                        type="text"
                        value={formData.logistics?.nearestAirport || ""}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            logistics: { ...formData.logistics!, nearestAirport: e.target.value },
                          })
                        }
                        placeholder="e.g. Rajahmundry Airport (RJA) - 45 km"
                        className={modalInputCls}
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-6 px-4 py-3 bg-surface-alt rounded-sm">
                    <label className="flex items-center gap-2 cursor-pointer text-[13px] text-text-primary">
                      <input
                        type="checkbox"
                        checked={formData.logistics?.accommodationAvailable}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            logistics: { ...formData.logistics!, accommodationAvailable: e.target.checked },
                          })
                        }
                      />
                      <span>Devasthanam Choultries Available</span>
                    </label>

                    <label className="flex items-center gap-2 cursor-pointer text-[13px] text-text-primary">
                      <input
                        type="checkbox"
                        checked={formData.logistics?.annadanamAvailable}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            logistics: { ...formData.logistics!, annadanamAvailable: e.target.checked },
                          })
                        }
                      />
                      <span>Free Daily Nitya Annadanam</span>
                    </label>

                    <label className="flex items-center gap-2 cursor-pointer text-[13px] text-text-primary">
                      <input
                        type="checkbox"
                        checked={formData.logistics?.stepFreeApproach}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            logistics: { ...formData.logistics!, stepFreeApproach: e.target.checked },
                          })
                        }
                      />
                      <span>Wheelchair / Step-free Approach</span>
                    </label>
                  </div>
                </div>
              )}

              {/* TAB 6: GEO COORDINATES & MEDIA */}
              {activeTab === "geo_media" && (
                <div className="flex flex-col gap-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className={modalLabelCls}>Latitude (Decimal Degrees)</label>
                      <input
                        type="number"
                        step="any"
                        value={formData.coordinates?.lat || 16.5}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            coordinates: { lat: parseFloat(e.target.value) || 0, lng: formData.coordinates?.lng || 0 },
                          })
                        }
                        className={modalInputCls}
                      />
                    </div>

                    <div>
                      <label className={modalLabelCls}>Longitude (Decimal Degrees)</label>
                      <input
                        type="number"
                        step="any"
                        value={formData.coordinates?.lng || 80.5}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            coordinates: { lat: formData.coordinates?.lat || 0, lng: parseFloat(e.target.value) || 0 },
                          })
                        }
                        className={modalInputCls}
                      />
                    </div>
                  </div>

                  <div>
                    <label className={modalLabelCls}>Primary Image URL</label>
                    <input
                      type="url"
                      value={formData.images?.[0]?.url || ""}
                      onChange={(e) => {
                        const updatedImages = [...(formData.images || [])];
                        if (updatedImages.length === 0) {
                          updatedImages.push({ url: e.target.value, caption: "Main Shrine", credit: "ASI", isPrimary: true });
                        } else {
                          updatedImages[0].url = e.target.value;
                        }
                        setFormData({ ...formData, images: updatedImages });
                      }}
                      placeholder="/images/temple-placeholder.svg"
                      className={modalInputCls}
                    />
                    {formData.images?.[0]?.url && (
                      <div className="mt-2">
                        <img
                          src={formData.images[0].url}
                          alt="Preview"
                          className="max-h-40 rounded-sm border border-border"
                        />
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Modal Footer Controls */}
              <div className="mt-6 pt-4 border-t border-border flex justify-between items-center flex-wrap gap-3">
                <div className="text-xs text-text-muted">
                  * Required fields will be validated before persisting to database
                </div>

                <div className="flex gap-2.5">
                  <button
                    type="button"
                    onClick={() => setIsEditorOpen(false)}
                    className="px-4 py-2 bg-surface-alt border border-border rounded-sm text-[13px] text-text-primary cursor-pointer hover:bg-surface"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    className="px-5 py-2 bg-accent hover:bg-accent-strong text-surface border-0 rounded-sm text-[13px] font-semibold cursor-pointer flex items-center gap-1.5 shadow-xs"
                  >
                    <Save size={15} />
                    <span>Save Temple Record</span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deletingTemple && (
        <div className="fixed inset-0 bg-text-primary/60 backdrop-blur-xs z-[1000] flex items-center justify-center p-4">
          <div className="w-full max-w-[440px] bg-surface rounded-lg border border-border p-6 shadow-xl">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-full bg-accent-soft flex items-center justify-center shrink-0">
                <AlertTriangle size={22} className="text-accent" />
              </div>
              <h3 className="m-0 text-base font-bold text-text-primary">Archive this temple?</h3>
            </div>

            <p className="text-[13px] leading-relaxed text-text-primary mb-5">
              <strong>&ldquo;{deletingTemple.name.en}&rdquo;</strong> will be archived and taken off the public atlas. Its inscriptions, timings and sthala purana stay on file, and you can restore it by changing its status.
            </p>

            <div className="flex justify-end gap-2.5">
              <button
                onClick={() => setDeletingTemple(null)}
                className="px-3.5 py-2 bg-surface-alt border border-border rounded-sm text-[13px] text-text-primary cursor-pointer hover:bg-surface"
              >
                Cancel
              </button>

              <button
                onClick={() => {
                  deleteTemple(deletingTemple.slug);
                  setDeletingTemple(null);
                }}
                className="px-4 py-2 bg-accent hover:bg-accent-strong text-surface border-0 rounded-sm text-[13px] font-semibold cursor-pointer"
              >
                Archive record
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
