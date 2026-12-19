"use client";

import React, { useEffect } from "react";
import { ErrorRecoveryView } from "@/components/feedback/ErrorRecoveryView";
import { ERROR_BOUNDARY_HEADING_TE } from "@/lib/feedback/ingest-messages";

export default function RootError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Route error boundary caught an error:", error);
  }, [error]);

  return (
    <ErrorRecoveryView
      kicker="Something went wrong"
      heading="We couldn't load this page"
      headingTe={ERROR_BOUNDARY_HEADING_TE}
      description="A temporary issue prevented this page from loading. Try again, or return to the atlas to continue exploring."
      onRetry={reset}
      retryLabel="Try again"
      primaryLinkHref="/"
      primaryLinkLabel="Back to the atlas"
    />
  );
}
