"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import useSWR from "swr";
import { Glyph, type GlyphName } from "@/components/glyphs/glyph";
import { TeluguText } from "@/components/ui/telugu-text";
import styles from "./atlas-overlays.module.css";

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
  if (s.includes("jyotirlinga") || s.includes("shiva") || s.includes("shaiv"))
    return "jyotirlinga";
  if (s.includes("shakti") || s.includes("peetha") || s.includes("devi"))
    return "shakti";
  if (s.includes("divya") || s.includes("vishnu") || s.includes("vaish"))
    return "divyadesam";
  if (
    s.includes("coast") ||
    s.includes("river") ||
    s.includes("tirtha") ||
    s.includes("spring")
  )
    return "spring";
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
    return item.stateSlug === stateSlug;
  });

  const routes: SacredRoute[] = filtered.slice(0, 4).map((item, idx) => ({
    id: item.id || item.slug || `route-${idx}`,
    slug: item.slug || item.id || "",
    title: item.title?.en || item.slug || "Sacred circuit",
    titleTe: item.title?.te ?? null,
    start: item.geographicSpan || item.stateName || "",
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
  const router = useRouter();
  const te = locale === "te";
  const { routes, isLoading } = useLiveRoutes(stateSlug);

  return (
    <section
      lang={te ? "te" : undefined}
      className={`${styles.routeBand}${desktopStacked ? ` ${styles.routeBandStacked}` : ""}${collapsed ? ` ${styles.isCollapsed}` : ""}`}
      aria-label={te ? "యాత్రా పథాలు" : "Sacred routes"}
    >
      {/* Mobile-only native bottom-sheet grabber & summary header */}
      <div className={styles.mobileExploreHead}>
        <button
          type="button"
          className={styles.mobileSheetGrabberBtn}
          onClick={onToggleCollapse}
          aria-label={
            collapsed
              ? te
                ? "అన్వేషణ ట్రేను విస్తరించండి"
                : "Expand explore tray"
              : te
                ? "అన్వేషణ ట్రేను కుదించండి"
                : "Collapse explore tray"
          }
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
              {templeCount !== undefined ? templeCount.toLocaleString() : "—"}{" "}
              {te ? <TeluguText>ఆలయాలు</TeluguText> : "shrines"}
            </strong>
            <span>
              {stateSlug === "all" ? (
                <>
                  {districtCount !== undefined
                    ? districtCount.toLocaleString()
                    : "—"}{" "}
                  {te ? <TeluguText>జిల్లాలు</TeluguText> : "districts"}
                </>
              ) : (
                stateName
              )}
              <Glyph
                name="arrow"
                size={13}
                className={
                  collapsed ? styles.chevronCollapsed : styles.chevronExpanded
                }
              />
            </span>
          </button>
          {onFeaturedClick && (
            <button
              type="button"
              lang={te ? "te" : undefined}
              className={styles.mobileExploreCta}
              onClick={onFeaturedClick}
            >
              {te ? "ప్రముఖం →" : "Featured →"}
            </button>
          )}
        </div>
      </div>

      <h2>
        <Glyph name="route" size={16} />
        <Link
          href="/circuits"
          lang={te ? "te" : undefined}
          className={styles.routeBandHeadingLink}
        >
          {te ? "యాత్రా పథాలు" : "Sacred routes"}
        </Link>
      </h2>
      {routes.length > 0 ? (
        <div className={styles.routes}>
          {routes.map((route) => (
            <button
              key={route.id}
              type="button"
              className={styles.route}
              onClick={() => {
                if (route.districtSlug && route.firstTempleId) {
                  onDistrictSelect(route.districtSlug);
                  onTempleSelect(route.firstTempleId);
                } else if (route.slug) {
                  router.push(`/circuits/${route.slug}`);
                }
              }}
            >
              <Glyph name={route.glyph} size={18} />
              <span className={styles.routeNumber}>{route.number}</span>
              <span className={styles.routeCopy}>
                {te && route.titleTe ? (
                  <TeluguText>{route.titleTe}</TeluguText>
                ) : (
                  route.title
                )}
                {route.start ? <small>{route.start}</small> : null}
              </span>
              <Glyph name="arrow" size={17} className={styles.routeArrow} />
            </button>
          ))}
        </div>
      ) : (
        <div className={styles.routesEmpty}>
          <span lang={te ? "te" : undefined} className={styles.routesEmptyText}>
            {isLoading
              ? te
                ? "యాత్రా పథాలు లోడ్ అవుతున్నాయి…"
                : "Loading curated pilgrimage circuits…"
              : te
                ? `${stateName} యాత్రా పథాలు సిద్ధమవుతున్నాయి.`
                : `Curated pilgrimage circuits for ${stateName} are being compiled. Select any district on the map to explore shrines.`}
          </span>
          <Link href="/circuits" className={styles.routesEmptyLink}>
            <span lang={te ? "te" : undefined}>
              {te ? "అన్ని పథాలు" : "View all circuits"}
            </span>
            <Glyph name="arrow" size={15} />
          </Link>
        </div>
      )}
    </section>
  );
}
