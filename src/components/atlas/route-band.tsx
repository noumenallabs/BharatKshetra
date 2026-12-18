"use client";

import Link from "next/link";
import useSWR from "swr";
import { Glyph, type GlyphName } from "@/components/glyphs/glyph";

export interface SacredRoute {
  id: string;
  slug: string;
  title: string;
  titleTe: string | null;
  start: string;
  glyph: GlyphName;
  number: string;
  stateSlug?: string;
  districtSlug?: string;
  firstTempleId?: string;
}

interface ApiRouteItem {
  id?: string;
  slug?: string;
  title?: { en?: string; te?: string | null };
  theme?: string;
  geographicSpan?: string;
  stateSlug?: string;
  stateName?: string;
}

function glyphForRoute(theme?: string, slug?: string): GlyphName {
  const s = `${theme ?? ""} ${slug ?? ""}`.toLowerCase();
  if (s.includes("jyotirlinga") || s.includes("shiva") || s.includes("shaiv")) return "jyotirlinga";
  if (s.includes("shakti") || s.includes("peetha") || s.includes("devi")) return "shakti";
  if (s.includes("divya") || s.includes("vishnu") || s.includes("vaish")) return "divyadesam";
  if (s.includes("coast") || s.includes("river") || s.includes("tirtha") || s.includes("spring")) return "spring";
  return "temple";
}

const routesFetcher = (url: string) =>
  fetch(url, { headers: { accept: "application/json" } }).then((r) => {
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return r.json();
  });

export function useLiveRoutes(stateSlug: string = "all") {
  const { data, isLoading } = useSWR("/api/v1/routes", routesFetcher, {
    revalidateOnFocus: false,
    dedupingInterval: 60000,
  });

  const rawItems: ApiRouteItem[] = Array.isArray(data?.items) ? data.items : [];
  const filtered = rawItems.filter((item) => {
    if (stateSlug === "all") return true;
    if (item.stateSlug) return item.stateSlug === stateSlug;
    return stateSlug === "andhra-pradesh";
  });

  const routes: SacredRoute[] = filtered.slice(0, 3).map((item, idx) => ({
    id: String(item.id || item.slug || idx),
    slug: String(item.slug || item.id || ""),
    title: String(item.title?.en || item.slug || ""),
    titleTe: item.title?.te ?? null,
    start: String(item.geographicSpan || item.stateName || ""),
    glyph: glyphForRoute(item.theme, item.slug),
    number: String(idx + 1).padStart(2, "0"),
    stateSlug: item.stateSlug,
  }));

  return { routes, isLoading };
}

interface RouteBandProps {
  stateSlug?: string;
  stateName?: string;
  templeCount?: number;
  districtCount?: number;
  locale?: "en" | "te";
  collapsed?: boolean;
  onToggleCollapse?: () => void;
  onFeaturedClick?: () => void;
  onDistrictSelect?: (districtSlug: string) => void;
  onTempleSelect?: (templeId: string) => void;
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
}: RouteBandProps) {
  const te = locale === "te";
  const { routes, isLoading } = useLiveRoutes(stateSlug);

  return (
    <section
      className={`route-band bottom-band ${collapsed ? "is-collapsed" : ""}`}
      aria-label={te ? "యాత్రా పథాలు" : "Sacred routes"}
    >
      {/* Mobile-only native bottom-sheet grabber & summary header */}
      <div className="mobile-explore-head">
        <button
          type="button"
          className="mobile-sheet-grabber-btn"
          onClick={onToggleCollapse}
          aria-label={
            collapsed
              ? te
                ? "అన్వేషణ ప్యానెల్ విస్తరించు"
                : "Expand explore tray"
              : te
                ? "అన్వేషణ ప్యానెల్ కుదించు"
                : "Collapse explore tray"
          }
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
              {templeCount !== undefined
                ? `${templeCount.toLocaleString()} ${te ? "ఆలయాలు" : "shrines"}`
                : te
                  ? "ఆలయాలు లోడ్ అవుతున్నాయి…"
                  : "Loading shrines…"}
            </strong>
            <span>
              {stateSlug === "all"
                ? districtCount !== undefined
                  ? `${districtCount.toLocaleString()} ${te ? "జిల్లాలు" : "districts"}`
                  : te
                    ? "భారతదేశం"
                    : "India"
                : stateName}
              <Glyph
                name="arrow"
                size={13}
                style={{ transform: collapsed ? "rotate(-90deg)" : "rotate(90deg)" }}
              />
            </span>
          </button>
          {onFeaturedClick && (
            <button
              type="button"
              className="mobile-explore-cta"
              onClick={onFeaturedClick}
            >
              {te ? "ప్రముఖం →" : "Featured →"}
            </button>
          )}
        </div>
      </div>

      <h2>
        <Glyph name="route" size={16} />
        <Link href="/circuits" style={{ color: "inherit", textDecoration: "none" }}>
          {te ? "యాత్రా పథాలు" : "Sacred routes"}
        </Link>
      </h2>
      {routes.length > 0 ? (
        <div className="routes">
          {routes.map((route) => (
            <Link
              key={route.id}
              href={`/circuits/${route.slug}`}
              className="route"
            >
              <Glyph name={route.glyph} size={18} />
              <span className="route-number">{route.number}</span>
              <span className="route-copy">
                {te && route.titleTe ? route.titleTe : route.title}
                {route.start ? <small>{route.start}</small> : null}
              </span>
              <Glyph name="arrow" size={17} className="route-arrow" />
            </Link>
          ))}
        </div>
      ) : (
        <div
          className="routes"
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "0 14px",
            gap: 12,
          }}
        >
          <span style={{ fontSize: 13, color: "var(--color-text-secondary)" }}>
            {isLoading
              ? te
                ? "యాత్రా పథాలు లోడ్ అవుతున్నాయి…"
                : "Loading sacred pilgrimage circuits…"
              : te
                ? `${stateName} యాత్రా పథాలు సిద్ధమవుతున్నాయి.`
                : `Curated pilgrimage circuits for ${stateName} are being compiled. Select any district on the map to explore shrines.`}
          </span>
          <Link
            href="/circuits"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 4,
              fontSize: 12.5,
              fontWeight: 600,
              color: "var(--color-accent)",
              whiteSpace: "nowrap",
              flexShrink: 0,
            }}
          >
            <span>{te ? "అన్ని పథాలు" : "View all circuits"}</span>
            <Glyph name="arrow" size={15} />
          </Link>
        </div>
      )}
    </section>
  );
}
