import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Page not found",
};

// Gazetteer for pilgrims 404. Works without client JS: the search is a plain
// GET form to /search. Spec: docs/design/gazetteer-for-pilgrims.md, 5.10.
export default function NotFound() {
  return (
    <section className="mx-auto flex w-full max-w-[680px] flex-col gap-5 px-5 py-16 sm:py-24">
      <p className="text-xs font-semibold uppercase tracking-[0.08em] text-accent">
        Not found
      </p>
      <h1 className="font-display text-[32px] font-normal leading-[1.1] sm:text-[40px] sm:leading-[1.08] text-text-primary">
        This page isn&apos;t in the atlas
      </h1>
      <p lang="te" className="text-lg text-text-muted">
        ఈ పేజీ అట్లాస్‌లో లేదు
      </p>
      <p className="text-[15px] leading-normal text-text-primary">
        The link may be old, or the temple may not be published yet. Search for
        it, or go back to the atlas.
      </p>
      <form action="/search" method="get" role="search" className="flex gap-2">
        <label htmlFor="not-found-search" className="sr-only">
          Search a temple, town or deity
        </label>
        <input
          id="not-found-search"
          name="q"
          type="search"
          placeholder="Search a temple, town or deity"
          className="h-12 min-w-0 flex-1 rounded-[4px] border-[1.5px] border-border-strong bg-surface px-3.5 text-base text-text-primary placeholder:text-text-muted"
        />
        <button
          type="submit"
          className="h-12 rounded-[4px] bg-text-primary px-5 text-[15px] font-semibold text-canvas"
        >
          Search
        </button>
      </form>
      <Link
        href="/"
        className="text-[15px] font-medium text-accent hover:text-accent-strong hover:underline focus-visible:underline"
      >
        Back to the atlas
      </Link>
    </section>
  );
}
