"use client";

import Link from "next/link";
import { Compass, Mountain, Trees, Waves, ArrowUpRight, ChevronDown, ChevronUp } from "lucide-react";

const ROUTES = [
  {
    id: "tirumala-chittoor",
    districtSlug: "tirupati",
    firstTempleId: "tirumala",
    title: "Tirumala & Seshachalam Hills",
    start: "Tirupati · Andhra Pradesh",
    icon: Mountain,
    number: "01",
  },
  {
    id: "srisailam-nallamala",
    districtSlug: "nandyal",
    firstTempleId: "srisailam-bhramaramba-mallikarjuna-temple",
    title: "Srisailam & Nallamala Jyotirlinga",
    start: "Srisailam · Nallamala",
    icon: Trees,
    number: "02",
  },
  {
    id: "simhachalam-coast",
    districtSlug: "visakhapatnam",
    firstTempleId: "simhachalam-varaha-lakshmi-narasimha-temple",
    title: "Simhachalam & Eastern Coast",
    start: "Visakhapatnam · Coast",
    icon: Waves,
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
              {locale === "en" ? "shrines" : "ఆలయాలు"}
            </strong>
            <span>
              {stateSlug === "all"
                ? `${districtCount !== undefined ? districtCount.toLocaleString() : "1,283"} ${locale === "en" ? "districts" : "జిల్లాలు"}`
                : stateName}
              {collapsed ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
            </span>
          </button>
          {onFeaturedClick && (
            <button
              type="button"
              className="mobile-explore-cta"
              onClick={onFeaturedClick}
            >
              {locale === "en" ? "Featured →" : "ప్రముఖం →"}
            </button>
          )}
        </div>
      </div>

      <h2>
        <Compass size={16} style={{ color: "var(--color-kumkum)" }} />
        <Link href="/circuits" style={{ color: "inherit", textDecoration: "none" }}>
          {locale === "en" ? "Sacred routes" : "యాత్రా పథాలు"}
        </Link>
      </h2>
      {showApRoutes ? (
        <div className="routes">
          {ROUTES.map((route) => {
            const Icon = route.icon;
            return (
              <button
                key={route.id}
                type="button"
                className="route"
                onClick={() => {
                  onDistrictSelect(route.districtSlug);
                  onTempleSelect(route.firstTempleId);
                }}
              >
                <Icon size={17} />
                <span className="route-number">{route.number}</span>
                <span className="route-copy">
                  {route.title}
                  <small>{route.start}</small>
                </span>
                <ArrowUpRight size={16} className="route-arrow" />
              </button>
            );
          })}
        </div>
      ) : (
        <div className="routes" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 14px", gap: 12 }}>
          <span style={{ fontSize: 13, color: "var(--color-soft-stone)" }}>
            {locale === "en"
              ? `Curated pilgrimage circuits for ${stateName} are being compiled. Select any district on the map to explore shrines.`
              : `${stateName} యాత్రా పథాలు సిద్ధమవుతున్నాయి.`}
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
            <span>{locale === "en" ? "View all circuits" : "అన్ని పథాలు"}</span>
            <ArrowUpRight size={15} />
          </Link>
        </div>
      )}
    </section>
  );
}
