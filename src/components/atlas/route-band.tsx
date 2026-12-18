"use client";

import Link from "next/link";
import { Glyph, type GlyphName } from "@/components/glyphs/glyph";
import styles from "./atlas-overlays.module.css";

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
  desktopStacked?: boolean;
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
  desktopStacked = false,
  onToggleCollapse,
  onFeaturedClick,
  onDistrictSelect,
  onTempleSelect,
}: RouteBandProps) {
  const showApRoutes = stateSlug === "all" || stateSlug === "andhra-pradesh";

  return (
    <section
      className={`${styles.routeBand}${desktopStacked ? ` ${styles.routeBandStacked}` : ""}${collapsed ? ` ${styles.isCollapsed}` : ""}`}
      aria-label="Sacred routes"
    >
      {/* Mobile-only native bottom-sheet grabber & summary header */}
      <div className={styles.mobileExploreHead}>
        <button
          type="button"
          className={styles.mobileSheetGrabberBtn}
          onClick={onToggleCollapse}
          aria-label={collapsed ? "Expand explore tray" : "Collapse explore tray"}
        >
          <span className={styles.mobileSheetGrabber} aria-hidden="true" />
        </button>
        <div className={styles.mobileExploreRow}>
          <button
            type="button"
            className={styles.mobileExploreStats}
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
              <Glyph
                name="arrow"
                size={13}
                className={collapsed ? styles.chevronCollapsed : styles.chevronExpanded}
              />
            </span>
          </button>
          {onFeaturedClick && (
            <button
              type="button"
              className={styles.mobileExploreCta}
              onClick={onFeaturedClick}
            >
              {locale === "en" ? "Featured →" : "ప్రముఖం →"}
            </button>
          )}
        </div>
      </div>

      <h2>
        <Glyph name="route" size={16} />
        <Link href="/circuits" className={styles.routeBandHeadingLink}>
          {locale === "en" ? "Sacred routes" : "యాత్రా పథాలు"}
        </Link>
      </h2>
      {showApRoutes ? (
        <div className={styles.routes}>
          {SACRED_ROUTES.map((route) => (
            <button
              key={route.id}
              type="button"
              className={styles.route}
              onClick={() => {
                onDistrictSelect(route.districtSlug);
                onTempleSelect(route.firstTempleId);
              }}
            >
              <Glyph name={route.glyph} size={18} />
              <span className={styles.routeNumber}>{route.number}</span>
              <span className={styles.routeCopy}>
                {route.title}
                <small>{route.start}</small>
              </span>
              <Glyph name="arrow" size={17} className={styles.routeArrow} />
            </button>
          ))}
        </div>
      ) : (
        <div className={styles.routesEmpty}>
          <span className={styles.routesEmptyText}>
            {locale === "en"
              ? `Curated pilgrimage circuits for ${stateName} are being compiled. Select any district on the map to explore shrines.`
              : `${stateName} యాత్రా పథాలు సిద్ధమవుతున్నాయి.`}
          </span>
          <Link href="/circuits" className={styles.routesEmptyLink}>
            <span>{locale === "en" ? "View all circuits" : "అన్ని పథాలు"}</span>
            <Glyph name="arrow" size={15} />
          </Link>
        </div>
      )}
    </section>
  );
}
