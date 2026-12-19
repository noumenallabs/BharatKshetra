"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { X, ArrowUpRight, CalendarRange } from "lucide-react";
import { useSavedPlaces } from "@/context/SavedPlacesContext";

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
  const { registerTempleIdentity } = useSavedPlaces();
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
            name: String(
              data.name?.primary || data.name_en || data.slug || data.id,
            ),
            nameTe: data.name?.local || data.name_te || null,
            locality: String(
              data.locality?.en || data.locality_en || data.locality || "",
            ),
            districtName: String(
              data.district?.name || data.districtName || "",
            ),
            districtSlug: String(
              data.district?.slug || data.districtSlug || "",
            ),
            districtNameTe:
              data.district?.localName || data.districtNameTe || null,
          } as SavedTemple;
        } catch {
          return null;
        }
      }),
    )
      .then((results) => {
        if (cancelled) return;
        const filtered = results.filter(Boolean) as SavedTemple[];
        // defensive dedupe by id (ALIAS_IDS semantics preserved via id dedupe)
        const seen = new Set<string>();
        const deduped: SavedTemple[] = [];
        for (const s of filtered) {
          if (s.id && s.slug && s.id !== s.slug) {
            registerTempleIdentity(s.id, s.slug);
          }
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
  }, [open, savedTempleIds, registerTempleIdentity]);

  return (
    <aside
      className={`sheet saved-sheet ${open ? "open" : ""}`}
      aria-label="Saved places"
    >
      <div className="sheet-handle" aria-hidden="true" />
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <h2>{locale === "en" ? "Saved places" : "దాచిన ప్రదేశాలు"}</h2>
        <button
          type="button"
          onClick={onClose}
          aria-label={locale === "en" ? "Close saved places" : "మూసివేయి"}
          style={{
            background: "transparent",
            border: "0",
            color: "var(--color-black-stone)",
            padding: 4,
            cursor: "pointer",
          }}
        >
          <X size={20} />
        </button>
      </div>

      {loading ? (
        <p
          style={{
            marginTop: "12px",
            color: "var(--color-soft-stone)",
            fontSize: 13,
          }}
        >
          {locale === "en"
            ? "Loading saved places…"
            : "దాచిన ప్రదేశాలు లోడ్ అవుతున్నాయి…"}
        </p>
      ) : savedTemples.length === 0 ? (
        <p style={{ marginTop: "12px", color: "var(--color-soft-stone)" }}>
          {Array.from(savedTempleIds).length === 0
            ? locale === "en"
              ? "No temples saved yet. Use the bookmark icon on any temple record to save it."
              : "ఇంకా ఏ ఆలయాలు దాచబడలేదు."
            : locale === "en"
              ? "Saved records not yet published or no longer available. They will appear when published."
              : "దాచిన రికార్డులు ఇంకా ప్రచురించబడలేదు."}
        </p>
      ) : (
        <div className="saved-list" style={{ marginTop: "12px" }}>
          {savedTemples.map((t) => (
            <div
              key={t.id}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                borderBottom: "1px solid var(--color-light-sandalwood)",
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
                      color: "var(--color-black-stone)",
                      display: "block",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {locale === "en" ? t.name : (t.nameTe ?? t.name)}
                  </strong>
                  <small
                    style={{
                      color: "var(--color-soft-stone)",
                      fontSize: "11px",
                      display: "block",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {t.locality} ·{" "}
                    {locale === "en"
                      ? t.districtName
                      : (t.districtNameTe ?? t.districtName)}
                  </small>
                </span>
                <ArrowUpRight
                  size={16}
                  style={{
                    color: "var(--color-black-stone)",
                    flexShrink: 0,
                    marginRight: "4px",
                  }}
                />
              </button>
              <button
                type="button"
                onClick={() => onRemoveSave(t.slug || t.id)}
                aria-label={
                  locale === "en"
                    ? "Remove saved temple"
                    : "దాచిన ఆలయాన్ని తీసివేయి"
                }
                title={locale === "en" ? "Remove" : "తీసివేయి"}
                style={{
                  background: "transparent",
                  border: "0",
                  color: "var(--color-soft-stone)",
                  cursor: "pointer",
                  padding: "4px",
                }}
              >
                <X size={14} />
              </button>
            </div>
          ))}
        </div>
      )}
      <div
        style={{
          marginTop: "14px",
          paddingTop: "12px",
          borderTop: "1px solid var(--color-light-sandalwood)",
        }}
      >
        <Link
          href="/saved"
          onClick={onClose}
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: "8px",
            width: "100%",
            padding: "10px 14px",
            borderRadius: "4px",
            background: "var(--color-kumkum)",
            color: "#ffffff",
            fontSize: "13px",
            fontWeight: 600,
            textDecoration: "none",
          }}
        >
          <CalendarRange size={15} />
          <span>
            {locale === "en"
              ? "Open full planner"
              : "పూర్తి యాత్రా ప్రణాళిక తెరవండి"}
          </span>
          <ArrowUpRight size={14} />
        </Link>
      </div>
    </aside>
  );
}
