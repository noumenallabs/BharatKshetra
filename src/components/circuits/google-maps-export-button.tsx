"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import { ChevronDown, ExternalLink, Navigation } from "lucide-react";
import type { NavigationLeg } from "@/lib/geo/google-maps";

interface GoogleMapsExportButtonProps {
  legs: NavigationLeg[];
  disabledReason?: string;
  fullWidth?: boolean;
}

export function GoogleMapsExportButton({
  legs,
  disabledReason = "Add at least 2 stops with location data to open multi-stop directions.",
  fullWidth = false,
}: GoogleMapsExportButtonProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const menuId = useId();

  useEffect(() => {
    if (!menuOpen) return;
    const onPointerDown = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setMenuOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [menuOpen]);

  const baseButtonStyle: React.CSSProperties = {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    padding: "9px 16px",
    borderRadius: 6,
    fontSize: 13,
    fontWeight: 600,
    lineHeight: 1.2,
    textDecoration: "none",
    transition:
      "background-color var(--duration-fast) var(--ease-atlas), border-color var(--duration-fast) var(--ease-atlas)",
    width: fullWidth ? "100%" : undefined,
    whiteSpace: "nowrap",
  };

  if (legs.length === 0) {
    return (
      <button
        type="button"
        disabled
        aria-disabled="true"
        title={disabledReason}
        style={{
          ...baseButtonStyle,
          border: "1px solid var(--color-border)",
          background: "var(--color-surface-sunk)",
          color: "var(--color-text-muted)",
          cursor: "not-allowed",
          opacity: 0.75,
        }}
      >
        <Navigation size={14} aria-hidden="true" />
        <span>Open in Google Maps</span>
      </button>
    );
  }

  if (legs.length === 1) {
    return (
      <a
        href={legs[0].url}
        target="_blank"
        rel="noopener noreferrer"
        style={{
          ...baseButtonStyle,
          border: "1px solid var(--color-accent)",
          background: "var(--color-accent)",
          color: "var(--color-surface)",
          cursor: "pointer",
        }}
      >
        <Navigation size={14} aria-hidden="true" />
        <span>Open in Google Maps</span>
      </a>
    );
  }

  return (
    <div
      ref={containerRef}
      style={{
        position: "relative",
        display: fullWidth ? "block" : "inline-block",
      }}
    >
      <button
        type="button"
        onClick={() => setMenuOpen((prev) => !prev)}
        aria-haspopup="menu"
        aria-expanded={menuOpen}
        aria-controls={menuId}
        style={{
          ...baseButtonStyle,
          border: "1px solid var(--color-accent)",
          background: "var(--color-accent)",
          color: "var(--color-surface)",
          cursor: "pointer",
        }}
      >
        <Navigation size={14} aria-hidden="true" />
        <span>Open in Google Maps</span>
        <ChevronDown
          size={14}
          aria-hidden="true"
          style={{
            transform: menuOpen ? "rotate(180deg)" : "none",
            transition: "transform var(--duration-fast) var(--ease-atlas)",
          }}
        />
      </button>

      {menuOpen && (
        <div
          id={menuId}
          role="menu"
          aria-label="Select route leg for Google Maps"
          style={{
            position: "absolute",
            right: 0,
            top: "calc(100% + 6px)",
            minWidth: 260,
            background: "var(--color-surface)",
            border: "1px solid var(--color-border)",
            borderRadius: 8,
            boxShadow: "0 10px 28px rgba(36, 32, 27, 0.14)",
            padding: 8,
            zIndex: 300,
          }}
        >
          <p
            style={{
              fontSize: 11.5,
              lineHeight: 1.4,
              color: "var(--color-text-muted)",
              margin: "2px 8px 8px",
            }}
          >
            Split into {legs.length} sequential legs (Google Maps supports up to
            11 stops per link):
          </p>
          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            {legs.map((leg) => (
              <a
                key={leg.legNumber}
                role="menuitem"
                href={leg.url}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setMenuOpen(false)}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 10,
                  padding: "8px 10px",
                  borderRadius: 6,
                  textDecoration: "none",
                  color: "var(--color-text-primary)",
                  fontSize: 13,
                  fontWeight: 600,
                  background: "var(--color-canvas)",
                  border: "1px solid var(--color-border)",
                }}
              >
                <span>
                  Leg {leg.legNumber} (Stops {leg.startStopNumber} to{" "}
                  {leg.endStopNumber})
                </span>
                <ExternalLink
                  size={13}
                  color="var(--color-accent)"
                  aria-hidden="true"
                  style={{ flexShrink: 0 }}
                />
              </a>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
