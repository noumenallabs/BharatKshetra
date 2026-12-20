import { Metadata } from "next";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { getTempleCached } from "@/lib/services/public-catalog-service.cached";
import { CanonicalTempleView } from "@/components/temple/temple-view";
import { mapPublishedToDetail } from "@/lib/domain/temple-detail";
import {
  resolveBilingualHeading,
  resolveLocaleCookie,
  translate,
} from "@/lib/i18n/dictionary";
import type { Language } from "@/types";

export const revalidate = 300;

interface DynamicTemplePageProps {
  params: Promise<{ stateSlug: string; slug: string }>;
}

async function getServerLocale(): Promise<Language> {
  const cookieStore = await cookies();
  return resolveLocaleCookie(
    cookieStore.get("bharatkshetra.locale")?.value,
    cookieStore.get("dvara.locale")?.value,
  );
}

export async function generateMetadata({
  params,
}: DynamicTemplePageProps): Promise<Metadata> {
  const { stateSlug, slug } = await params;
  const locale = await getServerLocale();
  const notFoundTitle = translate("temple_not_found_title", locale);

  try {
    const published = await getTempleCached(stateSlug, slug, locale);
    if (!published) {
      return { title: { absolute: notFoundTitle } };
    }
    const detail = mapPublishedToDetail(published, locale);
    const heading = resolveBilingualHeading(detail.name, detail.nameTe, locale);
    const districtName =
      locale === "te"
        ? detail.districtNameTe?.trim() || detail.districtName
        : detail.districtName;
    const siteName = translate("app_name", locale);
    const titlePrefix = heading.secondary
      ? `${heading.primary} (${heading.secondary})`
      : heading.primary;
    const absoluteTitle = districtName
      ? `${titlePrefix} — ${districtName} | ${siteName}`
      : `${titlePrefix} | ${siteName}`;
    const overview =
      locale === "te"
        ? detail.overviewTe?.trim() || detail.overview
        : detail.overview;
    return {
      title: { absolute: absoluteTitle },
      description: overview.slice(0, 160),
    };
  } catch {
    return { title: { absolute: notFoundTitle } };
  }
}

export default async function StateTempleCanonicalPage({
  params,
}: DynamicTemplePageProps) {
  const { stateSlug, slug } = await params;
  const locale = await getServerLocale();

  const published = await getTempleCached(stateSlug, slug, locale);
  if (!published) {
    notFound();
  }

  const detail = mapPublishedToDetail(published, locale);
  return (
    <CanonicalTempleView
      temple={detail}
      stateSlug={stateSlug}
      locale={locale}
    />
  );
}
