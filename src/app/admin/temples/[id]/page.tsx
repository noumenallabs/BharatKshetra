"use client";

import React, { useState, useEffect, use } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAdmin } from "@/lib/admin/admin-context";
import { AdminTemple } from "@/lib/admin/admin-data";
import {
  Landmark,
  ArrowLeft,
  Save,
  Trash2,
  BookOpen,
  Calendar,
  Compass,
  Image as ImageIcon,
  Layers,
  Sparkles,
  MapPin,
  Clock,
  ExternalLink,
  Plus,
} from "lucide-react";

export default function EditTemplePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const router = useRouter();
  const resolvedParams = use(params);
  const { temples, districts, updateTemple, deleteTemple } = useAdmin();

  const [activeTab, setActiveTab] = useState<"general" | "purana" | "architecture" | "epigraphy" | "logistics" | "media">("general");
  const [formData, setFormData] = useState<AdminTemple | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const [highlightInput, setHighlightInput] = useState("");
  const [sourceInput, setSourceInput] = useState("");
  const [tagInput, setTagInput] = useState("");

  useEffect(() => {
    const idOrSlug = resolvedParams.id;
    const found = temples.find((t) => t.id === idOrSlug || t.slug === idOrSlug);
    if (found) {
      setFormData(JSON.parse(JSON.stringify(found)));
      return;
    }

    // P0-02 surgical fix: DB/repo fallback via public API (Kysely-backed), not ALL_MOCK_TEMPLES.
    // Admin local list is primary; if miss, fetch canonical published record from DB.
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`/api/v1/temples/${encodeURIComponent(idOrSlug)}`, { cache: "no-store" });
        if (!res.ok) return;
        const raw = await res.json();
        // public handler returns temple object directly; handle both envelope shapes
        const td = raw?.data ?? raw;
        if (!td || !td.id || !td.slug) return;
        const capSetting = (s: string) => (s ? s.charAt(0).toUpperCase() + s.slice(1).toLowerCase() : "Hill");
        const mapped: AdminTemple = {
          id: td.id,
          slug: td.slug,
          name: {
            en: td.name?.primary ?? td.name?.en ?? td.slug,
            te: td.name?.local ?? td.name?.te ?? td.name?.primary ?? td.slug,
          },
          locality: {
            en: td.locality?.en ?? td.locality ?? "",
            te: td.locality?.te ?? td.locality?.en ?? "",
          },
          primaryDeity: td.traditions?.[0]?.name ?? td.traditions?.[0]?.slug ?? td.primaryDeity ?? "Unknown",
          deityTe: td.deityTe,
          complexType: td.complexType ?? "Sacred Temple Complex",
          tradition: td.traditions?.[0]?.slug ?? td.traditions?.[0]?.name ?? td.tradition ?? "Shaiva",
          dynasty: td.dynasty ?? "Historic Andhra Dynasties",
          architectureStyle: td.architectureStyle ?? "Dravidian Style",
          century: td.century ?? td.claims?.[0]?.periodLabel ?? "10th Century CE",
          centuryCe: td.centuryCe ?? td.claims?.[0]?.periodStart ?? 950,
          districtSlug: td.district?.slug ?? td.districtSlug ?? "",
          districtName: td.district?.name ?? td.districtName ?? "",
          districtNameTe: td.district?.localName ?? td.districtNameTe,
          stateSlug: td.state?.slug ?? td.stateSlug ?? "andhra-pradesh",
          setting: (capSetting(td.settings?.[0]?.slug ?? td.setting ?? "Hill") as AdminTemple["setting"]),
          settingIcon: (td.settings?.[0]?.icon ?? td.settingIcon ?? "landmark") as AdminTemple["settingIcon"],
          coordinates: td.coordinates ?? (td.latitude && td.longitude ? { lat: td.latitude, lng: td.longitude } : { lat: 0, lng: 0 }),
          sthalaPurana: td.overview?.summary ?? td.sthalaPurana ?? td.overview ?? "",
          sthalaPuranaTe: td.overviewTe ?? td.sthalaPuranaTe,
          overview: td.overview?.summary ?? td.overview ?? "",
          overviewTe: td.overviewTe,
          architecturalHighlights: td.specialities?.map((s: { text: string }) => s.text) ?? td.architecturalHighlights ?? [],
          epigraphicalRecords:
            td.claims?.map((c: { id: string; periodLabel?: string; text: string; sourceTitle?: string }, i: number) => ({
              inscriptionId: c.id ?? `INS-${String(td.slug).toUpperCase().slice(0, 4)}-0${i + 1}`,
              ruler: "Regional Sovereign",
              year: c.periodLabel ?? "Historic Era",
              centuryCe: 1200,
              language: "Telugu & Sanskrit",
              summary: c.text ?? "",
              sourceReference: c.sourceTitle ?? td.sourceStatus,
            })) ?? td.epigraphicalRecords ?? [],
          festivals:
            td.festivals?.map((f: { name: string; description: string; annualDate?: string }) => ({
              name: f.name,
              nameTe: undefined,
              tithiOrMonth: (f as { annualDate?: string }).annualDate ?? "Auspicious Tithi",
              description: f.description ?? "",
            })) ?? td.festivals ?? [],
          logistics: {
            dressCode: td.visit?.etiquette ?? td.logistics?.dressCode ?? "Modest traditional attire required.",
            timings:
              td.logistics?.timings ??
              (td.visit?.morning && td.visit?.evening ? `${td.visit.morning} & ${td.visit.evening}` : "06:00 AM – 12:30 PM & 04:00 PM – 08:30 PM"),
            nearestRail: td.visit?.nearestRail ?? td.logistics?.nearestRail ?? "Nearest Railway Junction",
            nearestAirport: td.visit?.nearestAirport ?? td.logistics?.nearestAirport ?? "Nearest Regional Airport",
            accommodationAvailable: td.logistics?.accommodationAvailable ?? true,
          },
          sources: td.sources ?? td.claims?.map((c: { sourceTitle?: string }) => c.sourceTitle).filter(Boolean) ?? [td.sourceStatus].filter(Boolean),
          status: (td.status as AdminTemple["status"]) ?? "published",
          prominence: (td.prominence as AdminTemple["prominence"]) ?? "standard",
          images:
            td.media?.map((m: { url: string; caption?: string; license?: string; isPrimary?: boolean }, i: number) => ({
              url: m.url,
              caption: m.caption ?? `${td.name?.primary ?? td.slug} Architecture`,
              credit: m.license ?? "Archaeological Survey Archives",
              isPrimary: m.isPrimary ?? i === 0,
            })) ?? td.images ?? [],
          tags: td.tags ?? [td.traditions?.[0]?.name, td.settings?.[0]?.name, td.district?.name].filter(Boolean) as string[],
          rating: td.rating ?? 4.8,
          isFeatured: td.isFeatured ?? true,
          updatedAt: td.updatedAt ?? td.publishedAt ?? new Date().toISOString(),
        };
        if (!cancelled) setFormData(mapped);
      } catch {
        // fallback: remain not-found (honest empty state)
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [resolvedParams.id, temples]);

  if (!formData) {
    return (
      <div className="p-12 text-center">
        <h2 className="text-lg font-semibold text-text-primary">Temple Record Not Found</h2>
        <p className="text-text-muted text-[13px] mb-5">
          Could not find temple record for slug <code>{resolvedParams.id}</code>.
        </p>
        <Link
          href="/admin/temples"
          className="inline-block px-4 py-2 bg-accent hover:bg-accent-strong text-surface rounded-sm no-underline text-[13px] font-semibold"
        >
          Return to Temples List
        </Link>
      </div>
    );
  }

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

    if (!formData.name?.en || !formData.districtSlug) {
      alert("Please provide at least the English temple name and district.");
      return;
    }

    const payload: AdminTemple = {
      ...formData,
      updatedAt: new Date().toISOString(),
    };

    updateTemple(formData.id, payload);
    router.push("/admin/temples");
  };

  const handleDelete = () => {
    deleteTemple(formData.id);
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
          <div>
            <h1 className="m-0 text-2xl font-bold text-text-primary">
              {formData.name.en}
            </h1>
            <small className="text-text-muted text-xs">
              ID: <code>{formData.id}</code> • District: {formData.districtName}
            </small>
          </div>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <a
            href={`/andhra-pradesh/temples/${formData.slug}`}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-1.5 px-3 py-2 bg-surface border border-border rounded-sm text-[13px] text-accent-brass no-underline font-semibold hover:bg-surface-alt"
          >
            <ExternalLink size={14} />
            <span>View Public Page</span>
          </a>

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
            type="button"
            onClick={() => setIsDeleting(true)}
            className="px-3 py-2 bg-accent-soft text-accent border border-accent/30 rounded-sm text-[13px] font-semibold cursor-pointer hover:bg-accent/20"
          >
            <Trash2 size={16} />
          </button>

          <button
            onClick={handleSubmit}
            className="flex items-center gap-1.5 px-4.5 py-2 bg-accent hover:bg-accent-strong text-surface border-0 rounded-sm text-[13px] font-semibold cursor-pointer shadow-xs"
          >
            <Save size={16} />
            <span>Save Changes</span>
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
        className="bg-surface border border-border rounded-b-md p-6 flex flex-col gap-5"
      >
        {/* Tab 1: General */}
        {activeTab === "general" && (
          <div className="flex flex-col gap-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className={labelCls}>Temple Name (English) *</label>
                <input
                  type="text"
                  required
                  value={formData.name.en}
                  onChange={(e) => setFormData({ ...formData, name: { ...formData.name, en: e.target.value } })}
                  className={inputCls}
                />
              </div>

              <div>
                <label className={labelCls}>Temple Name (Telugu)</label>
                <input
                  type="text"
                  lang="te"
                  value={formData.name.te || ""}
                  onChange={(e) => setFormData({ ...formData, name: { ...formData.name, te: e.target.value } })}
                  className={teluguInputCls}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className={labelCls}>Locality / Town (English)</label>
                <input
                  type="text"
                  value={formData.locality.en}
                  onChange={(e) => setFormData({ ...formData, locality: { ...formData.locality, en: e.target.value } })}
                  className={inputCls}
                />
              </div>

              <div>
                <label className={labelCls}>Locality / Town (Telugu)</label>
                <input
                  type="text"
                  lang="te"
                  value={formData.locality.te || ""}
                  onChange={(e) => setFormData({ ...formData, locality: { ...formData.locality, te: e.target.value } })}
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
                  value={formData.primaryDeity}
                  onChange={(e) => setFormData({ ...formData, primaryDeity: e.target.value })}
                  className={inputCls}
                />
              </div>

              <div>
                <label className={labelCls}>Tradition</label>
                <input
                  type="text"
                  value={formData.tradition}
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
                  value={formData.dynasty}
                  onChange={(e) => setFormData({ ...formData, dynasty: e.target.value })}
                  className={inputCls}
                />
              </div>

              <div>
                <label className={labelCls}>Architecture Style</label>
                <input
                  type="text"
                  value={formData.architectureStyle}
                  onChange={(e) => setFormData({ ...formData, architectureStyle: e.target.value })}
                  className={inputCls}
                />
              </div>

              <div>
                <label className={labelCls}>Century / Era (CE)</label>
                <input
                  type="text"
                  value={formData.century}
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
                  value={formData.coordinates.lat}
                  onChange={(e) => setFormData({ ...formData, coordinates: { lat: parseFloat(e.target.value) || 0, lng: formData.coordinates.lng } })}
                  className={inputCls}
                />
              </div>

              <div>
                <label className={labelCls}>Longitude</label>
                <input
                  type="number"
                  step="any"
                  value={formData.coordinates.lng}
                  onChange={(e) => setFormData({ ...formData, coordinates: { lat: formData.coordinates.lat, lng: parseFloat(e.target.value) || 0 } })}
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
                value={formData.sthalaPurana}
                onChange={(e) => setFormData({ ...formData, sthalaPurana: e.target.value })}
                className={`${inputCls} py-2.5`}
              />
            </div>

            <div>
              <label className={labelCls}>Sthala Purana Narrative (Telugu)</label>
              <textarea
                rows={3}
                lang="te"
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
                value={formData.overview}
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
                  Primary stone and copper-plate epigraphs recorded for {formData.name.en}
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
                  value={formData.logistics?.nearestRail || ""}
                  onChange={(e) => setFormData({ ...formData, logistics: { ...formData.logistics!, nearestRail: e.target.value } })}
                  className={inputCls}
                />
              </div>

              <div>
                <label className={labelCls}>Nearest Airport Hub</label>
                <input
                  type="text"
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
                        caption: formData.images?.[0]?.caption || `${formData.name.en} View`,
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
            <span>Save Temple Record</span>
          </button>
        </div>
      </form>

      {/* Delete Confirmation Modal */}
      {isDeleting && (
        <div className="fixed inset-0 bg-text-primary/60 backdrop-blur-xs z-[1000] flex items-center justify-center p-4">
          <div className="w-full max-w-[420px] bg-surface rounded-lg border border-border p-6">
            <h3 className="m-0 mb-3 text-base font-bold text-text-primary">
              Delete Temple Record
            </h3>
            <p className="text-[13px] text-text-primary mb-5">
              Are you sure you want to permanently delete <strong>"{formData.name.en}"</strong>? This will also log an audit event.
            </p>
            <div className="flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setIsDeleting(false)}
                className="px-3.5 py-2 bg-surface-alt border border-border rounded-sm text-[13px] text-text-primary cursor-pointer hover:bg-surface"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDelete}
                className="px-4 py-2 bg-accent hover:bg-accent-strong text-surface border-0 rounded-sm text-[13px] font-semibold cursor-pointer"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
