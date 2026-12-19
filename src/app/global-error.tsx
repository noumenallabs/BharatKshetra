"use client";

import React, { useEffect } from "react";
import { palette } from "@/lib/design/tokens";

/**
 * Self-contained root global error boundary.
 * Renders its own html/body with inline Gazetteer fallback styles in case
 * globals.css fails to load. Never exposes raw error messages or stack traces.
 */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Global error boundary caught an error:", error);
  }, [error]);

  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          backgroundColor: palette.paper,
          color: palette.ink,
          fontFamily: 'system-ui, -apple-system, "Segoe UI", sans-serif',
          fontSize: 15,
          lineHeight: 1.5,
          WebkitFontSmoothing: "antialiased",
        }}
      >
        <main
          id="main"
          style={{
            maxWidth: 680,
            margin: "0 auto",
            padding: "64px 20px",
          }}
        >
          <section
            role="alert"
            aria-live="assertive"
            style={{
              backgroundColor: palette.paperRaised,
              border: `1px solid ${palette.ink}`,
              padding: "32px 24px",
            }}
          >
            <p
              style={{
                margin: "0 0 12px 0",
                fontSize: 12,
                fontWeight: 600,
                textTransform: "uppercase",
                letterSpacing: "0.08em",
                color: palette.inkMuted,
              }}
            >
              Something went wrong
            </p>
            <h1
              style={{
                margin: "0 0 8px 0",
                fontFamily: 'Georgia, "Times New Roman", serif',
                fontSize: 32,
                fontWeight: 400,
                lineHeight: 1.15,
                color: palette.ink,
              }}
            >
              Bharat Kshetra couldn&apos;t load this page
            </h1>
            <p
              lang="te"
              style={{
                margin: "0 0 16px 0",
                fontSize: 18,
                lineHeight: 1.55,
                color: palette.inkMuted,
              }}
            >
              ఈ పేజీని లోడ్ చేయలేకపోయాము
            </p>
            <p
              style={{
                margin: "0 0 24px 0",
                fontSize: 15,
                color: palette.inkMuted,
              }}
            >
              A temporary problem interrupted this view. Try loading the page
              again, or return to the atlas.
            </p>
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                gap: 16,
              }}
            >
              <button
                type="button"
                onClick={reset}
                style={{
                  minHeight: 44,
                  padding: "0 20px",
                  borderRadius: 4,
                  border: `1.5px solid ${palette.ink}`,
                  backgroundColor: palette.ink,
                  color: palette.paper,
                  fontSize: 15,
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                Try again
              </button>
              {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
              <a
                href="/"
                style={{
                  minHeight: 44,
                  display: "inline-flex",
                  alignItems: "center",
                  fontSize: 15,
                  fontWeight: 500,
                  color: palette.kumkum,
                  textDecoration: "underline",
                }}
              >
                Back to the atlas
              </a>
            </div>
          </section>
        </main>
      </body>
    </html>
  );
}
