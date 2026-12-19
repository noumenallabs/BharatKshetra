"use client";

import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import useSWR from "swr";
import { EvidenceRibbon } from "@/components/evidence/evidence-ribbon";
import {
  Clock3,
  Accessibility,
  TrainFront,
  Shirt,
  MapPin,
  Landmark,
  Mountain,
  Waves,
  Trees,
  Building2,
  Navigation,
} from "lucide-react";
import { Glyph, type GlyphName } from "@/components/glyphs/glyph";
import {
  fetchTempleRecord,
  getEvidenceLane,
  getEvidenceLaneLabel,
  getHistoryProvenanceCopy,
  getTempleDrawerErrorCopy,
  mapFacilitiesToLabels,
} from "@/lib/domain/public-display";
import {
  buildCorrectionHref,
  type CorrectionCategory,
} from "@/lib/corrections-helpers";
import {
  formatFacilityStatus,
  normalizeTempleFacilities,
  normalizeTempleFestivals,
  normalizeTempleMedia,
  normalizeTempleRelatedRoutes,
  normalizeTempleVisit,
  type TempleFacility,
  type TempleFestival,
  type TempleMediaItem,
  type TempleRelatedRoute,
  type TempleVisit,
} from "@/lib/domain/temple-detail";

const TAB_CORRECTION_CATEGORY: Record<
  "overview" | "history" | "speciality" | "visit",
  CorrectionCategory
> = {
  overview: "sthala_purana",
  history: "epigraphy",
  speciality: "architecture",
  visit: "logistics",
};

const fetcher = (url: string) => fetchTempleRecord(url);

const ICON_MAP: Record<string, typeof Mountain> = {
  mountain: Mountain,
  waves: Waves,
  trees: Trees,
  "building-2": Building2,
};

/** Network mark from the record slug; untagged records use the generic temple glyph. */
function networkGlyphFor(slug: string): GlyphName {
  const s = slug.toLowerCase();
  if (s.includes("jyotirlinga")) return "jyotirlinga";
  if (s.includes("divya")) return "divyadesam";
  if (s.includes("shakti") || s.includes("peetha")) return "shakti";
  return "temple";
}

const NETWORK_LABEL: Partial<Record<GlyphName, string>> = {
  jyotirlinga: "Jyotirlinga",
  divyadesam: "Divya Desam",
  shakti: "Shakti Peetha",
};

/** Evidence kind -> glyph and colour token (record / interpretation / tradition lanes). */
function claimEvidence(kind: string): { glyph: GlyphName; color: string } {
  const lane = getEvidenceLane(kind);
  return { glyph: lane.glyph, color: lane.color };
}

interface TempleDrawerProps {
  templeId: string | null;
  open: boolean;
  onClose: () => void;
  locale: "en" | "te";
  savedTempleIds: Set<string>;
  onToggleSave: (templeId: string) => void;
}

interface DrawerTemple {
  id: string;
  slug: string;
  stateSlug: string;
  lat: number | null;
  lng: number | null;
  name: string;
  nameTe: string | null;
  locality: string;
  districtName: string;
  districtSlug: string;
  districtNameTe: string | null;
  deity: string;
  deityTe: string | null;
  setting: string;
  settingIcon: "mountain" | "waves" | "building-2" | "trees";
  overview: string;
  history: Array<{
    kind: string;
    label: string;
    text: string;
    periodLabel?: string | null;
    confidence: string;
  }>;
  specialities: string[];
  features: string[];
  facilities: TempleFacility[];
  media: TempleMediaItem[];
  festivals: TempleFestival[];
  relatedRoutes: TempleRelatedRoute[];
  visit: TempleVisit;
  sourceStatus: string;
  /** How the record's public content is backed; absent on legacy fixtures = governed. */
  evidenceTier?: "source_attributed" | "community_attributed" | "governed";
  /** Coordinate trust: precise = surveyed, otherwise the pin is indicative. */
  locationAccuracy: "precise" | "approximate" | "unverified";
}

export function TempleDrawer({
  templeId,
  open,
  onClose,
  locale,
  savedTempleIds,
  onToggleSave,
}: TempleDrawerProps) {
  const [activeTab, setActiveTab] = useState<
    "overview" | "history" | "speciality" | "visit"
  >("overview");
  const drawerRef = useRef<HTMLElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const [shareStatus, setShareStatus] = useState<"idle" | "copied" | "error">(
    "idle",
  );

  useEffect(() => {
    setShareStatus("idle");
  }, [templeId]);

  const {
    data: rawData,
    error,
    isLoading,
    isValidating,
    mutate,
  } = useSWR(
    open && templeId
      ? `/api/v1/temples/${encodeURIComponent(templeId)}?locale=${locale}`
      : null,
    fetcher,
    { dedupingInterval: 30000, keepPreviousData: true },
  );

  const loading = isLoading;

  const temple = useMemo<DrawerTemple | null>(() => {
    if (!open || !templeId) return null;
    let data: any = null;
    if (rawData) {
      const payload = rawData as Record<string, any>;
      const t: any = payload.data || payload;
      data = t.temple || t;
    }
    if (!data || !data.id) return null;
    const settingsArr: any[] = Array.isArray(data.settings)
      ? data.settings
      : [];
    const firstSetting =
      settingsArr[0]?.name || settingsArr[0] || data.setting || "Town";
    let icon: DrawerTemple["settingIcon"] = "building-2";
    const low = String(firstSetting).toLowerCase();
    if (low.includes("hill") || low.includes("mountain")) icon = "mountain";
    else if (
      low.includes("river") ||
      low.includes("coast") ||
      low.includes("water")
    )
      icon = "waves";
    else if (low.includes("forest") || low.includes("tree")) icon = "trees";
    else if (data.settings?.[0]?.icon) {
      const ic = String(data.settings[0].icon).toLowerCase();
      if (ic.includes("mountain")) icon = "mountain";
      else if (ic.includes("waves") || ic.includes("water")) icon = "waves";
      else if (ic.includes("tree")) icon = "trees";
    }

    const traditions: any[] = Array.isArray(data.traditions)
      ? data.traditions
      : [];
    const primaryTrad = traditions.find((x: any) => x.primary) || traditions[0];
    const rawDeity = primaryTrad?.name || data.tradition || "";
    const deity =
      String(rawDeity).trim().toLowerCase() === "unknown"
        ? ""
        : String(rawDeity).trim();
    const deityTe = primaryTrad?.name_te || null;

    let overviewText: string =
      data.overview?.summary || data.summary_en || data.overview || "";
    if (typeof overviewText === "string") {
      overviewText = overviewText.replace(
        /\bin [0-9a-f]{8} district\b/gi,
        data.district?.name || data.districtName
          ? `in ${data.district?.name || data.districtName} district`
          : "in India",
      );
      if (
        /cataloged via\s+[\w-]+/i.test(overviewText) ||
        /admission track:\s*[\w_]+/i.test(overviewText)
      ) {
        const placeName =
          data.district?.name ||
          data.districtName ||
          data.locality?.en ||
          data.locality_en ||
          "India";
        const tName = data.name?.primary || data.name_en || "This temple";
        overviewText = `${tName} is a documented heritage shrine located in ${placeName}.`;
      }
    }

    let sourceStatusText = "Documented";
    if (typeof data.sourceStatus === "object" && data.sourceStatus !== null) {
      sourceStatusText = (data.sourceStatus as any).status || "Documented";
    } else if (
      typeof data.source_status === "object" &&
      data.source_status !== null
    ) {
      sourceStatusText = (data.source_status as any).status || "Documented";
    } else if (
      typeof data.sourceStatus === "string" &&
      data.sourceStatus &&
      data.sourceStatus !== "[object Object]"
    ) {
      sourceStatusText = data.sourceStatus;
    } else if (
      typeof data.source_status === "string" &&
      data.source_status &&
      data.source_status !== "[object Object]"
    ) {
      sourceStatusText = data.source_status;
    }

    const claims: any[] = Array.isArray(data.claims) ? data.claims : [];
    const history =
      claims.length > 0
        ? claims.map((c: any) => {
            const kind = String(c.kind || "oral_tradition");
            return {
              kind,
              label: getEvidenceLaneLabel(kind, locale),
              text: String(c.text || ""),
              periodLabel: c.periodLabel ?? c.period_label ?? null,
              confidence: String(c.confidence || "low"),
            };
          })
        : [];

    const specsRaw: any[] = Array.isArray(data.specialities)
      ? data.specialities
      : Array.isArray(data.specialities)
        ? data.specialities
        : [];
    const specialities: string[] =
      specsRaw.length > 0
        ? specsRaw
            .map((s: any) => String(s.text_en || s.text || s.description || ""))
            .filter(Boolean)
        : Array.isArray(data.specialities)
          ? data.specialities.map((s: any) => String(s))
          : [];

    const primaryName = String(
      data.name?.primary || data.name_en || data.slug || data.id,
    );
    const rawFacilities = data.facilities || data.temple_facilities || [];
    const facilities = normalizeTempleFacilities(rawFacilities, locale);
    const features: string[] = mapFacilitiesToLabels(rawFacilities, locale);
    const media = normalizeTempleMedia(data.media || [], primaryName, locale);
    const festivals = normalizeTempleFestivals(data.festivals || []);
    const relatedRoutes = normalizeTempleRelatedRoutes(
      data.relatedRoutes || [],
      locale,
    );
    const visit = normalizeTempleVisit(data, facilities, locale);

    const latVal = data.location?.latitude ?? data.latitude ?? data.lat;
    const lngVal = data.location?.longitude ?? data.longitude ?? data.lng;
    const mapped: DrawerTemple = {
      id: String(data.id),
      slug: String(data.slug || data.canonical_slug || data.id),
      stateSlug: String(
        data.state?.slug ||
          data.stateSlug ||
          data.state_slug ||
          "andhra-pradesh",
      ),
      lat: typeof latVal === "number" ? latVal : null,
      lng: typeof lngVal === "number" ? lngVal : null,
      name: primaryName,
      nameTe: data.name?.local || data.name_te || null,
      locality: String(
        data.locality?.en || data.locality_en || data.locality || "",
      ),
      districtName: String(data.district?.name || data.districtName || ""),
      districtSlug: String(data.district?.slug || data.districtSlug || ""),
      districtNameTe: data.district?.localName || data.districtNameTe || null,
      deity: String(deity),
      deityTe: deityTe ? String(deityTe) : null,
      setting: String(firstSetting),
      settingIcon: icon,
      overview: String(overviewText),
      history,
      specialities: specialities.length > 0 ? specialities : [],
      features,
      facilities,
      media,
      festivals,
      relatedRoutes,
      visit,
      sourceStatus: sourceStatusText,
      evidenceTier: data.evidenceTier || data.evidence_tier || undefined,
      locationAccuracy:
        data.location?.accuracy === "precise"
          ? "precise"
          : data.location?.accuracy === "approximate"
            ? "approximate"
            : "unverified",
    };
    return mapped;
  }, [rawData, open, templeId, locale]);

  useEffect(() => {
    if (open) {
      previousFocusRef.current = document.activeElement as HTMLElement | null;
      document.body.style.overflow = "hidden";
      requestAnimationFrame(() => {
        drawerRef.current?.focus();
      });
    } else {
      document.body.style.overflow = "";
      previousFocusRef.current?.focus?.();
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  const handleClose = useCallback(() => {
    setActiveTab("overview");
    onClose();
  }, [onClose]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === "Escape") {
        handleClose();
        return;
      }
      if (e.key === "Tab" && drawerRef.current) {
        const focusables = drawerRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])',
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    },
    [handleClose],
  );

  const [mounted, setMounted] = useState(open);

  useEffect(() => {
    if (open) {
      setMounted(true);
    } else if (mounted) {
      const timer = setTimeout(() => {
        setMounted(false);
      }, 260);
      return () => clearTimeout(timer);
    }
  }, [open, mounted]);

  if (!mounted && !open) return null;

  if (loading) {
    return (
      <aside
        className="drawer open"
        role="dialog"
        aria-label="Loading temple details"
        onKeyDown={handleKeyDown}
      >
        <div
          style={{
            padding: 24,
            color: "var(--color-soft-stone)",
            textAlign: "center",
          }}
        >
          {locale === "en"
            ? "Loading temple record…"
            : "ఆలయ రికార్డు లోడ్ అవుతోంది…"}
        </div>
      </aside>
    );
  }

  if (error || !temple) {
    const errorCopy = getTempleDrawerErrorCopy(error, locale);
    return (
      <aside
        ref={drawerRef}
        tabIndex={-1}
        className="drawer open"
        role="dialog"
        aria-modal="true"
        aria-label={errorCopy.ariaLabel}
        onKeyDown={handleKeyDown}
        onPointerDown={(e) => e.stopPropagation()}
      >
        <div className="drawer-photo">
          <span className="drawer-kicker">
            <Glyph name="temple" size={18} />
          </span>
          <div className="drawer-actions">
            <button
              type="button"
              className="drawer-close"
              onClick={handleClose}
              aria-label={errorCopy.closeLabel}
            >
              <Glyph name="close" size={18} />
            </button>
          </div>
        </div>
        <div style={{ padding: 24 }}>
          <h2
            style={{
              fontSize: 16,
              color: "var(--color-black-stone)",
              marginBottom: 8,
            }}
          >
            {errorCopy.title}
          </h2>
          <p
            style={{
              fontSize: 13,
              color: "var(--color-soft-stone)",
              lineHeight: 1.6,
            }}
          >
            {errorCopy.body}
          </p>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 16,
              marginTop: 16,
            }}
          >
            <button
              type="button"
              onClick={() => void mutate()}
              disabled={isValidating}
              style={{
                padding: "8px 14px",
                borderRadius: 3,
                border: "1px solid var(--color-bk-verm)",
                background: "var(--color-bk-verm)",
                color: "var(--color-bk-sheet)",
                fontSize: 13,
                fontWeight: 600,
                cursor: isValidating ? "wait" : "pointer",
                opacity: isValidating ? 0.7 : 1,
              }}
            >
              {errorCopy.retryLabel}
            </button>
            <button
              type="button"
              onClick={handleClose}
              style={{
                color: "var(--color-bk-verm)",
                background: "transparent",
                border: 0,
                textDecoration: "underline",
                cursor: "pointer",
                fontSize: 13,
              }}
            >
              {errorCopy.closeLabel}
            </button>
          </div>
        </div>
      </aside>
    );
  }

  const isSaved = Boolean(
    (templeId && savedTempleIds.has(templeId)) ||
    (temple.id && savedTempleIds.has(temple.id)) ||
    (temple.slug && savedTempleIds.has(temple.slug)),
  );

  const SettingIcon = ICON_MAP[temple.settingIcon] || Landmark;
  const networkGlyph = networkGlyphFor(temple.slug);
  const networkLabel = NETWORK_LABEL[networkGlyph] ?? temple.setting;
  const handleShare = async () => {
    const url = window.location.href;
    try {
      if (typeof navigator.share === "function") {
        await navigator.share({ title: temple.name, url });
        return;
      }
      if (!navigator.clipboard?.writeText) {
        throw new Error("Clipboard unavailable");
      }
      await navigator.clipboard.writeText(url);
      setShareStatus("copied");
      setTimeout(() => setShareStatus("idle"), 3000);
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        return;
      }
      setShareStatus("error");
      setTimeout(() => setShareStatus("idle"), 3500);
    }
  };
  const hasKnownDeity = Boolean(
    temple.deity && temple.deity.toLowerCase() !== "unknown",
  );
  const districtLabel =
    locale === "en"
      ? temple.districtName
      : (temple.districtNameTe ?? temple.districtName);
  const locationLabel =
    temple.locality &&
    districtLabel &&
    temple.locality.trim().toLowerCase() === districtLabel.trim().toLowerCase()
      ? districtLabel
      : [temple.locality, districtLabel].filter(Boolean).join(" · ");

  const mapsUrl =
    temple.lat != null && temple.lng != null
      ? `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${temple.lat},${temple.lng}`)}`
      : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${temple.name} ${temple.locality}`)}`;

  return (
    <aside
      ref={drawerRef}
      tabIndex={-1}
      className={`drawer ${open ? "open" : ""}`}
      role="dialog"
      aria-modal="true"
      aria-label={`${temple.name} details`}
      onKeyDown={handleKeyDown}
      onPointerDown={(e) => e.stopPropagation()}
    >
      <div className="drawer-handle" aria-hidden="true" />
      <div className="drawer-photo">
        <span className="drawer-kicker">
          <Glyph
            name={networkGlyph}
            size={18}
            style={{ color: "var(--color-bk-ink-3)", flexShrink: 0 }}
          />
          <span>{networkLabel}</span>
        </span>

        <div className="drawer-actions">
          <button
            type="button"
            className="drawer-back-btn"
            onClick={handleClose}
            aria-label={
              locale === "en" ? "Back to district" : "జిల్లాకు తిరిగి వెళ్ళు"
            }
            title={
              locale === "en" ? "Back to district" : "జిల్లాకు తిరిగి వెళ్ళు"
            }
            style={{
              width: 44,
              height: 44,
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              border: "1px solid var(--color-bk-rule)",
              background: "var(--color-bk-sheet)",
              color: "var(--color-bk-ink)",
              borderRadius: 3,
              cursor: "pointer",
            }}
          >
            <Glyph name="back" size={18} />
          </button>
          <button
            type="button"
            className={`save ${isSaved ? "saved" : ""}`}
            onClick={() => onToggleSave(temple.slug || temple.id)}
            aria-pressed={isSaved}
            aria-label={
              isSaved
                ? locale === "en"
                  ? "Remove from saved"
                  : "దాచిన వాటి నుండి తీసివేయి"
                : locale === "en"
                  ? "Save"
                  : "ఆలయాన్ని దాచండి"
            }
            title={
              isSaved
                ? locale === "en"
                  ? "Saved"
                  : "దాచినది"
                : locale === "en"
                  ? "Save temple"
                  : "ఆలయాన్ని దాచండి"
            }
          >
            <Glyph
              name="save"
              size={18}
              style={{ fill: isSaved ? "currentColor" : "none" }}
            />
          </button>
          <button
            type="button"
            className="save"
            onClick={handleShare}
            aria-label={
              shareStatus === "copied"
                ? locale === "en"
                  ? "Link copied"
                  : "లింక్ కాపీ చేయబడింది"
                : locale === "en"
                  ? "Share"
                  : "పంచుకోండి"
            }
            title={
              shareStatus === "copied"
                ? locale === "en"
                  ? "Link copied"
                  : "లింక్ కాపీ చేయబడింది"
                : locale === "en"
                  ? "Share"
                  : "పంచుకోండి"
            }
          >
            <Glyph
              name={shareStatus === "copied" ? "check" : "share"}
              size={18}
            />
          </button>
          <button
            type="button"
            className="drawer-close"
            onClick={handleClose}
            aria-label={locale === "en" ? "Close" : "మూసివేయి"}
            title={locale === "en" ? "Close" : "మూసివేయి"}
          >
            <Glyph name="close" size={18} />
          </button>
        </div>
      </div>

      {shareStatus !== "idle" && (
        <div
          role="status"
          aria-live="polite"
          style={{
            padding: "6px 20px",
            fontSize: 12,
            fontWeight: 600,
            color:
              shareStatus === "copied" ? "#166534" : "var(--color-bk-verm)",
            background: shareStatus === "copied" ? "#f0fdf4" : "#fef2f2",
            borderBottom: "1px solid var(--color-bk-rule)",
          }}
        >
          {shareStatus === "copied"
            ? locale === "en"
              ? "Link copied to clipboard"
              : "లింక్ క్లిప్‌బోర్డ్‌కు కాపీ చేయబడింది"
            : locale === "en"
              ? "Could not copy link"
              : "లింక్ కాపీ కాలేదు"}
        </div>
      )}

      {temple.media.length > 0 && (
        <div className="drawer-hero-photo">
          <img
            src={temple.media[0].url}
            alt={temple.media[0].alt}
            loading="lazy"
          />
        </div>
      )}

      <div className="drawer-head">
        {locationLabel && <small>{locationLabel}</small>}
        <h2>
          {locale === "en" ? temple.name : (temple.nameTe ?? temple.name)}
        </h2>
        {locale === "en" && temple.nameTe && (
          <span className="drawer-name-native" lang="te">
            {temple.nameTe}
          </span>
        )}
        <p>
          {hasKnownDeity
            ? `${locale === "en" ? temple.deity : (temple.deityTe ?? temple.deity)} · ${temple.setting}`
            : `${temple.setting} ${locale === "en" ? "shrine" : "క్షేత్రం"}`}
        </p>
        <div className="drawer-ribbon">
          <EvidenceRibbon
            history={temple.history}
            width={400}
            caption={false}
          />
        </div>
        <a
          href={`/${temple.stateSlug}/temples/${temple.slug}`}
          className="drawer-primary"
        >
          {locale === "en" ? "View full page" : "పూర్తి పేజీ చూడండి"} →
        </a>
      </div>

      <div
        className="drawer-meta-row"
        style={{
          gridTemplateColumns: hasKnownDeity
            ? "repeat(3, 1fr)"
            : "repeat(2, 1fr)",
        }}
        aria-label="Temple setting, tradition, and locality"
      >
        <span>
          <SettingIcon
            size={15}
            style={{ color: "var(--color-bk-ink-3)", flexShrink: 0 }}
          />
          <b>{temple.setting}</b>
        </span>
        {hasKnownDeity && (
          <span>
            <Landmark
              size={15}
              style={{ color: "var(--color-bk-ink-3)", flexShrink: 0 }}
            />
            <b>
              {locale === "en"
                ? temple.deity
                : (temple.deityTe ?? temple.deity)}
            </b>
          </span>
        )}
        <span>
          <MapPin
            size={15}
            style={{ color: "var(--color-bk-ink-3)", flexShrink: 0 }}
          />
          <b>{temple.locality || districtLabel}</b>
        </span>
      </div>
      {temple.locationAccuracy !== "precise" && (
        <p
          className="drawer-accuracy-note"
          style={{
            fontSize: 12,
            fontStyle: "italic",
            opacity: 0.85,
            margin: "4px 0 0",
          }}
        >
          {locale === "en"
            ? "Map pin is indicative — exact location pending field verification."
            : "మ్యాప్ గుర్తు సూచనాత్మకమైనది — ఖచ్చితమైన స్థానం ధృవీకరణలో ఉంది."}{" "}
          <a
            href={buildCorrectionHref({
              templeId: temple.id,
              templeSlug: temple.slug,
              category: "coordinates",
            })}
            style={{
              color: "var(--color-bk-verm)",
              fontWeight: 600,
              fontStyle: "normal",
              textDecoration: "underline",
              textUnderlineOffset: "2px",
            }}
          >
            {locale === "en" ? "Suggest an edit" : "సవరణ సూచించండి"}
          </a>
        </p>
      )}

      <div
        className="tabs"
        role="tablist"
        aria-label="Temple information"
        onKeyDown={(e) => {
          const order = ["overview", "history", "speciality", "visit"] as const;
          const idx = order.indexOf(activeTab);
          if (e.key === "ArrowRight") {
            e.preventDefault();
            const next = order[(idx + 1) % order.length];
            setActiveTab(next);
            document.getElementById(`drawer-tab-${next}`)?.focus();
          } else if (e.key === "ArrowLeft") {
            e.preventDefault();
            const prev = order[(idx - 1 + order.length) % order.length];
            setActiveTab(prev);
            document.getElementById(`drawer-tab-${prev}`)?.focus();
          } else if (e.key === "Home") {
            e.preventDefault();
            setActiveTab(order[0]);
            document.getElementById(`drawer-tab-${order[0]}`)?.focus();
          } else if (e.key === "End") {
            e.preventDefault();
            setActiveTab(order[order.length - 1]);
            document
              .getElementById(`drawer-tab-${order[order.length - 1]}`)
              ?.focus();
          }
        }}
        style={{
          display: "flex",
          overflowX: "auto",
          scrollbarWidth: "none",
          WebkitOverflowScrolling: "touch",
          scrollSnapType: "x mandatory",
          gap: 8,
        }}
      >
        <button
          id="drawer-tab-overview"
          className="tab"
          type="button"
          role="tab"
          aria-selected={activeTab === "overview"}
          aria-controls="drawer-panel-overview"
          tabIndex={activeTab === "overview" ? 0 : -1}
          onClick={() => setActiveTab("overview")}
          style={{
            whiteSpace: "nowrap",
            scrollSnapAlign: "start",
            flexShrink: 0,
          }}
        >
          {locale === "en" ? "Overview" : "అవలోకనం"}
        </button>
        <button
          id="drawer-tab-history"
          className="tab"
          type="button"
          role="tab"
          aria-selected={activeTab === "history"}
          aria-controls="drawer-panel-history"
          tabIndex={activeTab === "history" ? 0 : -1}
          onClick={() => setActiveTab("history")}
          style={{
            whiteSpace: "nowrap",
            scrollSnapAlign: "start",
            flexShrink: 0,
          }}
        >
          {locale === "en" ? "History" : "చరిత్ర"}
        </button>
        <button
          id="drawer-tab-speciality"
          className="tab"
          type="button"
          role="tab"
          aria-selected={activeTab === "speciality"}
          aria-controls="drawer-panel-speciality"
          tabIndex={activeTab === "speciality" ? 0 : -1}
          onClick={() => setActiveTab("speciality")}
          style={{
            whiteSpace: "nowrap",
            scrollSnapAlign: "start",
            flexShrink: 0,
          }}
        >
          {locale === "en" ? "Speciality" : "విశిష్టత"}
        </button>
        <button
          id="drawer-tab-visit"
          className="tab"
          type="button"
          role="tab"
          aria-selected={activeTab === "visit"}
          aria-controls="drawer-panel-visit"
          tabIndex={activeTab === "visit" ? 0 : -1}
          onClick={() => setActiveTab("visit")}
          style={{
            whiteSpace: "nowrap",
            scrollSnapAlign: "start",
            flexShrink: 0,
          }}
        >
          {locale === "en" ? "Visit" : "సందర్శన"}
        </button>
      </div>

      <article className="drawer-body">
        {activeTab === "overview" && (
          <div
            id="drawer-panel-overview"
            role="tabpanel"
            aria-labelledby="drawer-tab-overview"
          >
            <span className="section-label">
              {locale === "en" ? "Living tradition" : "జీవించే సంప్రదాయం"}
            </span>
            <h3>
              {locale === "en"
                ? "Place, practice, and setting"
                : "స్థలం, ఆచారం మరియు పరిసరాలు"}
            </h3>
            {temple.overview ? (
              <p>{temple.overview}</p>
            ) : (
              <p style={{ color: "var(--color-soft-stone)", fontSize: 13 }}>
                {locale === "en"
                  ? "No overview published yet."
                  : "అవలోకనం ఇంకా ప్రచురించబడలేదు."}{" "}
                <a
                  href={buildCorrectionHref({
                    templeId: temple.id,
                    templeSlug: temple.slug,
                    category: "sthala_purana",
                  })}
                  style={{
                    color: "var(--color-bk-verm)",
                    fontWeight: 600,
                    textDecoration: "underline",
                    textUnderlineOffset: "2px",
                  }}
                >
                  {locale === "en" ? "Suggest an edit" : "సవరణ సూచించండి"}
                </a>
              </p>
            )}

            {(hasKnownDeity || temple.specialities[1]) && (
              <div className="ruled">
                {hasKnownDeity && (
                  <div className="ruled-row">
                    <strong>
                      {locale === "en"
                        ? "Deity / tradition"
                        : "దేవత / సంప్రదాయం"}
                    </strong>
                    <span>
                      {locale === "en"
                        ? temple.deity
                        : (temple.deityTe ?? temple.deity)}
                    </span>
                  </div>
                )}
                {temple.specialities[1] && (
                  <div className="ruled-row">
                    <strong>
                      {locale === "en" ? "Notable ritual" : "ప్రధాన ఆచారం"}
                    </strong>
                    <span>{temple.specialities[1]}</span>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {activeTab === "history" && (
          <div
            id="drawer-panel-history"
            role="tabpanel"
            aria-labelledby="drawer-tab-history"
          >
            <span className="section-label">
              {locale === "en" ? "Recorded history" : "చారిత్రక ఆధారాలు"}
            </span>
            <h3>
              {locale === "en"
                ? "Evidence kept in layers"
                : "ఆధారాల వారీగా వర్గీకరణ"}
            </h3>
            <p>{getHistoryProvenanceCopy(locale)}</p>

            <div className="ruled">
              {temple.history.length === 0 ? (
                <p style={{ color: "var(--color-soft-stone)", fontSize: 13 }}>
                  {locale === "en"
                    ? "No history claims published for this temple yet."
                    : "ఈ ఆలయానికి చరిత్ర వివరాలు ఇంకా ప్రచురించబడలేదు."}{" "}
                  <a
                    href={buildCorrectionHref({
                      templeId: temple.id,
                      templeSlug: temple.slug,
                      category: "epigraphy",
                    })}
                    style={{
                      color: "var(--color-bk-verm)",
                      fontWeight: 600,
                      textDecoration: "underline",
                      textUnderlineOffset: "2px",
                    }}
                  >
                    {locale === "en" ? "Suggest an edit" : "సవరణ సూచించండి"}
                  </a>
                </p>
              ) : (
                temple.history.map((h, i) => (
                  <div key={`${h.kind}-${h.label}-${i}`} className="ruled-row">
                    <strong>
                      <span
                        className="claim-kind"
                        style={{ color: "var(--color-bk-ink-2)" }}
                      >
                        <Glyph
                          name={claimEvidence(h.kind).glyph}
                          size={16}
                          style={{
                            color: claimEvidence(h.kind).color,
                            flexShrink: 0,
                          }}
                        />
                        {h.label}
                      </span>
                    </strong>
                    <span>{h.text}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {activeTab === "speciality" && (
          <div
            id="drawer-panel-speciality"
            role="tabpanel"
            aria-labelledby="drawer-tab-speciality"
          >
            <span className="section-label">
              {locale === "en" ? "Living tradition" : "ప్రత్యేకతలు"}
            </span>
            <h3>
              {locale === "en"
                ? "What makes this place distinctive"
                : "ఈ క్షేత్ర విశిష్టత"}
            </h3>

            <div className="ruled">
              {temple.specialities.length === 0 ? (
                <p style={{ color: "var(--color-soft-stone)", fontSize: 13 }}>
                  {locale === "en"
                    ? "No specialities published yet."
                    : "విశిష్టతలు ఇంకా ప్రచురించబడలేదు."}{" "}
                  <a
                    href={buildCorrectionHref({
                      templeId: temple.id,
                      templeSlug: temple.slug,
                      category: "architecture",
                    })}
                    style={{
                      color: "var(--color-bk-verm)",
                      fontWeight: 600,
                      textDecoration: "underline",
                      textUnderlineOffset: "2px",
                    }}
                  >
                    {locale === "en" ? "Suggest an edit" : "సవరణ సూచించండి"}
                  </a>
                </p>
              ) : (
                temple.specialities.map((item, i) => (
                  <div
                    key={`spec-${i}-${item.slice(0, 24)}`}
                    className="ruled-row"
                  >
                    <strong>
                      {locale === "en"
                        ? `Distinctive 0${i + 1}`
                        : `విశేషం 0${i + 1}`}
                    </strong>
                    <span>{item}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {activeTab === "visit" && (
          <div
            id="drawer-panel-visit"
            role="tabpanel"
            aria-labelledby="drawer-tab-visit"
          >
            <span className="section-label">
              {locale === "en" ? "Visit window" : "సందర్శన సమయాలు"}
            </span>
            <h3>
              {locale === "en" ? "Practical guidance" : "సందర్శకుల మార్గదర్శి"}
            </h3>

            <div className="facts">
              <div className="fact">
                <Clock3 size={16} />
                <div className="fact-content">
                  <small>{locale === "en" ? "Morning" : "ఉదయం"}</small>
                  <strong className="font-tabular">
                    {temple.visit.morning ??
                      (locale === "en"
                        ? "Not yet verified"
                        : "ఇంకా ధృవీకరించబడలేదు")}
                  </strong>
                </div>
              </div>
              <div className="fact">
                <Clock3 size={16} />
                <div className="fact-content">
                  <small>{locale === "en" ? "Evening" : "సాయంత్రం"}</small>
                  <strong className="font-tabular">
                    {temple.visit.evening ??
                      (locale === "en"
                        ? "Not yet verified"
                        : "ఇంకా ధృవీకరించబడలేదు")}
                  </strong>
                </div>
              </div>
              <div className="fact">
                <MapPin size={16} />
                <div className="fact-content">
                  <small>
                    {locale === "en" ? "Best visit window" : "అనుకూల సమయం"}
                  </small>
                  <strong>
                    {temple.visit.bestWindow ??
                      (locale === "en"
                        ? "Check with temple office"
                        : "ఆలయ కార్యాలయాన్ని సంప్రదించండి")}
                  </strong>
                </div>
              </div>
              <div className="fact">
                <Accessibility size={16} />
                <div className="fact-content">
                  <small>{locale === "en" ? "Accessibility" : "సౌలభ్యం"}</small>
                  <strong>
                    {temple.visit.accessibility ??
                      (locale === "en"
                        ? "Contact temple for accessibility info"
                        : "సౌలభ్య సమాచారం కోసం సంప్రదించండి")}
                  </strong>
                </div>
              </div>
            </div>

            {temple.visit.scheduleNotice && (
              <p
                className={`drawer-schedule-notice font-tabular${
                  temple.visit.scheduleStatus === "stale" ||
                  temple.visit.scheduleStatus === "disputed"
                    ? " is-warn"
                    : ""
                }`}
              >
                {temple.visit.scheduleNotice}
              </p>
            )}

            {temple.facilities.length > 0 && (
              <div
                className="drawer-facilities"
                aria-label={locale === "en" ? "Facilities" : "సౌకర్యాలు"}
              >
                {temple.facilities.map((facility, idx) => {
                  const statusKey = String(facility.status || "unknown")
                    .trim()
                    .toLowerCase();
                  return (
                    <span
                      key={facility.id || `${facility.slug}-${idx}`}
                      className={`drawer-facility-badge${statusKey === "limited" ? " is-limited" : ""}`}
                      title={facility.note || undefined}
                    >
                      <span>{facility.name}</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {formatFacilityStatus(facility.status, locale)}
                      </span>
                    </span>
                  );
                })}
              </div>
            )}

            <div className="ruled" style={{ marginTop: "16px" }}>
              {temple.visit.notes && (
                <div className="ruled-row">
                  <strong>
                    {locale === "en" ? "Schedule notes" : "సమయ గమనికలు"}
                  </strong>
                  <span>{temple.visit.notes}</span>
                </div>
              )}
              {temple.visit.etiquette && (
                <div className="ruled-row">
                  <strong>
                    <Shirt
                      size={14}
                      style={{
                        display: "inline",
                        marginRight: "6px",
                        verticalAlign: "middle",
                      }}
                    />
                    {locale === "en" ? "Dress / etiquette" : "వస్త్రధారణ"}
                  </strong>
                  <span>{temple.visit.etiquette}</span>
                </div>
              )}
              {temple.visit.transport && (
                <div className="ruled-row">
                  <strong>
                    <TrainFront
                      size={14}
                      style={{
                        display: "inline",
                        marginRight: "6px",
                        verticalAlign: "middle",
                      }}
                    />
                    {locale === "en" ? "Nearest transport" : "రవాణా"}
                  </strong>
                  <span>{temple.visit.transport}</span>
                </div>
              )}
              {!temple.visit.notes &&
                !temple.visit.etiquette &&
                !temple.visit.transport && (
                  <p style={{ color: "var(--color-soft-stone)", fontSize: 13 }}>
                    {locale === "en"
                      ? "No visit guidance published yet."
                      : "సందర్శన మార్గదర్శి ఇంకా ప్రచురించబడలేదు."}{" "}
                    <a
                      href={buildCorrectionHref({
                        templeId: temple.id,
                        templeSlug: temple.slug,
                        category: "logistics",
                      })}
                      style={{
                        color: "var(--color-bk-verm)",
                        fontWeight: 600,
                        textDecoration: "underline",
                        textUnderlineOffset: "2px",
                      }}
                    >
                      {locale === "en" ? "Suggest an edit" : "సవరణ సూచించండి"}
                    </a>
                  </p>
                )}
            </div>

            <a
              className="open-route"
              href={mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "8px",
                cursor: "pointer",
                textDecoration: "none",
              }}
            >
              <Navigation size={16} />
              {locale === "en"
                ? "Directions in Google Maps"
                : "గూగుల్ మ్యాప్స్‌లో మార్గం"}
            </a>
          </div>
        )}
      </article>

      <footer
        className="source"
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 8,
          flexWrap: "wrap",
        }}
      >
        <div className="drawer-tier">
          {temple.evidenceTier && temple.evidenceTier !== "governed" ? (
            <>
              <Glyph
                name={
                  temple.evidenceTier === "community_attributed"
                    ? "tradition"
                    : "inscription"
                }
                size={16}
                style={{
                  color:
                    temple.evidenceTier === "community_attributed"
                      ? "var(--color-ev-tradition)"
                      : "var(--color-ev-inscription)",
                  flexShrink: 0,
                }}
              />
              <span>
                {locale === "en"
                  ? temple.evidenceTier === "community_attributed"
                    ? "Community-sourced"
                    : "Source-attributed"
                  : temple.evidenceTier === "community_attributed"
                    ? "సంఘ-ఆధారిత"
                    : "మూల-ఆధారిత"}
              </span>
            </>
          ) : (
            <Glyph
              name="check"
              size={16}
              style={{ color: "var(--color-bk-ink-3)", flexShrink: 0 }}
            />
          )}
          <span>
            {locale === "en"
              ? `Status: ${temple.sourceStatus}`
              : `స్థితి: ${temple.sourceStatus}`}
          </span>
        </div>
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 14,
            flexWrap: "wrap",
          }}
        >
          <a
            href={buildCorrectionHref({
              templeId: temple.id,
              templeSlug: temple.slug,
              category: TAB_CORRECTION_CATEGORY[activeTab],
            })}
            style={{
              color: "var(--color-bk-ink-2)",
              fontWeight: 600,
              textDecoration: "underline",
              textUnderlineOffset: "2px",
            }}
          >
            {locale === "en" ? "Suggest an edit" : "సవరణ సూచించండి"}
          </a>
          <a
            href={`/${temple.stateSlug}/temples/${temple.slug}`}
            style={{
              color: "var(--color-bk-verm)",
              fontWeight: 600,
              textDecoration: "none",
            }}
          >
            {locale === "en" ? "Full Documentation →" : "పూర్తి వివరాలు →"}
          </a>
        </div>
      </footer>
    </aside>
  );
}
