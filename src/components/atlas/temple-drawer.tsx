"use client";

import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import useSWR from "swr";
import { EvidenceRibbon } from "@/components/evidence/evidence-ribbon";
import { LiveStatusPill } from "@/components/visit/live-status-pill";
import { SheetDialog, SheetDialogTitle } from "@/components/ui/sheet-dialog";
import { TeluguText } from "@/components/ui/telugu-text";
import { InlineFeedbackBanner } from "@/components/feedback/InlineFeedbackBanner";
import { TEMPLE_DRAWER_LOADING_TITLE_TE } from "@/lib/feedback/ingest-messages";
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
import { buildSingleStopDirectionsUrl } from "@/lib/geo/google-maps";
import {
  buildNearbyTemplesApiUrl,
  DEFAULT_NEARBY_LIMIT,
  normalizeNearbyTemplesResponse,
} from "@/lib/domain/nearby-temples";
import { formatDistance } from "@/lib/geo/distance";
import { detectLocalLang } from "@/lib/i18n/local-script";
import styles from "./temple-drawer.module.css";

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
  onSelectTemple?: (
    templeSlug: string,
    coords?: [number, number] | null,
  ) => void;
}

interface DrawerTemple {
  id: string;
  slug: string;
  stateSlug: string;
  lat: number | null;
  lng: number | null;
  name: string;
  nameTe: string | null;
  nameLocalLang: string | null;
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
  onSelectTemple,
}: TempleDrawerProps) {
  const te = locale === "te";
  const [tabState, setTabState] = useState<{
    templeId: string | null;
    tab: "overview" | "history" | "speciality" | "visit";
  }>({ templeId, tab: "overview" });
  const activeTab = tabState.templeId === templeId ? tabState.tab : "overview";
  const setActiveTab = (
    tab: "overview" | "history" | "speciality" | "visit",
  ) => {
    setTabState({ templeId, tab });
  };
  const [shareState, setShareState] = useState<{
    templeId: string | null;
    status: "idle" | "copied" | "error";
  }>({ templeId, status: "idle" });
  const shareStatus =
    shareState.templeId === templeId ? shareState.status : "idle";
  const bodyRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (bodyRef.current) {
      bodyRef.current.scrollTop = 0;
    }
  }, [templeId]);

  const {
    data: rawData,
    error,
    isLoading,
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
      : [];
    const specialities: string[] =
      specsRaw.length > 0
        ? specsRaw
            .map((s: any) => String(s.text_en || s.text || s.description || ""))
            .filter(Boolean)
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
    const resolvedStateSlug = String(
      data.state?.slug || data.stateSlug || data.state_slug || "andhra-pradesh",
    );
    const localName: string | null =
      data.name?.local || data.name_local || data.name_te || null;
    const localLang: string | null = localName
      ? (data.name?.localLang ??
        data.name_local_lang ??
        detectLocalLang(localName, resolvedStateSlug))
      : null;
    const mapped: DrawerTemple = {
      id: String(data.id),
      slug: String(data.slug || data.canonical_slug || data.id),
      stateSlug: resolvedStateSlug,
      lat: typeof latVal === "number" ? latVal : null,
      lng: typeof lngVal === "number" ? lngVal : null,
      name: primaryName,
      nameTe: localName,
      nameLocalLang: localLang,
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

  const hasCoords =
    temple != null &&
    typeof temple.lat === "number" &&
    Number.isFinite(temple.lat) &&
    typeof temple.lng === "number" &&
    Number.isFinite(temple.lng);

  const nearbyKey =
    open && hasCoords && temple
      ? buildNearbyTemplesApiUrl(
          temple.lat as number,
          temple.lng as number,
          locale,
          DEFAULT_NEARBY_LIMIT + 1,
        )
      : null;

  const {
    data: nearbyRawData,
    error: nearbyError,
    isLoading: nearbyLoading,
  } = useSWR(nearbyKey, fetcher, {
    dedupingInterval: 60000,
    revalidateOnFocus: false,
  });

  const nearbyTemples = useMemo(
    () =>
      temple
        ? normalizeNearbyTemplesResponse(
            nearbyRawData,
            { id: temple.id, slug: temple.slug },
            DEFAULT_NEARBY_LIMIT,
          )
        : [],
    [nearbyRawData, temple],
  );

  const handleClose = useCallback(() => {
    setActiveTab("overview");
    onClose();
  }, [onClose]);

  if (!open) return null;

  const fetchError = error;
  const errorCopy = getTempleDrawerErrorCopy(fetchError, locale);
  const isNotFound = Boolean(
    fetchError &&
    String((fetchError as Error)?.message ?? fetchError).includes("404"),
  );
  const isSaved = Boolean(
    (templeId && savedTempleIds.has(templeId)) ||
    (temple?.id && savedTempleIds.has(temple.id)) ||
    (temple?.slug && savedTempleIds.has(temple.slug)),
  );

  const SettingIcon = temple
    ? ICON_MAP[temple.settingIcon] || Landmark
    : Landmark;
  const networkGlyph = temple ? networkGlyphFor(temple.slug) : "temple";
  const networkLabel = temple
    ? (NETWORK_LABEL[networkGlyph] ?? temple.setting)
    : "";

  const handleShare = async () => {
    if (!temple) return;
    const url = window.location.href;
    const currentId = templeId;
    const setStatusForCurrent = (
      status: "copied" | "error",
      delayMs: number,
    ) => {
      setShareState({ templeId: currentId, status });
      setTimeout(() => {
        setShareState((prev) =>
          prev.templeId === currentId
            ? { templeId: currentId, status: "idle" }
            : prev,
        );
      }, delayMs);
    };
    try {
      if (typeof navigator.share === "function") {
        await navigator.share({ title: temple.name, url });
        return;
      }
      if (!navigator.clipboard?.writeText) {
        throw new Error("Clipboard unavailable");
      }
      await navigator.clipboard.writeText(url);
      setStatusForCurrent("copied", 3000);
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        return;
      }
      setStatusForCurrent("error", 3500);
    }
  };

  const hasKnownDeity = Boolean(
    temple?.deity && temple.deity.toLowerCase() !== "unknown",
  );
  const districtLabel = temple
    ? locale === "en"
      ? temple.districtName
      : (temple.districtNameTe ?? temple.districtName)
    : "";
  const locationLabel = temple
    ? temple.locality &&
      districtLabel &&
      temple.locality.trim().toLowerCase() ===
        districtLabel.trim().toLowerCase()
      ? districtLabel
      : [temple.locality, districtLabel].filter(Boolean).join(" · ")
    : "";

  const mapsUrl = temple
    ? buildSingleStopDirectionsUrl({
        lat: temple.lat,
        lng: temple.lng,
        query: [temple.name, temple.locality].filter(Boolean).join(" "),
      })
    : null;

  return (
    <SheetDialog
      open={open}
      onOpenChange={(next) => {
        if (!next) handleClose();
      }}
      title={
        loading
          ? te
            ? TEMPLE_DRAWER_LOADING_TITLE_TE
            : "Loading temple details"
          : undefined
      }
      visuallyHiddenTitle={loading}
      contentClassName={`${styles.drawer}${open ? ` ${styles.open}` : ""}`}
      onPointerDown={(e) => e.stopPropagation()}
    >
      {loading ? (
        <>
          <div className={styles.photo}>
            <span className={styles.kicker}>
              <Glyph name="temple" size={18} />
            </span>
            <div className={styles.actions}>
              <button
                type="button"
                lang={te ? "te" : undefined}
                className={styles.closeBtn}
                onClick={handleClose}
                aria-label={te ? "మూసివేయి" : "Close"}
              >
                <Glyph name="close" size={18} />
              </button>
            </div>
          </div>
          <div lang={te ? "te" : undefined} className={styles.loadingBox}>
            {te ? "ఆలయ రికార్డు లోడ్ అవుతోంది…" : "Loading temple record…"}
          </div>
        </>
      ) : fetchError || !temple ? (
        <>
          <div className={styles.photo}>
            <span className={styles.kicker}>
              <Glyph name="temple" size={18} />
            </span>
            <div className={styles.actions}>
              <button
                type="button"
                lang={te ? "te" : undefined}
                className={styles.closeBtn}
                onClick={handleClose}
                aria-label={errorCopy.closeLabel}
              >
                <Glyph name="close" size={18} />
              </button>
            </div>
          </div>
          <div lang={te ? "te" : undefined} className={styles.errorBox}>
            <SheetDialogTitle asChild>
              <h2 lang={te ? "te" : undefined} className={styles.errorTitle}>
                {errorCopy.title}
              </h2>
            </SheetDialogTitle>
            {isNotFound ? (
              <p lang={te ? "te" : undefined} className={styles.errorText}>
                {errorCopy.body}
              </p>
            ) : (
              <InlineFeedbackBanner
                variant="error"
                title={errorCopy.title}
                message={errorCopy.body}
                actionLabel={errorCopy.retryLabel}
                onAction={() => {
                  void mutate();
                }}
              />
            )}
            <button
              type="button"
              lang={te ? "te" : undefined}
              onClick={handleClose}
              className={styles.errorClose}
            >
              {errorCopy.closeLabel}
            </button>
          </div>
        </>
      ) : (
        <>
          <div className={styles.handle} aria-hidden="true" />
          <div className={styles.photo}>
            <span className={styles.kicker}>
              <Glyph
                name={networkGlyph}
                size={18}
                className={styles.kickerIcon}
              />
              <span>{networkLabel}</span>
            </span>

            <div lang={te ? "te" : undefined} className={styles.actions}>
              <button
                type="button"
                className={styles.backBtn}
                onClick={handleClose}
                aria-label={
                  locale === "en"
                    ? "Back to district"
                    : "జిల్లాకు తిరిగి వెళ్ళు"
                }
                title={
                  locale === "en"
                    ? "Back to district"
                    : "జిల్లాకు తిరిగి వెళ్ళు"
                }
              >
                <Glyph name="back" size={18} />
              </button>
              <button
                type="button"
                className={`${styles.saveBtn}${isSaved ? ` ${styles.saveBtnSaved}` : ""}`}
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
                  className={isSaved ? styles.glyphFilled : undefined}
                />
              </button>
              <button
                type="button"
                className={styles.saveBtn}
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
                className={styles.closeBtn}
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
              lang={te ? "te" : undefined}
              style={{
                padding: "6px 20px",
                fontSize: 12,
                fontWeight: 600,
                color:
                  shareStatus === "copied"
                    ? "var(--color-status-verified)"
                    : "var(--color-accent)",
                background:
                  shareStatus === "copied"
                    ? "var(--color-canvas)"
                    : "var(--color-accent-soft)",
                borderBottom: "1px solid var(--color-border)",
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
            <div className={styles.drawerHeroPhoto}>
              <img
                src={temple.media[0].url}
                alt={temple.media[0].alt}
                loading="lazy"
              />
            </div>
          )}

          <div className={styles.head}>
            {locationLabel && <small>{locationLabel}</small>}
            <SheetDialogTitle asChild>
              <h2>
                {locale === "te" &&
                temple.nameLocalLang === "te" &&
                temple.nameTe ? (
                  <TeluguText>{temple.nameTe}</TeluguText>
                ) : (
                  temple.name
                )}
              </h2>
            </SheetDialogTitle>
            {temple.nameTe &&
              !(locale === "te" && temple.nameLocalLang === "te") && (
                <span
                  className={styles.nameNative}
                  lang={temple.nameLocalLang || undefined}
                >
                  {temple.nameTe}
                </span>
              )}
            <p lang={te ? "te" : undefined}>
              {hasKnownDeity
                ? `${locale === "en" ? temple.deity : (temple.deityTe ?? temple.deity)} · ${temple.setting}`
                : `${temple.setting} ${locale === "en" ? "shrine" : "క్షేత్రం"}`}
            </p>
            <div className={styles.ribbon}>
              <EvidenceRibbon
                history={temple.history}
                width={400}
                caption={false}
              />
            </div>
            <a
              lang={te ? "te" : undefined}
              href={`/${temple.stateSlug}/temples/${temple.slug}`}
              className={styles.primary}
            >
              {locale === "en" ? "View full page" : "పూర్తి పేజీ చూడండి"} →
            </a>
          </div>

          <div
            className={`${styles.metaRow}${hasKnownDeity ? "" : ` ${styles.metaRowTwo}`}`}
            aria-label="Temple setting, tradition, and locality"
          >
            <span>
              <SettingIcon size={15} />
              <b>{temple.setting}</b>
            </span>
            {hasKnownDeity && (
              <span>
                <Landmark size={15} />
                <b>
                  {locale === "en"
                    ? temple.deity
                    : (temple.deityTe ?? temple.deity)}
                </b>
              </span>
            )}
            <span>
              <MapPin size={15} />
              <b>{temple.locality || districtLabel}</b>
            </span>
          </div>
          {temple.locationAccuracy !== "precise" && (
            <p lang={te ? "te" : undefined} className={styles.accuracyNote}>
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
                  color: "var(--color-accent)",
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
            className={styles.tabs}
            lang={te ? "te" : undefined}
            role="tablist"
            aria-label="Temple information"
            onKeyDown={(e) => {
              const order = [
                "overview",
                "history",
                "speciality",
                "visit",
              ] as const;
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
          >
            <button
              id="drawer-tab-overview"
              className={styles.tab}
              type="button"
              role="tab"
              aria-selected={activeTab === "overview"}
              aria-controls="drawer-panel-overview"
              tabIndex={activeTab === "overview" ? 0 : -1}
              onClick={() => setActiveTab("overview")}
            >
              {locale === "en" ? "Overview" : "అవలోకనం"}
            </button>
            <button
              id="drawer-tab-history"
              className={styles.tab}
              type="button"
              role="tab"
              aria-selected={activeTab === "history"}
              aria-controls="drawer-panel-history"
              tabIndex={activeTab === "history" ? 0 : -1}
              onClick={() => setActiveTab("history")}
            >
              {locale === "en" ? "History" : "చరిత్ర"}
            </button>
            <button
              id="drawer-tab-speciality"
              className={styles.tab}
              type="button"
              role="tab"
              aria-selected={activeTab === "speciality"}
              aria-controls="drawer-panel-speciality"
              tabIndex={activeTab === "speciality" ? 0 : -1}
              onClick={() => setActiveTab("speciality")}
            >
              {locale === "en" ? "Speciality" : "విశిష్టత"}
            </button>
            <button
              id="drawer-tab-visit"
              className={styles.tab}
              type="button"
              role="tab"
              aria-selected={activeTab === "visit"}
              aria-controls="drawer-panel-visit"
              tabIndex={activeTab === "visit" ? 0 : -1}
              onClick={() => setActiveTab("visit")}
            >
              {locale === "en" ? "Visit" : "సందర్శన"}
            </button>
          </div>

          <article
            ref={bodyRef}
            lang={te ? "te" : undefined}
            className={styles.body}
          >
            {activeTab === "overview" && (
              <div
                id="drawer-panel-overview"
                role="tabpanel"
                aria-labelledby="drawer-tab-overview"
              >
                <span className={styles.sectionLabel}>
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
                  <p className={styles.emptyNote}>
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
                        color: "var(--color-accent)",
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
                  <div>
                    {hasKnownDeity && (
                      <div className={styles.ruledRow}>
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
                      <div className={styles.ruledRow}>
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
                <span className={styles.sectionLabel}>
                  {locale === "en" ? "Recorded history" : "చారిత్రక ఆధారాలు"}
                </span>
                <h3>
                  {locale === "en"
                    ? "Evidence kept in layers"
                    : "ఆధారాల వారీగా వర్గీకరణ"}
                </h3>
                <p>
                  {locale === "en"
                    ? "Published historical claims are organized to separate official record, scholarly interpretation, and oral tradition."
                    : getHistoryProvenanceCopy(locale)}
                </p>

                <div>
                  {temple.history.length === 0 ? (
                    <p className={styles.emptyNote}>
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
                          color: "var(--color-accent)",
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
                      <div
                        key={`${h.kind}-${h.label}-${i}`}
                        className={styles.ruledRow}
                      >
                        <strong>
                          <span className={styles.claimKind}>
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
                <span className={styles.sectionLabel}>
                  {locale === "en" ? "Living tradition" : "ప్రత్యేకతలు"}
                </span>
                <h3>
                  {locale === "en"
                    ? "What makes this place distinctive"
                    : "ఈ క్షేత్ర విశిష్టత"}
                </h3>

                <div>
                  {temple.specialities.length === 0 ? (
                    <p className={styles.emptyNote}>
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
                          color: "var(--color-accent)",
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
                        className={styles.ruledRow}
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
                <span className={styles.sectionLabel}>
                  {locale === "en" ? "Visit window" : "సందర్శన సమయాలు"}
                </span>
                <h3>
                  {locale === "en"
                    ? "Practical guidance"
                    : "సందర్శకుల మార్గదర్శి"}
                </h3>

                <div className={styles.drawerLiveStatusRow}>
                  <LiveStatusPill
                    verificationStatus={temple.visit.scheduleStatus}
                    expiresAt={temple.visit.expiresAt}
                    windows={temple.visit.weeklyWindows}
                    exceptions={temple.visit.exceptions}
                    evidenceTier={temple.evidenceTier}
                    timezone={temple.visit.timezone}
                    locale={locale}
                    variant="full"
                  />
                  {temple.visit.scheduleStatus === "verified" &&
                    temple.visit.scheduleNotice && (
                      <span
                        className={`${styles.drawerVerifiedMeta} font-tabular`}
                      >
                        {temple.visit.scheduleNotice}
                      </span>
                    )}
                </div>

                <div className={styles.facts}>
                  <div className={styles.fact}>
                    <Clock3 size={16} />
                    <div className={styles.factContent}>
                      <small>{locale === "en" ? "Morning" : "ఉదయం"}</small>
                      <strong className="font-tabular">
                        {temple.visit.morning ??
                          (locale === "en"
                            ? "Not yet verified"
                            : "ఇంకా ధృవీకరించబడలేదు")}
                      </strong>
                    </div>
                  </div>
                  <div className={styles.fact}>
                    <Clock3 size={16} />
                    <div className={styles.factContent}>
                      <small>{locale === "en" ? "Evening" : "సాయంత్రం"}</small>
                      <strong className="font-tabular">
                        {temple.visit.evening ??
                          (locale === "en"
                            ? "Not yet verified"
                            : "ఇంకా ధృవీకరించబడలేదు")}
                      </strong>
                    </div>
                  </div>
                  <div className={styles.fact}>
                    <MapPin size={16} />
                    <div className={styles.factContent}>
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
                  <div className={styles.fact}>
                    <Accessibility size={16} />
                    <div className={styles.factContent}>
                      <small>
                        {locale === "en" ? "Accessibility" : "సౌలభ్యం"}
                      </small>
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
                    className={`${styles.drawerScheduleNotice} font-tabular${
                      temple.visit.scheduleStatus === "stale" ||
                      temple.visit.scheduleStatus === "disputed"
                        ? ` ${styles.drawerScheduleNoticeWarn}`
                        : ""
                    }`}
                  >
                    {temple.visit.scheduleNotice}
                  </p>
                )}

                {temple.facilities.length > 0 && (
                  <div
                    className={styles.drawerFacilities}
                    aria-label={locale === "en" ? "Facilities" : "సౌకర్యాలు"}
                  >
                    {temple.facilities.map((facility, idx) => {
                      const statusKey = String(facility.status || "unknown")
                        .trim()
                        .toLowerCase();
                      return (
                        <span
                          key={facility.id || `${facility.slug}-${idx}`}
                          className={`${styles.drawerFacilityBadge}${
                            statusKey === "limited"
                              ? ` ${styles.drawerFacilityBadgeLimited}`
                              : ""
                          }`}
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

                <div className={styles.ruledSpaced}>
                  {temple.visit.notes && (
                    <div className={styles.ruledRow}>
                      <strong>
                        {locale === "en" ? "Schedule notes" : "సమయ గమనికలు"}
                      </strong>
                      <span>{temple.visit.notes}</span>
                    </div>
                  )}
                  {temple.visit.etiquette && (
                    <div className={styles.ruledRow}>
                      <strong>
                        <Shirt size={14} className={styles.ruledIcon} />
                        {locale === "en" ? "Dress / etiquette" : "వస్త్రధారణ"}
                      </strong>
                      <span>{temple.visit.etiquette}</span>
                    </div>
                  )}
                  {temple.visit.transport && (
                    <div className={styles.ruledRow}>
                      <strong>
                        <TrainFront size={14} className={styles.ruledIcon} />
                        {locale === "en" ? "Nearest transport" : "రవాణా"}
                      </strong>
                      <span>{temple.visit.transport}</span>
                    </div>
                  )}
                  {!temple.visit.notes &&
                    !temple.visit.etiquette &&
                    !temple.visit.transport && (
                      <p className={styles.emptyNote}>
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
                            color: "var(--color-accent)",
                            fontWeight: 600,
                            textDecoration: "underline",
                            textUnderlineOffset: "2px",
                          }}
                        >
                          {locale === "en"
                            ? "Suggest an edit"
                            : "సవరణ సూచించండి"}
                        </a>
                      </p>
                    )}
                </div>

                {mapsUrl && (
                  <a
                    className={styles.openRoute}
                    href={mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <Navigation size={16} />
                    {locale === "en"
                      ? "Directions in Google Maps"
                      : "గూగుల్ మ్యాప్స్‌లో మార్గం"}
                  </a>
                )}
              </div>
            )}

            {hasCoords && !nearbyError && (
              <section
                className={styles.nearbySection}
                aria-labelledby="drawer-nearby-heading"
              >
                <div className={styles.nearbyHead}>
                  <h3 id="drawer-nearby-heading" className={styles.nearbyTitle}>
                    {locale === "en" ? "Nearby temples" : "సమీప ఆలయాలు"}
                  </h3>
                  <span className={styles.nearbySub}>
                    {locale === "en"
                      ? "Straight-line distances"
                      : "నేరుగా దూరాలు"}
                  </span>
                </div>

                {nearbyLoading && nearbyTemples.length === 0 ? (
                  <p className={styles.emptyNote}>
                    {locale === "en"
                      ? "Loading nearby temples…"
                      : "సమీప ఆలయాలు లోడ్ అవుతున్నాయి…"}
                  </p>
                ) : nearbyTemples.length > 0 ? (
                  <ul className={styles.nearbyList}>
                    {nearbyTemples.map((item) => {
                      const itemKey = item.slug || item.id;
                      const itemSaved =
                        savedTempleIds.has(itemKey) ||
                        savedTempleIds.has(item.id);
                      const distLabel = formatDistance(item.distanceKm);
                      const displayDistrict =
                        locale === "te"
                          ? (item.districtNameTe ?? item.districtName)
                          : item.districtName;
                      const metaLine = [item.tradition, displayDistrict]
                        .filter(Boolean)
                        .join(" · ");
                      const coords: [number, number] | null =
                        item.lng != null && item.lat != null
                          ? [item.lng, item.lat]
                          : null;

                      return (
                        <li key={item.id} className={styles.nearbyItem}>
                          {onSelectTemple ? (
                            <button
                              type="button"
                              className={styles.nearbySelectBtn}
                              onClick={() => onSelectTemple(item.slug, coords)}
                            >
                              <span className={styles.nearbyItemText}>
                                <span className={styles.nearbyItemName}>
                                  {item.name}
                                </span>
                                {metaLine && (
                                  <span className={styles.nearbyItemMeta}>
                                    {metaLine}
                                  </span>
                                )}
                              </span>
                              {distLabel && (
                                <span
                                  className={styles.nearbyDistance}
                                  aria-label={
                                    locale === "en"
                                      ? `${distLabel} straight-line distance`
                                      : `${distLabel} నేరుగా దూరం`
                                  }
                                  title={
                                    locale === "en"
                                      ? "Straight-line distance"
                                      : "నేరుగా దూరం"
                                  }
                                >
                                  {distLabel}
                                </span>
                              )}
                            </button>
                          ) : (
                            <a
                              href={item.canonicalUrl}
                              className={styles.nearbySelectBtn}
                            >
                              <span className={styles.nearbyItemText}>
                                <span className={styles.nearbyItemName}>
                                  {item.name}
                                </span>
                                {metaLine && (
                                  <span className={styles.nearbyItemMeta}>
                                    {metaLine}
                                  </span>
                                )}
                              </span>
                              {distLabel && (
                                <span
                                  className={styles.nearbyDistance}
                                  aria-label={
                                    locale === "en"
                                      ? `${distLabel} straight-line distance`
                                      : `${distLabel} నేరుగా దూరం`
                                  }
                                  title={
                                    locale === "en"
                                      ? "Straight-line distance"
                                      : "నేరుగా దూరం"
                                  }
                                >
                                  {distLabel}
                                </span>
                              )}
                            </a>
                          )}
                          <button
                            type="button"
                            className={`${styles.nearbySaveBtn}${
                              itemSaved ? ` ${styles.saveBtnSaved}` : ""
                            }`}
                            onClick={() => onToggleSave(itemKey)}
                            aria-pressed={itemSaved}
                            aria-label={
                              itemSaved
                                ? locale === "en"
                                  ? `Remove ${item.name} from saved`
                                  : `${item.name} ను దాచిన వాటి నుండి తీసివేయి`
                                : locale === "en"
                                  ? `Save ${item.name}`
                                  : `${item.name} ను దాచండి`
                            }
                            title={
                              itemSaved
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
                              size={16}
                              className={
                                itemSaved ? styles.glyphFilled : undefined
                              }
                            />
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <p className={styles.emptyNote}>
                    {locale === "en"
                      ? "No other published temples found nearby."
                      : "సమీపంలో ఇతర ప్రచురించిన ఆలయాలు కనబడలేదు."}{" "}
                    {temple.districtSlug && (
                      <a
                        href={`/${temple.stateSlug}/districts/${temple.districtSlug}`}
                        className={styles.nearbyDistrictLink}
                      >
                        {locale === "en"
                          ? `More temples in ${districtLabel || temple.districtName}`
                          : `${districtLabel || temple.districtName} లో మరిన్ని ఆలయాలు`}
                      </a>
                    )}
                  </p>
                )}
              </section>
            )}
          </article>

          <footer lang={te ? "te" : undefined} className={styles.source}>
            <div className={styles.tier}>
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
                <Glyph name="check" size={16} className={styles.kickerIcon} />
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
                  color: "var(--color-text-secondary)",
                  fontWeight: 600,
                  textDecoration: "underline",
                  textUnderlineOffset: "2px",
                }}
              >
                {locale === "en" ? "Suggest an edit" : "సవరణ సూచించండి"}
              </a>
              <a
                href={`/${temple.stateSlug}/temples/${temple.slug}`}
                className={styles.fullDocLink}
              >
                {locale === "en" ? "Full Documentation →" : "పూర్తి వివరాలు →"}
              </a>
            </div>
          </footer>
        </>
      )}
    </SheetDialog>
  );
}
