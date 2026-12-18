"use client";

import { useEffect, useRef, useState } from "react";
import { Glyph } from "@/components/glyphs/glyph";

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
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open) return;
    const previouslyFocused =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    closeBtnRef.current?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        onCloseRef.current();
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      if (previouslyFocused && previouslyFocused.isConnected) {
        previouslyFocused.focus();
      }
    };
  }, [open]);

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

  const te = locale === "te";

  return (
    <aside
      className={`sheet saved-sheet ${open ? "open" : ""}`}
      aria-label={te ? "దాచిన ప్రదేశాలు" : "Saved places"}
    >
      <div className="sheet-handle" aria-hidden="true" />
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <h2>{te ? "దాచిన ప్రదేశాలు" : "Saved places"}</h2>
        <button
          ref={closeBtnRef}
          type="button"
          onClick={onClose}
          aria-label={te ? "దాచిన ప్రదేశాలు మూసివేయి" : "Close saved places"}
          style={{
            background: "transparent",
            border: "0",
            color: "var(--color-text-primary)",
            padding: 4,
            cursor: "pointer",
          }}
        >
          <Glyph name="close" size={20} />
        </button>
      </div>

      {loading ? (
        <p style={{ marginTop: "12px", color: "var(--color-text-secondary)", fontSize: 13 }}>
          {te ? "దాచిన ప్రదేశాలు లోడ్ అవుతున్నాయి…" : "Loading saved places…"}
        </p>
      ) : savedTemples.length === 0 ? (
        <p style={{ marginTop: "12px", color: "var(--color-text-secondary)" }}>
          {Array.from(savedTempleIds).length === 0
            ? te
              ? "ఇంకా ఏ ఆలయాలు దాచబడలేదు. ఆలయ రికార్డులో బుక్‌మార్క్ గుర్తును నొక్కి దాచండి."
              : "No temples saved yet. Use the bookmark icon on any temple record to save it."
            : te
              ? "దాచిన రికార్డులు ఇంకా ప్రచురించబడలేదు."
              : "Saved records not yet published or no longer available. They will appear when published."}
        </p>
      ) : (
        <div className="saved-list" style={{ marginTop: "12px" }}>
          {savedTemples.map((t) => {
            const districtLabel = te ? t.districtNameTe ?? t.districtName : t.districtName;
            const metaText = [t.locality.trim(), districtLabel.trim()].filter(Boolean).join(" · ");
            return (
              <div
                key={t.id}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  borderBottom: "1px solid var(--color-border)",
                  padding: "8px 0",
                }}
              >
                <button
                  type="button"
                  className="saved-row"
                  style={{
                    flex: 1,
                    minWidth: 0,
                    background: "transparent",
                    border: "0",
                    textAlign: "left",
                    cursor: "pointer",
                    padding: 0,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: "8px",
                  }}
                  onClick={() => {
                    onSelectTemple(t.districtSlug, t.slug || t.id);
                    onClose();
                  }}
                >
                  <span style={{ minWidth: 0, flex: 1 }}>
                    <strong
                      style={{
                        fontSize: "13px",
                        color: "var(--color-text-primary)",
                        display: "block",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {te ? t.nameTe ?? t.name : t.name}
                    </strong>
                    {metaText && (
                      <small
                        style={{
                          color: "var(--color-text-secondary)",
                          fontSize: "11px",
                          display: "block",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {metaText}
                      </small>
                    )}
                  </span>
                  <Glyph
                    name="arrow"
                    size={16}
                    style={{
                      color: "var(--color-text-primary)",
                      flexShrink: 0,
                      marginRight: "4px",
                      transform: "rotate(-45deg)",
                    }}
                  />
                </button>
                <button
                  type="button"
                  onClick={() => onRemoveSave(t.id)}
                  aria-label={te ? "దాచిన ఆలయాన్ని తొలగించు" : "Remove saved temple"}
                  title={te ? "తొలగించు" : "Remove"}
                  style={{
                    background: "transparent",
                    border: "0",
                    color: "var(--color-text-secondary)",
                    cursor: "pointer",
                    padding: "4px",
                  }}
                >
                  <Glyph name="close" size={14} />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </aside>
  );
}
