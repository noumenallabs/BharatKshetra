import { AtlasShell } from "@/components/atlas/atlas-shell";
import { publicCatalogService } from "@/lib/services/public-catalog-service";
import { notFound } from "next/navigation";

export interface BrowseQuery {
  page?: string;
  q?: string;
}
interface Props extends BrowseQuery {
  state?: string;
  district?: string;
  search?: boolean;
}

export async function PlaceBrowse({
  state,
  district,
  page,
  q,
  search = false,
}: Props) {
  const current = page && /^[1-9]\d{0,6}$/.test(page) ? Number(page) : 1;
  const query = typeof q === "string" ? q.trim().slice(0, 100) : "";
  const size = 25;
  const [result, region] = await Promise.all([
    publicCatalogService
      .listPlaces({
        stateSlug: state,
        district,
        search: query,
        limit: size,
        offset: (current - 1) * size,
      })
      .catch(() => null),
    state
      ? (district
          ? publicCatalogService.getDistrict(state, district)
          : publicCatalogService.getState(state)
        ).catch(() => undefined)
      : null,
  ]);
  if (
    state &&
    region === null &&
    result &&
    !result.items.length &&
    current === 1 &&
    !query
  )
    notFound();
  const href = (number: number) =>
    "?" +
    new URLSearchParams({
      page: String(number),
      ...(query ? { q: query } : {}),
    });
  const label =
    region?.name.en ?? (district ?? state ?? "India").replaceAll("-", " ");
  return (
    <>
      {!search && <AtlasShell stateSlug={state} districtSlug={district} />}
      <section
        id="place-list"
        aria-labelledby="places-heading"
        className="mx-auto w-full max-w-4xl px-5 py-10"
      >
        <h1 className="mb-4 text-3xl" id="places-heading">
          {search ? "Search temples" : "Temples in " + label}
        </h1>
        <form className="mb-5 flex flex-wrap gap-3" role="search" method="get">
          <input
            className="min-w-0 flex-1 border p-2"
            type="search"
            name="q"
            maxLength={100}
            aria-label="Temple name"
            placeholder="Temple name"
            defaultValue={query}
          />
          <button className="border px-4 py-2" type="submit">
            Search
          </button>
        </form>
        {!result ? (
          <p role="alert">
            The catalog is temporarily unavailable. Please try again.
          </p>
        ) : result.items.length ? (
          <ul className="divide-y">
            {result.items.map((place) => (
              <li key={place.id} className="py-3">
                <a
                  className="text-lg underline"
                  href={"/temples/" + encodeURIComponent(place.slug)}
                >
                  {place.name}
                </a>
                <p>
                  {[place.districtSlug, place.stateSlug]
                    .filter(Boolean)
                    .join(", ")
                    .replaceAll("-", " ")}
                </p>
              </li>
            ))}
          </ul>
        ) : (
          <p>No matching places found.</p>
        )}
        <nav aria-label="Temple pages" className="mt-5 flex gap-5">
          {current > 1 && (
            <a rel="prev" href={href(current - 1)}>
              Previous page
            </a>
          )}
          {result?.hasMore && (
            <a rel="next" href={href(current + 1)}>
              Next page
            </a>
          )}
        </nav>
      </section>
    </>
  );
}
