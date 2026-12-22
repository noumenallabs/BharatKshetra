"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { X, ArrowUpRight, CalendarRange } from "lucide-react";
import { SheetDialog, SheetDialogTitle } from "@/components/ui/sheet-dialog";
import { TeluguText } from "@/components/ui/telugu-text";
import { InlineFeedbackBanner } from "@/components/feedback/InlineFeedbackBanner";
import { useSavedPlaces } from "@/context/SavedPlacesContext";
import { detectLocalLang } from "@/lib/i18n/local-script";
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
  nameLocalLang: string | null;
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
  const te = locale === "te";
  const { registerTempleIdentity } = useSavedPlaces();
  const [retryTick, setRetryTick] = useState(0);
  const [fetchState, setFetchState] = useState<{
    key: string;
    temples: SavedTemple[];
    error: boolean;
  }>({ key: "", temples: [], error: false });

  const ids = Array.from(savedTempleIds);
  const requestKey =
    open && ids.length > 0 ? `${retryTick}:${ids.join(",")}` : "";

  useEffect(() => {
    if (!requestKey) return;
    let cancelled = false;

    let failedCount = 0;
    Promise.all(
      ids.map(async (id) => {
        try {
          const r = await fetch(`/api/v1/temples/${encodeURIComponent(id)}`, {
            headers: { accept: "application/json" },
          });
          if (r.status === 404) return null;
          if (!r.ok) {
            failedCount += 1;
            return null;
          }
          const j = await r.json();
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const t: any = j.data || j;
          const data = t.temple || t;
          if (!data || !data.id) return null;
          const localName: string | null =
            data.name?.local || data.name_local || data.name_te || null;
          const localLang: string | null = localName
            ? (data.name?.localLang ??
              data.name_local_lang ??
              detectLocalLang(
                localName,
                data.state?.slug || data.stateSlug || null,
              ))
            : null;
          return {
            id: String(data.id),
            slug: String(data.slug || data.canonical_slug || data.id),
            name: String(
              data.name?.primary || data.name_en || data.slug || data.id,
            ),
            nameTe: localName,
            nameLocalLang: localLang,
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
          failedCount += 1;
          return null;
        }
      }),
    )
      .then((results) => {
        if (cancelled) return;
        const filtered = results.filter(Boolean) as SavedTemple[];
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
        setFetchState({
          key: requestKey,
          temples: deduped,
          error: failedCount > 0 && deduped.length === 0,
        });
      })
      .catch(() => {
        if (!cancelled) {
          setFetchState({
            key: requestKey,
            temples: [],
            error: true,
          });
        }
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [requestKey, registerTempleIdentity]);

  const savedTemples =
    requestKey && fetchState.key === requestKey ? fetchState.temples : [];
  const loadError =
    Boolean(requestKey) && fetchState.key === requestKey && fetchState.error;
  const loading = Boolean(requestKey) && fetchState.key !== requestKey;

  return (
    <SheetDialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
      visuallyHiddenTitle={false}
      contentClassName={`${styles.sheet} ${styles.savedSheet}${open ? ` ${styles.open}` : ""}`}
    >
      <div className={styles.sheetHandle} aria-hidden="true" />
      <div className={styles.savedHeader}>
        <SheetDialogTitle asChild>
          <h2 lang={te ? "te" : undefined}>
            {te ? "దాచిన ప్రదేశాలు" : "Saved places"}
          </h2>
        </SheetDialogTitle>
        <button
          type="button"
          lang={te ? "te" : undefined}
          onClick={onClose}
          aria-label={te ? "మూసివేయి" : "Close saved places"}
          className={`${styles.savedClose} bk-icon-button`}
        >
          <X size={20} />
        </button>
      </div>

      {loading ? (
        <p lang={te ? "te" : undefined} className={styles.savedMessage}>
          {te ? "దాచిన ప్రదేశాలు లోడ్ అవుతున్నాయి…" : "Loading saved places…"}
        </p>
      ) : loadError ? (
        <div className="p-2" lang={te ? "te" : undefined}>
          <InlineFeedbackBanner
            variant="error"
            title={
              te
                ? "దాచిన ప్రదేశాలను లోడ్ చేయలేకపోయాము"
                : "Could not load saved places"
            }
            message={
              te
                ? "దయచేసి కాసేపటి తర్వాత మళ్లీ ప్రయత్నించండి."
                : "A temporary issue prevented loading your saved temples."
            }
            actionLabel={te ? "మళ్లీ ప్రయత్నించండి" : "Try again"}
            onAction={() => setRetryTick((n) => n + 1)}
          />
        </div>
      ) : savedTemples.length === 0 ? (
        <p lang={te ? "te" : undefined} className={styles.savedMessage}>
          {Array.from(savedTempleIds).length === 0
            ? te
              ? "ఇంకా ఏ ఆలయాలు దాచబడలేదు."
              : "No temples saved yet. Use the bookmark icon on any temple record to save it."
            : te
              ? "దాచిన రికార్డులు ఇంకా ప్రచురించబడలేదు."
              : "Saved records not yet published or no longer available. They will appear when published."}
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
                    {te && t.nameLocalLang === "te" && t.nameTe ? (
                      <TeluguText>{t.nameTe}</TeluguText>
                    ) : (
                      t.name
                    )}
                  </strong>
                  <small className={styles.savedRowMeta}>
                    {t.locality} ·{" "}
                    {te && t.districtNameTe ? (
                      <TeluguText>{t.districtNameTe}</TeluguText>
                    ) : (
                      t.districtName
                    )}
                  </small>
                </span>
                <ArrowUpRight size={16} className={styles.savedRowArrow} />
              </button>
              <button
                type="button"
                lang={te ? "te" : undefined}
                onClick={() => onRemoveSave(t.slug || t.id)}
                aria-label={
                  te ? "దాచిన ఆలయాన్ని తొలగించు" : "Remove saved temple"
                }
                title={te ? "తొలగించు" : "Remove"}
                className={styles.savedRemove}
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
          borderTop: "1px solid var(--color-border)",
        }}
      >
        <Link
          href="/saved"
          onClick={onClose}
          lang={te ? "te" : undefined}
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: "8px",
            width: "100%",
            padding: "10px 14px",
            borderRadius: "var(--radius-sm)",
            background: "var(--color-accent)",
            color: "var(--color-surface)",
            fontSize: "13px",
            fontWeight: 600,
            textDecoration: "none",
          }}
        >
          <CalendarRange size={15} />
          <span>
            {te ? "పూర్తి యాత్రా ప్రణాళిక తెరవండి" : "Open full planner"}
          </span>
          <ArrowUpRight size={14} />
        </Link>
      </div>
    </SheetDialog>
  );
}
