"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAdmin } from "@/lib/admin/admin-context";
import { AdminTemple } from "@/lib/admin/admin-data";
import { DEFAULT_TELUGU_TEMPLE_FIELDS } from "@/lib/admin/temple-form-defaults";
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
    deityTe: DEFAULT_TELUGU_TEMPLE_FIELDS.deityTe,
    complexType: "Standalone Temple Complex",
    tradition: "Shaiva",
    traditionTe: DEFAULT_TELUGU_TEMPLE_FIELDS.traditionTe,
    dynasty: "Eastern Chalukya",
    architectureStyle: "Dravidian Style",
    century: "10th Century CE",
    centuryCe: 950,
    districtSlug: districts[0]?.slug || "srikakulam",
    districtName: districts[0]?.name.en || "Srikakulam",
    districtNameTe: districts[0]?.name.te || DEFAULT_TELUGU_TEMPLE_FIELDS.districtNameTe,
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
        nameTe: DEFAULT_TELUGU_TEMPLE_FIELDS.festivalNameTe,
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

  const inputCls = "w-full px-3 py-2 rounded-sm border border-border bg-surface text-text-primary text-[13px]";
  const teluguInputCls = `${inputCls} font-sacred`;
  const labelCls = "block text-xs font-bold mb-1.5 text-text-primary";

  return (
    <div className="max-w-[1100px]">
      {/* Top Header Row */}
      <div className="flex justify-between items-center mb-5 flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <Link
            href="/admin/temples"
            className="flex items-center gap-1.5 px-3 py-1.5 bg-surface border border-border rounded-sm text-[13px] text-text-primary no-underline hover:bg-surface-alt"
          >
            <ArrowLeft size={16} />
            <span>Back to Temples</span>
          </Link>
          <h1 className="m-0 text-2xl font-bold text-text-primary">
            New Temple Record
          </h1>
        </div>

        <div className="flex items-center gap-3">
          <select
            value={formData.status}
            onChange={(e) => setFormData({ ...formData, status: e.target.value as any })}
            className="px-3 py-2 rounded-sm border border-border bg-surface text-text-primary text-[13px] font-semibold"
          >
            <option value="published">Published</option>
            <option value="review">In Review</option>
            <option value="draft">Draft</option>
            <option value="needs_sources">Needs Sources</option>
          </select>

          <button
            onClick={handleSubmit}
            className="flex items-center gap-1.5 px-4.5 py-2 bg-accent hover:bg-accent-strong text-surface border-0 rounded-sm text-[13px] font-semibold cursor-pointer shadow-xs"
          >
            <Save size={16} />
            <span>Create Temple</span>
          </button>
        </div>
      </div>

      {/* Tabs Row */}
      <div className="flex border-b border-border mb-6 bg-surface rounded-t-md overflow-x-auto">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center gap-2 px-4.5 py-3 border-0 border-b-[3px] text-[13px] cursor-pointer whitespace-nowrap ${
                isActive
                  ? "bg-surface-alt border-b-accent text-accent font-bold"
                  : "bg-transparent border-b-transparent text-text-primary font-medium hover:bg-surface-alt/50"
              }`}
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
        className="bg-surface border border-border rounded-b-md p-6 flex flex-col gap-5"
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
          <div className="flex flex-col gap-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className={labelCls}>Temple Name (English) *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Srikalahasteeswara Temple"
                  value={formData.name?.en || ""}
                  onChange={(e) => setFormData({ ...formData, name: { ...formData.name!, en: e.target.value } })}
                  className={inputCls}
                />
              </div>

              <div>
                <label className={labelCls}>Temple Name (Telugu)</label>
                <input
                  type="text"
                  lang="te"
                  placeholder="ఉదా: శ్రీకాళహస్తీశ్వర స్వామి దేవస్థానం"
                  value={formData.name?.te || ""}
                  onChange={(e) => setFormData({ ...formData, name: { ...formData.name!, te: e.target.value } })}
                  className={teluguInputCls}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className={labelCls}>Locality / Town (English)</label>
                <input
                  type="text"
                  placeholder="e.g. Srikalahasti"
                  value={formData.locality?.en || ""}
                  onChange={(e) => setFormData({ ...formData, locality: { ...formData.locality!, en: e.target.value } })}
                  className={inputCls}
                />
              </div>

              <div>
                <label className={labelCls}>Locality / Town (Telugu)</label>
                <input
                  type="text"
                  lang="te"
                  placeholder="ఉదా: శ్రీకాళహస్తి"
                  value={formData.locality?.te || ""}
                  onChange={(e) => setFormData({ ...formData, locality: { ...formData.locality!, te: e.target.value } })}
                  className={teluguInputCls}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className={labelCls}>District *</label>
                <select
                  value={formData.districtSlug}
                  onChange={(e) => handleDistrictChange(e.target.value)}
                  className={inputCls}
                >
                  {districts.map((d) => (
                    <option key={d.slug} value={d.slug}>
                      {d.name.en} ({d.name.te})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className={labelCls}>Primary Deity</label>
                <input
                  type="text"
                  value={formData.primaryDeity || ""}
                  onChange={(e) => setFormData({ ...formData, primaryDeity: e.target.value })}
                  className={inputCls}
                />
              </div>

              <div>
                <label className={labelCls}>Tradition</label>
                <input
                  type="text"
                  value={formData.tradition || ""}
                  onChange={(e) => setFormData({ ...formData, tradition: e.target.value })}
                  className={inputCls}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className={labelCls}>Dynasty</label>
                <input
                  type="text"
                  placeholder="e.g. Eastern Chalukya / Vijayanagara / Chola"
                  value={formData.dynasty || ""}
                  onChange={(e) => setFormData({ ...formData, dynasty: e.target.value })}
                  className={inputCls}
                />
              </div>

              <div>
                <label className={labelCls}>Architecture Style</label>
                <input
                  type="text"
                  placeholder="e.g. Dravidian / Kalinga Confluence"
                  value={formData.architectureStyle || ""}
                  onChange={(e) => setFormData({ ...formData, architectureStyle: e.target.value })}
                  className={inputCls}
                />
              </div>

              <div>
                <label className={labelCls}>Century / Era (CE)</label>
                <input
                  type="text"
                  placeholder="e.g. 11th Century CE"
                  value={formData.century || ""}
                  onChange={(e) => setFormData({ ...formData, century: e.target.value })}
                  className={inputCls}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className={labelCls}>Geographic Setting</label>
                <select
                  value={formData.setting}
                  onChange={(e) => setFormData({ ...formData, setting: e.target.value as any })}
                  className={inputCls}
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
                <label className={labelCls}>Latitude</label>
                <input
                  type="number"
                  step="any"
                  value={formData.coordinates?.lat || 16.5}
                  onChange={(e) => setFormData({ ...formData, coordinates: { lat: parseFloat(e.target.value) || 0, lng: formData.coordinates?.lng || 0 } })}
                  className={inputCls}
                />
              </div>

              <div>
                <label className={labelCls}>Longitude</label>
                <input
                  type="number"
                  step="any"
                  value={formData.coordinates?.lng || 80.5}
                  onChange={(e) => setFormData({ ...formData, coordinates: { lat: formData.coordinates?.lat || 0, lng: parseFloat(e.target.value) || 0 } })}
                  className={inputCls}
                />
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: Sthala Purana */}
        {activeTab === "purana" && (
          <div className="flex flex-col gap-4">
            <div>
              <label className={labelCls}>Sthala Purana Narrative (English)</label>
              <textarea
                rows={4}
                placeholder="Sacred narrative of deity manifestation, mythological origins, and historical revelations..."
                value={formData.sthalaPurana || ""}
                onChange={(e) => setFormData({ ...formData, sthalaPurana: e.target.value })}
                className={`${inputCls} py-2.5`}
              />
            </div>

            <div>
              <label className={labelCls}>Sthala Purana Narrative (Telugu)</label>
              <textarea
                rows={3}
                lang="te"
                placeholder="స్థల పురాణం మరియు ఆలయ ప్రాశస్త్యం..."
                value={formData.sthalaPuranaTe || ""}
                onChange={(e) => setFormData({ ...formData, sthalaPuranaTe: e.target.value })}
                className={`${teluguInputCls} py-2.5`}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className={labelCls}>Sthala Vriksha (Sacred Tree)</label>
                <input
                  type="text"
                  placeholder="e.g. Bilva / Parijata / Vata Vriksha"
                  value={formData.sthalaVriksha || ""}
                  onChange={(e) => setFormData({ ...formData, sthalaVriksha: e.target.value })}
                  className={inputCls}
                />
              </div>

              <div>
                <label className={labelCls}>Sacred Tirtha / Pushkarini Tank</label>
                <input
                  type="text"
                  placeholder="e.g. Swarnamukhi / Gangadhara Theertham"
                  value={formData.sacredTirtha || ""}
                  onChange={(e) => setFormData({ ...formData, sacredTirtha: e.target.value })}
                  className={inputCls}
                />
              </div>
            </div>

            <div>
              <label className={labelCls}>Overview Summary (English)</label>
              <textarea
                rows={3}
                value={formData.overview || ""}
                onChange={(e) => setFormData({ ...formData, overview: e.target.value })}
                className={inputCls}
              />
            </div>
          </div>
        )}

        {/* Tab 3: Architecture */}
        {activeTab === "architecture" && (
          <div className="flex flex-col gap-4">
            <div>
              <label className={labelCls}>Architectural Highlights & Distinct Features</label>

              <div className="flex gap-2 mb-3">
                <input
                  type="text"
                  placeholder="e.g. Monolithic stone chariot with detailed wheels"
                  value={highlightInput}
                  onChange={(e) => setHighlightInput(e.target.value)}
                  className={`flex-1 ${inputCls}`}
                />
                <button
                  type="button"
                  onClick={handleAddHighlight}
                  className="px-4 py-2 bg-accent hover:bg-accent-strong text-surface border-0 rounded-sm text-xs font-semibold cursor-pointer"
                >
                  Add Feature
                </button>
              </div>

              <div className="flex flex-col gap-2">
                {formData.architecturalHighlights?.map((hl, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between px-3 py-2 bg-surface-alt rounded-sm border border-border text-[13px] text-text-primary"
                  >
                    <span>• {hl}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveHighlight(idx)}
                      className="bg-transparent border-0 text-accent cursor-pointer"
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
          <div className="flex flex-col gap-4">
            <div className="flex justify-between items-center">
              <div>
                <strong className="text-sm text-text-primary">Lithic Inscriptions & Epigraphical Records</strong>
                <div className="text-xs text-text-muted">
                  Document primary stone and copper-plate inscriptions associated with this kshetra
                </div>
              </div>
              <button
                type="button"
                onClick={handleAddInscription}
                className="flex items-center gap-1 px-3 py-1.5 bg-accent hover:bg-accent-strong text-surface border-0 rounded-sm text-xs font-semibold cursor-pointer"
              >
                <Plus size={14} />
                <span>Add Inscription</span>
              </button>
            </div>

            {formData.epigraphicalRecords?.length === 0 ? (
              <div className="p-6 text-center bg-surface-alt rounded-sm text-text-muted text-[13px]">
                No inscriptions recorded yet. Click "+ Add Inscription" to register an epigraph.
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                {formData.epigraphicalRecords?.map((ins, idx) => (
                  <div
                    key={idx}
                    className="p-3.5 bg-surface-alt rounded-sm border border-border flex flex-col gap-2"
                  >
                    <div className="flex justify-between items-center">
                      <strong className="text-[13px] text-text-primary">
                        {ins.inscriptionId} — {ins.ruler} ({ins.year})
                      </strong>
                      <button
                        type="button"
                        onClick={() => handleRemoveInscription(idx)}
                        className="bg-transparent border-0 text-accent cursor-pointer"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                    <div className="text-xs text-text-primary">
                      {ins.summary}
                    </div>
                    <small className="text-accent-brass">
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
          <div className="flex flex-col gap-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className={labelCls}>Visiting Hours / Timings</label>
                <input
                  type="text"
                  value={formData.logistics?.timings || ""}
                  onChange={(e) => setFormData({ ...formData, logistics: { ...formData.logistics!, timings: e.target.value } })}
                  className={inputCls}
                />
              </div>

              <div>
                <label className={labelCls}>Dress Code Guidance</label>
                <input
                  type="text"
                  value={formData.logistics?.dressCode || ""}
                  onChange={(e) => setFormData({ ...formData, logistics: { ...formData.logistics!, dressCode: e.target.value } })}
                  className={inputCls}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className={labelCls}>Nearest Railway Hub</label>
                <input
                  type="text"
                  placeholder="e.g. Tirupati Main (TPTY) - 2 km"
                  value={formData.logistics?.nearestRail || ""}
                  onChange={(e) => setFormData({ ...formData, logistics: { ...formData.logistics!, nearestRail: e.target.value } })}
                  className={inputCls}
                />
              </div>

              <div>
                <label className={labelCls}>Nearest Airport Hub</label>
                <input
                  type="text"
                  placeholder="e.g. Tirupati Airport (TIR) - 14 km"
                  value={formData.logistics?.nearestAirport || ""}
                  onChange={(e) => setFormData({ ...formData, logistics: { ...formData.logistics!, nearestAirport: e.target.value } })}
                  className={inputCls}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <label className="flex items-center gap-2 text-[13px] text-text-primary cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.logistics?.accommodationAvailable}
                  onChange={(e) => setFormData({ ...formData, logistics: { ...formData.logistics!, accommodationAvailable: e.target.checked } })}
                />
                <span>Accommodation Available</span>
              </label>

              <label className="flex items-center gap-2 text-[13px] text-text-primary cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.logistics?.annadanamAvailable}
                  onChange={(e) => setFormData({ ...formData, logistics: { ...formData.logistics!, annadanamAvailable: e.target.checked } })}
                />
                <span>Nitya Annadanam Served</span>
              </label>

              <label className="flex items-center gap-2 text-[13px] text-text-primary cursor-pointer">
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
          <div className="flex flex-col gap-4">
            <div>
              <label className={labelCls}>Primary Photograph URL</label>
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
                className={inputCls}
              />
            </div>

            <div>
              <label className={labelCls}>Sources & Historical References</label>
              <div className="flex gap-2 mb-2.5">
                <input
                  type="text"
                  placeholder="e.g. South Indian Inscriptions Vol VI"
                  value={sourceInput}
                  onChange={(e) => setSourceInput(e.target.value)}
                  className={`flex-1 ${inputCls}`}
                />
                <button
                  type="button"
                  onClick={handleAddSource}
                  className="px-4 py-2 bg-accent hover:bg-accent-strong text-surface border-0 rounded-sm text-xs font-semibold cursor-pointer"
                >
                  Add Source
                </button>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {formData.sources?.map((s, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-surface-alt text-xs text-text-primary border border-border"
                  >
                    <span>{s}</span>
                    <button type="button" onClick={() => handleRemoveSource(idx)} className="bg-transparent border-0 cursor-pointer p-0 text-accent">
                      <Trash2 size={12} />
                    </button>
                  </span>
                ))}
              </div>
            </div>

            <div>
              <label className={labelCls}>Descriptive Tags</label>
              <div className="flex gap-2 mb-2.5">
                <input
                  type="text"
                  placeholder="e.g. Jyotirlinga, Pancharama, Chola"
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  className={`flex-1 ${inputCls}`}
                />
                <button
                  type="button"
                  onClick={handleAddTag}
                  className="px-4 py-2 bg-accent hover:bg-accent-strong text-surface border-0 rounded-sm text-xs font-semibold cursor-pointer"
                >
                  Add Tag
                </button>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {formData.tags?.map((t, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-sm bg-surface-alt text-[11px] text-text-primary border border-border"
                  >
                    <span>#{t}</span>
                    <button type="button" onClick={() => handleRemoveTag(idx)} className="bg-transparent border-0 cursor-pointer p-0 text-accent">
                      <Trash2 size={11} />
                    </button>
                  </span>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Form Action Footer */}
        <div className="flex justify-end gap-3 mt-3 pt-4 border-t border-border">
          <Link
            href="/admin/temples"
            className="px-4 py-2 bg-surface-alt border border-border rounded-sm text-[13px] text-text-primary no-underline hover:bg-surface"
          >
            Cancel
          </Link>

          <button
            type="submit"
            className="flex items-center gap-1.5 px-6 py-2 bg-accent hover:bg-accent-strong text-surface border-0 rounded-sm text-[13px] font-semibold cursor-pointer"
          >
            <Save size={16} />
            <span>Create Temple Record</span>
          </button>
        </div>
      </form>
    </div>
  );
}
