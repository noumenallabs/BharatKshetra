"use client";

import { useEffect, useRef, useState } from "react";
import { placeResponseSchema, type PlaceDetail } from "@/lib/domain/place";
import { useSavedPlaces } from "@/context/SavedPlacesContext";
import { useLanguage } from "@/context/LanguageContext";

export function TempleDrawer({
  slug,
  onClose,
}: {
  slug: string;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [place, setPlace] = useState<PlaceDetail>();
  const [error, setError] = useState("");
  const { isSaved, toggleSave } = useSavedPlaces();
  const { language, isTelugu } = useLanguage();

  useEffect(() => {
    const element = dialog.current!;
    const previous = document.activeElement;
    element.showModal();
    const controller = new AbortController();
    fetch("/api/v1/places/" + encodeURIComponent(slug), {
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) {
          setError(
            response.status === 404
              ? "This place is no longer listed."
              : "Place details are unavailable.",
          );
          return;
        }
        const { data } = placeResponseSchema.parse(await response.json());
        if (controller.signal.aborted) return;
        setPlace(data);
        document.getElementById("place-map")?.dispatchEvent(
          new CustomEvent("atlas-focus", {
            detail: [data.longitude, data.latitude],
          }),
        );
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setError("Place details are unavailable.");
      });
    return () => {
      controller.abort();
      element.close();
      if (previous instanceof HTMLElement)
        previous.focus({ preventScroll: true });
    };
  }, [slug]);

  const dossier = place?.dossier;
  return (
    <dialog
      ref={dialog}
      data-place-drawer
      aria-labelledby="place-title"
      onCancel={onClose}
      className="fixed inset-auto right-0 bottom-0 m-0 max-h-[65svh] w-full max-w-full overflow-y-auto bg-[#fbf8f1] p-6 shadow-xl backdrop:bg-black/10 md:top-0 md:h-full md:max-h-full md:w-[26rem]"
    >
      <div className="flex items-start justify-between gap-3">
        <h2 id="place-title" className="text-2xl font-semibold">
          {place?.name ?? (isTelugu ? "ఆలయం" : "Temple")}
        </h2>
        <button
          type="button"
          onClick={onClose}
          className="rounded border px-3 py-2"
        >
          {isTelugu ? "మూసివేయి" : "Close"}
        </button>
      </div>
      {!place && <p role="status">{error || "Loading place…"}</p>}
      {place && (
        <div className="mt-4 space-y-5 break-words">
          <p>
            {[place.districtSlug, place.stateSlug]
              .filter(Boolean)
              .join(", ")
              .replaceAll("-", " ")}
          </p>
          <p>
            {place.latitude.toFixed(5)}, {place.longitude.toFixed(5)} ·{" "}
            {place.accuracy}
          </p>
          <p>
            Source ·{" "}
            <a className="underline" href={place.attribution.url}>
              {place.attribution.name}
            </a>{" "}
            · {place.attribution.license}
          </p>
          <div className="flex gap-4 items-center">
            <a
              className="rounded bg-[#7e1a2c] px-4 py-2 text-white"
              href={"/temples/" + encodeURIComponent(place.slug)}
            >
              {isTelugu ? "పూర్తి పేజీ" : "Full page"}
            </a>
            <button
              className="underline"
              type="button"
              aria-pressed={isSaved(place.slug)}
              onClick={() => toggleSave(place.slug)}
            >
              {isSaved(place.slug) ? "Remove from saved" : "Save place"}
            </button>
          </div>
          {dossier ? (
            <>
              <p>
                {dossier.translations?.[language]?.summary ?? dossier.summary}
              </p>
              {dossier.claims.map((claim, index) => (
                <section key={index} className="space-y-2">
                  <h3 className="inline-block bg-[#efe7d6] px-2 py-1 text-sm font-semibold capitalize">
                    {claim.kind.replaceAll("_", " ")}
                  </h3>
                  <p>{claim.text}</p>
                  <ul>
                    {claim.citations.map((citation, i) => (
                      <li key={i}>
                        <a className="underline" href={citation.url}>
                          {citation.title}
                        </a>
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
              {dossier.visit &&
                (
                  <section>
                    <h3 className="font-semibold">Visit information</h3>
                    <p>{dossier.visit.text}</p>
                    <p>Verified {dossier.visit.verified_at.slice(0, 10)}</p>
                  </section>
                )}
            </>
          ) : (
            <p>
              {isTelugu
                ? "ధృవీకరించిన చరిత్ర ఇంకా అందుబాటులో లేదు."
                : "No verified history yet."}
            </p>
          )}
          <a
            className="block underline"
            href={"/corrections?temple=" + encodeURIComponent(place.slug)}
          >
            Contribute a source
          </a>
        </div>
      )}
    </dialog>
  );
}
