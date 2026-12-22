"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { Glyph } from "@/components/glyphs/glyph";
import { useOptionalLanguage } from "@/context/LanguageContext";
import { translate } from "@/lib/i18n/dictionary";
import {
  formatMediaLicense,
  type TempleMediaItem,
} from "@/lib/domain/temple-detail";
import type { Language } from "@/types";
import "./temple-gallery.css";

interface TempleGalleryProps {
  media: TempleMediaItem[];
  templeName: string;
  locale?: Language;
}

export function TempleGallery({
  media,
  templeName,
  locale,
}: TempleGalleryProps) {
  const { language } = useOptionalLanguage();
  const activeLocale: Language =
    typeof window === "undefined" ? (locale ?? language) : language;
  const isTe = activeLocale === "te";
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

  const viewPhotoLabel = translate("gallery_view_photo", activeLocale);
  const viewAllPhotosLabel = `${translate("gallery_view_all_prefix", activeLocale)} ${count} ${translate("gallery_view_all_suffix", activeLocale)}`;
  const closeGalleryLabel = translate("gallery_close", activeLocale);
  const prevPhotoLabel = translate("gallery_prev_photo", activeLocale);
  const nextPhotoLabel = translate("gallery_next_photo", activeLocale);
  const licensePrefix = translate("gallery_license_prefix", activeLocale);
  const thumbnailsLabel = translate("gallery_thumbnails_aria", activeLocale);

  return (
    <section
      className="tp-gallery"
      lang={isTe ? "te" : undefined}
      aria-label={
        isTe
          ? `${templeName} ఫోటో గ్యాలరీ`
          : `Photographic survey of ${templeName}`
      }
    >
      <div
        className={`tp-gallery-grid${thumbs.length > 0 ? " has-thumbs" : ""}`}
      >
        <button
          type="button"
          className="tp-gallery-primary-btn"
          onClick={() => openLightbox(0)}
          aria-label={
            isTe
              ? `${count} లో 1వ ఫోటో తెరవండి: ${primary.alt}`
              : `Open photograph 1 of ${count}: ${primary.alt}`
          }
        >
          <img
            className="tp-gallery-primary-img"
            src={primary.url}
            alt={primary.alt}
          />
          {thumbs.length === 0 && (
            <span className="tp-gallery-count" lang={isTe ? "te" : undefined}>
              {viewPhotoLabel}
            </span>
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
                  aria-label={
                    isTe
                      ? `${count} లో ${photoIndex + 1}వ ఫోటో తెరవండి: ${item.alt}`
                      : `Open photograph ${photoIndex + 1} of ${count}: ${item.alt}`
                  }
                >
                  <img
                    className="tp-gallery-thumb-img"
                    src={item.url}
                    alt={item.alt}
                    loading="lazy"
                  />
                  {isLastThumb && (
                    <span
                      className="tp-gallery-count"
                      lang={isTe ? "te" : undefined}
                    >
                      {viewAllPhotosLabel}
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
          lang={isTe ? "te" : undefined}
          aria-label={
            isTe
              ? `${templeName} ఫోటో గ్యాలరీ`
              : `${templeName} photo gallery lightbox`
          }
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
                aria-label={closeGalleryLabel}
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
                  aria-label={prevPhotoLabel}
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
                  aria-label={nextPhotoLabel}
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
                <p className="tp-lightbox-attr" lang={isTe ? "te" : undefined}>
                  {licensePrefix} {activeLicense}
                </p>
              )}
            </div>

            {count > 1 && (
              <div
                className="tp-lightbox-strip"
                role="tablist"
                aria-label={thumbnailsLabel}
              >
                {media.map((item, i) => (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={i === activeIndex}
                    aria-label={
                      isTe
                        ? `ఫోటో ${i + 1} చూడండి: ${item.alt}`
                        : `View photograph ${i + 1}: ${item.alt}`
                    }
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
