"use client";

import { useEffect, useState } from "react";
import { X, ArrowUpRight } from "lucide-react";
import { InlineErrorState } from "@/components/ui/inline-error-state";
import {
  partitionSavedFetchOutcomes,
  type SavedFetchOutcome,
} from "@/lib/http/fetch-error";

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
  const [failedCount, setFailedCount] = useState(0);
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    if (!open) return;
    const ids = Array.from(savedTempleIds);
    if (ids.length === 0) {
      setSavedTemples([]);
      setFailedCount(0);
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setFailedCount(0);
    // DB-backed: fetch each saved temple via /api/v1/temples/{id}; distinguish 404 (unpublished) from transient failures
    Promise.all(
      ids.map(async (id): Promise<SavedFetchOutcome<SavedTemple>> => {
        try {
          const r = await fetch(`/api/v1/temples/${encodeURIComponent(id)}`, {
            headers: { accept: "application/json" },
          });
          if (r.status === 404) return { status: "missing", id };
          if (!r.ok) return { status: "transient", id };
          const j = await r.json();
          const t: any = j.data || j;
          const data = t.temple || t;
          if (!data || !data.id) return { status: "missing", id };
          // defensive shape handling — supports multiple API response shapes
          return {
            status: "ok",
            id,
            item: {
              id: String(data.id),
              slug: String(data.slug || data.canonical_slug || data.id),
              name: String(data.name?.primary || data.name_en || data.slug || data.id),
              nameTe: data.name?.local || data.name_te || null,
              locality: String(data.locality?.en || data.locality_en || data.locality || ""),
              districtName: String(data.district?.name || data.districtName || ""),
              districtSlug: String(data.district?.slug || data.districtSlug || ""),
              districtNameTe: data.district?.localName || data.districtNameTe || null,
            },
          };
        } catch {
          return { status: "transient", id };
        }
      })
    )
      .then((outcomes) => {
        if (cancelled) return;
        const { items, failedIds } = partitionSavedFetchOutcomes(
          outcomes,
          (item) => item.id
        );
        setSavedTemples(items);
        setFailedCount(failedIds.length);
        setLoading(false);
      })
      .catch(() => {
        if (!cancelled) {
          setSavedTemples([]);
          setFailedCount(ids.length);
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [open, savedTempleIds, retryCount]);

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
        <p style={{ marginTop: "12px", color: "var(--color-soft-stone)", fontSize: 13 }}>
          {locale === "en" ? "Loading saved places…" : "దాచిన ప్రదేశాలు లోడ్ అవుతున్నాయి…"}
        </p>
      ) : (
        <>
          {failedCount > 0 && (
            <div style={{ marginTop: "12px" }}>
              <InlineErrorState
                compact
                locale={locale}
                title={
                  locale === "en"
                    ? "Could not load all saved places"
                    : "దాచిన ప్రదేశాలు అన్నీ లోడ్ కాలేదు"
                }
                description={
                  locale === "en"
                    ? "A temporary connection issue stopped your saved places from loading. Your saved list is safe."
                    : "తాత్కాలిక కనెక్షన్ సమస్య ఏర్పడింది. మీ దాచిన జాబితా సురక్షితంగా ఉంది."
                }
                onRetry={() => setRetryCount((c) => c + 1)}
                isRetrying={loading}
              />
            </div>
          )}

          {savedTemples.length === 0 ? (
            failedCount === 0 && (
              <p style={{ marginTop: "12px", color: "var(--color-soft-stone)" }}>
                {savedTempleIds.size === 0
                  ? locale === "en"
                    ? "No temples saved yet. Use the bookmark icon on any temple record to save it."
                    : "ఇంకా ఏ ఆలయాలు దాచబడలేదు."
                  : locale === "en"
                    ? "Saved records not yet published or no longer available. They will appear when published."
                    : "దాచిన రికార్డులు ఇంకా ప్రచురించబడలేదు."}
              </p>
            )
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
                        {locale === "en" ? t.name : t.nameTe ?? t.name}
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
                        {t.locality} · {locale === "en" ? t.districtName : t.districtNameTe ?? t.districtName}
                      </small>
                    </span>
                    <ArrowUpRight size={16} style={{ color: "var(--color-black-stone)", flexShrink: 0, marginRight: "4px" }} />
                  </button>
                  <button
                    type="button"
                    onClick={() => onRemoveSave(t.id)}
                    aria-label="Remove saved temple"
                    title="Remove"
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
        </>
      )}
    </aside>
  );
}
