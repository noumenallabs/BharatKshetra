"use client";

import React, { use, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAdmin } from "@/lib/admin/admin-context";
import { AdminTemple } from "@/lib/admin/admin-data";
import { TempleEditorForm } from "@/components/admin/TempleEditorForm";
import { InlineFeedbackBanner } from "@/components/feedback/InlineFeedbackBanner";
import { AdminModal } from "../../ui";
import { AlertTriangle, ArrowLeft } from "lucide-react";

export default function EditTemplePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const router = useRouter();
  const resolvedParams = use(params);
  const { temples, templesLoading, deleteTemple } = useAdmin();

  const idOrSlug = resolvedParams.id;
  const cachedTemple = useMemo(
    () => temples.find((t) => t.id === idOrSlug || t.slug === idOrSlug) ?? null,
    [temples, idOrSlug],
  );
  const [fallbackState, setFallbackState] = useState<{
    id: string;
    temple: AdminTemple | null;
    done: boolean;
  }>({ id: "", temple: null, done: false });
  const [showArchiveModal, setShowArchiveModal] = useState(false);
  const [isArchiving, setIsArchiving] = useState(false);
  const [archiveError, setArchiveError] = useState<string | null>(null);

  useEffect(() => {
    if (cachedTemple) return;

    let cancelled = false;
    (async () => {
      let mapped: AdminTemple | null = null;
      try {
        const res = await fetch(
          `/api/v1/temples/${encodeURIComponent(idOrSlug)}`,
          {
            cache: "no-store",
          },
        );
        if (res.ok) {
          const raw = await res.json();
          const td = raw?.data ?? raw;
          if (td && td.id && td.slug) {
            const capSetting = (s: string) =>
              s ? s.charAt(0).toUpperCase() + s.slice(1).toLowerCase() : "Hill";
            mapped = {
              id: td.id,
              slug: td.slug,
              name: {
                en: td.name?.primary ?? td.name?.en ?? td.slug,
                te:
                  td.name?.local ?? td.name?.te ?? td.name?.primary ?? td.slug,
              },
              locality: {
                en: td.locality?.en ?? td.locality ?? "",
                te: td.locality?.te ?? td.locality?.en ?? "",
              },
              primaryDeity:
                td.traditions?.[0]?.name ??
                td.traditions?.[0]?.slug ??
                td.primaryDeity ??
                "Unknown",
              deityTe: td.deityTe,
              complexType: td.complexType ?? "Sacred Temple Complex",
              tradition:
                td.traditions?.[0]?.slug ??
                td.traditions?.[0]?.name ??
                td.tradition ??
                "Shaiva",
              dynasty: td.dynasty ?? "",
              architectureStyle: td.architectureStyle ?? "Dravidian Style",
              century: td.century ?? td.claims?.[0]?.periodLabel ?? "",
              centuryCe: td.centuryCe ?? td.claims?.[0]?.periodStart ?? 1000,
              districtSlug: td.district?.slug ?? td.districtSlug ?? "",
              districtName: td.district?.name ?? td.districtName ?? "",
              districtNameTe: td.district?.localName ?? td.districtNameTe,
              stateSlug: td.state?.slug ?? td.stateSlug ?? "andhra-pradesh",
              setting: capSetting(
                td.settings?.[0]?.slug ?? td.setting ?? "Hill",
              ) as AdminTemple["setting"],
              settingIcon: (td.settings?.[0]?.icon ??
                td.settingIcon ??
                "landmark") as AdminTemple["settingIcon"],
              coordinates:
                td.coordinates ??
                (td.latitude && td.longitude
                  ? { lat: td.latitude, lng: td.longitude }
                  : { lat: 0, lng: 0 }),
              sthalaPurana:
                td.overview?.summary ?? td.sthalaPurana ?? td.overview ?? "",
              sthalaPuranaTe: td.overviewTe ?? td.sthalaPuranaTe,
              overview: td.overview?.summary ?? td.overview ?? "",
              overviewTe: td.overviewTe,
              architecturalHighlights:
                td.specialities?.map((s: { text: string }) => s.text) ??
                td.architecturalHighlights ??
                [],
              epigraphicalRecords:
                td.claims?.map(
                  (
                    c: {
                      id: string;
                      periodLabel?: string;
                      text: string;
                      sourceTitle?: string;
                    },
                    i: number,
                  ) => ({
                    inscriptionId:
                      c.id ??
                      `INS-${String(td.slug).toUpperCase().slice(0, 4)}-0${i + 1}`,
                    ruler: "Regional Sovereign",
                    year: c.periodLabel ?? "Historic Era",
                    centuryCe: 1200,
                    language: "Sanskrit / Regional",
                    summary: c.text ?? "",
                    sourceReference: c.sourceTitle ?? td.sourceStatus,
                  }),
                ) ??
                td.epigraphicalRecords ??
                [],
              festivals:
                td.festivals?.map(
                  (f: {
                    name: string;
                    description: string;
                    annualDate?: string;
                  }) => ({
                    name: f.name,
                    nameTe: undefined,
                    tithiOrMonth: f.annualDate ?? "Annual",
                    description: f.description ?? "",
                  }),
                ) ??
                td.festivals ??
                [],
              logistics: {
                dressCode:
                  td.visit?.etiquette ??
                  td.logistics?.dressCode ??
                  "Modest traditional attire required.",
                timings:
                  td.logistics?.timings ??
                  (td.visit?.morning && td.visit?.evening
                    ? `${td.visit.morning} & ${td.visit.evening}`
                    : "06:00 AM – 12:30 PM & 04:00 PM – 08:30 PM"),
                nearestRail:
                  td.visit?.nearestRail ?? td.logistics?.nearestRail ?? "",
                nearestAirport:
                  td.visit?.nearestAirport ??
                  td.logistics?.nearestAirport ??
                  "",
                accommodationAvailable:
                  td.logistics?.accommodationAvailable ?? true,
              },
              sources:
                td.sources ??
                td.claims
                  ?.map((c: { sourceTitle?: string }) => c.sourceTitle)
                  .filter(Boolean) ??
                [td.sourceStatus].filter(Boolean),
              status: (td.status as AdminTemple["status"]) ?? "published",
              prominence:
                (td.prominence as AdminTemple["prominence"]) ?? "standard",
              images:
                td.media?.map(
                  (
                    m: {
                      url: string;
                      caption?: string;
                      license?: string;
                      isPrimary?: boolean;
                    },
                    i: number,
                  ) => ({
                    url: m.url,
                    caption:
                      m.caption ??
                      `${td.name?.primary ?? td.slug} Architecture`,
                    credit: m.license ?? "Archaeological Survey Archives",
                    isPrimary: m.isPrimary ?? i === 0,
                  }),
                ) ??
                td.images ??
                [],
              tags:
                td.tags ??
                ([
                  td.traditions?.[0]?.name,
                  td.settings?.[0]?.name,
                  td.district?.name,
                ].filter(Boolean) as string[]),
              rating: td.rating ?? 4.8,
              isFeatured: td.isFeatured ?? false,
              updatedAt:
                td.updatedAt ?? td.publishedAt ?? new Date().toISOString(),
            };
          }
        }
      } catch {
        // remain not found
      } finally {
        if (!cancelled) {
          setFallbackState({ id: idOrSlug, temple: mapped, done: true });
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [idOrSlug, cachedTemple]);

  const temple =
    cachedTemple ??
    (fallbackState.id === idOrSlug ? fallbackState.temple : null);
  const fetchingFallback =
    !cachedTemple && !(fallbackState.id === idOrSlug && fallbackState.done);

  const handleConfirmArchive = async () => {
    if (!temple || isArchiving) return;
    setIsArchiving(true);
    setArchiveError(null);
    try {
      const res = await deleteTemple(temple.slug || temple.id);
      if (!res.ok) {
        setArchiveError(res.error || "Failed to archive temple record.");
        return;
      }
      setShowArchiveModal(false);
      router.push("/admin/temples");
    } finally {
      setIsArchiving(false);
    }
  };

  if (!temple && (templesLoading || fetchingFallback)) {
    return (
      <div className="p-12 text-center text-sm text-text-muted">
        Loading temple record…
      </div>
    );
  }

  if (!temple) {
    return (
      <div className="p-12 text-center max-w-lg mx-auto">
        <h2 className="text-lg font-semibold text-text-primary mb-2">
          Temple Record Not Found
        </h2>
        <p className="text-[13px] text-text-muted mb-5">
          Could not find temple record for identifier{" "}
          <code>{resolvedParams.id}</code>.
        </p>
        <Link
          href="/admin/temples"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-sm bg-accent hover:bg-accent-strong text-surface text-[13px] font-semibold no-underline transition-colors"
        >
          <ArrowLeft size={15} />
          <span>Return to Temple Catalog</span>
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-[960px] space-y-5">
      <div className="flex items-center gap-3">
        <Link
          href="/admin/temples"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm bg-surface border border-border text-[13px] font-medium text-text-primary no-underline hover:bg-surface-alt transition-colors"
        >
          <ArrowLeft size={15} />
          <span>Back to Temples</span>
        </Link>
      </div>

      <TempleEditorForm
        key={`edit-${temple.id}-${temple.slug}`}
        mode="edit"
        layout="page"
        initialTemple={temple}
        onCancel={() => router.push("/admin/temples")}
        onSaved={() => router.push("/admin/temples")}
        onArchive={() => {
          setArchiveError(null);
          setShowArchiveModal(true);
        }}
      />

      <AdminModal
        open={showArchiveModal}
        onOpenChange={(open) => {
          if (!isArchiving) setShowArchiveModal(open);
        }}
        title="Archive this temple?"
        titleIcon={<AlertTriangle size={20} className="text-accent shrink-0" />}
        maxWidth={440}
        showCloseButton={!isArchiving}
      >
        <div className="p-6 space-y-4">
          <p className="m-0 text-[13px] leading-relaxed text-text-primary">
            <strong>&ldquo;{temple.name.en}&rdquo;</strong> will be archived and
            removed from the public atlas. You can restore it later by changing
            its status.
          </p>

          {archiveError && (
            <InlineFeedbackBanner
              variant="error"
              message={`Archive failed: ${archiveError}`}
              onDismiss={() => setArchiveError(null)}
            />
          )}

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              disabled={isArchiving}
              onClick={() => setShowArchiveModal(false)}
              className="px-3.5 py-2 rounded-sm bg-surface-alt border border-border text-[13px] text-text-primary cursor-pointer hover:bg-surface disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={isArchiving}
              onClick={() => void handleConfirmArchive()}
              className="px-4 py-2 rounded-sm bg-accent hover:bg-accent-strong text-surface border-0 text-[13px] font-semibold cursor-pointer disabled:opacity-50"
            >
              {isArchiving ? "Archiving…" : "Archive record"}
            </button>
          </div>
        </div>
      </AdminModal>
    </div>
  );
}
