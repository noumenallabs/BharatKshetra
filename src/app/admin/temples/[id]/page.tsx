"use client";

import React, { useState, useEffect, use } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAdmin } from "@/lib/admin/admin-context";
import { AdminTemple } from "@/lib/admin/admin-data";
import { InlineFeedbackBanner } from "@/components/feedback/InlineFeedbackBanner";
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
  const [formError, setFormError] = useState<string | null>(null);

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
      <div style={{ padding: 48, textAlign: "center" }}>
        <h2 style={{ fontSize: 18, color: "var(--color-black-stone)" }}>Temple Record Not Found</h2>
        <p style={{ color: "var(--color-soft-stone)", fontSize: 13, marginBottom: 20 }}>
          Could not find temple record for slug <code>{resolvedParams.id}</code>.
        </p>
        <Link
          href="/admin/temples"
          style={{
            padding: "8px 16px",
            background: "var(--color-kumkum)",
            color: "#fff",
            borderRadius: 6,
            textDecoration: "none",
            fontSize: 13,
            fontWeight: 600,
          }}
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

    if (!formData.name?.en?.trim() || !formData.districtSlug) {
      setFormError("Please provide at least the English temple name and district.");
      setActiveTab("general");
      return;
    }
    setFormError(null);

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

  return (
    <div style={{ maxWidth: 1100 }}>
      {/* Top Header Row */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20, flexWrap: "wrap", gap: 12 }}>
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
          <div>
            <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, color: "var(--color-black-stone)" }}>
              {formData.name.en}
            </h1>
            <small style={{ color: "var(--color-soft-stone)", fontSize: 12 }}>
              ID: <code>{formData.id}</code> • District: {formData.districtName}
            </small>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <a
            href={`/andhra-pradesh/temples/${formData.slug}`}
            target="_blank"
            rel="noreferrer"
            style={{
              display: "flex",
              alignItems: "center",
              gap: 6,
              padding: "8px 12px",
              background: "var(--color-jasmine-raised)",
              border: "1px solid var(--color-light-sandalwood)",
              borderRadius: 6,
              fontSize: 13,
              color: "var(--color-aged-brass)",
              textDecoration: "none",
              fontWeight: 600,
            }}
          >
            <ExternalLink size={14} />
            <span>View Public Page</span>
          </a>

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
            type="button"
            onClick={() => setIsDeleting(true)}
            style={{
              padding: "8px 12px",
              background: "rgba(197, 40, 61, 0.1)",
              color: "var(--color-kumkum)",
              border: "1px solid rgba(197, 40, 61, 0.3)",
              borderRadius: 6,
              fontSize: 13,
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            <Trash2 size={16} />
          </button>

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
            <span>Save Changes</span>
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
                  value={formData.name.en}
                  onChange={(e) => setFormData({ ...formData, name: { ...formData.name, en: e.target.value } })}
                  style={{ width: "100%", padding: "8px 12px", borderRadius: 6, border: "1px solid var(--color-light-sandalwood)", fontSize: 13 }}
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 6 }}>
                  Temple Name (Telugu)
                </label>
                <input
                  type="text"
                  value={formData.name.te || ""}
                  onChange={(e) => setFormData({ ...formData, name: { ...formData.name, te: e.target.value } })}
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
                  value={formData.locality.en}
                  onChange={(e) => setFormData({ ...formData, locality: { ...formData.locality, en: e.target.value } })}
                  style={{ width: "100%", padding: "8px 12px", borderRadius: 6, border: "1px solid var(--color-light-sandalwood)", fontSize: 13 }}
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 6 }}>
                  Locality / Town (Telugu)
                </label>
                <input
                  type="text"
                  value={formData.locality.te || ""}
                  onChange={(e) => setFormData({ ...formData, locality: { ...formData.locality, te: e.target.value } })}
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
                  value={formData.primaryDeity}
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
                  value={formData.tradition}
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
                  value={formData.dynasty}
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
                  value={formData.architectureStyle}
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
                  value={formData.century}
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
                  value={formData.coordinates.lat}
                  onChange={(e) => setFormData({ ...formData, coordinates: { lat: parseFloat(e.target.value) || 0, lng: formData.coordinates.lng } })}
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
                  value={formData.coordinates.lng}
                  onChange={(e) => setFormData({ ...formData, coordinates: { lat: formData.coordinates.lat, lng: parseFloat(e.target.value) || 0 } })}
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
                value={formData.sthalaPurana}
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
                value={formData.overview}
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
                  Primary stone and copper-plate epigraphs recorded for {formData.name.en}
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
                        caption: formData.images?.[0]?.caption || `${formData.name.en} View`,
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
            <span>Save Temple Record</span>
          </button>
        </div>
      </form>

      {/* Delete Confirmation Modal */}
      {isDeleting && (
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
              maxWidth: 420,
              background: "var(--color-jasmine-raised)",
              borderRadius: 8,
              border: "1px solid var(--color-light-sandalwood)",
              padding: 24,
            }}
          >
            <h3 style={{ margin: "0 0 12px 0", fontSize: 16, fontWeight: 700, color: "var(--color-black-stone)" }}>
              Delete Temple Record
            </h3>
            <p style={{ fontSize: 13, color: "var(--color-black-stone)", marginBottom: 20 }}>
              Are you sure you want to permanently delete <strong>"{formData.name.en}"</strong>? This will also log an audit event.
            </p>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
              <button
                type="button"
                onClick={() => setIsDeleting(false)}
                style={{ padding: "8px 14px", background: "var(--color-pale-sandalwood)", border: "1px solid var(--color-light-sandalwood)", borderRadius: 6, fontSize: 13, cursor: "pointer" }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDelete}
                style={{ padding: "8px 16px", background: "var(--color-kumkum)", color: "#fff", border: "none", borderRadius: 6, fontSize: 13, fontWeight: 600, cursor: "pointer" }}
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
