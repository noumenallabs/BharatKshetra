"use client";

import React, { useState, useMemo } from "react";
import { useAdmin } from "@/lib/admin/admin-context";
import {
  AdminFilterBar,
  AdminModal,
  AdminModalForm,
  AdminPageHeader,
  Card,
  Field,
  fieldInputClass,
  fieldSelectClass,
  fieldTextareaClass,
  filterSelectClass,
  NotSavedNotice,
  Pill,
} from "@/app/admin/ui";
import { AdminDistrict } from "@/lib/admin/admin-data";
import { MapPin, Edit2, Building } from "lucide-react";

export default function AdminDistrictsPage() {
  const { districts, temples, updateDistrict } = useAdmin();

  // Search & Filter
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedRegion, setSelectedRegion] = useState<string>("all");

  // Edit Modal State
  const [editingDistrict, setEditingDistrict] = useState<AdminDistrict | null>(
    null,
  );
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

      const matchesRegion =
        selectedRegion === "all" || d.geographicalRegion === selectedRegion;

      return matchesSearch && matchesRegion;
    });
  }, [districtsWithCounts, searchQuery, selectedRegion]);

  const regionBadgeClasses: Record<string, string> = {
    "Coastal Andhra": "bg-accent-soft text-accent border-accent/30",
    Rayalaseema:
      "bg-status-unverified-wash text-accent-brass border-accent-brass/30",
    Uttarandhra: "bg-surface-alt text-map-water border-map-water/30",
  };

  return (
    <div className="max-w-[1200px]">
      {/* Header */}
      <AdminPageHeader
        title="Andhra Pradesh Districts (26)"
        subtitle="Manage regional boundaries, river networks, cultural summaries, and heritage temple density."
        notice={
          <NotSavedNotice>
            District edits aren&apos;t saved to the server yet. They stay in
            this tab and are lost when you reload.
          </NotSavedNotice>
        }
      />

      {/* Filter Row */}
      <AdminFilterBar
        searchValue={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder="Search district, Telugu name, headquarters, code..."
        clearable
        trailing={
          <span>
            Showing <strong>{filteredDistricts.length}</strong> of 26 districts
          </span>
        }
      >
        <select
          value={selectedRegion}
          onChange={(e) => setSelectedRegion(e.target.value)}
          className={filterSelectClass}
        >
          <option value="all">All Regions (3)</option>
          <option value="Coastal Andhra">Coastal Andhra (12)</option>
          <option value="Rayalaseema">Rayalaseema (8)</option>
          <option value="Uttarandhra">Uttarandhra (6)</option>
        </select>
      </AdminFilterBar>

      {/* Districts Table */}
      <Card padding="none" className="rounded-md overflow-hidden shadow-2xs">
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
                const regClass =
                  regionBadgeClasses[district.geographicalRegion] ||
                  regionBadgeClasses["Coastal Andhra"];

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
                      <div
                        lang="te"
                        className="font-telugu text-text-muted text-xs"
                      >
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
                      <Pill variant="custom" className={regClass}>
                        {district.geographicalRegion}
                      </Pill>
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
                      <Pill
                        variant="custom"
                        className={`border-0 text-xs font-bold ${
                          district.templeCount > 0
                            ? "bg-status-verified-wash text-status-verified"
                            : "bg-surface-alt text-text-muted"
                        }`}
                      >
                        {district.templeCount}
                      </Pill>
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
      </Card>

      {/* Edit District Modal */}
      <AdminModal
        open={Boolean(editingDistrict)}
        onOpenChange={(open) => {
          if (!open) setEditingDistrict(null);
        }}
        title={
          editingDistrict
            ? `Edit District: ${editingDistrict.name.en} (${editingDistrict.name.te})`
            : "Edit District"
        }
        titleIcon={<MapPin size={20} className="text-accent" />}
        description="Update cultural summary, headquarters, and river networks"
        maxWidth={720}
      >
        {editingDistrict && (
          <AdminModalForm
            onSubmit={handleSave}
            onCancel={() => setEditingDistrict(null)}
            submitLabel="Save District"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Headquarters City">
                <input
                  type="text"
                  required
                  value={formData.headquarters || ""}
                  onChange={(e) =>
                    setFormData({ ...formData, headquarters: e.target.value })
                  }
                  className={fieldInputClass}
                />
              </Field>

              <Field label="Geographical Region">
                <select
                  value={formData.geographicalRegion}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      geographicalRegion: e.target.value as any,
                    })
                  }
                  className={fieldSelectClass}
                >
                  <option value="Coastal Andhra">Coastal Andhra</option>
                  <option value="Rayalaseema">Rayalaseema</option>
                  <option value="Uttarandhra">Uttarandhra</option>
                </select>
              </Field>
            </div>

            <Field label="Major River Networks (comma separated)">
              <input
                type="text"
                value={riversInput}
                onChange={(e) => setRiversInput(e.target.value)}
                placeholder="e.g. Godavari, Vasishta, Vainateya, Gautami"
                className={fieldInputClass}
              />
            </Field>

            <Field label="Cultural & Heritage Summary (English)" required>
              <textarea
                rows={4}
                required
                value={formData.culturalSummary || ""}
                onChange={(e) =>
                  setFormData({ ...formData, culturalSummary: e.target.value })
                }
                className={fieldTextareaClass}
              />
            </Field>

            <Field label="Cultural & Heritage Summary (Telugu)">
              <textarea
                rows={3}
                lang="te"
                value={formData.culturalSummaryTe || ""}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    culturalSummaryTe: e.target.value,
                  })
                }
                className={`${fieldTextareaClass} font-telugu`}
              />
            </Field>

            <Field label="Historical Significance & Dynasty Associations">
              <input
                type="text"
                value={formData.historicalSignificance || ""}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    historicalSignificance: e.target.value,
                  })
                }
                className={fieldInputClass}
              />
            </Field>
          </AdminModalForm>
        )}
      </AdminModal>
    </div>
  );
}
