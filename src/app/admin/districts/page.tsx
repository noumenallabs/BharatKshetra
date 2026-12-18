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

  const regionBadgeClasses: Record<string, string> = {
    "Coastal Andhra": "bg-accent-soft text-accent border-accent/30",
    Rayalaseema: "bg-status-unverified-wash text-accent-brass border-accent-brass/30",
    Uttarandhra: "bg-surface-alt text-map-water border-map-water/30",
  };

  return (
    <div className="max-w-[1200px]">
      {/* Header */}
      <div className="flex justify-between items-center mb-6 flex-wrap gap-4">
        <div>
          <h1 className="font-telugu text-[28px] font-semibold mb-1 text-text-primary">
            Andhra Pradesh Districts (26)
          </h1>
          <p className="text-text-muted text-[13px] m-0">
            Manage regional boundaries, river networks, cultural summaries, and heritage temple density.
          </p>
          <NotSavedNotice>District edits aren't saved to the server yet. They stay in this tab and are lost when you reload.</NotSavedNotice>
        </div>
      </div>

      {/* Filter Row */}
      <div className="bg-surface border border-border rounded-md px-4.5 py-3.5 mb-6 flex gap-3 flex-wrap items-center justify-between">
        <div className="flex gap-3 flex-[1_1_320px]">
          <div className="flex-1 flex items-center gap-2 bg-surface-alt border border-border rounded-sm px-3">
            <Search size={16} className="text-text-muted shrink-0" />
            <input
              type="text"
              placeholder="Search district, Telugu name, headquarters, code..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full py-2 bg-transparent border-0 outline-none text-[13px] text-text-primary"
            />
            {searchQuery && (
              <button onClick={() => setSearchQuery("")} className="bg-transparent border-0 cursor-pointer text-text-muted hover:text-text-primary">
                <X size={14} />
              </button>
            )}
          </div>

          <select
            value={selectedRegion}
            onChange={(e) => setSelectedRegion(e.target.value)}
            className="px-3 py-2 bg-surface-alt border border-border rounded-sm text-[13px] text-text-primary cursor-pointer"
          >
            <option value="all">All Regions (3)</option>
            <option value="Coastal Andhra">Coastal Andhra (12)</option>
            <option value="Rayalaseema">Rayalaseema (8)</option>
            <option value="Uttarandhra">Uttarandhra (6)</option>
          </select>
        </div>

        <div className="text-xs text-text-muted">
          Showing <strong>{filteredDistricts.length}</strong> of 26 districts
        </div>
      </div>

      {/* Districts Table */}
      <div className="bg-surface border border-border rounded-md overflow-hidden shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-[13px]">
            <thead>
              <tr className="bg-surface-alt border-b border-border text-[11px] font-bold uppercase tracking-wider text-accent-brass">
                <th className="py-3 px-4 w-[70px]">Code</th>
                <th className="py-3 px-4">District Name</th>
                <th className="py-3 px-4">Headquarters</th>
                <th className="py-3 px-4">Region</th>
                <th className="py-3 px-4">Major Rivers</th>
                <th className="py-3 px-4 text-center">Temples</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredDistricts.map((district) => {
                const regClass = regionBadgeClasses[district.geographicalRegion] || regionBadgeClasses["Coastal Andhra"];

                return (
                  <tr
                    key={district.slug}
                    className="border-b border-surface-alt transition-colors hover:bg-surface-alt/50"
                  >
                    {/* Code */}
                    <td className="py-3 px-4 font-bold text-accent-brass">
                      {district.code}
                    </td>

                    {/* Name */}
                    <td className="py-3 px-4">
                      <div className="font-semibold text-text-primary text-sm">
                        {district.name.en}
                      </div>
                      <div lang="te" className="font-telugu text-text-muted text-xs">
                        {district.name.te}
                      </div>
                    </td>

                    {/* Headquarters */}
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-1.5 text-text-primary">
                        <Building size={14} className="text-text-muted" />
                        <span>{district.headquarters}</span>
                      </div>
                    </td>

                    {/* Region */}
                    <td className="py-3 px-4">
                      <span
                        className={`inline-block px-2 py-0.5 rounded-full text-[11px] font-semibold border ${regClass}`}
                      >
                        {district.geographicalRegion}
                      </span>
                    </td>

                    {/* Rivers */}
                    <td className="py-3 px-4">
                      <div className="flex flex-wrap gap-1">
                        {district.rivers.slice(0, 3).map((r) => (
                          <span
                            key={r}
                            className="px-1.5 py-0.5 rounded-sm bg-surface-alt text-[11px] text-text-muted"
                          >
                            {r}
                          </span>
                        ))}
                        {district.rivers.length > 3 && (
                          <span className="text-[10px] text-text-muted self-center">
                            +{district.rivers.length - 3}
                          </span>
                        )}
                      </div>
                    </td>

                    {/* Temple Count */}
                    <td className="py-3 px-4 text-center">
                      <span
                        className={`inline-block px-2 py-0.5 rounded-full text-xs font-bold ${
                          district.templeCount > 0
                            ? "bg-status-verified-wash text-status-verified"
                            : "bg-surface-alt text-text-muted"
                        }`}
                      >
                        {district.templeCount}
                      </span>
                    </td>

                    {/* Edit Action */}
                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => openEditModal(district)}
                        className="px-3 py-1.5 bg-surface-alt border border-border rounded-sm text-text-primary cursor-pointer inline-flex items-center gap-1 text-xs font-semibold hover:border-border-strong transition-colors"
                      >
                        <Edit2 size={13} className="text-accent" />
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
        <div className="fixed inset-0 bg-text-primary/60 backdrop-blur-xs z-[1000] flex items-center justify-center p-4">
          <div className="w-full max-w-[720px] max-h-[90vh] bg-canvas rounded-lg border border-border shadow-xl flex flex-col overflow-hidden">
            <div className="px-6 py-4 bg-surface border-b border-border flex items-center justify-between">
              <div>
                <h2 className="m-0 text-lg font-bold flex items-center gap-2 text-text-primary">
                  <MapPin size={20} className="text-accent" />
                  <span>Edit District: {editingDistrict.name.en} ({editingDistrict.name.te})</span>
                </h2>
                <small className="text-text-muted text-xs">
                  Update cultural summary, headquarters, and river networks
                </small>
              </div>

              <button
                onClick={() => setEditingDistrict(null)}
                className="bg-transparent border-0 cursor-pointer p-1 text-text-muted hover:text-text-primary"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSave} className="flex-1 overflow-y-auto p-6 flex flex-col gap-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold mb-1.5 text-text-primary">
                    Headquarters City
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.headquarters || ""}
                    onChange={(e) => setFormData({ ...formData, headquarters: e.target.value })}
                    className="w-full px-3 py-2 rounded-sm border border-border bg-surface text-text-primary text-[13px]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold mb-1.5 text-text-primary">
                    Geographical Region
                  </label>
                  <select
                    value={formData.geographicalRegion}
                    onChange={(e) => setFormData({ ...formData, geographicalRegion: e.target.value as any })}
                    className="w-full px-3 py-2 rounded-sm border border-border bg-surface text-text-primary text-[13px]"
                  >
                    <option value="Coastal Andhra">Coastal Andhra</option>
                    <option value="Rayalaseema">Rayalaseema</option>
                    <option value="Uttarandhra">Uttarandhra</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold mb-1.5 text-text-primary">
                  Major River Networks (comma separated)
                </label>
                <input
                  type="text"
                  value={riversInput}
                  onChange={(e) => setRiversInput(e.target.value)}
                  placeholder="e.g. Godavari, Vasishta, Vainateya, Gautami"
                  className="w-full px-3 py-2 rounded-sm border border-border bg-surface text-text-primary text-[13px]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold mb-1.5 text-text-primary">
                  Cultural & Heritage Summary (English) *
                </label>
                <textarea
                  rows={4}
                  required
                  value={formData.culturalSummary || ""}
                  onChange={(e) => setFormData({ ...formData, culturalSummary: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-sm border border-border bg-surface text-text-primary text-[13px]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold mb-1.5 text-text-primary">
                  Cultural & Heritage Summary (Telugu)
                </label>
                <textarea
                  rows={3}
                  lang="te"
                  value={formData.culturalSummaryTe || ""}
                  onChange={(e) => setFormData({ ...formData, culturalSummaryTe: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-sm border border-border bg-surface text-text-primary font-telugu text-[13px]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold mb-1.5 text-text-primary">
                  Historical Significance & Dynasty Associations
                </label>
                <input
                  type="text"
                  value={formData.historicalSignificance || ""}
                  onChange={(e) => setFormData({ ...formData, historicalSignificance: e.target.value })}
                  className="w-full px-3 py-2 rounded-sm border border-border bg-surface text-text-primary text-[13px]"
                />
              </div>

              <div className="mt-4 pt-4 border-t border-border flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setEditingDistrict(null)}
                  className="px-4 py-2 bg-surface-alt border border-border rounded-sm text-[13px] text-text-primary cursor-pointer hover:border-border-strong"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="px-5 py-2 bg-accent hover:bg-accent-strong text-surface border-0 rounded-sm text-[13px] font-semibold cursor-pointer flex items-center gap-1.5"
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
