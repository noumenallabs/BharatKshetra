"use client";

import React, { useEffect } from "react";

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
          backgroundColor: "#F6F0E4",
          color: "#24201B",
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
              backgroundColor: "#FBF8F1",
              border: "1px solid #24201B",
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
                color: "#5E5548",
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
                color: "#24201B",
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
                color: "#5E5548",
              }}
            >
              ఈ పేజీని లోడ్ చేయలేకపోయాము
            </p>
            <p
              style={{
                margin: "0 0 24px 0",
                fontSize: 15,
                color: "#5E5548",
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
                  border: "1.5px solid #24201B",
                  backgroundColor: "#24201B",
                  color: "#F6F0E4",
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
                  color: "#A4233A",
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
