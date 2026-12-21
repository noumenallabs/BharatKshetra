"use client";

import React, { useState, useEffect } from "react";
import { AlertCircle, Clock, Send } from "lucide-react";
import { Challenge } from "./challenge";
import { MISSING_TEMPLE_COPY } from "./copy";
import {
  type MissingTempleDetails,
  formatMissingTempleProposedChanges,
  formatWaitDuration,
  parseRetryAfterSeconds,
} from "@/lib/corrections-helpers";

export interface MissingTempleReceiptPayload {
  id: string;
  requestId: string;
  templeName: string;
  submittedBy: string;
  proposedChanges: string;
  sourceReferences?: string;
}

interface MissingTempleFormProps {
  language: "en" | "te";
  onSuccess: (receipt: MissingTempleReceiptPayload) => void;
}

type MissingFieldErrors = Partial<
  Record<
    | "templeName"
    | "state"
    | "district"
    | "latitude"
    | "longitude"
    | "primaryDeity"
    | "proposedChanges"
    | "sourceReferences"
    | "photoUrl"
    | "photoCredit"
    | "submittedBy"
    | "email"
    | "captchaToken",
    string
  >
>;

const PHOTO_LICENSES = [
  "CC BY-SA 4.0",
  "CC BY 4.0",
  "CC0 1.0 Public Domain",
  "Public Domain (Pre-1928 / Archival)",
];

export function MissingTempleForm({
  language,
  onSuccess,
}: MissingTempleFormProps) {
  const copy = MISSING_TEMPLE_COPY[language];
  const langAttr = language === "te" ? "te" : undefined;

  const [templeName, setTempleName] = useState("");
  const [stateName, setStateName] = useState("");
  const [district, setDistrict] = useState("");
  const [latitude, setLatitude] = useState("");
  const [longitude, setLongitude] = useState("");
  const [primaryDeity, setPrimaryDeity] = useState("");
  const [summary, setSummary] = useState("");
  const [sourceReferences, setSourceReferences] = useState("");
  const [photoUrl, setPhotoUrl] = useState("");
  const [photoLicense, setPhotoLicense] = useState("CC BY-SA 4.0");
  const [photoCredit, setPhotoCredit] = useState("");
  const [submittedBy, setSubmittedBy] = useState("");
  const [email, setEmail] = useState("");
  const [consentGiven, setConsentGiven] = useState(false);
  const [attempt, setAttempt] = useState(0);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [retryAfterSec, setRetryAfterSec] = useState(0);
  const [fieldErrors, setFieldErrors] = useState<MissingFieldErrors>({});
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  useEffect(() => {
    if (retryAfterSec <= 0) return;
    const timer = window.setInterval(() => {
      setRetryAfterSec((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [retryAfterSec]);

  const clearError = (field: keyof MissingFieldErrors) => {
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorBanner(null);

    const errors: MissingFieldErrors = {};
    if (!templeName.trim()) {
      errors.templeName = copy.errors.templeName;
    }
    if (!stateName.trim()) {
      errors.state = copy.errors.state;
    }
    if (!district.trim()) {
      errors.district = copy.errors.district;
    }

    const latStr = latitude.trim();
    const lngStr = longitude.trim();
    let parsedLat: number | undefined;
    let parsedLng: number | undefined;
    if (latStr || lngStr) {
      if (!latStr) {
        errors.latitude = copy.errors.latMissing;
      } else {
        const val = Number(latStr);
        if (!Number.isFinite(val) || val < -90 || val > 90) {
          errors.latitude = copy.errors.latRange;
        } else {
          parsedLat = val;
        }
      }
      if (!lngStr) {
        errors.longitude = copy.errors.lngMissing;
      } else {
        const val = Number(lngStr);
        if (!Number.isFinite(val) || val < -180 || val > 180) {
          errors.longitude = copy.errors.lngRange;
        } else {
          parsedLng = val;
        }
      }
    }

    if (summary.trim().length < 10) {
      errors.proposedChanges = copy.errors.summary;
    }

    const trimmedPhotoUrl = photoUrl.trim();
    if (trimmedPhotoUrl) {
      try {
        const parsed = new URL(trimmedPhotoUrl);
        if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
          errors.photoUrl = copy.errors.photoProtocol;
        }
      } catch {
        errors.photoUrl = copy.errors.photoUrl;
      }
      if (!photoCredit.trim()) {
        errors.photoCredit = copy.errors.photoCredit;
      }
    }

    if (!submittedBy.trim()) {
      errors.submittedBy = copy.errors.submittedBy;
    }
    if (!email.trim() || !email.includes("@")) {
      errors.email = copy.errors.email;
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setErrorBanner(copy.errors.reviewFields);
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);

    try {
      const missingTemple: MissingTempleDetails = {
        state: stateName.trim(),
        district: district.trim(),
        ...(parsedLat !== undefined && parsedLng !== undefined
          ? { latitude: parsedLat, longitude: parsedLng }
          : {}),
        ...(primaryDeity.trim() ? { primaryDeity: primaryDeity.trim() } : {}),
        ...(trimmedPhotoUrl
          ? {
              photoReference: {
                url: trimmedPhotoUrl,
                license: photoLicense.trim() || "CC BY-SA 4.0",
                credit: photoCredit.trim(),
              },
            }
          : {}),
      };

      const formattedChanges = formatMissingTempleProposedChanges(
        summary.trim(),
        missingTemple,
      );

      const payload = {
        consentGiven,
        captchaToken:
          new FormData(e.currentTarget).get("cf-turnstile-response") ||
          undefined,
        templeName: templeName.trim(),
        submittedBy: submittedBy.trim(),
        email: email.trim(),
        category: "missing_temple" as const,
        proposedChanges: formattedChanges,
        sourceReferences: sourceReferences.trim() || undefined,
        missingTemple,
      };

      const res = await fetch("/api/v1/corrections", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json().catch(() => ({}));

      if (res.status === 429) {
        const waitSec = parseRetryAfterSeconds(res.headers.get("Retry-After"));
        setRetryAfterSec(waitSec);
        setErrorBanner(
          data?.error?.message ||
            "Too many submissions. Your entries have been preserved below.",
        );
        return;
      }

      if (res.status === 400) {
        const apiErrors =
          data?.error?.fieldErrors && typeof data.error.fieldErrors === "object"
            ? (data.error.fieldErrors as Record<string, string>)
            : {};
        const mapped: MissingFieldErrors = {};
        if (apiErrors.templeName) mapped.templeName = apiErrors.templeName;
        if (apiErrors["missingTemple.state"])
          mapped.state = apiErrors["missingTemple.state"];
        if (apiErrors["missingTemple.district"])
          mapped.district = apiErrors["missingTemple.district"];
        if (apiErrors["missingTemple.latitude"])
          mapped.latitude = apiErrors["missingTemple.latitude"];
        if (apiErrors["missingTemple.longitude"])
          mapped.longitude = apiErrors["missingTemple.longitude"];
        if (apiErrors["missingTemple.photoReference.url"])
          mapped.photoUrl = apiErrors["missingTemple.photoReference.url"];
        if (apiErrors["missingTemple.photoReference.credit"])
          mapped.photoCredit = apiErrors["missingTemple.photoReference.credit"];
        if (apiErrors.proposedChanges)
          mapped.proposedChanges = apiErrors.proposedChanges;
        if (apiErrors.submittedBy) mapped.submittedBy = apiErrors.submittedBy;
        if (apiErrors.email) mapped.email = apiErrors.email;
        if (apiErrors.captchaToken)
          mapped.captchaToken = apiErrors.captchaToken;
        setFieldErrors(mapped);
        setErrorBanner(
          data?.error?.message ||
            "Please review the highlighted fields and correct any errors.",
        );
        return;
      }

      if (res.ok && (data.status === "accepted" || data.id)) {
        const returnedId = String(data.id || "");
        const returnedRequestId = String(
          data.requestId || res.headers.get("x-request-id") || "",
        );
        onSuccess({
          id: returnedId,
          requestId: returnedRequestId,
          templeName: payload.templeName,
          submittedBy: payload.submittedBy,
          proposedChanges: payload.proposedChanges,
          sourceReferences: payload.sourceReferences,
        });
        setTempleName("");
        setStateName("");
        setDistrict("");
        setLatitude("");
        setLongitude("");
        setPrimaryDeity("");
        setSummary("");
        setSourceReferences("");
        setPhotoUrl("");
        setPhotoCredit("");
        setRetryAfterSec(0);
        setFieldErrors({});
        setErrorBanner(null);
      } else {
        setErrorBanner(
          data?.error?.message ||
            "Failed to submit missing temple proposal. Please try again.",
        );
      }
    } catch {
      setErrorBanner(
        "Network error submitting proposal. Please verify your connection.",
      );
    } finally {
      setIsSubmitting(false);
      setAttempt((v) => v + 1);
    }
  };

  return (
    <form
      id="tabpanel-missing"
      role="tabpanel"
      aria-labelledby="tab-missing"
      data-testid="missing-temple-form"
      onSubmit={handleSubmit}
      noValidate
      className="p-6 sm:p-8 space-y-5"
    >
      {retryAfterSec > 0 && (
        <div
          role="alert"
          lang={langAttr}
          className="p-4 rounded-sm border flex items-start gap-3 text-sm leading-relaxed"
          style={{
            backgroundColor: "var(--color-status-unverified-wash)",
            borderColor: "var(--color-status-unverified)",
            color: "var(--color-text-primary)",
          }}
        >
          <Clock
            size={18}
            className="shrink-0 mt-0.5"
            style={{ color: "var(--color-ev-tradition)" }}
            aria-hidden="true"
          />
          <p className="font-semibold">
            {copy.rateLimitBanner(formatWaitDuration(retryAfterSec))}
          </p>
        </div>
      )}

      {errorBanner && retryAfterSec === 0 && (
        <div
          role="alert"
          lang={langAttr}
          className="p-4 rounded-sm border flex items-start gap-3 text-sm leading-relaxed"
          style={{
            backgroundColor: "var(--color-accent-soft)",
            borderColor: "var(--color-accent)",
            color: "var(--color-text-primary)",
          }}
        >
          <AlertCircle
            size={18}
            className="shrink-0 mt-0.5"
            style={{ color: "var(--color-accent)" }}
            aria-hidden="true"
          />
          <p>{errorBanner}</p>
        </div>
      )}

      {/* Temple Name */}
      <div className="space-y-1.5">
        <label
          htmlFor="missing-temple-name"
          lang={langAttr}
          className="block text-xs font-bold uppercase tracking-wider"
          style={{ color: "var(--color-text-primary)" }}
        >
          {copy.templeNameLabel}{" "}
          <span style={{ color: "var(--color-accent)" }}>*</span>
        </label>
        <input
          id="missing-temple-name"
          type="text"
          value={templeName}
          onChange={(e) => {
            setTempleName(e.target.value);
            clearError("templeName");
          }}
          placeholder={copy.templeNamePlaceholder}
          required
          aria-invalid={Boolean(fieldErrors.templeName)}
          className="w-full min-h-[44px] px-3 py-2.5 text-base rounded-sm border bg-transparent"
          style={{
            borderColor: fieldErrors.templeName
              ? "var(--color-accent)"
              : "var(--color-border)",
          }}
        />
        {fieldErrors.templeName && (
          <p
            role="alert"
            lang={langAttr}
            className="text-xs font-medium"
            style={{ color: "var(--color-accent)" }}
          >
            {fieldErrors.templeName}
          </p>
        )}
      </div>

      {/* State & District */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label
            htmlFor="missing-temple-state"
            lang={langAttr}
            className="block text-xs font-bold uppercase tracking-wider"
            style={{ color: "var(--color-text-primary)" }}
          >
            {copy.stateLabel}{" "}
            <span style={{ color: "var(--color-accent)" }}>*</span>
          </label>
          <input
            id="missing-temple-state"
            type="text"
            value={stateName}
            onChange={(e) => {
              setStateName(e.target.value);
              clearError("state");
            }}
            placeholder={copy.statePlaceholder}
            required
            aria-invalid={Boolean(fieldErrors.state)}
            className="w-full min-h-[44px] px-3 py-2.5 text-base rounded-sm border bg-transparent"
            style={{
              borderColor: fieldErrors.state
                ? "var(--color-accent)"
                : "var(--color-border)",
            }}
          />
          {fieldErrors.state && (
            <p
              role="alert"
              lang={langAttr}
              className="text-xs font-medium"
              style={{ color: "var(--color-accent)" }}
            >
              {fieldErrors.state}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="missing-temple-district"
            lang={langAttr}
            className="block text-xs font-bold uppercase tracking-wider"
            style={{ color: "var(--color-text-primary)" }}
          >
            {copy.districtLabel}{" "}
            <span style={{ color: "var(--color-accent)" }}>*</span>
          </label>
          <input
            id="missing-temple-district"
            type="text"
            value={district}
            onChange={(e) => {
              setDistrict(e.target.value);
              clearError("district");
            }}
            placeholder={copy.districtPlaceholder}
            required
            aria-invalid={Boolean(fieldErrors.district)}
            className="w-full min-h-[44px] px-3 py-2.5 text-base rounded-sm border bg-transparent"
            style={{
              borderColor: fieldErrors.district
                ? "var(--color-accent)"
                : "var(--color-border)",
            }}
          />
          {fieldErrors.district && (
            <p
              role="alert"
              lang={langAttr}
              className="text-xs font-medium"
              style={{ color: "var(--color-accent)" }}
            >
              {fieldErrors.district}
            </p>
          )}
        </div>
      </div>

      {/* Optional Coordinates */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label
            htmlFor="missing-temple-lat"
            lang={langAttr}
            className="block text-xs font-bold uppercase tracking-wider"
            style={{ color: "var(--color-text-primary)" }}
          >
            {copy.latitudeLabel}
          </label>
          <input
            id="missing-temple-lat"
            type="text"
            inputMode="decimal"
            value={latitude}
            onChange={(e) => {
              setLatitude(e.target.value);
              clearError("latitude");
            }}
            placeholder="e.g. 14.3958"
            aria-invalid={Boolean(fieldErrors.latitude)}
            className="w-full min-h-[44px] px-3 py-2.5 text-base rounded-sm border bg-transparent"
            style={{
              borderColor: fieldErrors.latitude
                ? "var(--color-accent)"
                : "var(--color-border)",
            }}
          />
          {fieldErrors.latitude && (
            <p
              role="alert"
              lang={langAttr}
              className="text-xs font-medium"
              style={{ color: "var(--color-accent)" }}
            >
              {fieldErrors.latitude}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="missing-temple-lng"
            lang={langAttr}
            className="block text-xs font-bold uppercase tracking-wider"
            style={{ color: "var(--color-text-primary)" }}
          >
            {copy.longitudeLabel}
          </label>
          <input
            id="missing-temple-lng"
            type="text"
            inputMode="decimal"
            value={longitude}
            onChange={(e) => {
              setLongitude(e.target.value);
              clearError("longitude");
            }}
            placeholder="e.g. 79.0265"
            aria-invalid={Boolean(fieldErrors.longitude)}
            className="w-full min-h-[44px] px-3 py-2.5 text-base rounded-sm border bg-transparent"
            style={{
              borderColor: fieldErrors.longitude
                ? "var(--color-accent)"
                : "var(--color-border)",
            }}
          />
          {fieldErrors.longitude && (
            <p
              role="alert"
              lang={langAttr}
              className="text-xs font-medium"
              style={{ color: "var(--color-accent)" }}
            >
              {fieldErrors.longitude}
            </p>
          )}
        </div>
      </div>

      {/* Primary Deity */}
      <div className="space-y-1.5">
        <label
          htmlFor="missing-temple-deity"
          lang={langAttr}
          className="block text-xs font-bold uppercase tracking-wider"
          style={{ color: "var(--color-text-primary)" }}
        >
          {copy.primaryDeityLabel}
        </label>
        <input
          id="missing-temple-deity"
          type="text"
          value={primaryDeity}
          onChange={(e) => {
            setPrimaryDeity(e.target.value);
            clearError("primaryDeity");
          }}
          placeholder={copy.primaryDeityPlaceholder}
          className="w-full min-h-[44px] px-3 py-2.5 text-base rounded-sm border bg-transparent"
          style={{ borderColor: "var(--color-border)" }}
        />
      </div>

      {/* Historical Summary / Description */}
      <div className="space-y-1.5">
        <label
          htmlFor="missing-temple-summary"
          lang={langAttr}
          className="block text-xs font-bold uppercase tracking-wider"
          style={{ color: "var(--color-text-primary)" }}
        >
          {copy.summaryLabel}{" "}
          <span style={{ color: "var(--color-accent)" }}>*</span>
        </label>
        <textarea
          id="missing-temple-summary"
          rows={4}
          value={summary}
          onChange={(e) => {
            setSummary(e.target.value);
            clearError("proposedChanges");
          }}
          placeholder={copy.summaryPlaceholder}
          required
          aria-invalid={Boolean(fieldErrors.proposedChanges)}
          className="w-full px-3 py-2.5 text-base rounded-sm border bg-transparent"
          style={{
            borderColor: fieldErrors.proposedChanges
              ? "var(--color-accent)"
              : "var(--color-border)",
          }}
        />
        {fieldErrors.proposedChanges && (
          <p
            role="alert"
            lang={langAttr}
            className="text-xs font-medium"
            style={{ color: "var(--color-accent)" }}
          >
            {fieldErrors.proposedChanges}
          </p>
        )}
      </div>

      {/* Source Citation */}
      <div className="space-y-1.5">
        <label
          htmlFor="missing-temple-source"
          lang={langAttr}
          className="block text-xs font-bold uppercase tracking-wider"
          style={{ color: "var(--color-text-primary)" }}
        >
          {copy.sourceLabel}
        </label>
        <input
          id="missing-temple-source"
          type="text"
          value={sourceReferences}
          onChange={(e) => {
            setSourceReferences(e.target.value);
            clearError("sourceReferences");
          }}
          placeholder="e.g. ASI Report, District Gazetteer, or devasthanam URL"
          className="w-full min-h-[44px] px-3 py-2.5 text-base rounded-sm border bg-transparent"
          style={{ borderColor: "var(--color-border)" }}
        />
      </div>

      {/* Optional Attributed Photo Reference (matches mediaItemSchema) */}
      <fieldset
        className="rounded-sm border p-4 space-y-4"
        style={{
          backgroundColor: "var(--color-surface-alt)",
          borderColor: "var(--color-border)",
        }}
      >
        <legend
          lang={langAttr}
          className="px-1.5 text-xs font-bold uppercase tracking-wider"
          style={{ color: "var(--color-text-primary)" }}
        >
          {copy.photoLegend}
        </legend>

        <div className="space-y-1.5">
          <label
            htmlFor="missing-temple-photo-url"
            lang={langAttr}
            className="block text-xs font-semibold"
            style={{ color: "var(--color-text-secondary)" }}
          >
            {copy.photoUrlLabel}
          </label>
          <input
            id="missing-temple-photo-url"
            type="url"
            value={photoUrl}
            onChange={(e) => {
              setPhotoUrl(e.target.value);
              clearError("photoUrl");
            }}
            placeholder="https://commons.wikimedia.org/wiki/File:..."
            aria-invalid={Boolean(fieldErrors.photoUrl)}
            className="w-full min-h-[44px] px-3 py-2.5 text-base rounded-sm border"
            style={{
              backgroundColor: "var(--color-surface)",
              borderColor: fieldErrors.photoUrl
                ? "var(--color-accent)"
                : "var(--color-border)",
            }}
          />
          {fieldErrors.photoUrl && (
            <p
              role="alert"
              lang={langAttr}
              className="text-xs font-medium"
              style={{ color: "var(--color-accent)" }}
            >
              {fieldErrors.photoUrl}
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label
              htmlFor="missing-temple-photo-license"
              lang={langAttr}
              className="block text-xs font-semibold"
              style={{ color: "var(--color-text-secondary)" }}
            >
              {copy.photoLicenseLabel}
            </label>
            <select
              id="missing-temple-photo-license"
              value={photoLicense}
              onChange={(e) => setPhotoLicense(e.target.value)}
              className="w-full min-h-[44px] px-3 py-2.5 text-base rounded-sm border"
              style={{
                backgroundColor: "var(--color-surface)",
                borderColor: "var(--color-border)",
              }}
            >
              {PHOTO_LICENSES.map((lic) => (
                <option key={lic} value={lic}>
                  {lic}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="missing-temple-photo-credit"
              lang={langAttr}
              className="block text-xs font-semibold"
              style={{ color: "var(--color-text-secondary)" }}
            >
              {copy.photoCreditLabel}
              {photoUrl.trim() ? (
                <span style={{ color: "var(--color-accent)" }}> *</span>
              ) : null}
            </label>
            <input
              id="missing-temple-photo-credit"
              type="text"
              value={photoCredit}
              onChange={(e) => {
                setPhotoCredit(e.target.value);
                clearError("photoCredit");
              }}
              placeholder="e.g. Photographer Name / Wikimedia Commons"
              aria-invalid={Boolean(fieldErrors.photoCredit)}
              className="w-full min-h-[44px] px-3 py-2.5 text-base rounded-sm border"
              style={{
                backgroundColor: "var(--color-surface)",
                borderColor: fieldErrors.photoCredit
                  ? "var(--color-accent)"
                  : "var(--color-border)",
              }}
            />
            {fieldErrors.photoCredit && (
              <p
                role="alert"
                lang={langAttr}
                className="text-xs font-medium"
                style={{ color: "var(--color-accent)" }}
              >
                {fieldErrors.photoCredit}
              </p>
            )}
          </div>
        </div>
      </fieldset>

      {/* Submitter Name & Email */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label
            htmlFor="missing-reporter-name"
            lang={langAttr}
            className="block text-xs font-bold uppercase tracking-wider"
            style={{ color: "var(--color-text-primary)" }}
          >
            {copy.nameLabel}{" "}
            <span style={{ color: "var(--color-accent)" }}>*</span>
          </label>
          <input
            id="missing-reporter-name"
            type="text"
            value={submittedBy}
            onChange={(e) => {
              setSubmittedBy(e.target.value);
              clearError("submittedBy");
            }}
            placeholder="e.g. Dr. K. Ramanathan"
            required
            aria-invalid={Boolean(fieldErrors.submittedBy)}
            className="w-full min-h-[44px] px-3 py-2.5 text-base rounded-sm border bg-transparent"
            style={{
              borderColor: fieldErrors.submittedBy
                ? "var(--color-accent)"
                : "var(--color-border)",
            }}
          />
          {fieldErrors.submittedBy && (
            <p
              role="alert"
              lang={langAttr}
              className="text-xs font-medium"
              style={{ color: "var(--color-accent)" }}
            >
              {fieldErrors.submittedBy}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="missing-reporter-email"
            lang={langAttr}
            className="block text-xs font-bold uppercase tracking-wider"
            style={{ color: "var(--color-text-primary)" }}
          >
            {copy.emailLabel}{" "}
            <span style={{ color: "var(--color-accent)" }}>*</span>
          </label>
          <input
            id="missing-reporter-email"
            type="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              clearError("email");
            }}
            placeholder="name@institution.edu"
            required
            aria-invalid={Boolean(fieldErrors.email)}
            className="w-full min-h-[44px] px-3 py-2.5 text-base rounded-sm border bg-transparent"
            style={{
              borderColor: fieldErrors.email
                ? "var(--color-accent)"
                : "var(--color-border)",
            }}
          />
          {fieldErrors.email && (
            <p
              role="alert"
              lang={langAttr}
              className="text-xs font-medium"
              style={{ color: "var(--color-accent)" }}
            >
              {fieldErrors.email}
            </p>
          )}
        </div>
      </div>

      {/* Consent check */}
      <div
        className="flex items-start gap-2.5 pt-1 text-sm"
        style={{ color: "var(--color-text-secondary)" }}
      >
        <input
          type="checkbox"
          id="missing-consent-check"
          checked={consentGiven}
          onChange={(e) => setConsentGiven(e.target.checked)}
          className="mt-1 h-4 w-4 rounded-xs"
        />
        <label
          htmlFor="missing-consent-check"
          lang={langAttr}
          className="cursor-pointer"
        >
          {copy.consentLabel}
        </label>
      </div>

      {/* Cloudflare Turnstile Challenge */}
      <div>
        <Challenge key={attempt} />
        {fieldErrors.captchaToken && (
          <p
            role="alert"
            className="text-xs font-medium mt-1"
            style={{ color: "var(--color-accent)" }}
          >
            {fieldErrors.captchaToken}
          </p>
        )}
      </div>

      {/* Submit Button */}
      <div className="pt-2">
        <button
          type="submit"
          data-testid="missing-temple-submit"
          disabled={isSubmitting || !consentGiven || retryAfterSec > 0}
          className="w-full min-h-[46px] flex items-center justify-center gap-2 px-5 py-3 text-sm font-bold rounded-sm shadow-xs transition-opacity hover:opacity-95 disabled:opacity-50"
          style={{
            backgroundColor: "var(--color-accent)",
            color: "var(--color-surface)",
          }}
        >
          <Send size={16} aria-hidden="true" />
          <span lang={langAttr}>
            {isSubmitting
              ? copy.submittingButton
              : retryAfterSec > 0
                ? `Try again in ${formatWaitDuration(retryAfterSec)}`
                : copy.submitButton}
          </span>
        </button>
      </div>
    </form>
  );
}
