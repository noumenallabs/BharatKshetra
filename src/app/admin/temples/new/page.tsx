"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAdmin } from "@/lib/admin/admin-context";
import { AdminTemple } from "@/lib/admin/admin-data";
import { InlineFeedbackBanner } from "@/components/feedback/InlineFeedbackBanner";
import {
  Landmark,
  ArrowLeft,
  Save,
  Plus,
  Trash2,
  BookOpen,
  Calendar,
  Compass,
  Image as ImageIcon,
  Layers,
  Sparkles,
  MapPin,
  Clock,
  Shield,
} from "lucide-react";

export default function NewTemplePage() {
  const router = useRouter();
  const { districts, addTemple } = useAdmin();

  const [activeTab, setActiveTab] = useState<"general" | "purana" | "architecture" | "epigraphy" | "logistics" | "media">("general");
  const [formError, setFormError] = useState<string | null>(null);

  const [formData, setFormData] = useState<Partial<AdminTemple>>({
    name: { en: "", te: "" },
    locality: { en: "", te: "" },
    slug: "",
    primaryDeity: "Shiva",
    deityTe: "శివ",
    complexType: "Standalone Temple Complex",
    tradition: "Shaiva",
    traditionTe: "శైవ",
    dynasty: "Eastern Chalukya",
    architectureStyle: "Dravidian Style",
    century: "10th Century CE",
    centuryCe: 950,
    districtSlug: districts[0]?.slug || "srikakulam",
    districtName: districts[0]?.name.en || "Srikakulam",
    districtNameTe: districts[0]?.name.te || "శ్రీకాకుళం",
    stateSlug: "andhra-pradesh",
    setting: "Town",
    settingIcon: "building-2",
    coordinates: { lat: 16.5, lng: 80.5 },
    sthalaPurana: "",
    sthalaPuranaTe: "",
    sthalaVriksha: "",
    sacredTirtha: "",
    overview: "",
    overviewTe: "",
    architecturalHighlights: ["Pillared Mukhamandapa", "Carved granite vimana superstructure"],
    epigraphicalRecords: [],
    festivals: [
      {
        name: "Annual Brahmotsavam",
        nameTe: "వార్షిక బ్రహ్మోత్సవాలు",
        tithiOrMonth: "Magha Masam",
        description: "Celestial wedding celebrations and grand rathotsavam procession.",
      },
    ],
    logistics: {
      dressCode: "Traditional Indian attire required (Dhoti/Kurta for men, Saree/Chudidar for women).",
      timings: "06:00 AM – 12:30 PM & 04:00 PM – 08:30 PM",
      morning: "06:00 AM – 12:30 PM",
      evening: "04:00 PM – 08:30 PM",
      nearestRail: "",
      nearestAirport: "",
      accommodationAvailable: true,
      annadanamAvailable: true,
      stepFreeApproach: true,
      photographyPolicy: "Prohibited inside the inner sanctum sanctorum.",
    },
    sources: ["Archaeological Survey of India Inscription Archives"],
    status: "published",
    prominence: "standard",
    images: [
      {
        url: "/images/temple-placeholder.svg",
        caption: "Main Temple Gateway View",
        credit: "Archaeological Survey Archives",
        isPrimary: true,
      },
    ],
    tags: ["Heritage Temple", "Andhra Pradesh", "Sculpture"],
  });

  const [highlightInput, setHighlightInput] = useState("");
  const [sourceInput, setSourceInput] = useState("");
  const [tagInput, setTagInput] = useState("");

  const handleDistrictChange = (districtSlug: string) => {
    const selected = districts.find((d) => d.slug === districtSlug);
    setFormData({
      ...formData,
      districtSlug,
      districtName: selected ? selected.name.en : districtSlug,
      districtNameTe: selected ? selected.name.te : undefined,
    });
  };

  const handleAddHighlight = () => {
    if (!highlightInput.trim()) return;
    setFormData({
      ...formData,
      architecturalHighlights: [...(formData.architecturalHighlights || []), highlightInput.trim()],
    });
    setHighlightInput("");
  };

  const handleRemoveHighlight = (idx: number) => {
    setFormData({
      ...formData,
      architecturalHighlights: formData.architecturalHighlights?.filter((_, i) => i !== idx),
    });
  };

  const handleAddSource = () => {
    if (!sourceInput.trim()) return;
    setFormData({
      ...formData,
      sources: [...(formData.sources || []), sourceInput.trim()],
    });
    setSourceInput("");
  };

  const handleRemoveSource = (idx: number) => {
    setFormData({
      ...formData,
      sources: formData.sources?.filter((_, i) => i !== idx),
    });
  };

  const handleAddTag = () => {
    if (!tagInput.trim()) return;
    setFormData({
      ...formData,
      tags: [...(formData.tags || []), tagInput.trim()],
    });
    setTagInput("");
  };

  const handleRemoveTag = (idx: number) => {
    setFormData({
      ...formData,
      tags: formData.tags?.filter((_, i) => i !== idx),
    });
  };

  const handleAddInscription = () => {
    const newRecord = {
      inscriptionId: `INS-${Date.now().toString().slice(-4)}`,
      ruler: "Regional Sovereign",
      year: "1150 CE",
      centuryCe: 1150,
      language: "Telugu & Sanskrit",
      summary: "Endowment of perpetual lamps and village land grant for temple rituals.",
      sourceReference: "Epigraphia Indica",
    };
    setFormData({
      ...formData,
      epigraphicalRecords: [...(formData.epigraphicalRecords || []), newRecord],
    });
  };

  const handleRemoveInscription = (idx: number) => {
    setFormData({
      ...formData,
      epigraphicalRecords: formData.epigraphicalRecords?.filter((_, i) => i !== idx),
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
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

    const payload: AdminTemple = {
      id: generatedSlug,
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
      centuryCe: Number(formData.centuryCe) || 950,
      districtSlug: formData.districtSlug || "srikakulam",
      districtName: formData.districtName || "Srikakulam",
      districtNameTe: formData.districtNameTe,
      stateSlug: "andhra-pradesh",
      setting: (formData.setting as any) || "Town",
      settingIcon: (formData.settingIcon as any) || "building-2",
      coordinates: formData.coordinates || { lat: 16.5, lng: 80.5 },
      sthalaPurana: formData.sthalaPurana || "Ancient sthala purana narrative recorded in local puranic lore.",
      sthalaPuranaTe: formData.sthalaPuranaTe,
      sthalaVriksha: formData.sthalaVriksha,
      sacredTirtha: formData.sacredTirtha,
      overview: formData.overview || "Historic temple complex preserving rich sacred rituals and sculptural art.",
      overviewTe: formData.overviewTe,
      architecturalHighlights: formData.architecturalHighlights || ["Carved stone vimana"],
      epigraphicalRecords: formData.epigraphicalRecords || [],
      festivals: formData.festivals || [],
      logistics: formData.logistics || {
        dressCode: "Traditional attire required.",
        timings: "06:00 AM – 12:30 PM & 04:00 PM – 08:30 PM",
        nearestRail: "Nearby Rail Hub",
        nearestAirport: "Nearby Airport Hub",
        accommodationAvailable: true,
      },
      sources: formData.sources || [],
      status: (formData.status as any) || "published",
      prominence: (formData.prominence as any) || "standard",
      images: formData.images || [],
      tags: formData.tags || [],
      rating: 4.8,
      isFeatured: formData.isFeatured || false,
      updatedAt: new Date().toISOString(),
    };

    addTemple(payload);
    router.push("/admin/temples");
  };

  const tabs = [
    { id: "general", label: "General & Identity", icon: Landmark },
    { id: "purana", label: "Sthala Purana & Lore", icon: BookOpen },
    { id: "architecture", label: "Architecture", icon: Layers },
    { id: "epigraphy", label: "Epigraphy & Inscriptions", icon: Compass },
    { id: "logistics", label: "Logistics & Visit", icon: Clock },
    { id: "media", label: "Media & Citations", icon: ImageIcon },
  ];

  return (
    <div style={{ maxWidth: 1100 }}>
      {/* Top Header Row */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <Link
            href="/admin/temples"
            style={{
              display: "flex",
              alignItems: "center",
              gap: 6,
              padding: "6px 12px",
              background: "var(--color-jasmine-raised)",
              border: "1px solid var(--color-light-sandalwood)",
              borderRadius: 6,
              fontSize: 13,
              color: "var(--color-black-stone)",
              textDecoration: "none",
            }}
          >
            <ArrowLeft size={16} />
            <span>Back to Temples</span>
          </Link>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, color: "var(--color-black-stone)" }}>
            New Temple Record
          </h1>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <select
            value={formData.status}
            onChange={(e) => setFormData({ ...formData, status: e.target.value as any })}
            style={{
              padding: "8px 12px",
              borderRadius: 6,
              border: "1px solid var(--color-light-sandalwood)",
              background: "var(--color-jasmine-raised)",
              fontSize: 13,
              fontWeight: 600,
            }}
          >
            <option value="published">Published</option>
            <option value="review">In Review</option>
            <option value="draft">Draft</option>
            <option value="needs_sources">Needs Sources</option>
          </select>

          <button
            onClick={handleSubmit}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 6,
              padding: "8px 18px",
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
            <Save size={16} />
            <span>Create Temple</span>
          </button>
        </div>
      </div>

      {/* Tabs Row */}
      <div
        style={{
          display: "flex",
          borderBottom: "1px solid var(--color-light-sandalwood)",
          marginBottom: 24,
          background: "var(--color-jasmine-raised)",
          borderRadius: "8px 8px 0 0",
          overflowX: "auto",
        }}
      >
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as any)}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                padding: "12px 18px",
                border: "none",
                background: isActive ? "var(--color-pale-sandalwood)" : "transparent",
                borderBottom: isActive ? "3px solid var(--color-kumkum)" : "3px solid transparent",
                color: isActive ? "var(--color-kumkum)" : "var(--color-black-stone)",
                fontWeight: isActive ? 700 : 500,
                fontSize: 13,
                cursor: "pointer",
                whiteSpace: "nowrap",
              }}
            >
              <Icon size={16} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab Content Container */}
      <form
        onSubmit={handleSubmit}
        noValidate
        style={{
          background: "var(--color-jasmine-raised)",
          border: "1px solid var(--color-light-sandalwood)",
          borderRadius: "0 0 8px 8px",
          padding: 24,
          display: "flex",
          flexDirection: "column",
          gap: 20,
        }}
      >
        {formError && (
          <InlineFeedbackBanner
            variant="error"
            message={formError}
            onDismiss={() => setFormError(null)}
          />
        )}
        {/* Tab 1: General */}
        {activeTab === "general" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 6 }}>
                  Temple Name (English) *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Srikalahasteeswara Temple"
                  value={formData.name?.en || ""}
                  onChange={(e) => setFormData({ ...formData, name: { ...formData.name!, en: e.target.value } })}
                  style={{ width: "100%", padding: "8px 12px", borderRadius: 6, border: "1px solid var(--color-light-sandalwood)", fontSize: 13 }}
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 6 }}>
                  Temple Name (Telugu)
                </label>
                <input
                  type="text"
                  placeholder="ఉదా: శ్రీకాళహస్తీశ్వర స్వామి దేవస్థానం"
                  value={formData.name?.te || ""}
                  onChange={(e) => setFormData({ ...formData, name: { ...formData.name!, te: e.target.value } })}
                  style={{ width: "100%", padding: "8px 12px", borderRadius: 6, border: "1px solid var(--color-light-sandalwood)", fontFamily: "var(--font-telugu), serif", fontSize: 13 }}
                />
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 6 }}>
                  Locality / Town (English)
                </label>
                <input
                  type="text"
                  placeholder="e.g. Srikalahasti"
                  value={formData.locality?.en || ""}
                  onChange={(e) => setFormData({ ...formData, locality: { ...formData.locality!, en: e.target.value } })}
                  style={{ width: "100%", padding: "8px 12px", borderRadius: 6, border: "1px solid var(--color-light-sandalwood)", fontSize: 13 }}
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 6 }}>
                  Locality / Town (Telugu)
                </label>
                <input
                  type="text"
                  placeholder="ఉదా: శ్రీకాళహస్తి"
                  value={formData.locality?.te || ""}
                  onChange={(e) => setFormData({ ...formData, locality: { ...formData.locality!, te: e.target.value } })}
                  style={{ width: "100%", padding: "8px 12px", borderRadius: 6, border: "1px solid var(--color-light-sandalwood)", fontFamily: "var(--font-telugu), serif", fontSize: 13 }}
                />
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 16 }}>
              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 6 }}>
                  District *
                </label>
                <select
                  value={formData.districtSlug}
                  onChange={(e) => handleDistrictChange(e.target.value)}
                  style={{ width: "100%", padding: "8px 12px", borderRadius: 6, border: "1px solid var(--color-light-sandalwood)", fontSize: 13 }}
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
                  style={{ width: "100%", padding: "8px 12px", borderRadius: 6, border: "1px solid var(--color-light-sandalwood)", fontSize: 13 }}
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 6 }}>
                  Tradition
                </label>
                <input
                  type="text"
                  value={formData.tradition || ""}
                  onChange={(e) => setFormData({ ...formData, tradition: e.target.value })}
                  style={{ width: "100%", padding: "8px 12px", borderRadius: 6, border: "1px solid var(--color-light-sandalwood)", fontSize: 13 }}
                />
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 16 }}>
              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 6 }}>
                  Dynasty
                </label>
                <input
                  type="text"
                  placeholder="e.g. Eastern Chalukya / Vijayanagara / Chola"
                  value={formData.dynasty || ""}
                  onChange={(e) => setFormData({ ...formData, dynasty: e.target.value })}
                  style={{ width: "100%", padding: "8px 12px", borderRadius: 6, border: "1px solid var(--color-light-sandalwood)", fontSize: 13 }}
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 6 }}>
                  Architecture Style
                </label>
                <input
                  type="text"
                  placeholder="e.g. Dravidian / Kalinga Confluence"
                  value={formData.architectureStyle || ""}
                  onChange={(e) => setFormData({ ...formData, architectureStyle: e.target.value })}
                  style={{ width: "100%", padding: "8px 12px", borderRadius: 6, border: "1px solid var(--color-light-sandalwood)", fontSize: 13 }}
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 6 }}>
                  Century / Era (CE)
                </label>
                <input
                  type="text"
                  placeholder="e.g. 11th Century CE"
                  value={formData.century || ""}
                  onChange={(e) => setFormData({ ...formData, century: e.target.value })}
                  style={{ width: "100%", padding: "8px 12px", borderRadius: 6, border: "1px solid var(--color-light-sandalwood)", fontSize: 13 }}
                />
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 16 }}>
              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 6 }}>
                  Geographic Setting
                </label>
                <select
                  value={formData.setting}
                  onChange={(e) => setFormData({ ...formData, setting: e.target.value as any })}
                  style={{ width: "100%", padding: "8px 12px", borderRadius: 6, border: "1px solid var(--color-light-sandalwood)", fontSize: 13 }}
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
                  Latitude
                </label>
                <input
                  type="number"
                  step="any"
                  value={formData.coordinates?.lat || 16.5}
                  onChange={(e) => setFormData({ ...formData, coordinates: { lat: parseFloat(e.target.value) || 0, lng: formData.coordinates?.lng || 0 } })}
                  style={{ width: "100%", padding: "8px 12px", borderRadius: 6, border: "1px solid var(--color-light-sandalwood)", fontSize: 13 }}
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 6 }}>
                  Longitude
                </label>
                <input
                  type="number"
                  step="any"
                  value={formData.coordinates?.lng || 80.5}
                  onChange={(e) => setFormData({ ...formData, coordinates: { lat: formData.coordinates?.lat || 0, lng: parseFloat(e.target.value) || 0 } })}
                  style={{ width: "100%", padding: "8px 12px", borderRadius: 6, border: "1px solid var(--color-light-sandalwood)", fontSize: 13 }}
                />
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: Sthala Purana */}
        {activeTab === "purana" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div>
              <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 6 }}>
                Sthala Purana Narrative (English)
              </label>
              <textarea
                rows={4}
                placeholder="Sacred narrative of deity manifestation, mythological origins, and historical revelations..."
                value={formData.sthalaPurana || ""}
                onChange={(e) => setFormData({ ...formData, sthalaPurana: e.target.value })}
                style={{ width: "100%", padding: "10px 12px", borderRadius: 6, border: "1px solid var(--color-light-sandalwood)", fontSize: 13 }}
              />
            </div>

            <div>
              <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 6 }}>
                Sthala Purana Narrative (Telugu)
              </label>
              <textarea
                rows={3}
                placeholder="స్థల పురాణం మరియు ఆలయ ప్రాశస్త్యం..."
                value={formData.sthalaPuranaTe || ""}
                onChange={(e) => setFormData({ ...formData, sthalaPuranaTe: e.target.value })}
                style={{ width: "100%", padding: "10px 12px", borderRadius: 6, border: "1px solid var(--color-light-sandalwood)", fontFamily: "var(--font-telugu), serif", fontSize: 13 }}
              />
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 6 }}>
                  Sthala Vriksha (Sacred Tree)
                </label>
                <input
                  type="text"
                  placeholder="e.g. Bilva / Parijata / Vata Vriksha"
                  value={formData.sthalaVriksha || ""}
                  onChange={(e) => setFormData({ ...formData, sthalaVriksha: e.target.value })}
                  style={{ width: "100%", padding: "8px 12px", borderRadius: 6, border: "1px solid var(--color-light-sandalwood)", fontSize: 13 }}
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 6 }}>
                  Sacred Tirtha / Pushkarini Tank
                </label>
                <input
                  type="text"
                  placeholder="e.g. Swarnamukhi / Gangadhara Theertham"
                  value={formData.sacredTirtha || ""}
                  onChange={(e) => setFormData({ ...formData, sacredTirtha: e.target.value })}
                  style={{ width: "100%", padding: "8px 12px", borderRadius: 6, border: "1px solid var(--color-light-sandalwood)", fontSize: 13 }}
                />
              </div>
            </div>

            <div>
              <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 6 }}>
                Overview Summary (English)
              </label>
              <textarea
                rows={3}
                value={formData.overview || ""}
                onChange={(e) => setFormData({ ...formData, overview: e.target.value })}
                style={{ width: "100%", padding: "8px 12px", borderRadius: 6, border: "1px solid var(--color-light-sandalwood)", fontSize: 13 }}
              />
            </div>
          </div>
        )}

        {/* Tab 3: Architecture */}
        {activeTab === "architecture" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div>
              <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 6 }}>
                Architectural Highlights & Distinct Features
              </label>

              <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
                <input
                  type="text"
                  placeholder="e.g. Monolithic stone chariot with detailed wheels"
                  value={highlightInput}
                  onChange={(e) => setHighlightInput(e.target.value)}
                  style={{ flex: 1, padding: "8px 12px", borderRadius: 6, border: "1px solid var(--color-light-sandalwood)", fontSize: 13 }}
                />
                <button
                  type="button"
                  onClick={handleAddHighlight}
                  style={{ padding: "8px 16px", background: "var(--color-kumkum)", color: "#fff", border: "none", borderRadius: 6, fontSize: 12, fontWeight: 600, cursor: "pointer" }}
                >
                  Add Feature
                </button>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {formData.architecturalHighlights?.map((hl, idx) => (
                  <div
                    key={idx}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      padding: "8px 12px",
                      background: "var(--color-pale-sandalwood)",
                      borderRadius: 6,
                      border: "1px solid var(--color-light-sandalwood)",
                      fontSize: 13,
                    }}
                  >
                    <span>• {hl}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveHighlight(idx)}
                      style={{ background: "none", border: "none", color: "var(--color-kumkum)", cursor: "pointer" }}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Tab 4: Epigraphy */}
        {activeTab === "epigraphy" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div>
                <strong style={{ fontSize: 14 }}>Lithic Inscriptions & Epigraphical Records</strong>
                <div style={{ fontSize: 12, color: "var(--color-soft-stone)" }}>
                  Document primary stone and copper-plate inscriptions associated with this kshetra
                </div>
              </div>
              <button
                type="button"
                onClick={handleAddInscription}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 4,
                  padding: "6px 12px",
                  background: "var(--color-kumkum)",
                  color: "#fff",
                  border: "none",
                  borderRadius: 6,
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                <Plus size={14} />
                <span>Add Inscription</span>
              </button>
            </div>

            {formData.epigraphicalRecords?.length === 0 ? (
              <div style={{ padding: 24, textAlign: "center", background: "var(--color-pale-sandalwood)", borderRadius: 6, color: "var(--color-soft-stone)", fontSize: 13 }}>
                No inscriptions recorded yet. Click "+ Add Inscription" to register an epigraph.
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                {formData.epigraphicalRecords?.map((ins, idx) => (
                  <div
                    key={idx}
                    style={{
                      padding: 14,
                      background: "var(--color-pale-sandalwood)",
                      borderRadius: 6,
                      border: "1px solid var(--color-light-sandalwood)",
                      display: "flex",
                      flexDirection: "column",
                      gap: 8,
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <strong style={{ fontSize: 13, color: "var(--color-black-stone)" }}>
                        {ins.inscriptionId} — {ins.ruler} ({ins.year})
                      </strong>
                      <button
                        type="button"
                        onClick={() => handleRemoveInscription(idx)}
                        style={{ background: "none", border: "none", color: "var(--color-kumkum)", cursor: "pointer" }}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                    <div style={{ fontSize: 12, color: "var(--color-black-stone)" }}>
                      {ins.summary}
                    </div>
                    <small style={{ color: "var(--color-aged-brass)" }}>
                      Source: {ins.sourceReference || "State Archaeology Archives"}
                    </small>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Tab 5: Logistics */}
        {activeTab === "logistics" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 6 }}>
                  Visiting Hours / Timings
                </label>
                <input
                  type="text"
                  value={formData.logistics?.timings || ""}
                  onChange={(e) => setFormData({ ...formData, logistics: { ...formData.logistics!, timings: e.target.value } })}
                  style={{ width: "100%", padding: "8px 12px", borderRadius: 6, border: "1px solid var(--color-light-sandalwood)", fontSize: 13 }}
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 6 }}>
                  Dress Code Guidance
                </label>
                <input
                  type="text"
                  value={formData.logistics?.dressCode || ""}
                  onChange={(e) => setFormData({ ...formData, logistics: { ...formData.logistics!, dressCode: e.target.value } })}
                  style={{ width: "100%", padding: "8px 12px", borderRadius: 6, border: "1px solid var(--color-light-sandalwood)", fontSize: 13 }}
                />
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 6 }}>
                  Nearest Railway Hub
                </label>
                <input
                  type="text"
                  placeholder="e.g. Tirupati Main (TPTY) - 2 km"
                  value={formData.logistics?.nearestRail || ""}
                  onChange={(e) => setFormData({ ...formData, logistics: { ...formData.logistics!, nearestRail: e.target.value } })}
                  style={{ width: "100%", padding: "8px 12px", borderRadius: 6, border: "1px solid var(--color-light-sandalwood)", fontSize: 13 }}
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 6 }}>
                  Nearest Airport Hub
                </label>
                <input
                  type="text"
                  placeholder="e.g. Tirupati Airport (TIR) - 14 km"
                  value={formData.logistics?.nearestAirport || ""}
                  onChange={(e) => setFormData({ ...formData, logistics: { ...formData.logistics!, nearestAirport: e.target.value } })}
                  style={{ width: "100%", padding: "8px 12px", borderRadius: 6, border: "1px solid var(--color-light-sandalwood)", fontSize: 13 }}
                />
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 16 }}>
              <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, cursor: "pointer" }}>
                <input
                  type="checkbox"
                  checked={formData.logistics?.accommodationAvailable}
                  onChange={(e) => setFormData({ ...formData, logistics: { ...formData.logistics!, accommodationAvailable: e.target.checked } })}
                />
                <span>Accommodation Available</span>
              </label>

              <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, cursor: "pointer" }}>
                <input
                  type="checkbox"
                  checked={formData.logistics?.annadanamAvailable}
                  onChange={(e) => setFormData({ ...formData, logistics: { ...formData.logistics!, annadanamAvailable: e.target.checked } })}
                />
                <span>Nitya Annadanam Served</span>
              </label>

              <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, cursor: "pointer" }}>
                <input
                  type="checkbox"
                  checked={formData.logistics?.stepFreeApproach}
                  onChange={(e) => setFormData({ ...formData, logistics: { ...formData.logistics!, stepFreeApproach: e.target.checked } })}
                />
                <span>Step-Free Ramp Access</span>
              </label>
            </div>
          </div>
        )}

        {/* Tab 6: Media */}
        {activeTab === "media" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div>
              <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 6 }}>
                Primary Photograph URL
              </label>
              <input
                type="url"
                value={formData.images?.[0]?.url || ""}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    images: [
                      {
                        url: e.target.value,
                        caption: formData.images?.[0]?.caption || "Main View",
                        credit: formData.images?.[0]?.credit || "Archaeological Survey Archives",
                        isPrimary: true,
                      },
                    ],
                  })
                }
                style={{ width: "100%", padding: "8px 12px", borderRadius: 6, border: "1px solid var(--color-light-sandalwood)", fontSize: 13 }}
              />
            </div>

            <div>
              <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 6 }}>
                Sources & Historical References
              </label>
              <div style={{ display: "flex", gap: 8, marginBottom: 10 }}>
                <input
                  type="text"
                  placeholder="e.g. South Indian Inscriptions Vol VI"
                  value={sourceInput}
                  onChange={(e) => setSourceInput(e.target.value)}
                  style={{ flex: 1, padding: "8px 12px", borderRadius: 6, border: "1px solid var(--color-light-sandalwood)", fontSize: 13 }}
                />
                <button
                  type="button"
                  onClick={handleAddSource}
                  style={{ padding: "8px 16px", background: "var(--color-kumkum)", color: "#fff", border: "none", borderRadius: 6, fontSize: 12, fontWeight: 600, cursor: "pointer" }}
                >
                  Add Source
                </button>
              </div>

              <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                {formData.sources?.map((s, idx) => (
                  <span
                    key={idx}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 6,
                      padding: "4px 10px",
                      borderRadius: 12,
                      background: "var(--color-pale-sandalwood)",
                      fontSize: 12,
                      border: "1px solid var(--color-light-sandalwood)",
                    }}
                  >
                    <span>{s}</span>
                    <button type="button" onClick={() => handleRemoveSource(idx)} style={{ background: "none", border: "none", cursor: "pointer", padding: 0 }}>
                      <Trash2 size={12} color="var(--color-kumkum)" />
                    </button>
                  </span>
                ))}
              </div>
            </div>

            <div>
              <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 6 }}>
                Descriptive Tags
              </label>
              <div style={{ display: "flex", gap: 8, marginBottom: 10 }}>
                <input
                  type="text"
                  placeholder="e.g. Jyotirlinga, Pancharama, Chola"
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  style={{ flex: 1, padding: "8px 12px", borderRadius: 6, border: "1px solid var(--color-light-sandalwood)", fontSize: 13 }}
                />
                <button
                  type="button"
                  onClick={handleAddTag}
                  style={{ padding: "8px 16px", background: "var(--color-kumkum)", color: "#fff", border: "none", borderRadius: 6, fontSize: 12, fontWeight: 600, cursor: "pointer" }}
                >
                  Add Tag
                </button>
              </div>

              <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                {formData.tags?.map((t, idx) => (
                  <span
                    key={idx}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 6,
                      padding: "3px 8px",
                      borderRadius: 4,
                      background: "var(--color-pale-sandalwood)",
                      fontSize: 11,
                      border: "1px solid var(--color-light-sandalwood)",
                    }}
                  >
                    <span>#{t}</span>
                    <button type="button" onClick={() => handleRemoveTag(idx)} style={{ background: "none", border: "none", cursor: "pointer", padding: 0 }}>
                      <Trash2 size={11} color="var(--color-kumkum)" />
                    </button>
                  </span>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Form Action Footer */}
        <div style={{ display: "flex", justifyContent: "flex-end", gap: 12, marginTop: 12, paddingTop: 16, borderTop: "1px solid var(--color-light-sandalwood)" }}>
          <Link
            href="/admin/temples"
            style={{
              padding: "8px 16px",
              background: "var(--color-pale-sandalwood)",
              border: "1px solid var(--color-light-sandalwood)",
              borderRadius: 6,
              fontSize: 13,
              color: "var(--color-black-stone)",
              textDecoration: "none",
            }}
          >
            Cancel
          </Link>

          <button
            type="submit"
            style={{
              display: "flex",
              alignItems: "center",
              gap: 6,
              padding: "8px 24px",
              background: "var(--color-kumkum)",
              color: "#fff",
              border: "none",
              borderRadius: 6,
              fontSize: 13,
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            <Save size={16} />
            <span>Create Temple Record</span>
          </button>
        </div>
      </form>
    </div>
  );
}
