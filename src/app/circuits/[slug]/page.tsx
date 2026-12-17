import { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  getRouteCached,
  listRouteStatesBySlugCached,
} from "@/lib/services/public-catalog-service.cached";
import { CanonicalRouteView } from "@/components/circuits/route-view";
import { mapPublishedRouteToView } from "@/components/circuits/route-view-model";

export const revalidate = 300;

interface CircuitPageProps {
  params: Promise<{ slug: string }>;
}

async function matchesFor(slug: string) {
  try {
    return await listRouteStatesBySlugCached(slug);
  } catch {
    return [];
  }
}

export async function generateMetadata({
  params,
}: CircuitPageProps): Promise<Metadata> {
  const { slug } = await params;
  const matches = await matchesFor(slug);
  if (matches.length === 0)
    return { title: "Circuit Not Found — Bharat Kshetra" };
  if (matches.length > 1)
    return { title: `${matches[0].title} — Bharat Kshetra` };
  const route = await getRouteCached(matches[0].stateSlug, slug).catch(
    () => null,
  );
  if (!route) return { title: "Circuit Not Found — Bharat Kshetra" };
  const title = route.title?.en
    ? `${route.title.en}${route.title.te ? ` (${route.title.te})` : ""} — Bharat Kshetra`
    : "Circuit — Bharat Kshetra";
  const desc = route.summary?.en || route.summary?.te || "";
  return { title, description: desc.slice(0, 160) };
}

export default async function CircuitPage({ params }: CircuitPageProps) {
  const { slug } = await params;
  const matches = await matchesFor(slug);
  if (matches.length === 0) notFound();

  if (matches.length > 1) {
    // Two states published a circuit under the same slug: ask which one.
    return (
      <section className="mx-auto w-full max-w-2xl px-4 py-10">
        <h1
          className="text-2xl font-semibold"
          style={{ color: "var(--color-text-primary)" }}
        >
          {matches[0].title}
        </h1>
        <p className="mt-2" style={{ color: "var(--color-text-secondary)" }}>
          More than one state has a circuit with this name. Pick the one you
          mean.
        </p>
        <ul
          className="mt-6"
          style={{ borderTop: "1px solid var(--color-border)" }}
        >
          {matches.map((m) => (
            <li
              key={m.stateSlug}
              style={{ borderBottom: "1px solid var(--color-border)" }}
            >
              <Link
                href={`/${m.stateSlug}/routes/${slug}`}
                className="flex justify-between py-3"
              >
                <span style={{ color: "var(--color-text-primary)" }}>
                  {m.title}
                </span>
                <span style={{ color: "var(--color-text-secondary)" }}>
                  {m.stateName}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    );
  }

  const stateSlug = matches[0].stateSlug;
  const routeDetail = await getRouteCached(stateSlug, slug).catch(() => null);
  if (!routeDetail) notFound();
  return (
    <CanonicalRouteView
      route={mapPublishedRouteToView(routeDetail, stateSlug)}
      stateSlug={stateSlug}
    />
  );
}
