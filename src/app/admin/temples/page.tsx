"use client";

import React, { useState, useMemo, useRef, useEffect } from "react";
import { useAdmin } from "@/lib/admin/admin-context";
import { AdminTemple } from "@/lib/admin/admin-data";
import { InlineFeedbackBanner } from "@/components/feedback/InlineFeedbackBanner";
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
  const [formError, setFormError] = useState<string | null>(null);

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
    setFormError(null);
    setIsEditorOpen(true);
  };

  // Open Edit Modal
  const openEditModal = (temple: AdminTemple) => {
    setEditingTemple(temple);
    setFormData(JSON.parse(JSON.stringify(temple)));
    setActiveTab("general");
    setFormError(null);
    setIsEditorOpen(true);
  };

  // Handle Save
  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.name?.en?.trim() || !formData.districtSlug) {
      setFormError("Please provide at least the English temple name and district.");
      setActiveTab("general");
      return;
    }
    setFormError(null);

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

  const statusBadges: Record<string, { bg: string; text: string; border: string }> = {
    published: { bg: "rgba(22, 163, 74, 0.1)", text: "#16a34a", border: "rgba(22, 163, 74, 0.3)" },
    review: { bg: "rgba(183, 123, 54, 0.1)", text: "var(--color-aged-brass)", border: "rgba(183, 123, 54, 0.3)" },
    draft: { bg: "rgba(116, 95, 75, 0.1)", text: "var(--color-soft-stone)", border: "rgba(116, 95, 75, 0.3)" },
    needs_sources: { bg: "rgba(217, 119, 6, 0.1)", text: "#d97706", border: "rgba(217, 119, 6, 0.3)" },
    ready_to_publish: { bg: "rgba(2, 132, 199, 0.1)", text: "#0284c7", border: "rgba(2, 132, 199, 0.3)" },
    archived: { bg: "rgba(116, 95, 75, 0.1)", text: "var(--color-soft-stone)", border: "rgba(116, 95, 75, 0.3)" },
  };

  return (
    <div style={{ maxWidth: 1300 }}>
      {/* Header Row */}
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
            Temple Records Manager
          </h1>
          <p style={{ color: "var(--color-soft-stone)", fontSize: 13, margin: 0 }}>
            Inspect, edit, publish, and curate epigraphical data for sacred shrines across all of India.
          </p>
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
          <span>Add Temple Record</span>
        </button>
      </div>

      {/* Filter & Search Bar */}
      <div
        style={{
          background: "var(--color-jasmine-raised)",
          border: "1px solid var(--color-light-sandalwood)",
          borderRadius: 8,
          padding: "16px 20px",
          marginBottom: 24,
          display: "flex",
          flexDirection: "column",
          gap: 12,
        }}
      >
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
          {/* Search Input */}
          <div
            style={{
              flex: "1 1 280px",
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
              placeholder="Search temple name, Telugu title, deity, dynasty, locality..."
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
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
            {searchQuery && (
              <button
                onClick={() => onSearchChange("")}
                style={{ background: "none", border: "none", cursor: "pointer", padding: 0 }}
              >
                <X size={14} color="var(--color-soft-stone)" />
              </button>
            )}
          </div>

          {/* District Dropdown */}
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
              style={{
                padding: "8px 12px",
                background: "none",
                border: "1px solid var(--color-light-sandalwood)",
                borderRadius: 6,
                fontSize: 12,
                color: "var(--color-kumkum)",
                cursor: "pointer",
                fontWeight: 600,
              }}
            >
              Reset Filters
            </button>
          )}
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 12, color: "var(--color-soft-stone)" }}>
          <span>
            Showing <strong>{filteredTemples.length}</strong> of {temples.length} loaded
            {templesTotal > temples.length ? ` (${templesTotal.toLocaleString("en-IN")} total in catalog)` : " temple records"}
            {templesHasMore && (
              <button
                onClick={loadMoreTemples}
                disabled={templesLoading}
                style={{ marginLeft: 10, padding: "4px 12px", borderRadius: 6, border: "1px solid var(--color-light-sandalwood)", background: "var(--color-pale-sandalwood)", fontWeight: 700, cursor: templesLoading ? "wait" : "pointer", fontSize: 12 }}
              >
                {templesLoading ? "Loading…" : "Load more"}
              </button>
            )}
          </span>

          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span>Sort by:</span>
            <button
              onClick={() => {
                if (sortBy === "name") setSortOrder(sortOrder === "asc" ? "desc" : "asc");
                else setSortBy("name");
              }}
              style={{
                background: sortBy === "name" ? "var(--color-pale-sandalwood)" : "none",
                border: "1px solid var(--color-light-sandalwood)",
                padding: "2px 8px",
                borderRadius: 4,
                cursor: "pointer",
                fontSize: 11,
                fontWeight: sortBy === "name" ? 700 : 500,
              }}
            >
              Name {sortBy === "name" && (sortOrder === "asc" ? "↑" : "↓")}
            </button>
            <button
              onClick={() => {
                if (sortBy === "century") setSortOrder(sortOrder === "asc" ? "desc" : "asc");
                else setSortBy("century");
              }}
              style={{
                background: sortBy === "century" ? "var(--color-pale-sandalwood)" : "none",
                border: "1px solid var(--color-light-sandalwood)",
                padding: "2px 8px",
                borderRadius: 4,
                cursor: "pointer",
                fontSize: 11,
                fontWeight: sortBy === "century" ? 700 : 500,
              }}
            >
              Century {sortBy === "century" && (sortOrder === "asc" ? "↑" : "↓")}
            </button>
            <button
              onClick={() => {
                if (sortBy === "updated") setSortOrder(sortOrder === "asc" ? "desc" : "asc");
                else setSortBy("updated");
              }}
              style={{
                background: sortBy === "updated" ? "var(--color-pale-sandalwood)" : "none",
                border: "1px solid var(--color-light-sandalwood)",
                padding: "2px 8px",
                borderRadius: 4,
                cursor: "pointer",
                fontSize: 11,
                fontWeight: sortBy === "updated" ? 700 : 500,
              }}
            >
              Recent {sortBy === "updated" && (sortOrder === "asc" ? "↑" : "↓")}
            </button>
          </div>
        </div>
      </div>

      {/* Main Temple Data Table */}
      {filteredTemples.length === 0 ? (
        <div
          style={{
            padding: 48,
            textAlign: "center",
            background: "var(--color-jasmine-raised)",
            border: "1px solid var(--color-light-sandalwood)",
            borderRadius: 8,
          }}
        >
          <Landmark size={36} color="var(--color-sandalwood)" style={{ margin: "0 auto 12px" }} />
          <h3 style={{ fontSize: 16, margin: "0 0 6px 0" }}>No temples match your filter</h3>
          <p style={{ color: "var(--color-soft-stone)", fontSize: 13, margin: "0 0 16px 0" }}>
            Try broadening your search query or clear existing filter criteria.
          </p>
          <button
            onClick={() => {
              setSearchQuery("");
              setSelectedDistrict("all");
              setSelectedDeity("all");
              setSelectedStatus("all");
            }}
            style={{
              padding: "8px 16px",
              background: "var(--color-kumkum)",
              color: "#fff",
              border: "none",
              borderRadius: 6,
              fontSize: 13,
              cursor: "pointer",
            }}
          >
            Clear Filters
          </button>
        </div>
      ) : (
        <div
          style={{
            background: "var(--color-jasmine-raised)",
            border: "1px solid var(--color-light-sandalwood)",
            borderRadius: 8,
            overflow: "hidden",
            boxShadow: "0 1px 4px rgba(51, 40, 32, 0.05)",
          }}
        >
          <div className="admin-records-scroll">
            <table className="admin-records-table">
              <thead>
                <tr
                  style={{
                    background: "var(--color-pale-sandalwood)",
                    borderBottom: "1px solid var(--color-light-sandalwood)",
                    fontSize: 11,
                    fontWeight: 700,
                    textTransform: "uppercase",
                    letterSpacing: "0.06em",
                    color: "var(--color-aged-brass)",
                  }}
                >
                  <th className="col-media" style={{ padding: "12px 16px", width: 50 }}>Media</th>
                  <th className="col-identity" style={{ padding: "12px 16px" }}>Temple Name & Locality</th>
                  <th style={{ padding: "12px 16px" }}>Deity & Setting</th>
                  <th style={{ padding: "12px 16px" }}>District</th>
                  <th style={{ padding: "12px 16px" }}>Dynasty & Period</th>
                  <th style={{ padding: "12px 16px" }}>Epigraphy</th>
                  <th style={{ padding: "12px 16px" }}>Status</th>
                  <th style={{ padding: "12px 16px", textAlign: "right" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredTemples.map((temple) => {
                  const statusStyle = statusBadges[temple.status] || statusBadges.draft;
                  const thumb = temple.images?.[0]?.url || "/images/temple-placeholder.svg";

                  return (
                    <tr
                      key={temple.slug}
                      style={{
                        borderBottom: "1px solid var(--color-pale-sandalwood)",
                        transition: "background 0.1s ease",
                      }}
                      onMouseEnter={(e) => (e.currentTarget.style.background = "rgba(238, 216, 184, 0.2)")}
                      onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
                    >
                      {/* Media Thumbnail */}
                      <td className="col-media" style={{ padding: "12px 16px" }}>
                        <img
                          src={thumb}
                          alt={temple.name.en}
                          style={{
                            width: 42,
                            height: 42,
                            borderRadius: 6,
                            objectFit: "cover",
                            border: "1px solid var(--color-light-sandalwood)",
                          }}
                        />
                      </td>

                      {/* Name & Locality */}
                      <td className="col-identity" style={{ padding: "12px 16px", minWidth: 220 }}>
                        <div style={{ fontWeight: 600, color: "var(--color-black-stone)", fontSize: 14 }}>
                          {temple.name.en}
                        </div>
                        <div style={{ fontFamily: "var(--font-telugu), serif", color: "var(--color-soft-stone)", fontSize: 12 }}>
                          {temple.name.te}
                        </div>
                        <small style={{ color: "var(--color-aged-brass)", fontSize: 11 }}>
                          {temple.locality?.en || temple.districtName}
                        </small>
                      </td>

                      {/* Deity & Setting */}
                      <td style={{ padding: "12px 16px" }}>
                        <div style={{ fontWeight: 500 }}>{temple.primaryDeity}</div>
                        <span
                          style={{
                            display: "inline-block",
                            padding: "2px 6px",
                            borderRadius: 4,
                            background: "var(--color-pale-sandalwood)",
                            fontSize: 10,
                            color: "var(--color-soft-stone)",
                          }}
                        >
                          {temple.setting}
                        </span>
                      </td>

                      {/* District */}
                      <td style={{ padding: "12px 16px" }}>
                        <span style={{ fontWeight: 500 }}>{temple.districtName}</span>
                      </td>

                      {/* Dynasty & Period */}
                      <td style={{ padding: "12px 16px" }}>
                        <div style={{ fontSize: 12 }}>{temple.dynasty}</div>
                        <small style={{ color: "var(--color-soft-stone)", fontSize: 11 }}>{temple.century}</small>
                      </td>

                      {/* Inscriptions Badge */}
                      <td style={{ padding: "12px 16px" }}>
                        <span
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 4,
                            whiteSpace: "nowrap",
                            padding: "3px 8px",
                            borderRadius: 12,
                            background: temple.epigraphicalRecords.length > 0 ? "rgba(5, 150, 105, 0.1)" : "var(--color-pale-sandalwood)",
                            color: temple.epigraphicalRecords.length > 0 ? "#059669" : "var(--color-soft-stone)",
                            fontSize: 11,
                            fontWeight: 600,
                          }}
                        >
                          <BookOpen size={12} />
                          <span>{temple.epigraphicalRecords.length} recorded</span>
                        </span>
                      </td>

                      {/* Quick Status Toggle */}
                      <td style={{ padding: "12px 16px" }}>
                        <select
                          value={temple.status}
                          onChange={(e) => toggleTempleStatus(temple.slug, e.target.value as AdminTemple["status"])}
                          style={{
                            padding: "3px 8px",
                            borderRadius: 12,
                            fontSize: 11,
                            fontWeight: 700,
                            textTransform: "uppercase",
                            background: statusStyle.bg,
                            color: statusStyle.text,
                            border: `1px solid ${statusStyle.border}`,
                            cursor: "pointer",
                            outline: "none",
                          }}
                        >
                          <option value="published">Published</option>
                          <option value="review">In Review</option>
                          <option value="draft">Draft</option>
                          <option value="needs_sources">Needs Sources</option>
                          <option value="archived">Archived</option>
                        </select>
                      </td>

                      {/* Action Buttons */}
                      <td style={{ padding: "12px 16px", textAlign: "right" }}>
                        <div style={{ display: "inline-flex", gap: 6 }}>
                          <button
                            onClick={() => openEditModal(temple)}
                            title="Edit full temple record"
                            style={{
                              padding: "6px 10px",
                              background: "var(--color-pale-sandalwood)",
                              border: "1px solid var(--color-light-sandalwood)",
                              borderRadius: 4,
                              color: "var(--color-black-stone)",
                              cursor: "pointer",
                              display: "flex",
                              alignItems: "center",
                              gap: 4,
                              fontSize: 12,
                              fontWeight: 600,
                            }}
                          >
                            <Edit2 size={13} color="var(--color-kumkum)" />
                            <span>Edit</span>
                          </button>

                          <button
                            onClick={() => setDeletingTemple(temple)}
                            title="Archive temple record"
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
              maxWidth: 960,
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
            {/* Modal Header */}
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
                  <Landmark size={20} color="var(--color-kumkum)" />
                  <span>{editingTemple ? `Edit Record: ${editingTemple.name.en}` : "Add New Temple Record"}</span>
                </h2>
                <small style={{ color: "var(--color-soft-stone)", fontSize: 12 }}>
                  Comprehensive cultural, epigraphical, and logistics curation
                </small>
              </div>

              <button
                onClick={() => setIsEditorOpen(false)}
                style={{ background: "none", border: "none", cursor: "pointer", padding: 4, color: "var(--color-soft-stone)" }}
              >
                <X size={20} />
              </button>
            </div>

            {/* Editor Tabs Navigation */}
            <div
              style={{
                display: "flex",
                background: "var(--color-pale-sandalwood)",
                borderBottom: "1px solid var(--color-light-sandalwood)",
                overflowX: "auto",
                padding: "0 16px",
              }}
            >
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
                    style={{
                      padding: "12px 16px",
                      background: "none",
                      border: "none",
                      borderBottom: isActive ? "3px solid var(--color-kumkum)" : "3px solid transparent",
                      color: isActive ? "var(--color-kumkum)" : "var(--color-black-stone)",
                      fontWeight: isActive ? 700 : 500,
                      fontSize: 13,
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      gap: 6,
                      whiteSpace: "nowrap",
                    }}
                  >
                    <Icon size={15} color={isActive ? "var(--color-kumkum)" : "var(--color-soft-stone)"} />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Modal Form Body */}
            <form onSubmit={handleSave} noValidate style={{ flex: 1, overflowY: "auto", padding: 24 }}>
              {formError && (
                <InlineFeedbackBanner
                  variant="error"
                  message={formError}
                  onDismiss={() => setFormError(null)}
                  className="mb-4"
                />
              )}
              {/* TAB 1: GENERAL INFO */}
              {activeTab === "general" && (
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                  <div>
                    <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 6 }}>
                      Temple Name (English) *
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.name?.en || ""}
                      onChange={(e) => setFormData({ ...formData, name: { en: e.target.value, te: formData.name?.te || "" } })}
                      placeholder="e.g. Arasavalli Sun Temple"
                      style={{
                        width: "100%",
                        padding: "8px 12px",
                        borderRadius: 6,
                        border: "1px solid var(--color-light-sandalwood)",
                        background: "var(--color-jasmine-raised)",
                        fontSize: 13,
                      }}
                    />
                  </div>

                  <div>
                    <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 6 }}>
                      Temple Name (Telugu)
                    </label>
                    <input
                      type="text"
                      value={formData.name?.te || ""}
                      onChange={(e) => setFormData({ ...formData, name: { en: formData.name?.en || "", te: e.target.value } })}
                      placeholder="ఉదా: అరసవల్లి సూర్యనారాయణ స్వామి ఆలయం"
                      style={{
                        width: "100%",
                        padding: "8px 12px",
                        borderRadius: 6,
                        border: "1px solid var(--color-light-sandalwood)",
                        background: "var(--color-jasmine-raised)",
                        fontFamily: "var(--font-telugu), serif",
                        fontSize: 13,
                      }}
                    />
                  </div>

                  <div>
                    <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 6 }}>
                      Canonical Slug
                    </label>
                    <input
                      type="text"
                      value={formData.slug || ""}
                      onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
                      placeholder="arasavalli-sun-temple"
                      style={{
                        width: "100%",
                        padding: "8px 12px",
                        borderRadius: 6,
                        border: "1px solid var(--color-light-sandalwood)",
                        background: "var(--color-jasmine-raised)",
                        fontSize: 13,
                      }}
                    />
                  </div>

                  <div>
                    <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 6 }}>
                      District *
                    </label>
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
                      style={{
                        width: "100%",
                        padding: "8px 12px",
                        borderRadius: 6,
                        border: "1px solid var(--color-light-sandalwood)",
                        background: "var(--color-jasmine-raised)",
                        fontSize: 13,
                      }}
                    >
                      {districts.map((d) => (
                        <option key={d.slug} value={d.slug}>
                          {d.name.en} ({d.name.te})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 6 }}>
                      Primary Deity
                    </label>
                    <input
                      type="text"
                      value={formData.primaryDeity || ""}
                      onChange={(e) => setFormData({ ...formData, primaryDeity: e.target.value })}
                      placeholder="e.g. Shiva / Vishnu / Narasimha / Sun"
                      style={{
                        width: "100%",
                        padding: "8px 12px",
                        borderRadius: 6,
                        border: "1px solid var(--color-light-sandalwood)",
                        background: "var(--color-jasmine-raised)",
                        fontSize: 13,
                      }}
                    />
                  </div>

                  <div>
                    <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 6 }}>
                      Tradition / Sampradaya
                    </label>
                    <input
                      type="text"
                      value={formData.tradition || ""}
                      onChange={(e) => setFormData({ ...formData, tradition: e.target.value })}
                      placeholder="e.g. Vaishnava / Shaiva / Smartha"
                      style={{
                        width: "100%",
                        padding: "8px 12px",
                        borderRadius: 6,
                        border: "1px solid var(--color-light-sandalwood)",
                        background: "var(--color-jasmine-raised)",
                        fontSize: 13,
                      }}
                    />
                  </div>

                  <div>
                    <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 6 }}>
                      Setting
                    </label>
                    <select
                      value={formData.setting}
                      onChange={(e) => setFormData({ ...formData, setting: e.target.value as AdminTemple["setting"] })}
                      style={{
                        width: "100%",
                        padding: "8px 12px",
                        borderRadius: 6,
                        border: "1px solid var(--color-light-sandalwood)",
                        background: "var(--color-jasmine-raised)",
                        fontSize: 13,
                      }}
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
                    <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 6 }}>
                      Status
                    </label>
                    <select
                      value={formData.status}
                      onChange={(e) => setFormData({ ...formData, status: e.target.value as AdminTemple["status"] })}
                      style={{
                        width: "100%",
                        padding: "8px 12px",
                        borderRadius: 6,
                        border: "1px solid var(--color-light-sandalwood)",
                        background: "var(--color-jasmine-raised)",
                        fontSize: 13,
                      }}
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
                <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                  <div>
                    <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 6 }}>
                      Sthala Purana Narrative (English)
                    </label>
                    <textarea
                      rows={5}
                      value={formData.sthalaPurana || ""}
                      onChange={(e) => setFormData({ ...formData, sthalaPurana: e.target.value })}
                      placeholder="Sacred origin story, divine manifestion lore, and puranic associations..."
                      style={{
                        width: "100%",
                        padding: "10px 12px",
                        borderRadius: 6,
                        border: "1px solid var(--color-light-sandalwood)",
                        background: "var(--color-jasmine-raised)",
                        fontSize: 13,
                      }}
                    />
                  </div>

                  <div>
                    <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 6 }}>
                      Sthala Purana (Telugu)
                    </label>
                    <textarea
                      rows={4}
                      value={formData.sthalaPuranaTe || ""}
                      onChange={(e) => setFormData({ ...formData, sthalaPuranaTe: e.target.value })}
                      placeholder="స్థల పురాణ గాథ మరియు క్షేత్ర మహత్యం..."
                      style={{
                        width: "100%",
                        padding: "10px 12px",
                        borderRadius: 6,
                        border: "1px solid var(--color-light-sandalwood)",
                        background: "var(--color-jasmine-raised)",
                        fontFamily: "var(--font-telugu), serif",
                        fontSize: 13,
                      }}
                    />
                  </div>

                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                    <div>
                      <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 6 }}>
                        Sacred Tirtha / Pushkarini
                      </label>
                      <input
                        type="text"
                        value={formData.sacredTirtha || ""}
                        onChange={(e) => setFormData({ ...formData, sacredTirtha: e.target.value })}
                        placeholder="e.g. Indra Pushkarini / Sapta Godavari"
                        style={{
                          width: "100%",
                          padding: "8px 12px",
                          borderRadius: 6,
                          border: "1px solid var(--color-light-sandalwood)",
                          background: "var(--color-jasmine-raised)",
                          fontSize: 13,
                        }}
                      />
                    </div>

                    <div>
                      <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 6 }}>
                        Sthala Vriksha (Sacred Tree)
                      </label>
                      <input
                        type="text"
                        value={formData.sthalaVriksha || ""}
                        onChange={(e) => setFormData({ ...formData, sthalaVriksha: e.target.value })}
                        placeholder="e.g. Bilva / Kadamba / Arka"
                        style={{
                          width: "100%",
                          padding: "8px 12px",
                          borderRadius: 6,
                          border: "1px solid var(--color-light-sandalwood)",
                          background: "var(--color-jasmine-raised)",
                          fontSize: 13,
                        }}
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 3: ARCHITECTURE & HISTORY */}
              {activeTab === "architecture" && (
                <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                    <div>
                      <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 6 }}>
                        Dynasty / Royal Patron
                      </label>
                      <input
                        type="text"
                        value={formData.dynasty || ""}
                        onChange={(e) => setFormData({ ...formData, dynasty: e.target.value })}
                        placeholder="e.g. Eastern Chalukya / Vijayanagara / Eastern Ganga"
                        style={{
                          width: "100%",
                          padding: "8px 12px",
                          borderRadius: 6,
                          border: "1px solid var(--color-light-sandalwood)",
                          background: "var(--color-jasmine-raised)",
                          fontSize: 13,
                        }}
                      />
                    </div>

                    <div>
                      <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 6 }}>
                        Architecture Style
                      </label>
                      <input
                        type="text"
                        value={formData.architectureStyle || ""}
                        onChange={(e) => setFormData({ ...formData, architectureStyle: e.target.value })}
                        placeholder="e.g. Kalinga Deula / Dravidian Two-Tiered"
                        style={{
                          width: "100%",
                          padding: "8px 12px",
                          borderRadius: 6,
                          border: "1px solid var(--color-light-sandalwood)",
                          background: "var(--color-jasmine-raised)",
                          fontSize: 13,
                        }}
                      />
                    </div>

                    <div>
                      <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 6 }}>
                        Century Era
                      </label>
                      <input
                        type="text"
                        value={formData.century || ""}
                        onChange={(e) => setFormData({ ...formData, century: e.target.value })}
                        placeholder="e.g. 7th Century CE"
                        style={{
                          width: "100%",
                          padding: "8px 12px",
                          borderRadius: 6,
                          border: "1px solid var(--color-light-sandalwood)",
                          background: "var(--color-jasmine-raised)",
                          fontSize: 13,
                        }}
                      />
                    </div>

                    <div>
                      <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 6 }}>
                        Century CE (Year Number)
                      </label>
                      <input
                        type="number"
                        value={formData.centuryCe || 1000}
                        onChange={(e) => setFormData({ ...formData, centuryCe: parseInt(e.target.value) || 1000 })}
                        placeholder="650"
                        style={{
                          width: "100%",
                          padding: "8px 12px",
                          borderRadius: 6,
                          border: "1px solid var(--color-light-sandalwood)",
                          background: "var(--color-jasmine-raised)",
                          fontSize: 13,
                        }}
                      />
                    </div>
                  </div>

                  {/* Architectural Highlights List */}
                  <div>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                      <label style={{ fontSize: 12, fontWeight: 700 }}>Architectural Highlights</label>
                      <button
                        type="button"
                        onClick={() =>
                          setFormData({
                            ...formData,
                            architecturalHighlights: [...(formData.architecturalHighlights || []), ""],
                          })
                        }
                        style={{
                          padding: "4px 8px",
                          background: "var(--color-pale-sandalwood)",
                          border: "1px solid var(--color-light-sandalwood)",
                          borderRadius: 4,
                          fontSize: 11,
                          fontWeight: 600,
                          cursor: "pointer",
                        }}
                      >
                        + Add Highlight
                      </button>
                    </div>

                    {formData.architecturalHighlights?.map((item, idx) => (
                      <div key={idx} style={{ display: "flex", gap: 8, marginBottom: 8 }}>
                        <input
                          type="text"
                          value={item}
                          onChange={(e) => {
                            const updated = [...(formData.architecturalHighlights || [])];
                            updated[idx] = e.target.value;
                            setFormData({ ...formData, architecturalHighlights: updated });
                          }}
                          placeholder="e.g. Ornate 96-pillared kalyana mandapa"
                          style={{
                            flex: 1,
                            padding: "8px 12px",
                            borderRadius: 6,
                            border: "1px solid var(--color-light-sandalwood)",
                            background: "var(--color-jasmine-raised)",
                            fontSize: 13,
                          }}
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const updated = formData.architecturalHighlights?.filter((_, i) => i !== idx);
                            setFormData({ ...formData, architecturalHighlights: updated });
                          }}
                          style={{
                            padding: "6px 10px",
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
                    ))}
                  </div>
                </div>
              )}

              {/* TAB 4: EPIGRAPHY & INSCRIPTIONS */}
              {activeTab === "epigraphy" && (
                <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <div>
                      <h3 style={{ margin: 0, fontSize: 14, fontWeight: 700 }}>Epigraphical Inscriptions Registry</h3>
                      <small style={{ color: "var(--color-soft-stone)" }}>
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
                      style={{
                        padding: "6px 12px",
                        background: "var(--color-kumkum)",
                        color: "#fff",
                        border: "none",
                        borderRadius: 4,
                        fontSize: 12,
                        fontWeight: 600,
                        cursor: "pointer",
                      }}
                    >
                      + Add Inscription Record
                    </button>
                  </div>

                  {formData.epigraphicalRecords?.length === 0 ? (
                    <div style={{ padding: 24, textAlign: "center", color: "var(--color-soft-stone)", fontSize: 13 }}>
                      No epigraphical records added yet. Click "+ Add Inscription Record" to attach primary citations.
                    </div>
                  ) : (
                    formData.epigraphicalRecords?.map((rec, idx) => (
                      <div
                        key={idx}
                        style={{
                          padding: 16,
                          background: "var(--color-pale-sandalwood)",
                          borderRadius: 8,
                          border: "1px solid var(--color-light-sandalwood)",
                          display: "flex",
                          flexDirection: "column",
                          gap: 10,
                        }}
                      >
                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10 }}>
                          <div>
                            <label style={{ fontSize: 11, fontWeight: 700 }}>Inscription ID</label>
                            <input
                              type="text"
                              value={rec.inscriptionId}
                              onChange={(e) => {
                                const updated = [...(formData.epigraphicalRecords || [])];
                                updated[idx].inscriptionId = e.target.value;
                                setFormData({ ...formData, epigraphicalRecords: updated });
                              }}
                              style={{ width: "100%", padding: "6px 8px", borderRadius: 4, border: "1px solid var(--color-light-sandalwood)", fontSize: 12 }}
                            />
                          </div>

                          <div>
                            <label style={{ fontSize: 11, fontWeight: 700 }}>Ruler / Inscriber</label>
                            <input
                              type="text"
                              value={rec.ruler}
                              onChange={(e) => {
                                const updated = [...(formData.epigraphicalRecords || [])];
                                updated[idx].ruler = e.target.value;
                                setFormData({ ...formData, epigraphicalRecords: updated });
                              }}
                              style={{ width: "100%", padding: "6px 8px", borderRadius: 4, border: "1px solid var(--color-light-sandalwood)", fontSize: 12 }}
                            />
                          </div>

                          <div>
                            <label style={{ fontSize: 11, fontWeight: 700 }}>Year / Period</label>
                            <input
                              type="text"
                              value={rec.year}
                              onChange={(e) => {
                                const updated = [...(formData.epigraphicalRecords || [])];
                                updated[idx].year = e.target.value;
                                setFormData({ ...formData, epigraphicalRecords: updated });
                              }}
                              style={{ width: "100%", padding: "6px 8px", borderRadius: 4, border: "1px solid var(--color-light-sandalwood)", fontSize: 12 }}
                            />
                          </div>
                        </div>

                        <div>
                          <label style={{ fontSize: 11, fontWeight: 700 }}>Epigraph Content Summary</label>
                          <textarea
                            rows={2}
                            value={rec.summary}
                            onChange={(e) => {
                              const updated = [...(formData.epigraphicalRecords || [])];
                              updated[idx].summary = e.target.value;
                              setFormData({ ...formData, epigraphicalRecords: updated });
                            }}
                            style={{ width: "100%", padding: "6px 8px", borderRadius: 4, border: "1px solid var(--color-light-sandalwood)", fontSize: 12 }}
                          />
                        </div>

                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                          <input
                            type="text"
                            placeholder="Source Citation (e.g. Epigraphia Indica Vol XXVI, pp. 62-67)"
                            value={rec.sourceReference || ""}
                            onChange={(e) => {
                              const updated = [...(formData.epigraphicalRecords || [])];
                              updated[idx].sourceReference = e.target.value;
                              setFormData({ ...formData, epigraphicalRecords: updated });
                            }}
                            style={{ flex: 1, maxWidth: 400, padding: "6px 8px", borderRadius: 4, border: "1px solid var(--color-light-sandalwood)", fontSize: 12 }}
                          />

                          <button
                            type="button"
                            onClick={() => {
                              const updated = formData.epigraphicalRecords?.filter((_, i) => i !== idx);
                              setFormData({ ...formData, epigraphicalRecords: updated });
                            }}
                            style={{
                              padding: "4px 8px",
                              background: "none",
                              border: "1px solid var(--color-light-sandalwood)",
                              borderRadius: 4,
                              color: "var(--color-kumkum)",
                              cursor: "pointer",
                              fontSize: 11,
                            }}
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
                <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                    <div>
                      <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 6 }}>
                        Darshan Timings
                      </label>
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
                        style={{ width: "100%", padding: "8px 12px", borderRadius: 6, border: "1px solid var(--color-light-sandalwood)", fontSize: 13 }}
                      />
                    </div>

                    <div>
                      <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 6 }}>
                        Dress Code Policy
                      </label>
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
                        style={{ width: "100%", padding: "8px 12px", borderRadius: 6, border: "1px solid var(--color-light-sandalwood)", fontSize: 13 }}
                      />
                    </div>

                    <div>
                      <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 6 }}>
                        Nearest Railway Station
                      </label>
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
                        style={{ width: "100%", padding: "8px 12px", borderRadius: 6, border: "1px solid var(--color-light-sandalwood)", fontSize: 13 }}
                      />
                    </div>

                    <div>
                      <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 6 }}>
                        Nearest Airport
                      </label>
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
                        style={{ width: "100%", padding: "8px 12px", borderRadius: 6, border: "1px solid var(--color-light-sandalwood)", fontSize: 13 }}
                      />
                    </div>
                  </div>

                  <div style={{ display: "flex", gap: 24, padding: "12px 16px", background: "var(--color-pale-sandalwood)", borderRadius: 6 }}>
                    <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer", fontSize: 13 }}>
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

                    <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer", fontSize: 13 }}>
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

                    <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer", fontSize: 13 }}>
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
                <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                    <div>
                      <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 6 }}>
                        Latitude (Decimal Degrees)
                      </label>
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
                        style={{ width: "100%", padding: "8px 12px", borderRadius: 6, border: "1px solid var(--color-light-sandalwood)", fontSize: 13 }}
                      />
                    </div>

                    <div>
                      <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 6 }}>
                        Longitude (Decimal Degrees)
                      </label>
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
                        style={{ width: "100%", padding: "8px 12px", borderRadius: 6, border: "1px solid var(--color-light-sandalwood)", fontSize: 13 }}
                      />
                    </div>
                  </div>

                  <div>
                    <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 6 }}>
                      Primary Image URL
                    </label>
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
                      style={{ width: "100%", padding: "8px 12px", borderRadius: 6, border: "1px solid var(--color-light-sandalwood)", fontSize: 13 }}
                    />
                    {formData.images?.[0]?.url && (
                      <div style={{ marginTop: 8 }}>
                        <img
                          src={formData.images[0].url}
                          alt="Preview"
                          style={{ maxHeight: 160, borderRadius: 6, border: "1px solid var(--color-light-sandalwood)" }}
                        />
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Modal Footer Controls */}
              <div
                style={{
                  marginTop: 24,
                  paddingTop: 16,
                  borderTop: "1px solid var(--color-light-sandalwood)",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <div style={{ fontSize: 12, color: "var(--color-soft-stone)" }}>
                  * Required fields will be validated before persisting to database
                </div>

                <div style={{ display: "flex", gap: 10 }}>
                  <button
                    type="button"
                    onClick={() => setIsEditorOpen(false)}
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
                      boxShadow: "0 2px 6px rgba(197, 40, 61, 0.2)",
                    }}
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
              maxWidth: 440,
              background: "var(--color-jasmine-raised)",
              borderRadius: 8,
              border: "1px solid var(--color-light-sandalwood)",
              padding: 24,
              boxShadow: "0 20px 40px rgba(0, 0, 0, 0.2)",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 16 }}>
              <div
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: "50%",
                  background: "rgba(197, 40, 61, 0.1)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <AlertTriangle size={22} color="var(--color-kumkum)" />
              </div>
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>Archive this temple?</h3>
            </div>

            <p style={{ fontSize: 13, lineHeight: 1.5, color: "var(--color-black-stone)", marginBottom: 20 }}>
              <strong>&ldquo;{deletingTemple.name.en}&rdquo;</strong> will be archived and taken off the public atlas. Its inscriptions, timings and sthala purana stay on file, and you can restore it by changing its status.
            </p>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
              <button
                onClick={() => setDeletingTemple(null)}
                style={{
                  padding: "8px 14px",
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
                onClick={() => {
                  deleteTemple(deletingTemple.slug);
                  setDeletingTemple(null);
                }}
                style={{
                  padding: "8px 16px",
                  background: "var(--color-kumkum)",
                  color: "#fff",
                  border: "none",
                  borderRadius: 6,
                  fontSize: 13,
                  fontWeight: 600,
                  cursor: "pointer",
                }}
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
