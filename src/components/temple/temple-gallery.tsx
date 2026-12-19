"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { Glyph } from "@/components/glyphs/glyph";
import {
  formatMediaLicense,
  type TempleMediaItem,
} from "@/lib/domain/temple-detail";

interface TempleGalleryProps {
  media: TempleMediaItem[];
  templeName: string;
}

const GALLERY_CSS = `
.tp-gallery { margin: 0 0 36px; }
.tp-gallery-grid { display: grid; grid-template-columns: minmax(0, 1fr); gap: 12px; }
.tp-gallery-grid.has-thumbs { grid-template-columns: minmax(0, 3fr) minmax(0, 1fr); }
.tp-gallery-primary-btn { position: relative; display: block; width: 100%; padding: 0; border: 1px solid var(--color-bk-rule); background: var(--color-bk-sheet); overflow: hidden; cursor: pointer; text-align: left; }
.tp-gallery-primary-btn:hover { border-color: var(--color-bk-verm); }
.tp-gallery-primary-img { width: 100%; height: 360px; object-fit: cover; display: block; }
.tp-gallery-thumbs { display: grid; grid-template-columns: minmax(0, 1fr); gap: 12px; }
.tp-gallery-thumb-btn { position: relative; display: block; width: 100%; padding: 0; border: 1px solid var(--color-bk-rule); background: var(--color-bk-sheet); overflow: hidden; cursor: pointer; text-align: left; }
.tp-gallery-thumb-btn:hover { border-color: var(--color-bk-verm); }
.tp-gallery-thumb-img { width: 100%; height: 112px; object-fit: cover; display: block; }
.tp-gallery-count { position: absolute; bottom: 8px; right: 8px; background: color-mix(in srgb, var(--color-bk-sheet) 94%, transparent); border: 1px solid var(--color-bk-rule); color: var(--color-bk-ink); padding: 4px 10px; font-size: 12px; font-weight: 500; font-variant-numeric: tabular-nums; pointer-events: none; }
.tp-gallery-caption { margin: 10px 0 0; font-size: 13px; line-height: 1.5; color: var(--color-bk-ink-3); }
.tp-gallery-license { font-variant-numeric: tabular-nums; }
.tp-lightbox { position: fixed; inset: 0; z-index: var(--z-modal-announcer, 400); background: color-mix(in srgb, var(--color-bk-ink) 90%, transparent); display: flex; align-items: center; justify-content: center; padding: 20px; }
.tp-lightbox-panel { position: relative; width: 100%; max-width: 980px; max-height: 92vh; background: var(--color-bk-paper); border: 1px solid var(--color-bk-rule-strong); display: flex; flex-direction: column; overflow: hidden; }
.tp-lightbox-bar { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 12px 16px; border-bottom: 1px solid var(--color-bk-rule); background: var(--color-bk-sheet); }
.tp-lightbox-counter { font-size: 13px; font-weight: 600; color: var(--color-bk-ink); font-variant-numeric: tabular-nums; }
.tp-lightbox-close { width: 40px; height: 40px; display: inline-flex; align-items: center; justify-content: center; border: 1px solid var(--color-bk-rule); background: var(--color-bk-sheet); color: var(--color-bk-ink); border-radius: var(--radius-sm, 4px); cursor: pointer; }
.tp-lightbox-close:hover { border-color: var(--color-bk-verm); color: var(--color-bk-verm); }
.tp-lightbox-stage { position: relative; flex: 1 1 auto; min-height: 240px; display: flex; align-items: center; justify-content: center; background: var(--color-bk-paper); padding: 16px; overflow: hidden; }
.tp-lightbox-img { max-width: 100%; max-height: 62vh; width: auto; height: auto; object-fit: contain; border: 1px solid var(--color-bk-rule); background: var(--color-bk-sheet); }
.tp-lightbox-nav { position: absolute; top: 50%; transform: translateY(-50%); width: 44px; height: 44px; display: inline-flex; align-items: center; justify-content: center; border: 1px solid var(--color-bk-rule-strong); background: var(--color-bk-sheet); color: var(--color-bk-ink); border-radius: var(--radius-sm, 4px); cursor: pointer; }
.tp-lightbox-nav:hover { border-color: var(--color-bk-verm); color: var(--color-bk-verm); }
.tp-lightbox-nav.prev { left: 16px; }
.tp-lightbox-nav.next { right: 16px; }
.tp-lightbox-meta { padding: 14px 18px; border-top: 1px solid var(--color-bk-rule); background: var(--color-bk-sheet); display: flex; flex-direction: column; gap: 4px; }
.tp-lightbox-caption { margin: 0; font-size: 14px; line-height: 1.5; color: var(--color-bk-ink); }
.tp-lightbox-attr { margin: 0; font-size: 12px; color: var(--color-bk-ink-3); font-variant-numeric: tabular-nums; }
.tp-lightbox-strip { display: flex; gap: 8px; padding: 10px 16px; border-top: 1px solid var(--color-bk-rule); background: var(--color-bk-paper); overflow-x: auto; }
.tp-lightbox-mini { padding: 0; border: 2px solid transparent; background: var(--color-bk-sheet); flex: 0 0 auto; width: 64px; height: 44px; overflow: hidden; cursor: pointer; opacity: 0.72; }
.tp-lightbox-mini.active { border-color: var(--color-bk-verm); opacity: 1; }
.tp-lightbox-mini img { width: 100%; height: 100%; object-fit: cover; display: block; }
@media (max-width: 767px) {
  .tp-gallery-grid.has-thumbs { grid-template-columns: minmax(0, 1fr); }
  .tp-gallery-primary-img { height: 240px; }
  .tp-gallery-thumbs { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .tp-gallery-thumb-img { height: 84px; }
  .tp-gallery-count { bottom: 6px; right: 6px; padding: 2px 6px; font-size: 11px; white-space: nowrap; }
  .tp-lightbox { padding: 10px; }
  .tp-lightbox-nav.prev { left: 8px; }
  .tp-lightbox-nav.next { right: 8px; }
}
`;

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
      <style dangerouslySetInnerHTML={{ __html: GALLERY_CSS }} />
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
