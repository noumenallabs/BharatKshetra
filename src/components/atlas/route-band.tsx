"use client";

import Link from "next/link";
import { Glyph, type GlyphName } from "@/components/glyphs/glyph";
import { TeluguText } from "@/components/ui/telugu-text";

export interface SacredRoute {
  id: string;
  districtSlug: string;
  firstTempleId: string;
  title: string;
  start: string;
  glyph: GlyphName;
  number: string;
}

// Curated starting points. Shared by the desktop route band and the mobile sheet's routes row.
export const SACRED_ROUTES: SacredRoute[] = [
  {
    id: "tirumala-chittoor",
    districtSlug: "tirupati",
    firstTempleId: "tirumala",
    title: "Tirumala & Seshachalam Hills",
    start: "Tirupati · Andhra Pradesh",
    glyph: "temple",
    number: "01",
  },
  {
    id: "srisailam-nallamala",
    districtSlug: "nandyal",
    firstTempleId: "srisailam-bhramaramba-mallikarjuna-temple",
    title: "Srisailam & Nallamala Jyotirlinga",
    start: "Srisailam · Nallamala",
    glyph: "jyotirlinga",
    number: "02",
  },
  {
    id: "simhachalam-coast",
    districtSlug: "visakhapatnam",
    firstTempleId: "simhachalam-varaha-lakshmi-narasimha-temple",
    title: "Simhachalam & Eastern Coast",
    start: "Visakhapatnam · Coast",
    glyph: "spring",
    number: "03",
  },
];

interface RouteBandProps {
  stateSlug?: string;
  stateName?: string;
  templeCount?: number;
  districtCount?: number;
  locale?: "en" | "te";
  collapsed?: boolean;
  onToggleCollapse?: () => void;
  onFeaturedClick?: () => void;
  onDistrictSelect: (districtSlug: string) => void;
  onTempleSelect: (templeId: string) => void;
}

export function RouteBand({
  stateSlug = "all",
  stateName = "India",
  templeCount,
  districtCount,
  locale = "en",
  collapsed = false,
  onToggleCollapse,
  onFeaturedClick,
  onDistrictSelect,
  onTempleSelect,
}: RouteBandProps) {
  const showApRoutes = stateSlug === "all" || stateSlug === "andhra-pradesh";

  return (
    <section
      className={`route-band bottom-band ${collapsed ? "is-collapsed" : ""}`}
      aria-label="Sacred routes"
    >
      {/* Mobile-only native bottom-sheet grabber & summary header */}
      <div className="mobile-explore-head">
        <button
          type="button"
          className="mobile-sheet-grabber-btn"
          onClick={onToggleCollapse}
          aria-label={collapsed ? "Expand explore tray" : "Collapse explore tray"}
        >
          <span className="mobile-sheet-grabber" aria-hidden="true" />
        </button>
        <div className="mobile-explore-row">
          <button
            type="button"
            className="mobile-explore-stats"
            onClick={onToggleCollapse}
          >
            <strong>
              {templeCount !== undefined ? templeCount.toLocaleString() : "33,023"}{" "}
              {locale === "en" ? "shrines" : <TeluguText>ఆలయాలు</TeluguText>}
            </strong>
            <span>
              {stateSlug === "all" ? (
                <>
                  {districtCount !== undefined ? districtCount.toLocaleString() : "1,283"}{" "}
                  {locale === "en" ? "districts" : <TeluguText>జిల్లాలు</TeluguText>}
                </>
              ) : (
                stateName
              )}
              <Glyph name="arrow" size={13} style={{ transform: collapsed ? "rotate(-90deg)" : "rotate(90deg)" }} />
            </span>
          </button>
          {onFeaturedClick && (
            <button
              type="button"
              className="mobile-explore-cta"
              onClick={onFeaturedClick}
            >
              {locale === "en" ? "Featured →" : <TeluguText>ప్రముఖం →</TeluguText>}
            </button>
          )}
        </div>
      </div>

      <h2>
        <Glyph name="route" size={16} />
        <Link href="/circuits" style={{ color: "inherit", textDecoration: "none" }}>
          {locale === "en" ? "Sacred routes" : <TeluguText>యాత్రా పథాలు</TeluguText>}
        </Link>
      </h2>
      {showApRoutes ? (
        <div className="routes">
          {SACRED_ROUTES.map((route) => (
            <button
              key={route.id}
              type="button"
              className="route"
              onClick={() => {
                onDistrictSelect(route.districtSlug);
                onTempleSelect(route.firstTempleId);
              }}
            >
              <Glyph name={route.glyph} size={18} />
              <span className="route-number">{route.number}</span>
              <span className="route-copy">
                {route.title}
                <small>{route.start}</small>
              </span>
              <Glyph name="arrow" size={17} className="route-arrow" />
            </button>
          ))}
        </div>
      ) : (
        <div className="routes" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 14px", gap: 12 }}>
          <span style={{ fontSize: 13, color: "var(--color-soft-stone)" }}>
            {locale === "en" ? (
              `Curated pilgrimage circuits for ${stateName} are being compiled. Select any district on the map to explore shrines.`
            ) : (
              <TeluguText>{`${stateName} యాత్రా పథాలు సిద్ధమవుతున్నాయి.`}</TeluguText>
            )}
          </span>
          <Link
            href="/circuits"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 4,
              fontSize: 12.5,
              fontWeight: 600,
              color: "var(--color-kumkum)",
              whiteSpace: "nowrap",
              flexShrink: 0,
            }}
          >
            {locale === "en" ? <span>View all circuits</span> : <TeluguText>అన్ని పథాలు</TeluguText>}
            <Glyph name="arrow" size={15} />
          </Link>
        </div>
      )}
    </section>
  );
}
