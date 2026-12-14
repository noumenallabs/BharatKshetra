import { TempleActions } from "@/components/atlas/temple-actions";
import { notFound } from "next/navigation";
import { publicCatalogService } from "@/lib/services/public-catalog-service";
import { cache } from "react";
import { cookies } from "next/headers";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ slug: string }> };
const load = cache((slug: string) =>
  publicCatalogService.getPlace(slug).catch(() => undefined),
);

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const place = await load(slug);
  return place
    ? {
        title: place.name,
        alternates: { canonical: "/temples/" + encodeURIComponent(place.slug) },
      }
    : { robots: { index: false } };
}

export default async function TemplePage({ params }: Props) {
  const { slug } = await params;
  const place = await load(slug);
  if (place === null) notFound();
  if (!place)
    return (
      <p className="m-auto p-8" role="alert">
        The catalog is temporarily unavailable. Please try again.
      </p>
    );
  const { dossier, attribution } = place;
  const locale = (await cookies()).get("bharatkshetra.locale")?.value ?? "en";
  const summary = dossier?.translations?.[locale]?.summary ?? dossier?.summary;
  return (
    <article className="mx-auto w-full max-w-3xl space-y-5 px-6 py-12">
      <a
        href={"/?place=" + encodeURIComponent(place.slug)}
        className="underline"
      >
        View on map
      </a>
      <h1 className="text-4xl">{place.name}</h1>
      <TempleActions templeId={place.id} templeSlug={place.slug} />
      <h2 className="text-2xl">At a glance</h2>
      <p>
        {[place.districtSlug, place.stateSlug]
          .filter(Boolean)
          .join(", ")
          .replaceAll("-", " ")}
      </p>
      <p>
        {place.latitude}, {place.longitude} · {place.accuracy}
      </p>
      <h2 className="text-2xl">Sources</h2>
      <p>
        Location source{" "}
        <a className="underline" href={attribution.url}>
          {attribution.name}
        </a>{" "}
        · {attribution.license}
      </p>
      <h2 className="text-2xl">Evidence</h2>
      {summary && <p>{summary}</p>}
      {dossier ? (
        dossier.claims.map((claim, index) => (
          <section key={index} className="space-y-2 border-t py-4">
            <h3 className="font-semibold capitalize">
              {claim.kind.replaceAll("_", " ")}
            </h3>
            <p>{claim.text}</p>
            <ul>
              {claim.citations.map((citation, i) => (
                <li key={i}>
                  <a className="underline" href={citation.url}>
                    {citation.title}
                  </a>
                </li>
              ))}
            </ul>
          </section>
        ))
      ) : (
        <p>No verified history yet.</p>
      )}
      <section>
        <h2 className="text-2xl">Visit</h2>
        {dossier?.visit ? (
          <>
            <p>{dossier.visit.text}</p>
            <p>
              Verified {dossier.visit.verified_at.slice(0, 10)} · Expires{" "}
              {dossier.visit.expires_at.slice(0, 10)}
            </p>
          </>
        ) : (
          <p>
            Morning hours, Evening hours and Getting there have not yet been
            verified.
          </p>
        )}
      </section>
      <a
        className="underline"
        href={"/corrections?temple=" + encodeURIComponent(place.slug)}
      >
        Contribute a source
      </a>
    </article>
  );
}
