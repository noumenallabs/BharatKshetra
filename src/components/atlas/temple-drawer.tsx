"use client";

import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import useSWR from "swr";
import {
  X,
  Bookmark,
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
  ArrowLeft,
  ShieldCheck,
} from "lucide-react";

const fetcher = (url: string) =>
  fetch(url, { headers: { accept: "application/json" } }).then(async (r) => {
    if (!r.ok) {
      const txt = await r.text().catch(() => "");
      throw new Error(txt || `HTTP ${r.status}`);
    }
    return r.json();
  });

const ICON_MAP: Record<string, typeof Mountain> = {
  mountain: Mountain,
  waves: Waves,
  trees: Trees,
  "building-2": Building2,
};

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
  history: Array<{ kind: string; label: string; text: string; confidence: string }>;
  specialities: string[];
  features: string[];
  visit: {
    morning?: string;
    evening?: string;
    bestWindow?: string;
    etiquette?: string;
    accessibility?: string;
    transport?: string;
  };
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

  const isSaved = templeId ? savedTempleIds.has(templeId) : false;

  const {
    data: rawData,
    error,
    isLoading,
  } = useSWR(
    open && templeId
      ? `/api/v1/temples/${encodeURIComponent(templeId)}?locale=${locale}`
      : null,
    fetcher,
    { dedupingInterval: 30000, keepPreviousData: true }
  );

  const fetchError = error
    ? error instanceof Error
      ? error.message
      : String(error)
    : null;
  const loading = isLoading;

  const temple = useMemo<DrawerTemple | null>(() => {
    if (!open || !templeId) return null;
    let data: any = null;
    if (rawData) {
      const t: any = rawData.data || rawData;
      data = t.temple || t;
    }
    if (!data || !data.id) return null;
    const settingsArr: any[] = Array.isArray(data.settings) ? data.settings : [];
    const firstSetting =
      settingsArr[0]?.name || settingsArr[0] || data.setting || "Town";
    let icon: DrawerTemple["settingIcon"] = "building-2";
    const low = String(firstSetting).toLowerCase();
    if (low.includes("hill") || low.includes("mountain")) icon = "mountain";
    else if (low.includes("river") || low.includes("coast") || low.includes("water"))
      icon = "waves";
    else if (low.includes("forest") || low.includes("tree")) icon = "trees";
    else if (data.settings?.[0]?.icon) {
      const ic = String(data.settings[0].icon).toLowerCase();
      if (ic.includes("mountain")) icon = "mountain";
      else if (ic.includes("waves") || ic.includes("water")) icon = "waves";
      else if (ic.includes("tree")) icon = "trees";
    }

    const traditions: any[] = Array.isArray(data.traditions) ? data.traditions : [];
    const primaryTrad = traditions.find((x: any) => x.primary) || traditions[0];
    const rawDeity = primaryTrad?.name || data.tradition || "";
    const deity = String(rawDeity).trim().toLowerCase() === "unknown" ? "" : String(rawDeity).trim();
    const deityTe = primaryTrad?.name_te || null;

    let overviewText: string =
      data.overview?.summary || data.summary_en || data.overview || "";
    if (typeof overviewText === "string") {
      overviewText = overviewText.replace(
        /\bin [0-9a-f]{8} district\b/gi,
        data.district?.name || data.districtName ? `in ${data.district?.name || data.districtName} district` : "in India"
      );
      if (/cataloged via\s+[\w-]+/i.test(overviewText) || /admission track:\s*[\w_]+/i.test(overviewText)) {
        const placeName = data.district?.name || data.districtName || data.locality?.en || data.locality_en || "India";
        const tName = data.name?.primary || data.name_en || "This temple";
        overviewText = `${tName} is a documented heritage shrine located in ${placeName}.`;
      }
    }

    let sourceStatusText = "Documented";
    if (typeof data.sourceStatus === "object" && data.sourceStatus !== null) {
      sourceStatusText = (data.sourceStatus as any).status || "Documented";
    } else if (typeof data.source_status === "object" && data.source_status !== null) {
      sourceStatusText = (data.source_status as any).status || "Documented";
    } else if (typeof data.sourceStatus === "string" && data.sourceStatus && data.sourceStatus !== "[object Object]") {
      sourceStatusText = data.sourceStatus;
    } else if (typeof data.source_status === "string" && data.source_status && data.source_status !== "[object Object]") {
      sourceStatusText = data.source_status;
    }

    const claims: any[] = Array.isArray(data.claims) ? data.claims : [];
    const history =
      claims.length > 0
        ? claims.map((c: any) => ({
            kind: String(c.kind || "oral_tradition"),
            label: String(c.kind || "record").replace(/_/g, " "),
            text: String(c.text || ""),
            confidence: String(c.confidence || "low"),
          }))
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

    const facilities: any[] = Array.isArray(data.facilities) ? data.facilities : [];
    const features: string[] = facilities
      .map((f: any) => String(f.slug || f.name_en || f.name || ""))
      .filter(Boolean);

    let morning: string | undefined;
    let evening: string | undefined;
    let bestWindow: string | undefined;
    let etiquette: string | undefined;
    let accessibility: string | undefined;
    let transport: string | undefined;
    if (data.schedule) {
      const wins: any[] = Array.isArray(data.scheduleWindows)
        ? data.scheduleWindows
        : Array.isArray(data.schedule?.windows)
          ? data.schedule.windows
          : [];
      if (wins.length > 0) {
        const m = wins[0];
        if (m.opens_at && m.closes_at) {
          morning = `${m.opens_at} – ${m.closes_at}`;
        }
      }
      bestWindow = data.schedule.best_window || data.schedule.bestWindow;
      etiquette = data.schedule.etiquette || data.practices?.[0]?.description;
      accessibility = data.schedule.accessibility;
      transport = data.schedule.transport;
    }
    if (!etiquette && Array.isArray(data.practices)) {
      etiquette = data.practices[0]?.description || data.practices[0]?.text;
    }

    const latVal = data.location?.latitude ?? data.latitude ?? data.lat;
    const lngVal = data.location?.longitude ?? data.longitude ?? data.lng;
    const mapped: DrawerTemple = {
      id: String(data.id),
      slug: String(data.slug || data.canonical_slug || data.id),
      stateSlug: String(data.state?.slug || data.stateSlug || data.state_slug || "andhra-pradesh"),
      lat: typeof latVal === "number" ? latVal : null,
      lng: typeof lngVal === "number" ? lngVal : null,
      name: String(data.name?.primary || data.name_en || data.slug || data.id),
      nameTe: data.name?.local || data.name_te || null,
      locality: String(data.locality?.en || data.locality_en || data.locality || ""),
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
      visit: { morning, evening, bestWindow, etiquette, accessibility, transport },
      sourceStatus: sourceStatusText,
      evidenceTier:
        data.evidenceTier || data.evidence_tier || undefined,
      locationAccuracy:
        data.location?.accuracy === "precise" ? "precise"
        : data.location?.accuracy === "approximate" ? "approximate"
        : "unverified",
    };
    return mapped;
  }, [rawData, open, templeId]);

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
          'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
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
    [handleClose]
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
      <aside className="drawer open" role="dialog" aria-label="Loading temple details" onKeyDown={handleKeyDown}>
        <div style={{ padding: 24, color: "var(--color-soft-stone)", textAlign: "center" }}>
          {locale === "en" ? "Loading temple record…" : "ఆలయ రికార్డు లోడ్ అవుతోంది…"}
        </div>
      </aside>
    );
  }

  if (fetchError || !temple) {
    return (
      <aside className="drawer open" role="dialog" aria-label="Temple not found" onKeyDown={handleKeyDown}>
        <div className="drawer-photo" style={{ height: 120, background: "#F8EDDA", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <Landmark size={28} style={{ color: "var(--color-soft-stone)" }} />
          <button type="button" className="drawer-close" onClick={handleClose} aria-label={locale === "en" ? "Close" : "మూసివేయి"}>
            <X size={18} />
          </button>
        </div>
        <div style={{ padding: 24 }}>
          <h2 style={{ fontSize: 16, color: "var(--color-black-stone)", marginBottom: 8 }}>
            {locale === "en" ? "Temple record not available" : "ఆలయ రికార్డు అందుబాటులో లేదు"}
          </h2>
          <p style={{ fontSize: 13, color: "var(--color-soft-stone)", lineHeight: 1.6 }}>
            {fetchError && fetchError.includes("404")
              ? locale === "en"
                ? "This temple is not yet published or was not found. Publish via Admin → Temples workflow."
                : "ఈ ఆలయం ఇంకా ప్రచురించబడలేదు."
              : locale === "en"
              ? "Could not load this temple record. Please try again."
              : "ఆలయ రికార్డు లోడ్ కాలేదు. మళ్లీ ప్రయత్నించండి."}
          </p>
          {fetchError && <small style={{ display: "block", marginTop: 8, color: "var(--color-soft-stone)", fontSize: 11 }}>{fetchError}</small>}
          <button type="button" onClick={handleClose} style={{ marginTop: 16, color: "var(--color-kumkum)", background: "transparent", border: 0, textDecoration: "underline", cursor: "pointer" }}>
            {locale === "en" ? "Close" : "మూసివేయి"}
          </button>
        </div>
      </aside>
    );
  }

  const SettingIcon = ICON_MAP[temple.settingIcon] || Landmark;
  const hasKnownDeity = Boolean(temple.deity && temple.deity.toLowerCase() !== "unknown");
  const districtLabel = locale === "en" ? temple.districtName : temple.districtNameTe ?? temple.districtName;
  const locationLabel =
    temple.locality && districtLabel && temple.locality.trim().toLowerCase() === districtLabel.trim().toLowerCase()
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
        <div
          style={{
            width: "100%",
            height: "100%",
            background: "linear-gradient(135deg, #EED8B8 0%, #DFC092 50%, #C99D68 100%)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Landmark size={48} style={{ color: "var(--color-kumkum)", opacity: 0.2 }} />
        </div>

        <button
          type="button"
          className="drawer-back-btn"
          onClick={handleClose}
          aria-label={locale === "en" ? "Back to district" : "జిల్లాకు తిరిగి వెళ్ళు"}
          title={locale === "en" ? "Back to district" : "జిల్లాకు తిరిగి వెళ్ళు"}
          style={{
            position: "absolute",
            top: 12,
            left: 12,
            zIndex: 3,
            display: "inline-flex",
            alignItems: "center",
            gap: 6,
            padding: "6px 10px",
            borderRadius: 6,
            border: "1px solid rgba(51,40,32,0.12)",
            background: "rgba(255,250,243,0.92)",
            color: "var(--color-black-stone)",
            fontSize: 13,
            fontWeight: 600,
            cursor: "pointer",
            backdropFilter: "blur(6px)",
          }}
        >
          <ArrowLeft size={14} />
          <span>{locale === "en" ? "Back" : "వెనుకకు"}</span>
        </button>

        <button
          type="button"
          className="drawer-close"
          onClick={handleClose}
          aria-label={locale === "en" ? "Close temple story" : "మూసివేయి"}
          title={locale === "en" ? "Close" : "మూసివేయి"}
        >
          <X size={18} />
        </button>

        <div className="drawer-actions">
          <button
            type="button"
            className={`save ${isSaved ? "saved" : ""}`}
            onClick={() => onToggleSave(temple.id)}
            aria-label={
              isSaved
                ? locale === "en"
                  ? "Remove from saved"
                  : "దాచిన వాటి నుండి తీసివేయి"
                : locale === "en"
                ? "Save temple"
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
            <Bookmark
              size={18}
              style={{
                fill: isSaved ? "currentColor" : "none",
              }}
            />
          </button>
        </div>
      </div>

      <div className="drawer-head">
        {locationLabel && <small>{locationLabel}</small>}
        <h2>
          {locale === "en" ? temple.name : temple.nameTe ?? temple.name}
        </h2>
        <p>
          {hasKnownDeity
            ? `${locale === "en" ? temple.deity : temple.deityTe ?? temple.deity} · ${temple.setting}`
            : `${temple.setting} ${locale === "en" ? "shrine" : "క్షేత్రం"}`}
        </p>
        <a
          href={`/${temple.stateSlug}/temples/${temple.slug}`}
          style={{ display: "inline-flex", alignItems: "center", gap: 4, marginTop: 6, fontSize: 12, fontWeight: 600, color: "var(--color-kumkum)", textDecoration: "none" }}
        >
          {locale === "en" ? "View full page" : "పూర్తి పేజీ చూడండి"} →
        </a>
      </div>

      <div
        className="drawer-meta-row"
        style={{ gridTemplateColumns: hasKnownDeity ? "repeat(3, 1fr)" : "repeat(2, 1fr)" }}
        aria-label="Temple setting, tradition, and locality"
      >
        <span>
          <SettingIcon size={15} style={{ color: "var(--color-kumkum)", flexShrink: 0 }} />
          <b>{temple.setting}</b>
        </span>
        {hasKnownDeity && (
          <span>
            <Landmark size={15} style={{ color: "var(--color-kumkum)", flexShrink: 0 }} />
            <b>{locale === "en" ? temple.deity : temple.deityTe ?? temple.deity}</b>
          </span>
        )}
        <span>
          <MapPin size={15} style={{ color: "var(--color-kumkum)", flexShrink: 0 }} />
          <b>{temple.locality || districtLabel}</b>
        </span>
      </div>
      {temple.locationAccuracy !== "precise" && (
        <p
          className="drawer-accuracy-note"
          style={{ fontSize: 12, fontStyle: "italic", opacity: 0.85, margin: "4px 0 0" }}
        >
          {locale === "en"
            ? "Map pin is indicative — exact location pending field verification."
            : "మ్యాప్ గుర్తు సూచనాత్మకమైనది — ఖచ్చితమైన స్థానం ధృవీకరణలో ఉంది."}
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
            document.getElementById(`drawer-tab-${order[order.length - 1]}`)?.focus();
          }
        }}
        style={{ display: "flex", overflowX: "auto", scrollbarWidth: "none", WebkitOverflowScrolling: "touch", scrollSnapType: "x mandatory", gap: 8 }}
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
          style={{ whiteSpace: "nowrap", scrollSnapAlign: "start", flexShrink: 0 }}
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
          style={{ whiteSpace: "nowrap", scrollSnapAlign: "start", flexShrink: 0 }}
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
          style={{ whiteSpace: "nowrap", scrollSnapAlign: "start", flexShrink: 0 }}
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
          style={{ whiteSpace: "nowrap", scrollSnapAlign: "start", flexShrink: 0 }}
        >
          {locale === "en" ? "Visit" : "సందర్శన"}
        </button>
      </div>

      <article className="drawer-body">
        {activeTab === "overview" && (
          <div id="drawer-panel-overview" role="tabpanel" aria-labelledby="drawer-tab-overview">
            <span className="section-label">
              {locale === "en" ? "Living tradition" : "జీవించే సంప్రదాయం"}
            </span>
            <h3>
              {locale === "en" ? "Place, practice, and setting" : "స్థలం, ఆచారం మరియు పరిసరాలు"}
            </h3>
            {temple.overview ? <p>{temple.overview}</p> : <p style={{ color: "var(--color-soft-stone)", fontSize: 13 }}>{locale === "en" ? "No overview published yet." : "అవలోకనం ఇంకా ప్రచురించబడలేదు."}</p>}

            {(hasKnownDeity || temple.specialities[1]) && (
              <div className="ruled">
                {hasKnownDeity && (
                  <div className="ruled-row">
                    <strong>{locale === "en" ? "Deity / tradition" : "దేవత / సంప్రదాయం"}</strong>
                    <span>{locale === "en" ? temple.deity : temple.deityTe ?? temple.deity}</span>
                  </div>
                )}
                {temple.specialities[1] && (
                  <div className="ruled-row">
                    <strong>{locale === "en" ? "Notable ritual" : "ప్రధాన ఆచారం"}</strong>
                    <span>{temple.specialities[1]}</span>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {activeTab === "history" && (
          <div id="drawer-panel-history" role="tabpanel" aria-labelledby="drawer-tab-history">
            <span className="section-label">
              {locale === "en" ? "Recorded history" : "చారిత్రక ఆధారాలు"}
            </span>
            <h3>
              {locale === "en" ? "Evidence kept in layers" : "ఆధారాల వారీగా వర్గీకరణ"}
            </h3>
            <p>
              {locale === "en"
                ? "These statements are illustrative and intentionally separate record, interpretation, and oral tradition."
                : "ఈ వివరాలు శాసనాలు, విద్వాంసుల వివరణలు మరియు స్థానిక కథనాల మధ్య స్పష్టమైన భేదాన్ని చూపుతాయి."}
            </p>

            <div className="ruled">
              {temple.history.length === 0 ? (
                <p style={{ color: "var(--color-soft-stone)", fontSize: 13 }}>{locale === "en" ? "No history claims published for this temple yet." : "ఈ ఆలయానికి చరిత్ర వివరాలు ఇంకా ప్రచురించబడలేదు."}</p>
              ) : (
                temple.history.map((h, i) => (
                  <div key={`${h.kind}-${h.label}-${i}`} className="ruled-row">
                    <strong>
                      <span
                        style={{
                          display: "inline-block",
                          fontSize: "10px",
                          textTransform: "uppercase",
                          padding: "2px 6px",
                          background:
                            h.kind === "inscription"
                              ? "var(--color-pale-sandalwood)"
                              : h.kind === "scholarly_interpretation"
                              ? "var(--color-light-sandalwood)"
                              : "var(--color-jasmine-raised)",
                          border: "1px solid var(--color-aged-brass)",
                          color: "var(--color-black-stone)",
                          borderRadius: "2px",
                        }}
                      >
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
          <div id="drawer-panel-speciality" role="tabpanel" aria-labelledby="drawer-tab-speciality">
            <span className="section-label">
              {locale === "en" ? "Living tradition" : "ప్రత్యేకతలు"}
            </span>
            <h3>
              {locale === "en" ? "What makes this place distinctive" : "ఈ క్షేత్ర విశిష్టత"}
            </h3>

            <div className="ruled">
              {temple.specialities.length === 0 ? (
                <p style={{ color: "var(--color-soft-stone)", fontSize: 13 }}>{locale === "en" ? "No specialities published yet." : "విశిష్టతలు ఇంకా ప్రచురించబడలేదు."}</p>
              ) : (
                temple.specialities.map((item, i) => (
                  <div key={`spec-${i}-${item.slice(0, 24)}`} className="ruled-row">
                    <strong>
                      {locale === "en" ? `Distinctive 0${i + 1}` : `విశేషం 0${i + 1}`}
                    </strong>
                    <span>{item}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {activeTab === "visit" && (
          <div id="drawer-panel-visit" role="tabpanel" aria-labelledby="drawer-tab-visit">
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
                  <strong>{temple.visit.morning ?? "—"}</strong>
                </div>
              </div>
              <div className="fact">
                <Clock3 size={16} />
                <div className="fact-content">
                  <small>{locale === "en" ? "Evening" : "సాయంత్రం"}</small>
                  <strong>{temple.visit.evening ?? "—"}</strong>
                </div>
              </div>
              <div className="fact">
                <MapPin size={16} />
                <div className="fact-content">
                  <small>{locale === "en" ? "Best visit window" : "అనుకూల సమయం"}</small>
                  <strong>{temple.visit.bestWindow ?? (locale === "en" ? "Check with temple office" : "ఆలయ కార్యాలయాన్ని సంప్రదించండి")}</strong>
                </div>
              </div>
              <div className="fact">
                <Accessibility size={16} />
                <div className="fact-content">
                  <small>{locale === "en" ? "Accessibility" : "సౌలభ్యం"}</small>
                  <strong>{temple.visit.accessibility ?? (locale === "en" ? "Contact temple for accessibility info" : "సౌలభ్య సమాచారం కోసం సంప్రదించండి")}</strong>
                </div>
              </div>
            </div>

            <div className="ruled" style={{ marginTop: "16px" }}>
              {temple.visit.etiquette && (
                <div className="ruled-row">
                  <strong>
                    <Shirt size={14} style={{ display: "inline", marginRight: "6px", verticalAlign: "middle" }} />
                    {locale === "en" ? "Dress / etiquette" : "వస్త్రధారణ"}
                  </strong>
                  <span>{temple.visit.etiquette}</span>
                </div>
              )}
              {temple.visit.transport && (
                <div className="ruled-row">
                  <strong>
                    <TrainFront size={14} style={{ display: "inline", marginRight: "6px", verticalAlign: "middle" }} />
                    {locale === "en" ? "Nearest transport" : "రవాణా"}
                  </strong>
                  <span>{temple.visit.transport}</span>
                </div>
              )}
              {!temple.visit.etiquette && !temple.visit.transport && (
                <p style={{ color: "var(--color-soft-stone)", fontSize: 13 }}>{locale === "en" ? "No visit guidance published yet." : "సందర్శన మార్గదర్శి ఇంకా ప్రచురించబడలేదు."}</p>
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
              {locale === "en" ? "Directions in Google Maps" : "గూగుల్ మ్యాప్స్‌లో మార్గం"}
            </a>
          </div>
        )}
      </article>

      <footer className="source" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px 16px", background: "var(--color-pale-sandalwood)", borderTop: "1px solid var(--color-light-sandalwood)", fontSize: 12, color: "var(--color-soft-stone)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
          {temple.evidenceTier && temple.evidenceTier !== "governed" ? (
            <span
              style={{
                fontSize: 11,
                fontWeight: 600,
                padding: "1px 8px",
                borderRadius: 999,
                background: temple.evidenceTier === "community_attributed" ? "#fef3c7" : "#dbeafe",
                color: temple.evidenceTier === "community_attributed" ? "#92400e" : "#1e40af",
              }}
            >
              {locale === "en"
                ? temple.evidenceTier === "community_attributed" ? "Community-sourced" : "Source-attributed"
                : temple.evidenceTier === "community_attributed" ? "సంఘ-ఆధారిత" : "మూల-ఆధారిత"}
            </span>
          ) : (
            <ShieldCheck size={15} color="#16a34a" />
          )}
          <span>{locale === "en" ? `Status: ${temple.sourceStatus}` : `స్థితి: ${temple.sourceStatus}`}</span>
        </div>
        <a
          href={`/${temple.stateSlug}/temples/${temple.slug}`}
          style={{ color: "var(--color-kumkum)", fontWeight: 600, textDecoration: "none" }}
        >
          {locale === "en" ? "Full Documentation →" : "పూర్తి వివరాలు →"}
        </a>
      </footer>
    </aside>
  );
}
