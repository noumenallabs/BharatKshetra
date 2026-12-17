import type { Metadata } from "next";
import Link from "next/link";
import { publicCatalogService } from "@/lib/services/public-catalog-service";

export const metadata: Metadata = {
  title: "Sacred circuits and pilgrimage routes | Bharat Kshetra",
  description:
    "Published Hindu pilgrimage circuits in the atlas, with their shrines, span, suggested duration and travel notes.",
};

// Published routes come from PostgreSQL; refresh with the rest of the public catalog.
export const revalidate = 300;

export default async function CircuitsPage() {
  const routes = await publicCatalogService
    .listRoutesNationwide()
    .catch(() => null);

  return (
    <div className="mx-auto w-full max-w-4xl px-5 py-10 text-[var(--color-text-primary)]">
      <h1 className="font-display text-[length:var(--bk-text-display)] leading-[var(--bk-leading-display)]">
        Sacred circuits
      </h1>
      <p className="mt-3 max-w-2xl text-[var(--color-text-secondary)]">
        Pilgrimage circuits published in the atlas. Each lists its shrines in
        order, with the span it covers and practical travel notes.
      </p>

      {routes === null ? (
        <p role="alert" className="mt-8">
          Circuits are unavailable right now. Please try again shortly.
        </p>
      ) : routes.length === 0 ? (
        <p className="mt-8">No circuits are published yet.</p>
      ) : (
        <ol className="mt-8 grid gap-4">
          {routes.map((route) => (
            <li
              key={route.id}
              className="rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5"
            >
              <h2 className="font-display text-[length:var(--bk-text-h2)] leading-[var(--bk-leading-h2)]">
                <Link
                  href={`/circuits/${route.slug}`}
                  className="hover:text-[var(--color-accent)] hover:underline"
                >
                  {route.title.en}
                </Link>
              </h2>
              {route.title.te && (
                <p
                  lang="te"
                  className="mt-1 font-native text-[var(--color-text-secondary)]"
                >
                  {route.title.te}
                </p>
              )}
              <p className="mt-3">{route.summary.en}</p>
              <dl className="mt-4 grid grid-cols-[max-content_1fr] gap-x-4 gap-y-1 text-sm">
                <dt className="text-[var(--color-text-muted)]">State</dt>
                <dd>{route.stateName}</dd>
                <dt className="text-[var(--color-text-muted)]">Shrines</dt>
                <dd className="tabular-nums">{route.stopCount}</dd>
                <dt className="text-[var(--color-text-muted)]">Span</dt>
                <dd>{route.geographicSpan}</dd>
                {route.suggestedDuration && (
                  <>
                    <dt className="text-[var(--color-text-muted)]">Duration</dt>
                    <dd>{route.suggestedDuration}</dd>
                  </>
                )}
                <dt className="text-[var(--color-text-muted)]">Sources</dt>
                <dd>{route.sourceStatusLabel}</dd>
              </dl>
              {route.transportCaveat && (
                <p className="mt-3 text-sm text-[var(--color-text-secondary)]">
                  {route.transportCaveat}
                </p>
              )}
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
