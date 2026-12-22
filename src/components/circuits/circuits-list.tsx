"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { InlineFeedbackBanner } from "@/components/feedback/InlineFeedbackBanner";
import { useLanguage } from "@/context/LanguageContext";
import {
  resolveBilingualHeading,
  translateStateName,
} from "@/lib/i18n/dictionary";
import type { PublicRouteSummary } from "@/lib/services/public-catalog-service";

export type NationwideRouteItem = PublicRouteSummary & {
  stateSlug: string;
  stateName: string;
};

export function CircuitsList({
  routes,
}: {
  routes: NationwideRouteItem[] | null;
}) {
  const router = useRouter();
  const { language, t } = useLanguage();
  const te = language === "te";

  return (
    <div className="mx-auto w-full max-w-4xl px-5 py-10 text-[var(--color-text-primary)]">
      <h1
        className="font-[family-name:var(--font-display)] text-4xl leading-tight"
        lang={te ? "te" : undefined}
      >
        {t("circuits_heading")}
      </h1>
      <p className="mt-3 max-w-2xl text-[var(--color-text-secondary)]">
        {t("circuits_lede")}
      </p>

      {routes === null ? (
        <InlineFeedbackBanner
          variant="error"
          message={t("circuits_unavailable")}
          retryLabel={t("circuits_try_again")}
          onRetry={() => router.refresh()}
          className="mt-8 max-w-2xl p-5 sm:p-6"
          secondaryAction={
            <Link
              href="/"
              lang={te ? "te" : undefined}
              className="inline-flex min-h-[44px] items-center text-sm font-medium text-text-primary underline underline-offset-4 hover:text-accent"
            >
              {t("circuits_back_to_atlas")}
            </Link>
          }
        />
      ) : routes.length === 0 ? (
        <div
          className="mt-8 max-w-2xl rounded-none border border-border bg-surface p-6"
          lang={te ? "te" : undefined}
        >
          <p className="m-0 font-medium text-text-primary">
            {t("circuits_empty")}
          </p>
          <p className="mt-2 mb-0 text-sm text-text-muted">
            {t("circuits_empty_guidance")}
          </p>
          <div className="mt-4">
            <Link
              href="/"
              className="inline-flex min-h-[44px] items-center text-sm font-medium text-text-primary underline underline-offset-4 hover:text-accent"
            >
              {t("circuits_back_to_atlas")}
            </Link>
          </div>
        </div>
      ) : (
        <ol className="mt-8 grid gap-4">
          {routes.map((route) => {
            const heading = resolveBilingualHeading(
              route.title.en,
              route.title.te,
              language,
            );
            const summaryTe = route.summary.te?.trim() || "";
            const summaryEn = route.summary.en?.trim() || "";
            const isSummaryEnglishOnly = te && !summaryTe && Boolean(summaryEn);
            const stateLabel = translateStateName(
              route.stateSlug,
              route.stateName,
              language,
            );

            return (
              <li
                key={route.id}
                className="relative rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 transition-colors hover:border-[var(--color-text-primary)]"
              >
                <h2
                  className="font-[family-name:var(--font-display)] text-2xl leading-snug"
                  lang={heading.primaryLang === "te" ? "te" : undefined}
                >
                  <Link
                    href={`/circuits/${route.slug}`}
                    className="after:absolute after:inset-0 after:content-[''] hover:text-[var(--color-accent)] hover:underline"
                  >
                    {heading.primary}
                  </Link>
                </h2>
                {heading.secondary && (
                  <p
                    lang={heading.secondaryLang === "te" ? "te" : "en"}
                    className="mt-1 font-[family-name:var(--font-native)] text-[var(--color-text-secondary)]"
                  >
                    {heading.secondary}
                  </p>
                )}
                {isSummaryEnglishOnly && (
                  <p
                    lang="te"
                    className="mt-3 border-l-2 border-[var(--color-border-strong)] pl-3 text-xs text-[var(--color-text-secondary)]"
                  >
                    {t("circuits_english_only_note")}
                  </p>
                )}
                <p className="mt-3" lang={te && summaryTe ? "te" : undefined}>
                  {te && summaryTe ? summaryTe : summaryEn}
                </p>
                <dl className="mt-4 grid grid-cols-[max-content_1fr] gap-x-4 gap-y-1 text-sm">
                  <dt className="text-[var(--color-text-muted)]">
                    {t("circuits_state")}
                  </dt>
                  <dd>{stateLabel}</dd>
                  <dt className="text-[var(--color-text-muted)]">
                    {t("circuits_shrines")}
                  </dt>
                  <dd className="tabular-nums">{route.stopCount}</dd>
                  <dt className="text-[var(--color-text-muted)]">
                    {t("circuits_span")}
                  </dt>
                  <dd>{route.geographicSpan}</dd>
                  {route.suggestedDuration && (
                    <>
                      <dt className="text-[var(--color-text-muted)]">
                        {t("circuits_duration")}
                      </dt>
                      <dd className="tabular-nums">
                        {route.suggestedDuration}
                      </dd>
                    </>
                  )}
                  <dt className="text-[var(--color-text-muted)]">
                    {t("circuits_sources")}
                  </dt>
                  <dd>{route.sourceStatusLabel}</dd>
                </dl>
                {route.transportCaveat && (
                  <p className="mt-3 text-sm text-[var(--color-text-secondary)]">
                    {route.transportCaveat}
                  </p>
                )}
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
