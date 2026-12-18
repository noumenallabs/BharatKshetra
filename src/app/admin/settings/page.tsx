"use client";

import React, { useState } from "react";
import { Settings, Save, Globe, Database, ShieldAlert } from "lucide-react";
import { NotSavedNotice } from "@/app/admin/ui";

export default function AdminSettingsPage() {
  const [coverageThreshold, setCoverageThreshold] = useState(2);
  const [defaultLocale, setDefaultLocale] = useState("en");

  // There is no settings endpoint yet, so the form must not pretend to save.
  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-stone-900">
          State Configuration & Atlas Settings
        </h1>
        <p className="text-sm text-stone-500 mt-0.5">
          Configure admission gates, localization defaults, and publication thresholds.
        </p>
      </div>

      <NotSavedNotice>
        These settings aren&rsquo;t connected to the server yet. Changing them here does nothing to the live atlas.
      </NotSavedNotice>

      <form onSubmit={handleSave} className="space-y-6">
        <div
          className="p-5 bg-white rounded-sm border shadow-2xs space-y-4"
          style={{ borderColor: "var(--color-light-sandalwood)" }}
        >
          <h2 className="text-sm font-bold uppercase tracking-wider text-stone-900 flex items-center gap-2">
            <Globe size={16} style={{ color: "var(--color-kumkum)" }} />
            <span>State & Localization Governance</span>
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block font-semibold text-stone-700 mb-1">State Entity</label>
              <input
                type="text"
                disabled
                lang="te"
                value="Andhra Pradesh (ఆంధ్రప్రదేశ్)"
                className="w-full px-3 py-2 bg-stone-100 border rounded-xs font-medium text-stone-600"
                style={{ borderColor: "var(--color-light-sandalwood)" }}
              />
            </div>

            <div>
              <label className="block font-semibold text-stone-700 mb-1">Default Locale</label>
              <select
                value={defaultLocale}
                onChange={(e) => setDefaultLocale(e.target.value)}
                className="w-full px-3 py-2 bg-white border rounded-xs font-medium text-stone-800"
                style={{ borderColor: "var(--color-light-sandalwood)" }}
              >
                <option value="en">English (Primary Catalog)</option>
                <option value="te" lang="te">
                  Telugu (తెలుగు)
                </option>
              </select>
            </div>
          </div>
        </div>

        <div
          className="p-5 bg-white rounded-sm border shadow-2xs space-y-4"
          style={{ borderColor: "var(--color-light-sandalwood)" }}
        >
          <h2 className="text-sm font-bold uppercase tracking-wider text-stone-900 flex items-center gap-2">
            <Database size={16} style={{ color: "var(--color-aged-brass)" }} />
            <span>District Admission & Coverage Thresholds</span>
          </h2>

          <div className="text-xs space-y-3">
            <div>
              <label className="block font-semibold text-stone-700 mb-1">
                Minimum Verified Records Per District for Public Beta
              </label>
              <input
                type="number"
                min="1"
                max="10"
                value={coverageThreshold}
                onChange={(e) => setCoverageThreshold(Number(e.target.value))}
                className="w-32 px-3 py-1.5 bg-white border rounded-xs font-medium text-stone-800"
                style={{ borderColor: "var(--color-light-sandalwood)" }}
              />
              <p className="text-[11px] text-stone-500 mt-1">
                Current requirement: minimum 2 verified records per district across all 26 Andhra Pradesh districts.
              </p>
            </div>
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled
            title="Saving settings isn't built yet"
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-xs shadow-2xs text-white opacity-50 cursor-not-allowed"
            style={{ backgroundColor: "var(--color-kumkum)" }}
          >
            <Save size={14} />
            <span>Save Configuration</span>
          </button>
        </div>
      </form>
    </div>
  );
}
