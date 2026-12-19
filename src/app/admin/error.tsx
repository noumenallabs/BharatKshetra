"use client";

import React, { useEffect } from "react";
import { ErrorRecoveryView } from "@/components/feedback/ErrorRecoveryView";

export default function AdminError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Admin route error boundary caught an error:", error);
  }, [error]);

  return (
    <div className="py-4">
      <ErrorRecoveryView
        compact
        kicker="Admin section error"
        heading="We couldn't load this admin view"
        description="A temporary issue interrupted this editorial section. Try again, or use the navigation menu to switch to another section."
        onRetry={reset}
        retryLabel="Try again"
        primaryLinkHref="/admin"
        primaryLinkLabel="Back to Admin Dashboard"
        secondaryLinkHref="/"
        secondaryLinkLabel="Back to the atlas"
      />
    </div>
  );
}
