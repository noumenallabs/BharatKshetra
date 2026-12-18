"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { RefreshCw } from "lucide-react";

export interface GlobalErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

/**
 * Root-level App Router fallback rendered when `RootLayout` itself fails.
 * Uses inline Gazetteer palette values so it stays readable even without
 * `globals.css`.
 */
export default function GlobalError({ error, reset }: GlobalErrorProps) {
  const [isRetrying, setIsRetrying] = useState(false);

  useEffect(() => {
    console.error("Global error boundary caught:", error);
  }, [error]);

  const handleRetry = () => {
    setIsRetrying(true);
    reset();
  };

  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "flex",
          flexDirection: "column",
          background: "#f6f0e4",
          color: "#24201b",
          fontFamily:
            'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
          lineHeight: 1.5,
        }}
      >
        <header
          style={{
            borderBottom: "1px solid #d8cdb8",
            background: "#f6f0e4",
          }}
        >
          <div
            style={{
              maxWidth: 1200,
              margin: "0 auto",
              padding: "14px 20px",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 16,
            }}
          >
            <Link
              href="/"
              style={{
                fontFamily: 'Georgia, "Times New Roman", serif',
                fontSize: 20,
                fontWeight: 500,
                color: "#24201b",
                textDecoration: "none",
              }}
            >
              Bharat Kshetra
            </Link>
            <nav
              aria-label="Primary"
              style={{
                display: "flex",
                alignItems: "center",
                gap: 20,
                fontSize: 13,
              }}
            >
              <Link
                href="/"
                style={{
                  color: "#a4233a",
                  fontWeight: 600,
                  textDecoration: "none",
                }}
              >
                Atlas
              </Link>
              <Link
                href="/search"
                style={{ color: "#5e5548", textDecoration: "none" }}
              >
                Search
              </Link>
              <Link
                href="/saved"
                style={{ color: "#5e5548", textDecoration: "none" }}
              >
                Saved
              </Link>
            </nav>
          </div>
        </header>

        <main
          style={{
            flex: 1,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "64px 20px",
          }}
        >
          <section
            aria-labelledby="global-error-heading"
            style={{
              width: "100%",
              maxWidth: 680,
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
                color: "#a4233a",
              }}
            >
              Temporary outage
            </p>
            <h1
              id="global-error-heading"
              style={{
                margin: 0,
                fontFamily: 'Georgia, "Times New Roman", serif',
                fontSize: "clamp(32px, 5vw, 40px)",
                fontWeight: 400,
                lineHeight: 1.1,
              }}
            >
              We could not load this page
            </h1>
            <p
              lang="te"
              style={{
                margin: 0,
                fontSize: 18,
                color: "#5e5548",
              }}
            >
              ఈ పేజీ లోడ్ కాలేదు
            </p>
            <p style={{ margin: 0, fontSize: 15, maxWidth: 560 }}>
              A temporary connection issue stopped this page from loading. Try
              again, or search for a temple below.
            </p>
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                gap: 24,
                paddingTop: 4,
              }}
            >
              <button
                type="button"
                onClick={handleRetry}
                disabled={isRetrying}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 8,
                  height: 48,
                  padding: "0 24px",
                  borderRadius: 4,
                  border: "1px solid #a4233a",
                  background: "#a4233a",
                  color: "#fbf8f1",
                  fontSize: 15,
                  fontWeight: 600,
                  cursor: "pointer",
                  opacity: isRetrying ? 0.7 : 1,
                }}
              >
                <RefreshCw size={16} aria-hidden="true" />
                <span>{isRetrying ? "Trying again…" : "Try again"}</span>
              </button>
              <Link
                href="/"
                style={{
                  fontSize: 15,
                  fontWeight: 500,
                  color: "#a4233a",
                  textDecoration: "none",
                }}
              >
                Back to the atlas
              </Link>
            </div>
            <hr
              style={{
                border: 0,
                borderTop: "1px solid #d8cdb8",
                margin: "8px 0",
              }}
            />
            <form
              action="/search"
              method="get"
              role="search"
              style={{ display: "flex", gap: 8 }}
            >
              <label
                htmlFor="global-error-search"
                style={{
                  position: "absolute",
                  width: 1,
                  height: 1,
                  padding: 0,
                  margin: -1,
                  overflow: "hidden",
                  clip: "rect(0, 0, 0, 0)",
                  whiteSpace: "nowrap",
                  border: 0,
                }}
              >
                Search a temple, town or deity
              </label>
              <input
                id="global-error-search"
                name="q"
                type="search"
                placeholder="Search a temple, town or deity"
                style={{
                  height: 48,
                  minWidth: 0,
                  flex: 1,
                  borderRadius: 4,
                  padding: "0 14px",
                  fontSize: 16,
                  border: "1.5px solid #24201b",
                  background: "#fbf8f1",
                  color: "#24201b",
                }}
              />
              <button
                type="submit"
                style={{
                  height: 48,
                  borderRadius: 4,
                  padding: "0 20px",
                  fontSize: 15,
                  fontWeight: 600,
                  border: 0,
                  background: "#24201b",
                  color: "#f6f0e4",
                  cursor: "pointer",
                }}
              >
                Search
              </button>
            </form>
          </section>
        </main>
      </body>
    </html>
  );
}
