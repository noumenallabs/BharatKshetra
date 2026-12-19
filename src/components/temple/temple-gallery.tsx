"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { Glyph } from "@/components/glyphs/glyph";
import {
  formatMediaLicense,
  type TempleMediaItem,
} from "@/lib/domain/temple-detail";
import "./temple-gallery.css";

interface TempleGalleryProps {
  media: TempleMediaItem[];
  templeName: string;
}

export function TempleGallery({ media, templeName }: TempleGalleryProps) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  const isOpen = activeIndex !== null;
  const count = media.length;

  const openLightbox = useCallback((index: number) => {
    previousFocusRef.current = document.activeElement as HTMLElement | null;
    setActiveIndex(index);
  }, []);

  const closeLightbox = useCallback(() => {
    setActiveIndex(null);
  }, []);

  const showPrev = useCallback(() => {
    setActiveIndex((prev) =>
      prev === null ? null : (prev - 1 + count) % count,
    );
  }, [count]);

  const showNext = useCallback(() => {
    setActiveIndex((prev) => (prev === null ? null : (prev + 1) % count));
  }, [count]);

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    requestAnimationFrame(() => {
      closeBtnRef.current?.focus();
    });
    return () => {
      document.body.style.overflow = prevOverflow;
      previousFocusRef.current?.focus?.();
    };
  }, [isOpen]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLDivElement>) => {
      if (e.key === "Escape") {
        e.preventDefault();
        closeLightbox();
        return;
      }
      if (e.key === "ArrowRight" && count > 1) {
        e.preventDefault();
        showNext();
        return;
      }
      if (e.key === "ArrowLeft" && count > 1) {
        e.preventDefault();
        showPrev();
        return;
      }
      if (e.key === "Tab" && dialogRef.current) {
        const focusables = dialogRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])',
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    },
    [closeLightbox, count, showNext, showPrev],
  );

  if (count === 0) return null;

  const primary = media[0];
  const thumbs = media.slice(1, 4);
  const primaryLicense = formatMediaLicense(primary.license);
  const captionParts = [primary.caption, primaryLicense].filter(Boolean);
  const activeItem = activeIndex !== null ? media[activeIndex] : null;
  const activeLicense = activeItem
    ? formatMediaLicense(activeItem.license)
    : null;

  return (
    <section
      className="tp-gallery"
      aria-label={`Photographic survey of ${templeName}`}
    >
      <div
        className={`tp-gallery-grid${thumbs.length > 0 ? " has-thumbs" : ""}`}
      >
        <button
          type="button"
          className="tp-gallery-primary-btn"
          onClick={() => openLightbox(0)}
          aria-label={`Open photograph 1 of ${count}: ${primary.alt}`}
        >
          <img
            className="tp-gallery-primary-img"
            src={primary.url}
            alt={primary.alt}
          />
          {thumbs.length === 0 && (
            <span className="tp-gallery-count">View photo</span>
          )}
        </button>

        {thumbs.length > 0 && (
          <div className="tp-gallery-thumbs">
            {thumbs.map((item, idx) => {
              const photoIndex = idx + 1;
              const isLastThumb = idx === thumbs.length - 1;
              return (
                <button
                  key={item.id}
                  type="button"
                  className="tp-gallery-thumb-btn"
                  onClick={() => openLightbox(photoIndex)}
                  aria-label={`Open photograph ${photoIndex + 1} of ${count}: ${item.alt}`}
                >
                  <img
                    className="tp-gallery-thumb-img"
                    src={item.url}
                    alt={item.alt}
                    loading="lazy"
                  />
                  {isLastThumb && (
                    <span className="tp-gallery-count">
                      View all {count} photos
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {captionParts.length > 0 && (
        <p className="tp-gallery-caption">
          {primary.caption && <span>{primary.caption}</span>}
          {primary.caption && primaryLicense && <span> · </span>}
          {primaryLicense && (
            <span className="tp-gallery-license">{primaryLicense}</span>
          )}
        </p>
      )}

      {isOpen && activeItem && activeIndex !== null && (
        <div
          className="tp-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={`${templeName} photo gallery lightbox`}
          onKeyDown={handleKeyDown}
          onClick={(e) => {
            if (e.target === e.currentTarget) closeLightbox();
          }}
        >
          <div className="tp-lightbox-panel" ref={dialogRef}>
            <div className="tp-lightbox-bar">
              <span className="tp-lightbox-counter">
                {activeIndex + 1} / {count}
              </span>
              <button
                ref={closeBtnRef}
                type="button"
                className="tp-lightbox-close"
                onClick={closeLightbox}
                aria-label="Close photo gallery"
              >
                <Glyph name="close" size={18} />
              </button>
            </div>

            <div className="tp-lightbox-stage">
              {count > 1 && (
                <button
                  type="button"
                  className="tp-lightbox-nav prev"
                  onClick={showPrev}
                  aria-label="Previous photograph"
                >
                  <Glyph name="back" size={18} />
                </button>
              )}

              <img
                className="tp-lightbox-img"
                src={activeItem.url}
                alt={activeItem.alt}
              />

              {count > 1 && (
                <button
                  type="button"
                  className="tp-lightbox-nav next"
                  onClick={showNext}
                  aria-label="Next photograph"
                >
                  <Glyph name="arrow" size={18} />
                </button>
              )}
            </div>

            <div className="tp-lightbox-meta">
              <p className="tp-lightbox-caption">
                {activeItem.caption || activeItem.alt}
              </p>
              {activeLicense && (
                <p className="tp-lightbox-attr">License: {activeLicense}</p>
              )}
            </div>

            {count > 1 && (
              <div
                className="tp-lightbox-strip"
                role="tablist"
                aria-label="Gallery thumbnails"
              >
                {media.map((item, i) => (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={i === activeIndex}
                    aria-label={`View photograph ${i + 1}: ${item.alt}`}
                    className={`tp-lightbox-mini${i === activeIndex ? " active" : ""}`}
                    onClick={() => setActiveIndex(i)}
                  >
                    <img src={item.url} alt="" />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
