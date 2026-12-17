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
        <h1 className="text-2xl font-bold tracking-tight text-[var(--color-text-primary)]">
          State Configuration & Atlas Settings
        </h1>
        <p className="text-sm text-[var(--color-text-muted)] mt-0.5">
          Configure admission gates, localization defaults, and publication thresholds.
        </p>
      </div>

      <NotSavedNotice>
        These settings aren&rsquo;t connected to the server yet. Changing them here does nothing to the live atlas.
      </NotSavedNotice>

      <form onSubmit={handleSave} className="space-y-6">
        <div
          className="p-5 bg-[var(--color-surface)] rounded-sm border shadow-2xs space-y-4"
          style={{ borderColor: "var(--color-border)" }}
        >
          <h2 className="text-sm font-bold uppercase tracking-wider text-[var(--color-text-primary)] flex items-center gap-2">
            <Globe size={16} style={{ color: "var(--color-accent)" }} />
            <span>State & Localization Governance</span>
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block font-semibold text-[var(--color-text-secondary)] mb-1">State Entity</label>
              <input
                type="text"
                disabled
                value="Andhra Pradesh (ఆంధ్రప్రదేశ్)"
                className="w-full px-3 py-2 bg-[var(--color-surface-alt)] border rounded-xs font-medium text-[var(--color-text-muted)]"
                style={{ borderColor: "var(--color-border)" }}
              />
            </div>

            <div>
              <label className="block font-semibold text-[var(--color-text-secondary)] mb-1">Default Locale</label>
              <select
                value={defaultLocale}
                onChange={(e) => setDefaultLocale(e.target.value)}
                className="w-full px-3 py-2 bg-[var(--color-surface)] border rounded-xs font-medium text-[var(--color-text-primary)]"
                style={{ borderColor: "var(--color-border)" }}
              >
                <option value="en">English (Primary Catalog)</option>
                <option value="te">Telugu (తెలుగు)</option>
              </select>
            </div>
          </div>
        </div>

        <div
          className="p-5 bg-[var(--color-surface)] rounded-sm border shadow-2xs space-y-4"
          style={{ borderColor: "var(--color-border)" }}
        >
          <h2 className="text-sm font-bold uppercase tracking-wider text-[var(--color-text-primary)] flex items-center gap-2">
            <Database size={16} style={{ color: "var(--color-brass)" }} />
            <span>District Admission & Coverage Thresholds</span>
          </h2>

          <div className="text-xs space-y-3">
            <div>
              <label className="block font-semibold text-[var(--color-text-secondary)] mb-1">
                Minimum Verified Records Per District for Public Beta
              </label>
              <input
                type="number"
                min="1"
                max="10"
                value={coverageThreshold}
                onChange={(e) => setCoverageThreshold(Number(e.target.value))}
                className="w-32 px-3 py-1.5 bg-[var(--color-surface)] border rounded-xs font-medium text-[var(--color-text-primary)]"
                style={{ borderColor: "var(--color-border)" }}
              />
              <p className="text-[11px] text-[var(--color-text-muted)] mt-1">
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
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-xs shadow-2xs text-[var(--color-text-inverse)] opacity-50 cursor-not-allowed"
            style={{ backgroundColor: "var(--color-accent)" }}
          >
            <Save size={14} />
            <span>Save Configuration</span>
          </button>
        </div>
      </form>
    </div>
  );
}
