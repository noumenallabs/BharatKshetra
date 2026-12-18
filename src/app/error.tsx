"use client";

import { startTransition, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const router = useRouter();

  useEffect(() => {
    console.error("Route error boundary caught failure:", error);
  }, [error]);

  const handleRetry = () => {
    startTransition(() => {
      router.refresh();
      reset();
    });
  };

  return (
    <section
      role="alert"
      className="mx-auto flex w-full max-w-[680px] flex-col gap-5 px-5 py-16 sm:py-24"
    >
      <p
        className="text-xs font-semibold uppercase tracking-[0.08em]"
        style={{ color: "var(--color-accent)" }}
      >
        Temporarily unavailable
      </p>
      <h1 className="font-display text-[32px] font-normal leading-[1.1] sm:text-[40px] sm:leading-[1.08]">
        We couldn&apos;t load this page right now
      </h1>
      <p
        lang="te"
        className="text-lg"
        style={{ color: "var(--color-text-muted)" }}
      >
        ఈ పేజీని ప్రస్తుతం లోడ్ చేయలేకపోయాము
      </p>
      <p className="text-[15px] leading-normal">
        A temporary service interruption prevented the atlas from loading this
        view. Please try again, or return to the national atlas.
      </p>
      <div className="flex flex-wrap items-center gap-4 pt-1">
        <button
          type="button"
          onClick={handleRetry}
          className="h-11 cursor-pointer rounded-sm px-5 text-[15px] font-semibold"
          style={{
            background: "var(--color-accent)",
            color: "var(--color-surface)",
          }}
        >
          Try again
        </button>
        <Link
          href="/"
          className="text-[15px] font-medium hover:underline focus-visible:underline"
          style={{ color: "var(--color-accent)" }}
        >
          Back to the atlas
        </Link>
      </div>
    </section>
  );
}
