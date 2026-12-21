import { cookies } from "next/headers";
import type { Language } from "@/types";

export type LocaleSearchParams = {
  lang?: string | string[];
};

function parseLocale(
  value: string | string[] | null | undefined,
): Language | null {
  const raw = Array.isArray(value) ? value[0] : value;
  if (raw === "en" || raw === "te") {
    return raw;
  }
  return null;
}

/**
 * Pure locale resolver for server routes.
 * Precedence: `?lang=` query param -> `bharatkshetra.locale` cookie -> `dvara.locale` cookie -> `"en"`.
 */
export function resolveLocaleFromValues(
  langParam?: string | string[] | null,
  primaryCookie?: string | null,
  legacyCookie?: string | null,
): Language {
  return (
    parseLocale(langParam) ??
    parseLocale(primaryCookie) ??
    parseLocale(legacyCookie) ??
    "en"
  );
}

/**
 * Resolves the active locale on the server from `?lang=` search params and locale cookies.
 * Calling this opts the invoking Server Component route into dynamic per-request rendering.
 */
export async function resolveServerLocale(
  searchParams?: Promise<LocaleSearchParams> | LocaleSearchParams,
): Promise<Language> {
  const [resolvedParams, cookieStore] = await Promise.all([
    searchParams ? Promise.resolve(searchParams) : Promise.resolve(undefined),
    cookies(),
  ]);

  return resolveLocaleFromValues(
    resolvedParams?.lang,
    cookieStore.get("bharatkshetra.locale")?.value,
    cookieStore.get("dvara.locale")?.value,
  );
}
