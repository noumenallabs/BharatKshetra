"use client";

import React, { useState, useMemo } from "react";
import { useAdmin } from "@/lib/admin/admin-context";
import { NotSavedNotice } from "@/app/admin/ui";
import { AdminDistrict } from "@/lib/admin/admin-data";
import {
  MapPin,
  Search,
  Edit2,
  X,
  Save,
  Compass,
  Layers,
  Sparkles,
  Waves,
  Landmark,
  Building,
} from "lucide-react";

export default function AdminDistrictsPage() {
  const { districts, temples, updateDistrict } = useAdmin();

  // Search & Filter
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedRegion, setSelectedRegion] = useState<string>("all");

  // Edit Modal State
  const [editingDistrict, setEditingDistrict] = useState<AdminDistrict | null>(null);
  const [formData, setFormData] = useState<Partial<AdminDistrict>>({});
  const [riversInput, setRiversInput] = useState("");

  const openEditModal = (district: AdminDistrict) => {
    setEditingDistrict(district);
    setFormData(JSON.parse(JSON.stringify(district)));
    setRiversInput(district.rivers.join(", "));
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingDistrict || !formData.culturalSummary) return;

    const riversArray = riversInput
      .split(",")
      .map((r) => r.trim())
      .filter(Boolean);

    updateDistrict(editingDistrict.slug, {
      ...formData,
      rivers: riversArray,
      updatedAt: new Date().toISOString(),
    });

    setEditingDistrict(null);
  };

  // Count real temples dynamically
  const districtsWithCounts = useMemo(() => {
    return districts.map((d) => {
      const realCount = temples.filter((t) => t.districtSlug === d.slug).length;
      return {
        ...d,
        templeCount: realCount || d.templeCount,
      };
    });
  }, [districts, temples]);

  const filteredDistricts = useMemo(() => {
    return districtsWithCounts.filter((d) => {
      const matchesSearch =
        searchQuery.trim() === "" ||
        d.name.en.toLowerCase().includes(searchQuery.toLowerCase()) ||
        d.name.te.includes(searchQuery) ||
        d.headquarters.toLowerCase().includes(searchQuery.toLowerCase()) ||
        d.code.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesRegion = selectedRegion === "all" || d.geographicalRegion === selectedRegion;

      return matchesSearch && matchesRegion;
    });
  }, [districtsWithCounts, searchQuery, selectedRegion]);

  const regionBadges: Record<string, { bg: string; text: string; border: string }> = {
    "Coastal Andhra": { bg: "rgba(197, 40, 61, 0.1)", text: "var(--color-kumkum)", border: "rgba(197, 40, 61, 0.3)" },
    Rayalaseema: { bg: "rgba(183, 123, 54, 0.1)", text: "var(--color-aged-brass)", border: "rgba(183, 123, 54, 0.3)" },
    Uttarandhra: { bg: "rgba(2, 132, 199, 0.1)", text: "#0284c7", border: "rgba(2, 132, 199, 0.3)" },
  };

  return (
    <div style={{ maxWidth: 1200 }}>
      {/* Header */}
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
              fontFamily: "var(--font-display)",
              fontSize: "var(--bk-text-h2)",
              lineHeight: "var(--bk-leading-h2)",
              fontWeight: 400,
              fontSynthesis: "none",
              margin: "0 0 4px 0",
              color: "var(--color-black-stone)",
            }}
          >
            Andhra Pradesh Districts (26)
          </h1>
          <p style={{ color: "var(--color-soft-stone)", fontSize: 13, margin: 0 }}>
            Manage regional boundaries, river networks, cultural summaries, and heritage temple density.
          </p>
          <NotSavedNotice>District edits aren't saved to the server yet. They stay in this tab and are lost when you reload.</NotSavedNotice>
        </div>
      </div>

      {/* Filter Row */}
      <div
        style={{
          background: "var(--color-jasmine-raised)",
          border: "1px solid var(--color-light-sandalwood)",
          borderRadius: 8,
          padding: "14px 18px",
          marginBottom: 24,
          display: "flex",
          gap: 12,
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <div style={{ display: "flex", gap: 12, flex: "1 1 320px" }}>
          <div
            style={{
              flex: 1,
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
              placeholder="Search district, Telugu name, headquarters, code..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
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
              <button onClick={() => setSearchQuery("")} style={{ background: "none", border: "none", cursor: "pointer" }}>
                <X size={14} color="var(--color-soft-stone)" />
              </button>
            )}
          </div>

          <select
            value={selectedRegion}
            onChange={(e) => setSelectedRegion(e.target.value)}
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
            <option value="all">All Regions (3)</option>
            <option value="Coastal Andhra">Coastal Andhra (12)</option>
            <option value="Rayalaseema">Rayalaseema (8)</option>
            <option value="Uttarandhra">Uttarandhra (6)</option>
          </select>
        </div>

        <div style={{ fontSize: 12, color: "var(--color-soft-stone)" }}>
          Showing <strong>{filteredDistricts.length}</strong> of 26 districts
        </div>
      </div>

      {/* Districts Table */}
      <div
        style={{
          background: "var(--color-jasmine-raised)",
          border: "1px solid var(--color-light-sandalwood)",
          borderRadius: 8,
          overflow: "hidden",
          boxShadow: "0 1px 4px rgba(51, 40, 32, 0.05)",
        }}
      >
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left", fontSize: 13 }}>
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
                <th style={{ padding: "12px 16px", width: 70 }}>Code</th>
                <th style={{ padding: "12px 16px" }}>District Name</th>
                <th style={{ padding: "12px 16px" }}>Headquarters</th>
                <th style={{ padding: "12px 16px" }}>Region</th>
                <th style={{ padding: "12px 16px" }}>Major Rivers</th>
                <th style={{ padding: "12px 16px", textAlign: "center" }}>Temples</th>
                <th style={{ padding: "12px 16px", textAlign: "right" }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredDistricts.map((district) => {
                const regStyle = regionBadges[district.geographicalRegion] || regionBadges["Coastal Andhra"];

                return (
                  <tr
                    key={district.slug}
                    style={{
                      borderBottom: "1px solid var(--color-pale-sandalwood)",
                      transition: "background 0.1s ease",
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.background = "rgba(238, 216, 184, 0.2)")}
                    onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
                  >
                    {/* Code */}
                    <td style={{ padding: "12px 16px", fontWeight: 700, color: "var(--color-aged-brass)" }}>
                      {district.code}
                    </td>

                    {/* Name */}
                    <td style={{ padding: "12px 16px" }}>
                      <div style={{ fontWeight: 600, color: "var(--color-black-stone)", fontSize: 14 }}>
                        {district.name.en}
                      </div>
                      <div style={{ fontFamily: "var(--font-telugu), serif", color: "var(--color-soft-stone)", fontSize: 12 }}>
                        {district.name.te}
                      </div>
                    </td>

                    {/* Headquarters */}
                    <td style={{ padding: "12px 16px" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                        <Building size={14} color="var(--color-soft-stone)" />
                        <span>{district.headquarters}</span>
                      </div>
                    </td>

                    {/* Region */}
                    <td style={{ padding: "12px 16px" }}>
                      <span
                        style={{
                          display: "inline-block",
                          padding: "2px 8px",
                          borderRadius: 12,
                          fontSize: 11,
                          fontWeight: 600,
                          background: regStyle.bg,
                          color: regStyle.text,
                          border: `1px solid ${regStyle.border}`,
                        }}
                      >
                        {district.geographicalRegion}
                      </span>
                    </td>

                    {/* Rivers */}
                    <td style={{ padding: "12px 16px" }}>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
                        {district.rivers.slice(0, 3).map((r) => (
                          <span
                            key={r}
                            style={{
                              padding: "1px 6px",
                              borderRadius: 4,
                              background: "var(--color-pale-sandalwood)",
                              fontSize: 11,
                              color: "var(--color-soft-stone)",
                            }}
                          >
                            {r}
                          </span>
                        ))}
                        {district.rivers.length > 3 && (
                          <span style={{ fontSize: 10, color: "var(--color-soft-stone)", alignSelf: "center" }}>
                            +{district.rivers.length - 3}
                          </span>
                        )}
                      </div>
                    </td>

                    {/* Temple Count */}
                    <td style={{ padding: "12px 16px", textAlign: "center" }}>
                      <span
                        style={{
                          display: "inline-block",
                          padding: "2px 8px",
                          borderRadius: 12,
                          background: district.templeCount > 0 ? "rgba(22, 163, 74, 0.1)" : "var(--color-pale-sandalwood)",
                          color: district.templeCount > 0 ? "#16a34a" : "var(--color-soft-stone)",
                          fontSize: 12,
                          fontWeight: 700,
                        }}
                      >
                        {district.templeCount}
                      </span>
                    </td>

                    {/* Edit Action */}
                    <td style={{ padding: "12px 16px", textAlign: "right" }}>
                      <button
                        onClick={() => openEditModal(district)}
                        style={{
                          padding: "6px 12px",
                          background: "var(--color-pale-sandalwood)",
                          border: "1px solid var(--color-light-sandalwood)",
                          borderRadius: 4,
                          color: "var(--color-black-stone)",
                          cursor: "pointer",
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 4,
                          fontSize: 12,
                          fontWeight: 600,
                        }}
                      >
                        <Edit2 size={13} color="var(--color-kumkum)" />
                        <span>Edit</span>
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Edit District Modal */}
      {editingDistrict && (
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
              maxWidth: 720,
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
                  <MapPin size={20} color="var(--color-kumkum)" />
                  <span>Edit District: {editingDistrict.name.en} ({editingDistrict.name.te})</span>
                </h2>
                <small style={{ color: "var(--color-soft-stone)", fontSize: 12 }}>
                  Update cultural summary, headquarters, and river networks
                </small>
              </div>

              <button
                onClick={() => setEditingDistrict(null)}
                style={{ background: "none", border: "none", cursor: "pointer", padding: 4, color: "var(--color-soft-stone)" }}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSave} style={{ flex: 1, overflowY: "auto", padding: 24, display: "flex", flexDirection: "column", gap: 16 }}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 6 }}>
                    Headquarters City
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.headquarters || ""}
                    onChange={(e) => setFormData({ ...formData, headquarters: e.target.value })}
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
                    Geographical Region
                  </label>
                  <select
                    value={formData.geographicalRegion}
                    onChange={(e) => setFormData({ ...formData, geographicalRegion: e.target.value as any })}
                    style={{
                      width: "100%",
                      padding: "8px 12px",
                      borderRadius: 6,
                      border: "1px solid var(--color-light-sandalwood)",
                      background: "var(--color-jasmine-raised)",
                      fontSize: 13,
                    }}
                  >
                    <option value="Coastal Andhra">Coastal Andhra</option>
                    <option value="Rayalaseema">Rayalaseema</option>
                    <option value="Uttarandhra">Uttarandhra</option>
                  </select>
                </div>
              </div>

              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 6 }}>
                  Major River Networks (comma separated)
                </label>
                <input
                  type="text"
                  value={riversInput}
                  onChange={(e) => setRiversInput(e.target.value)}
                  placeholder="e.g. Godavari, Vasishta, Vainateya, Gautami"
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
                  Cultural & Heritage Summary (English) *
                </label>
                <textarea
                  rows={4}
                  required
                  value={formData.culturalSummary || ""}
                  onChange={(e) => setFormData({ ...formData, culturalSummary: e.target.value })}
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
                  Cultural & Heritage Summary (Telugu)
                </label>
                <textarea
                  rows={3}
                  value={formData.culturalSummaryTe || ""}
                  onChange={(e) => setFormData({ ...formData, culturalSummaryTe: e.target.value })}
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

              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 6 }}>
                  Historical Significance & Dynasty Associations
                </label>
                <input
                  type="text"
                  value={formData.historicalSignificance || ""}
                  onChange={(e) => setFormData({ ...formData, historicalSignificance: e.target.value })}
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

              <div
                style={{
                  marginTop: 16,
                  paddingTop: 16,
                  borderTop: "1px solid var(--color-light-sandalwood)",
                  display: "flex",
                  justifyContent: "flex-end",
                  gap: 10,
                }}
              >
                <button
                  type="button"
                  onClick={() => setEditingDistrict(null)}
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
                  }}
                >
                  <Save size={15} />
                  <span>Save District</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
