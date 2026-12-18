"use client";

import { useEffect, useState } from "react";
import { X, ArrowUpRight } from "lucide-react";
import styles from "./atlas-sheets.module.css";

interface SavedSheetProps {
  open: boolean;
  onClose: () => void;
  savedTempleIds: Set<string>;
  onSelectTemple: (districtSlug: string, templeId: string) => void;
  onRemoveSave: (templeId: string) => void;
  locale: "en" | "te";
}

interface SavedTemple {
  id: string;
  slug: string;
  name: string;
  nameTe: string | null;
  locality: string;
  districtName: string;
  districtSlug: string;
  districtNameTe: string | null;
}

export function SavedSheet({
  open,
  onClose,
  savedTempleIds,
  onSelectTemple,
  onRemoveSave,
  locale,
}: SavedSheetProps) {
  const [savedTemples, setSavedTemples] = useState<SavedTemple[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) return;
    const ids = Array.from(savedTempleIds);
    if (ids.length === 0) {
      setSavedTemples([]);
      return;
    }
    let cancelled = false;
    setLoading(true);
    // DB-backed: fetch each saved temple via /api/v1/temples/{id} (honest — unpublished returns 404 and is skipped)
    Promise.all(
      ids.map(async (id) => {
        try {
          const r = await fetch(`/api/v1/temples/${encodeURIComponent(id)}`, {
            headers: { accept: "application/json" },
          });
          if (!r.ok) return null;
          const j = await r.json();
          const t: any = j.data || j;
          const data = t.temple || t;
          if (!data || !data.id) return null;
          // defensive shape handling — supports multiple API response shapes
          return {
            id: String(data.id),
            slug: String(data.slug || data.canonical_slug || data.id),
            name: String(data.name?.primary || data.name_en || data.slug || data.id),
            nameTe: data.name?.local || data.name_te || null,
            locality: String(data.locality?.en || data.locality_en || data.locality || ""),
            districtName: String(data.district?.name || data.districtName || ""),
            districtSlug: String(data.district?.slug || data.districtSlug || ""),
            districtNameTe: data.district?.localName || data.districtNameTe || null,
          } as SavedTemple;
        } catch {
          return null;
        }
      })
    )
      .then((results) => {
        if (cancelled) return;
        const filtered = results.filter(Boolean) as SavedTemple[];
        // defensive dedupe by id (ALIAS_IDS semantics preserved via id dedupe)
        const seen = new Set<string>();
        const deduped: SavedTemple[] = [];
        for (const s of filtered) {
          if (seen.has(s.id)) continue;
          seen.add(s.id);
          deduped.push(s);
        }
        setSavedTemples(deduped);
        setLoading(false);
      })
      .catch(() => {
        if (!cancelled) {
          setSavedTemples([]);
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [open, savedTempleIds]);

  return (
    <aside
      className={`${styles.sheet} ${styles.savedSheet}${open ? ` ${styles.open}` : ""}`}
      aria-label="Saved places"
    >
      <div className={styles.sheetHandle} aria-hidden="true" />
      <div className={styles.savedHeader}>
        <h2>{locale === "en" ? "Saved places" : "దాచిన ప్రదేశాలు"}</h2>
        <button
          type="button"
          onClick={onClose}
          aria-label={locale === "en" ? "Close saved places" : "మూసివేయి"}
          className={styles.savedClose}
        >
          <X size={20} />
        </button>
      </div>

      {loading ? (
        <p className={styles.savedMessage}>
          {locale === "en" ? "Loading saved places…" : "దాచిన ప్రదేశాలు లోడ్ అవుతున్నాయి…"}
        </p>
      ) : savedTemples.length === 0 ? (
        <p className={styles.savedMessage}>
          {Array.from(savedTempleIds).length === 0
            ? locale === "en"
              ? "No temples saved yet. Use the bookmark icon on any temple record to save it."
              : "ఇంకా ఏ ఆలయాలు దాచబడలేదు."
            : locale === "en"
            ? "Saved records not yet published or no longer available. They will appear when published."
            : "దాచిన రికార్డులు ఇంకా ప్రచురించబడలేదు."}
        </p>
      ) : (
        <div className={styles.savedList}>
          {savedTemples.map((t) => (
            <div key={t.id} className={styles.savedItem}>
              <button
                type="button"
                className={styles.savedRow}
                onClick={() => {
                  onSelectTemple(t.districtSlug, t.slug || t.id);
                  onClose();
                }}
              >
                <span className={styles.savedRowBody}>
                  <strong className={styles.savedRowTitle}>
                    {locale === "en" ? t.name : t.nameTe ?? t.name}
                  </strong>
                  <small className={styles.savedRowMeta}>
                    {t.locality} · {locale === "en" ? t.districtName : t.districtNameTe ?? t.districtName}
                  </small>
                </span>
                <ArrowUpRight size={16} className={styles.savedRowArrow} />
              </button>
              <button
                type="button"
                onClick={() => onRemoveSave(t.id)}
                aria-label="Remove saved temple"
                title="Remove"
                className={styles.savedRemove}
              >
                <X size={14} />
              </button>
            </div>
          ))}
        </div>
      )}
    </aside>
  );
}
