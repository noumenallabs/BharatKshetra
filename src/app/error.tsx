"use client";

import { useEffect, useTransition } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { RefreshCw } from "lucide-react";
import { SiteHeader } from "@/components/site/site-header";
import { districtFromPath, isAtlasPath } from "@/components/site/atlas-paths";

export interface RouteErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function AppError({ error, reset }: RouteErrorProps) {
  const pathname = usePathname() || "/";
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    console.error("Route error boundary caught:", error);
  }, [error]);

  const isDistrictRoute = Boolean(districtFromPath(pathname));
  const needsHeader = isAtlasPath(pathname);

  const headingEn = isDistrictRoute
    ? "We could not load this district"
    : "We could not load this page";
  const headingTe = isDistrictRoute
    ? "ఈ జిల్లా వివరాలు లోడ్ కాలేదు"
    : "ఈ పేజీ లోడ్ కాలేదు";

  const handleRetry = () => {
    startTransition(() => {
      router.refresh();
      reset();
    });
  };

  return (
    <div
      className="flex min-h-screen flex-1 flex-col"
      style={{
        background: "var(--color-canvas)",
        color: "var(--color-text-primary)",
      }}
    >
      {needsHeader && <SiteHeader />}
      <section
        aria-labelledby="error-boundary-heading"
        className="mx-auto flex w-full max-w-[680px] flex-1 flex-col justify-center gap-5 px-5 py-16 sm:py-24"
      >
        <p
          className="text-xs font-semibold uppercase tracking-[0.08em]"
          style={{ color: "var(--color-accent)" }}
        >
          Temporary outage
        </p>
        <h1
          id="error-boundary-heading"
          className="font-display text-[32px] font-normal leading-[1.1] sm:text-[40px] sm:leading-[1.08]"
        >
          {headingEn}
        </h1>
        <p
          lang="te"
          className="text-lg"
          style={{ color: "var(--color-text-muted)" }}
        >
          {headingTe}
        </p>
        <p className="max-w-xl text-[15px] leading-normal">
          A temporary connection issue stopped this page from loading. Try
          again, or search for a temple below.
        </p>
        <div className="flex flex-wrap items-center gap-6 pt-1">
          <button
            type="button"
            onClick={handleRetry}
            disabled={isPending}
            className="inline-flex h-12 items-center gap-2 rounded-sm px-6 text-[15px] font-semibold transition-opacity disabled:opacity-70"
            style={{
              background: "var(--color-accent)",
              color: "var(--color-surface)",
              border: "1px solid var(--color-accent)",
            }}
          >
            <RefreshCw
              size={16}
              aria-hidden="true"
              className={isPending ? "animate-spin" : undefined}
            />
            <span>{isPending ? "Trying again…" : "Try again"}</span>
          </button>
          <Link
            href="/"
            className="text-[15px] font-medium hover:underline focus-visible:underline"
            style={{ color: "var(--color-accent)" }}
          >
            Back to the atlas
          </Link>
        </div>
        <hr
          className="my-2 border-0 border-t"
          style={{ borderColor: "var(--color-border)" }}
        />
        <form
          action="/search"
          method="get"
          role="search"
          className="flex gap-2"
        >
          <label htmlFor="error-boundary-search" className="sr-only">
            Search a temple, town or deity
          </label>
          <input
            id="error-boundary-search"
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
            className="h-12 shrink-0 rounded-sm px-5 text-[15px] font-semibold"
            style={{
              background: "var(--color-text-primary)",
              color: "var(--color-canvas)",
            }}
          >
            Search
          </button>
        </form>
      </section>
    </div>
  );
}
