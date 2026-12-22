"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { AlertCircle, ArrowUpRight, Route, RotateCw, X } from "lucide-react";
import {
  getCircuitBannerCopy,
  type CircuitOverlayState,
} from "@/lib/atlas/circuit-overlay";
import styles from "./circuit-banner.module.css";

interface CircuitBannerProps {
  state: CircuitOverlayState;
  locale: "en" | "te";
  mapFallbackMode?: boolean;
  hasFilterTokens?: boolean;
  onDismiss: () => void;
  onRetry: () => void;
  onHeightChange?: (px: number) => void;
}

export function CircuitBanner({
  state,
  locale,
  mapFallbackMode = false,
  hasFilterTokens = false,
  onDismiss,
  onRetry,
  onHeightChange,
}: CircuitBannerProps) {
  const bannerRef = useRef<HTMLElement | null>(null);
  const copy = getCircuitBannerCopy(locale, state, mapFallbackMode);

  useEffect(() => {
    const el = bannerRef.current;
    if (!el || !onHeightChange) {
      onHeightChange?.(0);
      return;
    }
    const update = () => onHeightChange(el.offsetHeight);
    update();
    if (typeof ResizeObserver === "undefined") {
      return () => onHeightChange(0);
    }
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => {
      ro.disconnect();
      onHeightChange(0);
    };
  }, [copy?.title, copy?.notice, state.status, onHeightChange]);

  if (!copy || state.status === "idle") return null;

  const isError = state.status === "error";
  const slug = state.slug;

  return (
    <section
      ref={bannerRef}
      lang={locale === "te" ? "te" : undefined}
      aria-label={copy.eyebrow}
      data-circuit-banner="true"
      data-circuit-status={state.status}
      className={`${styles.banner}${hasFilterTokens ? ` ${styles.bannerBelowTokens}` : ""}${isError ? ` ${styles.bannerError}` : ""}`}
    >
      <div className={styles.row}>
        <div className={styles.main}>
          <span className={styles.icon} aria-hidden="true">
            {isError ? <AlertCircle size={17} /> : <Route size={17} />}
          </span>
          <div className={styles.copy}>
            <span className={styles.eyebrow}>{copy.eyebrow}</span>
            <div className={styles.titleLine}>
              <h2 className={styles.title}>{copy.title}</h2>
              {copy.subtitle && (
                <span className={styles.subtitle}>{copy.subtitle}</span>
              )}
            </div>
          </div>
        </div>

        <div className={styles.actions}>
          {copy.showRetry && (
            <button
              type="button"
              className={styles.retryButton}
              onClick={onRetry}
            >
              <RotateCw size={14} aria-hidden="true" />
              <span>{copy.retryLabel}</span>
            </button>
          )}
          {copy.showCircuitLink && (
            <Link
              href={`/circuits/${encodeURIComponent(slug)}`}
              className={styles.link}
            >
              <span>{copy.viewCircuitLabel}</span>
              <ArrowUpRight size={14} aria-hidden="true" />
            </Link>
          )}
          <button
            type="button"
            className={styles.closeButton}
            onClick={onDismiss}
            aria-label={copy.closeLabel}
            title={copy.closeLabel}
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>
      </div>

      {copy.notice && (
        <p className={styles.notice} role="status" aria-live="polite">
          {copy.notice}
        </p>
      )}
    </section>
  );
}
