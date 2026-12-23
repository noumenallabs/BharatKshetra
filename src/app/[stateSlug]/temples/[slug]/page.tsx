import { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  getTempleCached,
  listNearbyTemplesCached,
} from "@/lib/services/public-catalog-service.cached";
import { CanonicalTempleView } from "@/components/temple/temple-view";
import { mapPublishedToDetail } from "@/lib/domain/temple-detail";
import { resolveBilingualHeading, translate } from "@/lib/i18n/dictionary";
import {
  resolveServerLocale,
  type LocaleSearchParams,
} from "@/lib/i18n/server-locale";
import {
  DEFAULT_NEARBY_LIMIT,
  type NearbyTemple,
} from "@/lib/domain/nearby-temples";

// Dynamic per-request SSR for locale cookie & ?lang= resolution.
// Database reads remain cached for 300s per (state, slug, locale) via getTempleCached.
interface DynamicTemplePageProps {
  params: Promise<{ stateSlug: string; slug: string }>;
  searchParams?: Promise<LocaleSearchParams>;
}

export async function generateMetadata({
  params,
  searchParams,
}: DynamicTemplePageProps): Promise<Metadata> {
  const [{ stateSlug, slug }, locale] = await Promise.all([
    params,
    resolveServerLocale(searchParams),
  ]);
  const notFoundTitle = translate("temple_not_found_title", locale);

  try {
    const published = await getTempleCached(stateSlug, slug, locale);
    if (!published) {
      return {
        title: locale === "te" ? { absolute: notFoundTitle } : notFoundTitle,
      };
    }
    const detail = mapPublishedToDetail(published, locale);
    const heading = resolveBilingualHeading(
      detail.name,
      detail.nameTe,
      locale,
      detail.nameLocalLang,
    );
    const primary = heading.primary || slug;
    const secondary = locale === "en" ? heading.secondary : null;
    const districtName =
      locale === "te"
        ? detail.districtNameTe || detail.districtName || ""
        : detail.districtName || "";
    const brand = translate("app_name", locale);
    // The layout's title template adds the brand; only the absolute Telugu title carries it here.
    const baseTitle = districtName
      ? `${primary}${secondary ? ` (${secondary})` : ""} — ${districtName}`
      : primary;
    const fullTitle = `${baseTitle} | ${brand}`;
    const publishedRecord = published as {
      summary?: { en?: string; te?: string };
    };
    const localizedSummary =
      locale === "te"
        ? publishedRecord.summary?.te
        : publishedRecord.summary?.en;
    const overview =
      (locale === "te"
        ? detail.overviewTe || detail.overview
        : detail.overview) || "";
    return {
      title: locale === "te" ? { absolute: fullTitle } : baseTitle,
      description: localizedSummary ?? overview.slice(0, 160),
    };
  } catch {
    return {
      title: locale === "te" ? { absolute: notFoundTitle } : notFoundTitle,
    };
  }
}

export default async function StateTempleCanonicalPage({
  params,
  searchParams,
}: DynamicTemplePageProps) {
  const [{ stateSlug, slug }, locale] = await Promise.all([
    params,
    resolveServerLocale(searchParams),
  ]);

  const published = await getTempleCached(stateSlug, slug, locale);
  if (!published) {
    notFound();
  }

  const detail = mapPublishedToDetail(published, locale);
  let nearbyTemples: NearbyTemple[] = [];
  if (
    typeof detail.lat === "number" &&
    Number.isFinite(detail.lat) &&
    typeof detail.lng === "number" &&
    Number.isFinite(detail.lng)
  ) {
    try {
      nearbyTemples = await listNearbyTemplesCached(
        detail.id,
        detail.lat,
        detail.lng,
        DEFAULT_NEARBY_LIMIT,
      );
    } catch {
      nearbyTemples = [];
    }
  }

  return (
    <CanonicalTempleView
      temple={detail}
      stateSlug={stateSlug}
      locale={locale}
      nearbyTemples={nearbyTemples}
    />
  );
}
