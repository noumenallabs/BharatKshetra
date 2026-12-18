"use client";

import { useEffect } from "react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Global error boundary caught failure:", error);
  }, [error]);

  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          background: "var(--color-canvas, #f6f0e4)",
          color: "var(--color-text-primary, #24201b)",
          fontFamily:
            'var(--font-sans, "Hind Guntur", ui-sans-serif, system-ui, sans-serif)',
          WebkitFontSmoothing: "antialiased",
        }}
      >
        <main
          role="alert"
          style={{
            maxWidth: 680,
            margin: "0 auto",
            padding: "64px 20px",
            display: "flex",
            flexDirection: "column",
            gap: 20,
          }}
        >
          <p
            style={{
              margin: 0,
              fontSize: 12,
              fontWeight: 600,
              textTransform: "uppercase",
              letterSpacing: "0.08em",
              color: "var(--color-accent, #a4233a)",
            }}
          >
            Temporarily unavailable
          </p>
          <h1
            style={{
              margin: 0,
              fontFamily: 'var(--font-display, "Tiro Telugu", Georgia, serif)',
              fontSize: 36,
              fontWeight: 400,
              lineHeight: 1.1,
            }}
          >
            Bharat Kshetra couldn&apos;t load right now
          </h1>
          <p
            lang="te"
            style={{
              margin: 0,
              fontSize: 18,
              color: "var(--color-text-muted, #5e5548)",
            }}
          >
            భారత క్షేత్ర అట్లాస్‌ను ప్రస్తుతం లోడ్ చేయలేకపోయాము
          </p>
          <p style={{ margin: 0, fontSize: 15, lineHeight: 1.5 }}>
            A temporary service issue interrupted this page. Please try again,
            or return to the atlas home page.
          </p>
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              gap: 16,
              paddingTop: 4,
            }}
          >
            <button
              type="button"
              onClick={() => reset()}
              style={{
                height: 44,
                padding: "0 20px",
                border: 0,
                borderRadius: 4,
                background: "var(--color-accent, #a4233a)",
                color: "var(--color-surface, #fbf8f1)",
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
                fontSize: 15,
                fontWeight: 500,
                color: "var(--color-accent, #a4233a)",
                textDecoration: "none",
              }}
            >
              Back to the atlas
            </a>
          </div>
        </main>
      </body>
    </html>
  );
}
