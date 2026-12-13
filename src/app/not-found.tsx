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
      <p
        className="text-xs font-semibold uppercase tracking-[0.08em]"
        style={{ color: "var(--color-accent)" }}
      >
        Not found
      </p>
      <h1 className="font-display text-[32px] font-normal leading-[1.1] sm:text-[40px] sm:leading-[1.08]">
        This page isn&apos;t in the atlas
      </h1>
      <p
        lang="te"
        className="text-lg"
        style={{ color: "var(--color-text-muted)" }}
      >
        ఈ పేజీ అట్లాస్‌లో లేదు
      </p>
      <p className="text-[15px] leading-normal">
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
          className="h-12 min-w-0 flex-1 rounded-sm px-3.5 text-base outline-none"
          style={{
            border: "1.5px solid var(--color-border-strong)",
            background: "var(--color-surface)",
            color: "var(--color-text-primary)",
          }}
        />
        <button
          type="submit"
          className="h-12 rounded-sm px-5 text-[15px] font-semibold"
          style={{
            background: "var(--color-text-primary)",
            color: "var(--color-canvas)",
          }}
        >
          Search
        </button>
      </form>
      <Link
        href="/"
        className="text-[15px] font-medium hover:underline focus-visible:underline"
        style={{ color: "var(--color-accent)" }}
      >
        Back to the atlas
      </Link>
    </section>
  );
}
