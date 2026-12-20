import { getDb, sql, createUuidV7, type DB } from "@/lib/db";
import type { Kysely, Transaction } from "kysely";
import { geographyRepository } from "@/lib/repositories/geography-repository";
import {
  templeRepository,
  type TempleFilterParams,
} from "@/lib/repositories/temple-repository";
import {
  buildCorrectionEditorHref,
  getCorrectionEditorTab,
  isAutoAppliedCorrectionCategory,
} from "@/lib/corrections-helpers";
import type {
  AdminTemple,
  AdminDistrict,
  AdminPilgrimageRoute,
  AdminSourceCitation,
  AdminCorrectionSubmission,
  AdminAuditEvent,
  AdminMediaItem,
} from "@/lib/admin/admin-data";
import type { Locale, Filters } from "@/lib/domain/schemas";

type DbOrTrx = Kysely<DB> | Transaction<DB>;

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Deterministic editorial fallback source (Level D) used to satisfy NOT NULL
// source_id FKs on schedules/facilities/specialities/uncited draft claims
// without bypassing Level A/B/C publishing gates.
export const EDITORIAL_WORKBENCH_SOURCE_ID =
  "0199e0d2-0000-7000-8999-000000000001";
const EDITORIAL_WORKBENCH_SOURCE_TITLE = "Admin Workbench Editorial Entry";

function slugifyValue(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function slugToTitle(slug: string): string {
  return slug
    .split(/[-_]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function parseDetailMeta(detail: unknown): Record<string, unknown> | null {
  if (typeof detail !== "string" || !detail.startsWith("{")) return null;
  try {
    const parsed = JSON.parse(detail);
    return parsed && typeof parsed === "object"
      ? (parsed as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

interface HydratedTempleChildren {
  traditions: Array<{
    slug: string;
    name_en: string;
    name_te: string | null;
    is_primary: boolean;
  }>;
  settings: Array<{
    slug: string;
    name_en: string;
    icon: string;
  }>;
  claims: Array<{
    id: string;
    locale: string;
    kind: string;
    period_start: number | null;
    period_end: number | null;
    period_label: string | null;
    text: string;
    confidence: string;
    display_order: number;
    review_status: string;
    detail: string | null;
    source_id: string | null;
    source_title: string | null;
  }>;
  specialities: Array<{
    text: string;
    display_order: number;
  }>;
  schedule: {
    notes_en: string | null;
    notes_te: string | null;
  } | null;
  facilities: Array<{
    slug: string;
    status: string;
    note_en: string | null;
  }>;
}

async function ensureEditorialSource(db: DbOrTrx): Promise<string> {
  await db
    .insertInto("sources")
    .values({
      id: EDITORIAL_WORKBENCH_SOURCE_ID,
      title: EDITORIAL_WORKBENCH_SOURCE_TITLE,
      author: "Bharat Kshetra Editorial Team",
      publication: "Admin Workbench",
      published_year: new Date().getUTCFullYear(),
      url: null,
      type: "editorial_note",
      quality_level: "D",
      note: "System editorial source for Admin Workbench entries without an external citation.",
    } as any)
    .onConflict((oc) => oc.column("id").doNothing())
    .execute();
  return EDITORIAL_WORKBENCH_SOURCE_ID;
}

async function upsertCitationSource(
  db: DbOrTrx,
  title: string,
  kind: "epigraphical" | "bibliographic",
): Promise<string> {
  const cleanTitle = title.trim();
  const existing = await db
    .selectFrom("sources")
    .select(["id"])
    .where("title", "=", cleanTitle)
    .executeTakeFirst();
  if (existing) return existing.id;

  const id = createUuidV7();
  await db
    .insertInto("sources")
    .values({
      id,
      title: cleanTitle,
      author: null,
      publication: null,
      published_year: null,
      url: /^https?:\/\//i.test(cleanTitle) ? cleanTitle : null,
      type: kind === "epigraphical" ? "inscription" : "scholarly_work",
      quality_level: kind === "epigraphical" ? "A" : "B",
      note: "Citation added via Admin Temple Editor",
    } as any)
    .execute();
  return id;
}

async function upsertTradition(
  db: DbOrTrx,
  label: string,
  nameTe?: string | null,
): Promise<{ id: string; slug: string; name_en: string }> {
  const clean = label.trim();
  const slug = slugifyValue(clean);
  const existing = await db
    .selectFrom("traditions")
    .select(["id", "slug", "name_en"])
    .where((eb) =>
      eb.or([
        eb("slug", "=", slug),
        sql<boolean>`lower(name_en) = ${clean.toLowerCase()}`,
      ]),
    )
    .executeTakeFirst();
  if (existing) return existing;

  const id = createUuidV7();
  await db
    .insertInto("traditions")
    .values({
      id,
      slug: slug || `tradition-${id.slice(0, 8)}`,
      name_en: clean,
      name_te: nameTe ?? null,
    } as any)
    .execute();
  return { id, slug: slug || `tradition-${id.slice(0, 8)}`, name_en: clean };
}

async function upsertSetting(
  db: DbOrTrx,
  label: string,
  icon?: string,
): Promise<string> {
  const clean = label.trim();
  const slug = slugifyValue(clean);
  const existing = await db
    .selectFrom("settings")
    .select(["id"])
    .where((eb) =>
      eb.or([
        eb("slug", "=", slug),
        sql<boolean>`lower(name_en) = ${clean.toLowerCase()}`,
      ]),
    )
    .executeTakeFirst();
  if (existing) return existing.id;

  const id = createUuidV7();
  await db
    .insertInto("settings")
    .values({
      id,
      slug: slug || `setting-${id.slice(0, 8)}`,
      name_en: clean,
      name_te: null,
      icon: icon || "landmark",
    } as any)
    .execute();
  return id;
}

async function upsertFacilityType(
  db: DbOrTrx,
  slug: string,
  nameEn: string,
): Promise<string> {
  const existing = await db
    .selectFrom("facility_types")
    .select(["id"])
    .where("slug", "=", slug)
    .executeTakeFirst();
  if (existing) return existing.id;

  const id = createUuidV7();
  await db
    .insertInto("facility_types")
    .values({
      id,
      slug,
      name_en: nameEn,
      name_te: null,
    } as any)
    .onConflict((oc) => oc.column("slug").doNothing())
    .execute();

  const resolved = await db
    .selectFrom("facility_types")
    .select(["id"])
    .where("slug", "=", slug)
    .executeTakeFirstOrThrow();
  return resolved.id;
}

async function deleteEditorFieldClaims(
  db: DbOrTrx,
  templeId: string,
  editorFields: Set<string>,
  alsoDeleteRawInscriptions = false,
): Promise<void> {
  const existingRows = await db
    .selectFrom("temple_claims as c")
    .leftJoin("claim_sources as cs", "cs.claim_id", "c.id")
    .select(["c.id", "c.kind", "c.review_status", "cs.detail"])
    .where("c.temple_id", "=", templeId)
    .execute();

  const idsToDelete = new Set<string>();
  for (const r of existingRows) {
    const meta = parseDetailMeta(r.detail);
    const ef = typeof meta?.editorField === "string" ? meta.editorField : null;
    if (ef && editorFields.has(ef)) {
      idsToDelete.add(r.id);
    } else if (
      alsoDeleteRawInscriptions &&
      !ef &&
      r.kind === "inscription" &&
      r.review_status === "draft"
    ) {
      idsToDelete.add(r.id);
    }
  }

  if (idsToDelete.size === 0) return;
  const ids = [...idsToDelete];
  await db.deleteFrom("claim_sources").where("claim_id", "in", ids).execute();
  await db.deleteFrom("temple_claims").where("id", "in", ids).execute();
}

async function insertEditorClaim(
  db: DbOrTrx,
  params: {
    templeId: string;
    locale: "en" | "te";
    kind: string;
    text: string;
    confidence: "high" | "medium" | "low";
    displayOrder: number;
    sourceId: string;
    detail: Record<string, unknown>;
    periodStart?: number | null;
    periodEnd?: number | null;
    periodLabel?: string | null;
  },
): Promise<string> {
  const claimId = createUuidV7();
  await db
    .insertInto("temple_claims")
    .values({
      id: claimId,
      temple_id: params.templeId,
      locale: params.locale,
      kind: params.kind,
      period_start: params.periodStart ?? null,
      period_end: params.periodEnd ?? null,
      period_label: params.periodLabel ?? null,
      text: params.text,
      confidence: params.confidence,
      disputed: false,
      dispute_note: null,
      display_order: params.displayOrder,
      review_status: "draft",
    } as any)
    .execute();

  await db
    .insertInto("claim_sources")
    .values({
      claim_id: claimId,
      source_id: params.sourceId,
      detail: JSON.stringify(params.detail),
    } as any)
    .execute();

  return claimId;
}

async function persistTempleChildRelations(
  trx: Transaction<DB>,
  templeId: string,
  payload: Partial<AdminTemple>,
  now: string,
): Promise<void> {
  const fallbackSourceId = await ensureEditorialSource(trx);

  // 1. Traditions (primaryDeity + tradition)
  if (payload.primaryDeity !== undefined || payload.tradition !== undefined) {
    const cleanDeity = (payload.primaryDeity ?? "").trim();
    const cleanTradition = (payload.tradition ?? "").trim();
    await trx
      .deleteFrom("temple_traditions")
      .where("temple_id", "=", templeId)
      .execute();

    let primaryRow: { id: string; slug: string; name_en: string } | null = null;
    if (cleanDeity) {
      primaryRow = await upsertTradition(trx, cleanDeity, payload.deityTe);
      await trx
        .insertInto("temple_traditions")
        .values({
          temple_id: templeId,
          tradition_id: primaryRow.id,
          is_primary: true,
        } as any)
        .execute();
    }

    if (cleanTradition) {
      const sameAsPrimary =
        primaryRow &&
        (primaryRow.name_en.toLowerCase() === cleanTradition.toLowerCase() ||
          primaryRow.slug === slugifyValue(cleanTradition));
      if (!sameAsPrimary) {
        const secondaryRow = await upsertTradition(
          trx,
          cleanTradition,
          payload.traditionTe,
        );
        if (!primaryRow || secondaryRow.id !== primaryRow.id) {
          await trx
            .insertInto("temple_traditions")
            .values({
              temple_id: templeId,
              tradition_id: secondaryRow.id,
              is_primary: !primaryRow,
            } as any)
            .onConflict((oc) =>
              oc.columns(["temple_id", "tradition_id"]).doNothing(),
            )
            .execute();
        }
      }
    }
  }

  // 2. Settings
  if (payload.setting !== undefined) {
    const cleanSetting = String(payload.setting ?? "").trim();
    await trx
      .deleteFrom("temple_settings")
      .where("temple_id", "=", templeId)
      .execute();
    if (cleanSetting) {
      const settingId = await upsertSetting(
        trx,
        cleanSetting,
        payload.settingIcon,
      );
      await trx
        .insertInto("temple_settings")
        .values({
          temple_id: templeId,
          setting_id: settingId,
        } as any)
        .onConflict((oc) => oc.columns(["temple_id", "setting_id"]).doNothing())
        .execute();
    }
  }

  // 3. Upsert bibliographic sources first so claims can link to an admissible source
  const resolvedBibSourceIds: Array<{ title: string; id: string }> = [];
  if (payload.sources !== undefined) {
    const seen = new Set<string>();
    for (const rawTitle of payload.sources) {
      const title = rawTitle.trim();
      if (!title || seen.has(title)) continue;
      seen.add(title);
      const srcId = await upsertCitationSource(trx, title, "bibliographic");
      resolvedBibSourceIds.push({ title, id: srcId });
    }
  }

  // Resolve primary source for child rows (prefer admissible bibliographic/inscription source, else Level-D fallback)
  let primarySourceId = resolvedBibSourceIds[0]?.id ?? fallbackSourceId;
  if (
    primarySourceId === fallbackSourceId &&
    Array.isArray(payload.epigraphicalRecords)
  ) {
    const firstCited = payload.epigraphicalRecords.find(
      (r) => r.sourceReference && r.sourceReference.trim().length > 0,
    );
    if (firstCited?.sourceReference) {
      primarySourceId = await upsertCitationSource(
        trx,
        firstCited.sourceReference,
        "epigraphical",
      );
    }
  }

  // 4. Sources -> temple_claims + claim_sources (editorField = "source_citation")
  if (payload.sources !== undefined) {
    await deleteEditorFieldClaims(trx, templeId, new Set(["source_citation"]));
    for (let i = 0; i < resolvedBibSourceIds.length; i++) {
      const s = resolvedBibSourceIds[i];
      await insertEditorClaim(trx, {
        templeId,
        locale: "en",
        kind: "institutional_publication",
        text: s.title,
        confidence: "high",
        displayOrder: 500 + i,
        sourceId: s.id,
        detail: { editorField: "source_citation", title: s.title },
      });
    }
  }

  // 5. Epigraphical Records -> temple_claims (kind = "inscription", review_status = "draft")
  if (payload.epigraphicalRecords !== undefined) {
    await deleteEditorFieldClaims(trx, templeId, new Set(["epigraphy"]), true);
    for (let i = 0; i < payload.epigraphicalRecords.length; i++) {
      const rec = payload.epigraphicalRecords[i];
      const recSourceId = rec.sourceReference?.trim()
        ? await upsertCitationSource(trx, rec.sourceReference, "epigraphical")
        : primarySourceId;
      const claimText =
        rec.summary?.trim() ||
        rec.ruler?.trim() ||
        rec.inscriptionId?.trim() ||
        `Inscription #${i + 1}`;
      await insertEditorClaim(trx, {
        templeId,
        locale: "en",
        kind: "inscription",
        text: claimText,
        confidence: "high",
        displayOrder: 100 + i,
        sourceId: recSourceId,
        periodStart: rec.centuryCe ?? null,
        periodLabel: rec.year?.trim() || null,
        detail: {
          editorField: "epigraphy",
          inscriptionId: rec.inscriptionId ?? "",
          ruler: rec.ruler ?? "",
          dynasty: rec.dynasty ?? undefined,
          year: rec.year ?? "",
          centuryCe: rec.centuryCe ?? undefined,
          language: rec.language ?? undefined,
          sourceReference: rec.sourceReference ?? undefined,
        },
      });
    }
  }

  // 6. Sthala Purana tab fields -> temple_claims (kind = "oral_tradition", review_status = "draft")
  const puranaFieldSpecs: Array<{
    key: keyof AdminTemple;
    editorField: string;
    locale: "en" | "te";
    order: number;
  }> = [
    {
      key: "sthalaPurana",
      editorField: "sthala_purana",
      locale: "en",
      order: 200,
    },
    {
      key: "sthalaPuranaTe",
      editorField: "sthala_purana_te",
      locale: "te",
      order: 201,
    },
    {
      key: "sthalaVriksha",
      editorField: "sthala_vriksha",
      locale: "en",
      order: 202,
    },
    {
      key: "sacredTirtha",
      editorField: "sacred_tirtha",
      locale: "en",
      order: 203,
    },
  ];
  for (const spec of puranaFieldSpecs) {
    if (payload[spec.key] !== undefined) {
      await deleteEditorFieldClaims(trx, templeId, new Set([spec.editorField]));
      const val = String(payload[spec.key] ?? "").trim();
      if (val) {
        await insertEditorClaim(trx, {
          templeId,
          locale: spec.locale,
          kind: "oral_tradition",
          text: val,
          confidence: "medium",
          displayOrder: spec.order,
          sourceId: primarySourceId,
          detail: { editorField: spec.editorField },
        });
      }
    }
  }

  // 7. Scholarly metadata fields (dynasty, century, architectureStyle)
  if (payload.dynasty !== undefined) {
    await deleteEditorFieldClaims(trx, templeId, new Set(["dynasty"]));
    const val = payload.dynasty.trim();
    if (val) {
      await insertEditorClaim(trx, {
        templeId,
        locale: "en",
        kind: "scholarly_interpretation",
        text: val,
        confidence: "medium",
        displayOrder: 300,
        sourceId: primarySourceId,
        detail: { editorField: "dynasty" },
      });
    }
  }

  if (payload.century !== undefined || payload.centuryCe !== undefined) {
    await deleteEditorFieldClaims(trx, templeId, new Set(["century"]));
    const val = (payload.century ?? "").trim();
    const ce =
      typeof payload.centuryCe === "number" &&
      Number.isFinite(payload.centuryCe)
        ? payload.centuryCe
        : null;
    if (val || ce !== null) {
      await insertEditorClaim(trx, {
        templeId,
        locale: "en",
        kind: "scholarly_interpretation",
        text: val || `${ce} CE`,
        confidence: "medium",
        displayOrder: 301,
        sourceId: primarySourceId,
        periodStart: ce,
        periodLabel: val || null,
        detail: { editorField: "century", centuryCe: ce ?? undefined },
      });
    }
  }

  if (payload.architectureStyle !== undefined) {
    await deleteEditorFieldClaims(
      trx,
      templeId,
      new Set(["architecture_style"]),
    );
    const val = payload.architectureStyle.trim();
    if (val) {
      await insertEditorClaim(trx, {
        templeId,
        locale: "en",
        kind: "scholarly_interpretation",
        text: val,
        confidence: "medium",
        displayOrder: 302,
        sourceId: primarySourceId,
        detail: { editorField: "architecture_style" },
      });
    }
  }

  // 8. Tags -> temple_claims (editorField = "tag", review_status = "draft")
  if (payload.tags !== undefined) {
    await deleteEditorFieldClaims(trx, templeId, new Set(["tag"]));
    const cleanTags = payload.tags.map((t) => t.trim()).filter(Boolean);
    for (let i = 0; i < cleanTags.length; i++) {
      await insertEditorClaim(trx, {
        templeId,
        locale: "en",
        kind: "scholarly_interpretation",
        text: cleanTags[i],
        confidence: "medium",
        displayOrder: 400 + i,
        sourceId: primarySourceId,
        detail: { editorField: "tag" },
      });
    }
  }

  // 9. Architectural Highlights -> temple_specialities
  if (payload.architecturalHighlights !== undefined) {
    await trx
      .deleteFrom("temple_specialities")
      .where("temple_id", "=", templeId)
      .execute();
    const highlights = payload.architecturalHighlights
      .map((h) => h.trim())
      .filter(Boolean);
    for (let i = 0; i < highlights.length; i++) {
      await trx
        .insertInto("temple_specialities")
        .values({
          id: createUuidV7(),
          temple_id: templeId,
          locale: "en",
          text: highlights[i],
          display_order: i,
          source_id: primarySourceId,
        } as any)
        .execute();
    }
  }

  // 10. Logistics -> temple_schedules + temple_facilities
  if (payload.logistics !== undefined) {
    const log = payload.logistics;
    const expiresAt = new Date(
      Date.now() + 180 * 24 * 60 * 60 * 1000,
    ).toISOString();

    await trx
      .insertInto("temple_schedules")
      .values({
        temple_id: templeId,
        timezone: "Asia/Kolkata",
        notes_en: log.timings?.trim() || null,
        notes_te: null,
        source_id: primarySourceId,
        verification_status: "stale",
        verified_at: now,
        expires_at: expiresAt,
        created_at: now,
        updated_at: now,
      } as any)
      .onConflict((oc) =>
        oc.column("temple_id").doUpdateSet({
          notes_en: log.timings?.trim() || null,
          source_id: primarySourceId,
          verified_at: now,
          expires_at: expiresAt,
          updated_at: now,
        } as any),
      )
      .execute();

    // Replace temple_facilities with normalized logistics entries
    await trx
      .deleteFrom("temple_facilities")
      .where("temple_id", "=", templeId)
      .execute();

    const facilityEntries: Array<{
      slug: string;
      nameEn: string;
      status: string;
      noteEn: string | null;
    }> = [];

    if (log.dressCode?.trim()) {
      facilityEntries.push({
        slug: "dress-code",
        nameEn: "Dress Code",
        status: "available",
        noteEn: log.dressCode.trim(),
      });
    }
    if (log.nearestRail?.trim()) {
      facilityEntries.push({
        slug: "nearest-rail",
        nameEn: "Nearest Railway Station",
        status: "available",
        noteEn: log.nearestRail.trim(),
      });
    }
    if (log.nearestAirport?.trim()) {
      facilityEntries.push({
        slug: "nearest-airport",
        nameEn: "Nearest Airport",
        status: "available",
        noteEn: log.nearestAirport.trim(),
      });
    }
    if (log.accommodationAvailable !== undefined) {
      facilityEntries.push({
        slug: "accommodation",
        nameEn: "Accommodation",
        status: log.accommodationAvailable ? "available" : "unavailable",
        noteEn: null,
      });
    }
    if (log.annadanamAvailable !== undefined) {
      facilityEntries.push({
        slug: "annadanam",
        nameEn: "Annadanam",
        status: log.annadanamAvailable ? "available" : "unavailable",
        noteEn: null,
      });
    }
    if (log.stepFreeApproach !== undefined) {
      facilityEntries.push({
        slug: "step-free-approach",
        nameEn: "Step-Free Approach",
        status: log.stepFreeApproach ? "available" : "unavailable",
        noteEn: null,
      });
    }
    if (log.photographyPolicy?.trim()) {
      facilityEntries.push({
        slug: "photography-policy",
        nameEn: "Photography Policy",
        status: "available",
        noteEn: log.photographyPolicy.trim(),
      });
    }
    if (log.morning?.trim()) {
      facilityEntries.push({
        slug: "morning-timings",
        nameEn: "Morning Timings",
        status: "available",
        noteEn: log.morning.trim(),
      });
    }
    if (log.evening?.trim()) {
      facilityEntries.push({
        slug: "evening-timings",
        nameEn: "Evening Timings",
        status: "available",
        noteEn: log.evening.trim(),
      });
    }
    if (log.contactPhone?.trim()) {
      facilityEntries.push({
        slug: "contact-phone",
        nameEn: "Contact Phone",
        status: "available",
        noteEn: log.contactPhone.trim(),
      });
    }
    if (log.website?.trim()) {
      facilityEntries.push({
        slug: "website",
        nameEn: "Official Website",
        status: "available",
        noteEn: log.website.trim(),
      });
    }

    for (const entry of facilityEntries) {
      const facilityId = await upsertFacilityType(
        trx,
        entry.slug,
        entry.nameEn,
      );
      await trx
        .insertInto("temple_facilities")
        .values({
          temple_id: templeId,
          facility_id: facilityId,
          status: entry.status,
          note_en: entry.noteEn,
          note_te: null,
          source_id: primarySourceId,
          verified_at: null,
        } as any)
        .execute();
    }
  }
}

async function fetchHydratedChildrenByTempleIds(
  db: DbOrTrx,
  templeIds: string[],
): Promise<Map<string, HydratedTempleChildren>> {
  const result = new Map<string, HydratedTempleChildren>();
  if (templeIds.length === 0) return result;

  for (const tid of templeIds) {
    result.set(tid, {
      traditions: [],
      settings: [],
      claims: [],
      specialities: [],
      schedule: null,
      facilities: [],
    });
  }

  const [
    traditionRows,
    settingRows,
    claimRows,
    specialityRows,
    scheduleRows,
    facilityRows,
  ] = await Promise.all([
    db
      .selectFrom("temple_traditions as tt")
      .innerJoin("traditions as tr", "tr.id", "tt.tradition_id")
      .select([
        "tt.temple_id",
        "tt.is_primary",
        "tr.slug",
        "tr.name_en",
        "tr.name_te",
      ])
      .where("tt.temple_id", "in", templeIds)
      .execute(),
    db
      .selectFrom("temple_settings as ts")
      .innerJoin("settings as st", "st.id", "ts.setting_id")
      .select(["ts.temple_id", "st.slug", "st.name_en", "st.icon"])
      .where("ts.temple_id", "in", templeIds)
      .execute(),
    db
      .selectFrom("temple_claims as c")
      .leftJoin("claim_sources as cs", "cs.claim_id", "c.id")
      .leftJoin("sources as s", "s.id", "cs.source_id")
      .select([
        "c.id",
        "c.temple_id",
        "c.locale",
        "c.kind",
        "c.period_start",
        "c.period_end",
        "c.period_label",
        "c.text",
        "c.confidence",
        "c.display_order",
        "c.review_status",
        "cs.detail",
        "s.id as source_id",
        "s.title as source_title",
      ])
      .where("c.temple_id", "in", templeIds)
      .orderBy("c.display_order", "asc")
      .execute(),
    db
      .selectFrom("temple_specialities")
      .select(["temple_id", "text", "display_order"])
      .where("temple_id", "in", templeIds)
      .orderBy("display_order", "asc")
      .execute(),
    db
      .selectFrom("temple_schedules")
      .select(["temple_id", "notes_en", "notes_te"])
      .where("temple_id", "in", templeIds)
      .execute(),
    db
      .selectFrom("temple_facilities as tf")
      .innerJoin("facility_types as ft", "ft.id", "tf.facility_id")
      .select(["tf.temple_id", "ft.slug", "tf.status", "tf.note_en"])
      .where("tf.temple_id", "in", templeIds)
      .execute(),
  ]);

  for (const r of traditionRows) {
    result.get(r.temple_id)?.traditions.push({
      slug: r.slug,
      name_en: r.name_en,
      name_te: r.name_te,
      is_primary: r.is_primary,
    });
  }
  for (const r of settingRows) {
    result.get(r.temple_id)?.settings.push({
      slug: r.slug,
      name_en: r.name_en,
      icon: r.icon,
    });
  }
  for (const r of claimRows) {
    result.get(r.temple_id)?.claims.push({
      id: r.id,
      locale: r.locale,
      kind: r.kind,
      period_start: r.period_start,
      period_end: r.period_end,
      period_label: r.period_label,
      text: r.text,
      confidence: r.confidence,
      display_order: r.display_order,
      review_status: r.review_status,
      detail: r.detail,
      source_id: r.source_id,
      source_title: r.source_title,
    });
  }
  for (const r of specialityRows) {
    result.get(r.temple_id)?.specialities.push({
      text: r.text,
      display_order: r.display_order,
    });
  }
  for (const r of scheduleRows) {
    const entry = result.get(r.temple_id);
    if (entry) {
      entry.schedule = { notes_en: r.notes_en, notes_te: r.notes_te };
    }
  }
  for (const r of facilityRows) {
    result.get(r.temple_id)?.facilities.push({
      slug: r.slug,
      status: r.status,
      note_en: r.note_en,
    });
  }

  return result;
}

// ── Admin Role Helpers ───────────────────────────────────────────────────────

export type AdminRole = string;

const PRIVILEGED_ROLES = new Set([
  "administrator",
  "admin",
  "chief_editor",
  "editor",
  "curator",
  "reviewer",
  "moderator",
]);

function canViewDrafts(role?: AdminRole): boolean {
  if (!role) return true; // server-side / system caller — allow; client callers pass role explicitly
  return PRIVILEGED_ROLES.has(role);
}

function assertCanViewDrafts(role?: AdminRole, includeDrafts?: boolean): void {
  if (includeDrafts && role && !canViewDrafts(role)) {
    throw new Error(`Role '${role}' is not authorized to view draft content`);
  }
}

function assertCanMutate(role?: AdminRole, action = "mutate"): void {
  if (role && !PRIVILEGED_ROLES.has(role)) {
    throw new Error(`Role '${role}' is not authorized to ${action}`);
  }
}

// ── Row mappers (DB -> Admin shape, hydrated without placeholder fallbacks) ─

function mapTempleRowToAdmin(
  row: any,
  district?: any,
  children?: HydratedTempleChildren,
): AdminTemple {
  const statusMap: Record<string, AdminTemple["status"]> = {
    published: "published",
    draft: "draft",
    under_review: "review",
    reviewed: "review",
    fact_check_queued: "review",
    fact_checked: "ready_to_publish",
    publish_queued: "ready_to_publish",
    unpublished: "draft",
    needs_revision: "needs_sources",
    archived: "archived",
    review: "review",
    needs_sources: "needs_sources",
    ready_to_publish: "ready_to_publish",
    ready_for_editorial_review: "review",
    in_editorial_review: "review",
    ready_for_fact_check: "review",
    in_fact_check: "review",
    correction_required: "needs_sources",
  };
  const rawStatus = row.status ?? "draft";
  const mappedStatus = statusMap[rawStatus] ?? "draft";

  // Traditions -> primaryDeity & tradition
  const traditionsList = children?.traditions ?? [];
  const primaryTrad =
    traditionsList.find((t) => t.is_primary) ?? traditionsList[0];
  const secondaryTrad = traditionsList.find((t) => !t.is_primary);
  const primaryDeity = primaryTrad
    ? primaryTrad.name_en || slugToTitle(primaryTrad.slug)
    : row.primary_deity
      ? slugToTitle(String(row.primary_deity))
      : "";
  const tradition = secondaryTrad?.name_en ?? primaryTrad?.name_en ?? "";
  const traditionTe =
    secondaryTrad?.name_te ?? primaryTrad?.name_te ?? undefined;

  // Settings -> setting & settingIcon
  const primarySetting = children?.settings?.[0];
  const setting = (
    primarySetting ? slugToTitle(primarySetting.slug) : ""
  ) as AdminTemple["setting"];
  const settingIcon = (primarySetting?.icon ??
    "building-2") as AdminTemple["settingIcon"];

  // Claims -> sthalaPurana, dynasty, century, architectureStyle, epigraphicalRecords, sources, tags
  let sthalaPurana = "";
  let sthalaPuranaTe: string | undefined = undefined;
  let sthalaVriksha: string | undefined = undefined;
  let sacredTirtha: string | undefined = undefined;
  let dynasty = "";
  let architectureStyle = "";
  let century = "";
  let centuryCe = 0;
  const epigraphicalRecords: AdminTemple["epigraphicalRecords"] = [];
  const explicitSources: string[] = [];
  const fallbackSources: string[] = [];
  const tags: string[] = [];
  const seenClaimIds = new Set<string>();

  for (const c of children?.claims ?? []) {
    if (seenClaimIds.has(c.id)) continue;
    seenClaimIds.add(c.id);

    const meta = parseDetailMeta(c.detail);
    const editorField =
      typeof meta?.editorField === "string" ? meta.editorField : null;

    if (
      c.source_title &&
      c.source_id !== EDITORIAL_WORKBENCH_SOURCE_ID &&
      !fallbackSources.includes(c.source_title)
    ) {
      fallbackSources.push(c.source_title);
    }

    if (editorField === "sthala_purana") {
      sthalaPurana = c.text;
    } else if (editorField === "sthala_purana_te") {
      sthalaPuranaTe = c.text;
    } else if (editorField === "sthala_vriksha") {
      sthalaVriksha = c.text;
    } else if (editorField === "sacred_tirtha") {
      sacredTirtha = c.text;
    } else if (editorField === "dynasty") {
      dynasty = c.text;
    } else if (editorField === "architecture_style") {
      architectureStyle = c.text;
    } else if (editorField === "century") {
      century = c.period_label ?? c.text;
      centuryCe =
        typeof meta?.centuryCe === "number"
          ? meta.centuryCe
          : (c.period_start ?? 0);
    } else if (editorField === "tag") {
      tags.push(c.text);
    } else if (editorField === "source_citation") {
      const title =
        typeof meta?.title === "string"
          ? meta.title
          : (c.source_title ?? c.text);
      if (title && !explicitSources.includes(title)) {
        explicitSources.push(title);
      }
    } else if (
      editorField === "epigraphy" ||
      (!editorField && c.kind === "inscription")
    ) {
      epigraphicalRecords.push({
        inscriptionId:
          typeof meta?.inscriptionId === "string" ? meta.inscriptionId : c.id,
        ruler: typeof meta?.ruler === "string" ? meta.ruler : "",
        dynasty: typeof meta?.dynasty === "string" ? meta.dynasty : undefined,
        year:
          typeof meta?.year === "string" ? meta.year : (c.period_label ?? ""),
        centuryCe:
          typeof meta?.centuryCe === "number"
            ? meta.centuryCe
            : (c.period_start ?? undefined),
        language:
          typeof meta?.language === "string" ? meta.language : undefined,
        summary: c.text,
        sourceReference:
          typeof meta?.sourceReference === "string"
            ? meta.sourceReference
            : c.source_id !== EDITORIAL_WORKBENCH_SOURCE_ID
              ? (c.source_title ?? undefined)
              : undefined,
      });
    }
  }

  const sources =
    explicitSources.length > 0 ? explicitSources : fallbackSources;

  // Architectural highlights from temple_specialities
  const architecturalHighlights = (children?.specialities ?? []).map(
    (s) => s.text,
  );

  // Logistics from temple_schedules + temple_facilities
  const facilityBySlug = new Map(
    (children?.facilities ?? []).map((f) => [f.slug, f]),
  );
  const accommodationRow = facilityBySlug.get("accommodation");
  const annadanamRow = facilityBySlug.get("annadanam");
  const stepFreeRow = facilityBySlug.get("step-free-approach");

  return {
    id: row.id,
    slug: row.canonical_slug ?? row.slug ?? row.id,
    name: {
      en: row.name_en ?? row.nameEn ?? "",
      te: row.name_te ?? row.nameTe ?? "",
    },
    locality: {
      en: row.locality_en ?? row.localityEn ?? "",
      te: row.locality_te ?? row.localityTe ?? "",
    },
    primaryDeity,
    deityTe: undefined,
    complexType: "Standalone Temple Complex",
    tradition,
    traditionTe,
    dynasty,
    architectureStyle,
    century,
    centuryCe,
    districtSlug: district?.slug ?? row.district_slug ?? row.districtSlug ?? "",
    districtName:
      district?.name_en ?? district?.nameEn ?? row.district_name ?? "",
    districtNameTe: district?.name_te ?? district?.nameTe ?? undefined,
    stateSlug: row.state_slug ?? row.stateSlug ?? "",
    setting,
    settingIcon,
    coordinates: {
      lat: Number(row.latitude ?? row.lat ?? 0),
      lng: Number(row.longitude ?? row.lng ?? 0),
    },
    sthalaPurana,
    sthalaPuranaTe,
    sthalaVriksha,
    sacredTirtha,
    overview: row.summary_en ?? row.summaryEn ?? "",
    overviewTe: row.summary_te ?? row.summaryTe ?? undefined,
    architecturalHighlights,
    epigraphicalRecords,
    festivals: [],
    logistics: {
      dressCode: facilityBySlug.get("dress-code")?.note_en ?? "",
      timings: children?.schedule?.notes_en ?? "",
      morning: facilityBySlug.get("morning-timings")?.note_en ?? undefined,
      evening: facilityBySlug.get("evening-timings")?.note_en ?? undefined,
      nearestRail: facilityBySlug.get("nearest-rail")?.note_en ?? "",
      nearestAirport: facilityBySlug.get("nearest-airport")?.note_en ?? "",
      accommodationAvailable: accommodationRow?.status === "available",
      annadanamAvailable: annadanamRow
        ? annadanamRow.status === "available"
        : undefined,
      stepFreeApproach: stepFreeRow
        ? stepFreeRow.status === "available"
        : undefined,
      photographyPolicy:
        facilityBySlug.get("photography-policy")?.note_en ?? undefined,
      contactPhone: facilityBySlug.get("contact-phone")?.note_en ?? undefined,
      website: facilityBySlug.get("website")?.note_en ?? undefined,
    },
    sources,
    status: mappedStatus,
    prominence: (row.prominence as AdminTemple["prominence"]) ?? "standard",
    evidenceTier:
      (row.evidence_tier as AdminTemple["evidenceTier"]) ?? "governed",
    autoAdmittedAt: row.auto_admitted_at ?? undefined,
    images: [],
    tags,
    rating: undefined,
    isFeatured: row.prominence === "flagship",
    updatedAt:
      row.updated_at ??
      row.updatedAt ??
      row.created_at ??
      new Date().toISOString(),
  };
}

function mapDistrictRowToAdmin(row: any): AdminDistrict {
  return {
    id: row.id,
    code: row.code,
    slug: row.slug,
    name: {
      en: row.name_en ?? row.nameEn ?? row.code,
      te: row.name_te ?? row.nameTe ?? row.name_en ?? "",
    },
    stateSlug: "andhra-pradesh",
    headquarters: row.headquarters ?? row.name_en ?? row.code,
    geographicalRegion: "Coastal Andhra",
    rivers: [],
    culturalSummary: row.cultural_summary ?? "",
    culturalSummaryTe: undefined,
    historicalSignificance: "",
    templeCount: Number(row.templeCount ?? row.temple_count ?? 0),
    coordinates: {
      lat: Number(row.centroid_lat ?? row.centroidLat ?? 0),
      lng: Number(row.centroid_lng ?? row.centroidLng ?? 0),
    },
    status: (row.status === "active"
      ? "active"
      : row.status === "draft"
        ? "draft"
        : "archived") as AdminDistrict["status"],
    updatedAt: row.updated_at ?? row.updatedAt ?? new Date().toISOString(),
  };
}

function mapRouteRowToAdmin(row: any, stops: any[] = []): AdminPilgrimageRoute {
  return {
    id: row.id,
    slug: row.slug,
    title: {
      en: row.title_en ?? row.titleEn ?? row.slug,
      te: row.title_te ?? row.titleTe ?? row.title_en ?? "",
    },
    description: row.summary_en ?? row.summaryEn ?? "",
    descriptionTe: row.summary_te ?? row.summaryTe ?? undefined,
    theme: row.theme ?? "General",
    geographicSpan: row.geographic_span ?? row.geographicSpan ?? "",
    waypoints: stops.map((s: any, idx: number) => ({
      templeId: s.temple_id ?? s.templeId ?? s.id ?? `stop-${idx}`,
      templeSlug: s.temple_slug ?? s.templeSlug ?? s.temple_id ?? `stop-${idx}`,
      templeName: {
        en:
          s.temple_name_en ??
          s.templeNameEn ??
          s.name_en ??
          s.temple_slug ??
          "Unknown",
        te: s.temple_name_te ?? s.templeNameTe ?? s.temple_name_en ?? "Unknown",
      },
      districtName: s.district_name ?? s.districtName ?? undefined,
      order: Number(s.stop_order ?? s.stopOrder ?? idx + 1),
      recommendedStay: "3 Hours",
      coordinates:
        s.latitude && s.longitude
          ? { lat: Number(s.latitude), lng: Number(s.longitude) }
          : undefined,
      notes: s.note_en ?? s.noteEn ?? undefined,
    })),
    totalDistanceKm: 0,
    estimatedDays: Math.max(1, Math.ceil(stops.length / 2)),
    transportAdvice: row.transport_caveat ?? row.transportCaveat ?? undefined,
    status: (row.status === "published"
      ? "published"
      : row.status === "archived"
        ? "archived"
        : "draft") as AdminPilgrimageRoute["status"],
    isFeatured: false,
    updatedAt:
      row.updated_at ??
      row.updatedAt ??
      row.created_at ??
      new Date().toISOString(),
  };
}

function mapSourceRowToAdmin(row: any): AdminSourceCitation {
  return {
    id: row.id,
    title: row.title ?? "Untitled Source",
    authorOrInscriber: row.author ?? row.publication ?? "Unknown",
    type: (row.type === "inscription"
      ? "epigraphical"
      : row.type === "institutional_publication"
        ? "scholarly_work"
        : "scholarly_work") as AdminSourceCitation["type"],
    yearOrPeriod: row.published_year ? String(row.published_year) : "Unknown",
    referenceNumber: row.id,
    excerpt: row.note ?? row.title ?? "",
    url: row.url ?? undefined,
    qualityLevel:
      (row.quality_level as AdminSourceCitation["qualityLevel"]) ?? "B",
    templeCount: undefined,
    updatedAt: row.created_at ?? new Date().toISOString(),
  };
}

function mapCorrectionRowToAdmin(
  row: any,
  temple?: any,
): AdminCorrectionSubmission {
  const categoryMap: Record<string, AdminCorrectionSubmission["category"]> = {
    sthala_purana: "sthala_purana",
    epigraphy: "epigraphy",
    logistics: "logistics",
    architecture: "architecture",
    coordinates: "coordinates",
    inscription: "epigraphy",
    other: "other",
  };
  const statusMap: Record<string, AdminCorrectionSubmission["status"]> = {
    new: "pending",
    triaged: "in_review",
    needs_source: "pending",
    accepted: "in_review",
    rejected: "rejected",
    duplicate: "rejected",
    applied: "approved",
    closed: "approved",
    pending: "pending",
    approved: "approved",
    in_review: "in_review",
  };
  const category = categoryMap[row.field ?? "other"] ?? "other";
  const templeId = row.temple_id ?? row.templeId ?? "";
  const requiresEditorHandoff =
    Boolean(templeId) && !isAutoAppliedCorrectionCategory(category);
  const editorTab = getCorrectionEditorTab(category);
  const editorHref = templeId
    ? buildCorrectionEditorHref({
        templeId,
        category,
        correctionId: row.id,
      })
    : undefined;
  return {
    id: row.id,
    templeId,
    templeSlug: temple?.canonical_slug ?? temple?.slug ?? templeId,
    templeName: temple?.name_en ?? row.reported_name ?? templeId ?? "",
    submittedBy: row.submitted_by ?? "Community Contributor",
    email: row.contact_email ?? row.contactEmail ?? "",
    category,
    proposedChanges: row.suggested_correction ?? row.suggestedCorrection ?? "",
    currentValue: undefined,
    sourceReferences: row.source_url ?? row.sourceUrl ?? undefined,
    status: statusMap[row.status ?? "pending"] ?? "pending",
    adminNotes: row.notes ?? undefined,
    rejectionReason: undefined,
    requiresEditorHandoff,
    editorTab,
    editorHref,
    createdAt: row.created_at ?? new Date().toISOString(),
    updatedAt: row.updated_at ?? row.created_at ?? new Date().toISOString(),
  };
}

function mapAuditRowToAdmin(row: any): AdminAuditEvent {
  return {
    id: row.id,
    timestamp: row.created_at ?? new Date().toISOString(),
    actor: {
      name: row.actor_id ?? "System",
      email: row.actor_id ?? "system@dvara.heritage.in",
      role: row.actor_role ?? row.actorRole ?? "system",
    },
    action:
      (row.action?.toUpperCase() as AdminAuditEvent["action"]) ?? "UPDATE",
    entityType: (row.entity_type as AdminAuditEvent["entityType"]) ?? "temple",
    entityId: row.entity_id ?? row.id,
    entityName: row.entity_id ?? row.id,
    summary:
      `${row.action ?? "update"} ${row.entity_type ?? "entity"} ${row.entity_id ?? ""}`.trim(),
    diffBefore: (row.diff as any)?.before ?? undefined,
    diffAfter: (row.diff as any)?.after ?? row.diff ?? undefined,
    ipAddress: undefined,
  };
}

function mapMediaRowToAdmin(row: any): AdminMediaItem {
  return {
    id: row.id,
    title: row.object_key ?? row.title ?? row.id,
    url:
      row.source_url ??
      (row.object_key?.startsWith("http")
        ? row.object_key
        : `/media/${row.object_key ?? row.id}`),
    type: "photo",
    templeId: undefined,
    templeName: undefined,
    districtSlug: undefined,
    license: row.license ?? "CC BY-SA 4.0",
    credit: row.rights_holder ?? row.creator ?? "Unknown",
    altTextEn: row.alt_text_en ?? row.altTextEn ?? row.object_key ?? "",
    altTextTe: row.alt_text_te ?? row.altTextTe ?? undefined,
    caption: row.caption_en ?? row.captionEn ?? undefined,
    tags: [],
    width: row.width ?? 0,
    height: row.height ?? 0,
    bytes: row.bytes ?? 0,
    moderationStatus:
      (row.moderation_status as AdminMediaItem["moderationStatus"]) ??
      "pending",
    createdAt: row.created_at ?? new Date().toISOString(),
  };
}

// ── Service ──────────────────────────────────────────────────────────────────

export interface AdminListTemplesOptions {
  includeDrafts?: boolean;
  role?: AdminRole;
  stateSlug?: string;
  limit?: number;
  cursor?: string;
  locale?: Locale;
  search?: string;
  districtSlug?: string;
  status?: string;
}

export class AdminCatalogService {
  /**
   * Admin-scoped listTemples — status-aware, role-checked.
   * Mirrors public-catalog-service.ts:listTemples but without published-only filter when includeDrafts=true.
   * Reuses templeRepository for published-only fast path.
   */
  async listTemples(
    filters: TempleFilterParams & { status?: string; search?: string } = {},
    options: AdminListTemplesOptions = {},
  ): Promise<{
    items: AdminTemple[];
    hasMore: boolean;
    nextCursor: string | null;
    total?: number;
  }> {
    const includeDrafts = options.includeDrafts ?? false;
    const role = options.role;
    try {
      assertCanViewDrafts(role, includeDrafts);
    } catch (e) {
      // role check failure — return empty for safety (fail closed on unauthorized draft view)
      if (includeDrafts) {
        return { items: [], hasMore: false, nextCursor: null, total: 0 };
      }
    }

    // Fast path: published-only delegates to templeRepository (reuse per spec).
    // Only when a single state is requested; otherwise fall through to the
    // cross-state DB query below.
    if (!includeDrafts && !filters.status && options.stateSlug) {
      try {
        const stateSlug = options.stateSlug;
        const state = await geographyRepository.getStateBySlug(stateSlug);
        if (!state)
          return { items: [], hasMore: false, nextCursor: null, total: 0 };
        const repoParams: TempleFilterParams = {
          ...filters,
          limit: options.limit,
          cursor: options.cursor,
          locale: options.locale,
          search: options.search ?? filters.search,
          districtSlug: options.districtSlug ?? filters.districtSlug,
        };
        const result = await templeRepository.listPublishedTemples(
          state.id,
          repoParams,
        );
        // Map TempleSummary -> AdminTemple via DB fetch for full shape? Use summary mapping
        // For performance, map summaries directly
        const items: AdminTemple[] = (result.items as any[]).map((s: any) =>
          mapTempleRowToAdmin(
            {
              id: s.id,
              canonical_slug: s.slug,
              name_en: s.name?.primary ?? s.nameEn ?? s.slug,
              name_te: s.name?.local ?? null,
              locality_en: s.locality ?? "",
              latitude: s.location?.latitude ?? 0,
              longitude: s.location?.longitude ?? 0,
              status: "published",
              prominence: "standard",
              summary_en: "",
              updated_at: new Date().toISOString(),
            },
            { slug: s.district?.slug, name_en: s.district?.name },
          ),
        );
        return {
          items,
          hasMore: result.hasMore,
          nextCursor: result.nextCursor,
          total: result.total,
        };
      } catch {
        // fall through to DB query
      }
    }

    // Admin query: include drafts — full Kysely query
    try {
      const db = getDb();
      // No stateSlug means all states (never default to one state's scope —
      // that hid every other state's drafts from the review queue).
      let state: { id: string } | null = null;
      if (options.stateSlug) {
        state = await geographyRepository.getStateBySlug(options.stateSlug);
        if (!state)
          return { items: [], hasMore: false, nextCursor: null, total: 0 };
      }

      const limit = Math.min(Math.max(options.limit ?? 100, 1), 500);
      let query = db
        .selectFrom("temples as t")
        .innerJoin("districts as d", "d.id", "t.district_id")
        .innerJoin("states as s", "s.id", "t.state_id")
        .leftJoin("temple_traditions as tt", (join) =>
          join
            .onRef("tt.temple_id", "=", "t.id")
            .on("tt.is_primary", "=", true as any),
        )
        .leftJoin("traditions as tr", "tr.id", "tt.tradition_id")
        .select([
          "t.id",
          "t.canonical_slug",
          "t.name_en",
          "t.name_te",
          "t.locality_en",
          "t.locality_te",
          "t.latitude",
          "t.longitude",
          "t.status",
          "t.prominence",
          "t.summary_en",
          "t.summary_te",
          "t.updated_at",
          "t.created_at",
          "d.slug as districtSlug",
          "d.name_en as districtName",
          "d.name_te as districtNameTe",
          "s.slug as state_slug",
          "tr.slug as primary_deity",
        ]);
      if (state) {
        query = query.where("t.state_id", "=", (state as { id: string }).id);
      }

      if (!includeDrafts) {
        query = query.where("t.status", "=", "published");
      } else if (filters.status) {
        query = query.where("t.status", "=", filters.status as any);
      }

      if (filters.districtSlug || options.districtSlug) {
        const dSlug = (filters.districtSlug ?? options.districtSlug)!;
        // Guard the uuid comparison: a slug value would throw
        // "invalid input syntax for type uuid" and empty the whole list.
        query = query.where((eb) =>
          /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
            dSlug,
          )
            ? eb.or([eb("d.slug", "=", dSlug), eb("d.id", "=", dSlug)])
            : eb("d.slug", "=", dSlug),
        );
      }

      const search = options.search ?? filters.search;
      if (search && search.trim().length > 0) {
        const q = search.trim();
        query = query.where((eb) =>
          eb.or([
            sql<boolean>`t.search_document_en @@ plainto_tsquery('english', unaccent(${q}))`,
            sql<boolean>`unaccent(t.name_en) ILIKE '%' || unaccent(${q}) || '%'`,
            sql<boolean>`coalesce(t.name_te, '') LIKE '%' || ${q} || '%'`,
          ]),
        );
      }

      if (options.cursor) {
        try {
          const decoded = JSON.parse(
            Buffer.from(options.cursor, "base64").toString("utf8"),
          );
          if (decoded.name && decoded.id) {
            query = query.where((eb) =>
              eb.or([
                eb("t.name_en", ">", decoded.name),
                eb.and([
                  eb("t.name_en", "=", decoded.name),
                  eb("t.id", ">", decoded.id),
                ]),
              ]),
            );
          } else if (decoded.id) {
            query = query.where("t.id", ">", decoded.id);
          }
        } catch {
          query = query.where("t.id", ">", options.cursor);
        }
      }

      // Real catalog total for the active filters (distinct: the primary-tradition
      // left join can fan out). Powers "of N total" and the sidebar badges.
      let total = 0;
      try {
        const countRow = await query
          .clearSelect()
          .select((eb) => eb.fn.count<number>("t.id").distinct().as("total"))
          .executeTakeFirst();
        total = Number(countRow?.total ?? 0);
      } catch {}

      query = query.orderBy("t.name_en", "asc").orderBy("t.id", "asc");

      const rows = await query.limit(limit + 1).execute();
      const hasMore = rows.length > limit;
      const page = hasMore ? rows.slice(0, limit) : rows;

      const childrenMap = await fetchHydratedChildrenByTempleIds(
        db,
        page.map((r: any) => r.id),
      );
      const items = page.map((r: any) =>
        mapTempleRowToAdmin(
          r,
          {
            slug: r.districtSlug,
            name_en: r.districtName,
            name_te: r.districtNameTe,
          },
          childrenMap.get(r.id),
        ),
      );

      let nextCursor: string | null = null;
      if (hasMore && page.length > 0) {
        const last = page[page.length - 1] as any;
        nextCursor = Buffer.from(
          JSON.stringify({ name: last.name_en, id: last.id }),
        ).toString("base64");
      }

      return { items, hasMore, nextCursor, total };
    } catch (err) {
      // DB not configured or query failed — fallback to empty (spec: fallback to [])
      return { items: [], hasMore: false, nextCursor: null, total: 0 };
    }
  }

  /**
   * Admin getTempleById — without published filter, hydrating all normalized child tables.
   */
  async getTempleById(
    id: string,
    options: {
      includeDrafts?: boolean;
      role?: AdminRole;
      locale?: Locale;
      db?: DbOrTrx;
    } = {},
  ): Promise<AdminTemple | null> {
    try {
      assertCanViewDrafts(options.role, options.includeDrafts);
      const db = options.db ?? getDb();
      const row = await db
        .selectFrom("temples as t")
        .leftJoin("districts as d", "d.id", "t.district_id")
        .leftJoin("states as s", "s.id", "t.state_id")
        .leftJoin("temple_traditions as tt", (join) =>
          join
            .onRef("tt.temple_id", "=", "t.id")
            .on("tt.is_primary", "=", true as any),
        )
        .leftJoin("traditions as tr", "tr.id", "tt.tradition_id")
        .selectAll("t")
        .select([
          "d.slug as districtSlug",
          "d.name_en as districtName",
          "d.name_te as districtNameTe",
          "s.slug as state_slug",
          "tr.slug as primary_deity",
        ])
        .where("t.id", "=", id)
        .executeTakeFirst();

      if (!row) return null;

      const childrenMap = await fetchHydratedChildrenByTempleIds(db, [row.id]);
      return mapTempleRowToAdmin(
        row,
        {
          slug: (row as any).districtSlug,
          name_en: (row as any).districtName,
          name_te: (row as any).districtNameTe,
        },
        childrenMap.get(row.id),
      );
    } catch {
      return null;
    }
  }

  /**
   * Admin getTempleBySlug — without published filter, hydrating all normalized child tables.
   */
  async getTempleBySlug(
    slug: string,
    options: {
      includeDrafts?: boolean;
      role?: AdminRole;
      stateSlug?: string;
      locale?: Locale;
    } = {},
  ): Promise<AdminTemple | null> {
    try {
      assertCanViewDrafts(options.role, options.includeDrafts);
      const db = getDb();
      const stateSlug = options.stateSlug;
      let query = db
        .selectFrom("temples as t")
        .leftJoin("districts as d", "d.id", "t.district_id")
        .leftJoin("states as s", "s.id", "t.state_id")
        .leftJoin("temple_traditions as tt", (join) =>
          join
            .onRef("tt.temple_id", "=", "t.id")
            .on("tt.is_primary", "=", true as any),
        )
        .leftJoin("traditions as tr", "tr.id", "tt.tradition_id")
        .selectAll("t")
        .select([
          "d.slug as districtSlug",
          "d.name_en as districtName",
          "d.name_te as districtNameTe",
          "s.slug as state_slug",
          "tr.slug as primary_deity",
        ])
        .where((eb) =>
          UUID_REGEX.test(slug)
            ? eb.or([eb("t.canonical_slug", "=", slug), eb("t.id", "=", slug)])
            : eb("t.canonical_slug", "=", slug),
        );

      if (stateSlug) {
        try {
          const state = await geographyRepository.getStateBySlug(stateSlug);
          if (state) {
            query = query.where("t.state_id", "=", state.id);
          }
        } catch {}
      }

      const row = await query.executeTakeFirst();
      if (!row) return null;

      const childrenMap = await fetchHydratedChildrenByTempleIds(db, [row.id]);
      return mapTempleRowToAdmin(
        row,
        {
          slug: (row as any).districtSlug,
          name_en: (row as any).districtName,
          name_te: (row as any).districtNameTe,
        },
        childrenMap.get(row.id),
      );
    } catch {
      return null;
    }
  }

  /** Alias for getTempleBySlug */
  async getTemple(
    stateSlugOrId: string = "andhra-pradesh",
    templeSlug: string,
    locale: Locale = "en",
    options: { role?: AdminRole } = {},
  ): Promise<AdminTemple | null> {
    return this.getTempleBySlug(templeSlug, {
      stateSlug: stateSlugOrId,
      locale,
      role: options.role,
      includeDrafts: true,
    });
  }

  /** Convenience alias for getTempleBySlug with state */
  async getTempleBySlugWithState(
    slug: string,
    stateSlug: string = "andhra-pradesh",
    locale: Locale = "en",
  ): Promise<AdminTemple | null> {
    return this.getTempleBySlug(slug, {
      stateSlug,
      locale,
      includeDrafts: true,
    });
  }

  /**
   * Create temple (admin-only) — persists core row and all six editor tabs inside
   * a single PostgreSQL transaction and returns the freshly hydrated DB record.
   */
  async createTemple(
    input: Partial<AdminTemple> & { slug: string; name: AdminTemple["name"] },
    options: {
      role?: AdminRole;
      stateSlug?: string;
      beforeCommitHook?: (
        trx: Transaction<DB>,
        templeId: string,
      ) => Promise<void>;
    } = {},
  ): Promise<AdminTemple> {
    assertCanMutate(options.role, "create temples");
    const db = getDb();
    const stateSlug = options.stateSlug ?? input.stateSlug ?? "andhra-pradesh";

    return await db.transaction().execute(async (trx) => {
      const state = await trx
        .selectFrom("states")
        .select(["id", "slug"])
        .where("slug", "=", stateSlug)
        .executeTakeFirst();
      if (!state) throw new Error(`State not found: ${stateSlug}`);

      // Resolve district
      let districtId: string | null = null;
      if (input.districtSlug && input.districtSlug.trim()) {
        const district = await trx
          .selectFrom("districts")
          .select(["id"])
          .where("slug", "=", input.districtSlug.trim())
          .where("state_id", "=", state.id)
          .executeTakeFirst();
        if (!district) {
          throw new Error(
            `District '${input.districtSlug}' not found in state '${stateSlug}'`,
          );
        }
        districtId = district.id;
      } else {
        const fallbackDistrict = await trx
          .selectFrom("districts")
          .select(["id"])
          .where("state_id", "=", state.id)
          .orderBy("display_order", "asc")
          .limit(1)
          .executeTakeFirst();
        if (!fallbackDistrict)
          throw new Error("No district available for state");
        districtId = fallbackDistrict.id;
      }

      // Never trust a non-UUID client-supplied id
      const rawId = (input as any).id;
      const id =
        typeof rawId === "string" && UUID_REGEX.test(rawId)
          ? rawId
          : createUuidV7();
      const now = new Date().toISOString();
      const slug = input.slug.trim();
      const lat = input.coordinates?.lat ?? 0;
      const lng = input.coordinates?.lng ?? 0;
      const geohash = `u${lat.toFixed(4)}${lng.toFixed(4)}`.slice(0, 12);
      const locationSourceId = await ensureEditorialSource(trx);

      const dbStatus =
        input.status === "review"
          ? "under_review"
          : input.status === "needs_sources"
            ? "needs_revision"
            : (input.status ?? "draft");

      await trx
        .insertInto("temples")
        .values({
          id,
          state_id: state.id,
          district_id: districtId,
          canonical_slug: slug,
          status: dbStatus as any,
          prominence: (input.prominence as any) ?? "standard",
          name_en: input.name.en.trim(),
          name_en_status: "draft",
          name_te: input.name.te?.trim() || null,
          name_te_status: input.name.te?.trim() ? "draft" : null,
          locality_en: input.locality?.en?.trim() ?? "",
          locality_en_status: "draft",
          locality_te: input.locality?.te?.trim() || null,
          locality_te_status: input.locality?.te?.trim() ? "draft" : null,
          summary_en: input.overview ?? "",
          summary_en_status: "draft",
          summary_te: input.overviewTe ?? null,
          summary_te_status: input.overviewTe ? "draft" : null,
          latitude: lat,
          longitude: lng,
          point_accuracy: "unverified",
          geohash,
          address_line: null,
          postal_code: null,
          location_source_id: locationSourceId,
          location_verified_by: null,
          location_verified_at: null,
          published_revision_id: null,
          published_at: null,
          last_reviewed_at: null,
          created_at: now,
          updated_at: now,
        } as any)
        .execute();

      // Persist all child relations inside the same transaction
      await persistTempleChildRelations(trx, id, input, now);

      if (options.beforeCommitHook) {
        await options.beforeCommitHook(trx, id);
      }

      const hydrated = await this.getTempleById(id, {
        role: options.role,
        includeDrafts: true,
        db: trx,
      });
      if (!hydrated) {
        throw new Error(`Failed to hydrate newly created temple '${id}'`);
      }

      await trx
        .insertInto("record_revisions")
        .values({
          id: createUuidV7(),
          entity_type: "temple",
          entity_id: id,
          revision_number: 1,
          snapshot: JSON.stringify(hydrated) as any,
          created_by: "00000000-0000-0000-0000-000000000001",
          created_at: now,
        } as any)
        .execute();

      await trx
        .insertInto("audit_events")
        .values({
          id: createUuidV7(),
          entity_type: "temple",
          entity_id: id,
          action: "CREATE",
          actor_id: "00000000-0000-0000-0000-000000000001",
          actor_role: options.role ?? "system",
          request_id: createUuidV7(),
          success: true,
          reason: `Admin create temple ${slug}`,
          diff: JSON.stringify({ after: hydrated }) as any,
          created_at: now,
        } as any)
        .execute();

      return hydrated;
    });
  }

  /** Alias for createTemple */
  async create(
    input: Partial<AdminTemple> & { slug: string; name: AdminTemple["name"] },
    options: { role?: AdminRole } = {},
  ): Promise<AdminTemple> {
    return this.createTemple(input, options);
  }

  /**
   * Update temple (admin-only) — persists core columns and all six editor tabs
   * inside one PostgreSQL transaction, optionally closing a linked correction.
   */
  async updateTemple(
    slugOrId: string,
    updates: Partial<AdminTemple> & { correctionId?: string },
    options: {
      role?: AdminRole;
      reviewedBy?: string;
      beforeCommitHook?: (
        trx: Transaction<DB>,
        templeId: string,
      ) => Promise<void>;
    } = {},
  ): Promise<AdminTemple | null> {
    assertCanMutate(options.role, "update temples");
    const db = getDb();

    return await db.transaction().execute(async (trx) => {
      const existing = await trx
        .selectFrom("temples")
        .selectAll()
        .where((eb) =>
          UUID_REGEX.test(slugOrId)
            ? eb.or([
                eb("canonical_slug", "=", slugOrId),
                eb("id", "=", slugOrId),
              ])
            : eb("canonical_slug", "=", slugOrId),
        )
        .executeTakeFirst();

      if (!existing) return null;

      const now = new Date().toISOString();
      const patch: Record<string, unknown> = { updated_at: now };

      // Resolve state_id & district_id when updated
      let targetStateId = (existing as any).state_id as string;
      if (updates.stateSlug && updates.stateSlug.trim()) {
        const state = await trx
          .selectFrom("states")
          .select(["id"])
          .where("slug", "=", updates.stateSlug.trim())
          .executeTakeFirst();
        if (!state) {
          throw new Error(`State not found: ${updates.stateSlug}`);
        }
        targetStateId = state.id;
        if (state.id !== (existing as any).state_id) {
          patch.state_id = state.id;
        }
      }

      if (updates.districtSlug && updates.districtSlug.trim()) {
        const district = await trx
          .selectFrom("districts")
          .select(["id"])
          .where("slug", "=", updates.districtSlug.trim())
          .where("state_id", "=", targetStateId)
          .executeTakeFirst();
        if (!district) {
          throw new Error(
            `District '${updates.districtSlug}' not found for target state`,
          );
        }
        if (district.id !== (existing as any).district_id) {
          patch.district_id = district.id;
        }
      }

      if (updates.name?.en !== undefined) {
        patch.name_en = updates.name.en.trim();
        patch.name_en_status = "draft";
      }
      if (updates.name?.te !== undefined) {
        patch.name_te = updates.name.te.trim() || null;
        patch.name_te_status = updates.name.te.trim() ? "draft" : null;
      }
      if (updates.locality?.en !== undefined) {
        patch.locality_en = updates.locality.en.trim();
      }
      if (updates.locality?.te !== undefined) {
        patch.locality_te = updates.locality.te.trim() || null;
      }
      if (updates.overview !== undefined) {
        patch.summary_en = updates.overview;
      }
      if (updates.overviewTe !== undefined) {
        patch.summary_te = updates.overviewTe || null;
      }
      if (updates.status) {
        patch.status =
          updates.status === "review"
            ? "under_review"
            : updates.status === "needs_sources"
              ? "needs_revision"
              : updates.status;
        if (updates.status === "published") {
          patch.published_at = now;
        }
      }
      if (updates.prominence) {
        patch.prominence = updates.prominence;
      }
      if (updates.coordinates) {
        const nextLat =
          updates.coordinates.lat ?? Number((existing as any).latitude ?? 0);
        const nextLng =
          updates.coordinates.lng ?? Number((existing as any).longitude ?? 0);
        patch.latitude = nextLat;
        patch.longitude = nextLng;
        patch.geohash = `u${nextLat.toFixed(4)}${nextLng.toFixed(4)}`.slice(
          0,
          12,
        );
      }
      if (updates.slug && updates.slug.trim() !== existing.canonical_slug) {
        patch.canonical_slug = updates.slug.trim();
        await trx
          .insertInto("slug_redirects")
          .values({
            id: createUuidV7(),
            entity_type: "temple",
            entity_id: existing.id,
            old_slug: existing.canonical_slug,
            state_id: targetStateId,
            created_at: now,
          } as any)
          .execute();
      }

      if (Object.keys(patch).length > 1) {
        await trx
          .updateTable("temples")
          .set(patch as any)
          .where("id", "=", existing.id)
          .execute();
      }

      // Persist all provided child relations atomically in the same transaction
      await persistTempleChildRelations(trx, existing.id, updates, now);

      if (options.beforeCommitHook) {
        await options.beforeCommitHook(trx, existing.id);
      }

      // Record revision
      const latestRev = await trx
        .selectFrom("record_revisions")
        .select(["id", "revision_number"])
        .where("entity_id", "=", existing.id)
        .orderBy("revision_number", "desc")
        .limit(1)
        .executeTakeFirst();
      const nextNum = (latestRev?.revision_number ?? 0) + 1;
      const newRevisionId = createUuidV7();

      const refreshed = await this.getTempleById(existing.id, {
        ...options,
        includeDrafts: true,
        db: trx,
      });
      if (!refreshed) return null;

      await trx
        .insertInto("record_revisions")
        .values({
          id: newRevisionId,
          entity_type: "temple",
          entity_id: existing.id,
          revision_number: nextNum,
          snapshot: JSON.stringify(refreshed) as any,
          created_by: "00000000-0000-0000-0000-000000000001",
          created_at: now,
        } as any)
        .execute();

      // If this edit resolves an approved community correction handoff, close
      // the correction and record human fact-check approval atomically.
      if (updates.correctionId && UUID_REGEX.test(updates.correctionId)) {
        const corr = await trx
          .selectFrom("correction_submissions")
          .select(["id", "temple_id", "field"])
          .where("id", "=", updates.correctionId as any)
          .where("temple_id", "=", existing.id)
          .executeTakeFirst();

        if (corr) {
          await trx
            .updateTable("correction_submissions")
            .set({
              status: "closed",
              reviewed_by: options.reviewedBy ?? options.role ?? "admin",
              reviewed_at: now,
              updated_at: now,
            } as any)
            .where("id", "=", corr.id as any)
            .execute();

          await trx
            .insertInto("editorial_reviews")
            .values({
              id: createUuidV7(),
              record_id: existing.id,
              revision_id: newRevisionId,
              stage: "fact_check",
              decision: "approved",
              reason:
                `Community correction (${corr.field}) applied via Temple Editor by ${options.reviewedBy ?? options.role ?? "admin"}`.slice(
                  0,
                  2000,
                ),
              blocking_issues: [] as any,
              reviewed_by: "00000000-0000-0000-0000-000000000001",
              reviewed_at: now,
            } as any)
            .execute();

          await trx
            .updateTable("temples")
            .set({
              status: "ready_to_publish",
              updated_at: now,
            } as any)
            .where("id", "=", existing.id)
            .where("status", "=", "correction_required")
            .execute();
        }
      }

      await trx
        .insertInto("audit_events")
        .values({
          id: createUuidV7(),
          entity_type: "temple",
          entity_id: existing.id,
          action: "UPDATE",
          actor_id: "00000000-0000-0000-0000-000000000001",
          actor_role: options.role ?? "system",
          request_id: createUuidV7(),
          success: true,
          reason: `Admin update temple ${refreshed.slug}`,
          diff: JSON.stringify({ before: existing, after: patch }) as any,
          created_at: now,
        } as any)
        .execute();

      return refreshed;
    });
  }

  /** Alias for updateTemple */
  async update(
    slugOrId: string,
    updates: Partial<AdminTemple>,
    options: { role?: AdminRole } = {},
  ): Promise<AdminTemple | null> {
    return this.updateTemple(slugOrId, updates, options);
  }

  /**
   * Admin listDistricts — exposes draft/archived when includeDrafts=true.
   */
  async listDistricts(
    stateSlugOrId: string = "andhra-pradesh",
    options: {
      includeDrafts?: boolean;
      role?: AdminRole;
      includeGeometry?: boolean;
    } = {},
  ): Promise<AdminDistrict[]> {
    try {
      assertCanViewDrafts(options.role, options.includeDrafts);
      const db = getDb();
      const state = await geographyRepository.getStateBySlug(stateSlugOrId);
      if (!state) return [];

      let query = db
        .selectFrom("districts as d")
        .leftJoin("temples as t", (join) =>
          join
            .onRef("t.district_id", "=", "d.id")
            .on("t.status", "=", "published"),
        )
        .select([
          "d.id",
          "d.code",
          "d.slug",
          "d.name_en",
          "d.name_te",
          "d.centroid_lat",
          "d.centroid_lng",
          "d.status",
          "d.updated_at",
        ])
        .select(sql<number>`count(distinct "t"."id")::int`.as("templeCount"))
        .where("d.state_id", "=", state.id)
        .groupBy("d.id")
        .orderBy("d.display_order", "asc");

      if (!options.includeDrafts) {
        query = query.where("d.status", "=", "active");
      }

      const rows = await query.execute();
      return rows.map((r: any) => mapDistrictRowToAdmin(r));
    } catch {
      return [];
    }
  }

  /** Alias */
  async getDistricts(
    stateSlugOrId: string = "andhra-pradesh",
    options: { includeDrafts?: boolean; role?: AdminRole } = {},
  ): Promise<AdminDistrict[]> {
    return this.listDistricts(stateSlugOrId, options);
  }

  /**
   * Admin listRoutes — queries sacred_routes / sacred_route_stops without published-only filter when includeDrafts.
   */
  async listRoutes(
    stateSlugOrId: string = "andhra-pradesh",
    options: {
      includeDrafts?: boolean;
      role?: AdminRole;
      locale?: Locale;
    } = {},
  ): Promise<AdminPilgrimageRoute[]> {
    try {
      assertCanViewDrafts(options.role, options.includeDrafts);
      const db = getDb();
      const state = await geographyRepository.getStateBySlug(stateSlugOrId);
      if (!state) return [];

      let routeQuery = db
        .selectFrom("sacred_routes as r")
        .select([
          "r.id",
          "r.slug",
          "r.title_en",
          "r.title_te",
          "r.summary_en",
          "r.summary_te",
          "r.theme",
          "r.geographic_span",
          "r.suggested_duration",
          "r.transport_caveat",
          "r.is_illustrative_line",
          "r.status",
          "r.created_at",
          "r.updated_at",
        ])
        .where("r.state_id", "=", state.id)
        .orderBy("r.created_at", "asc");

      if (!options.includeDrafts) {
        routeQuery = routeQuery.where("r.status", "=", "published");
      }

      const routes = await routeQuery.execute();
      if (routes.length === 0) return [];

      const routeIds = routes.map((r: any) => r.id);
      const stops = await db
        .selectFrom("sacred_route_stops as srs")
        .innerJoin("temples as t", "t.id", "srs.temple_id")
        .select([
          "srs.route_id",
          "srs.id",
          "srs.stop_order",
          "srs.note_en",
          "srs.note_te",
          "t.id as temple_id",
          "t.canonical_slug as temple_slug",
          "t.name_en as temple_name_en",
          "t.name_te as temple_name_te",
          "t.latitude",
          "t.longitude",
        ])
        .where("srs.route_id", "in", routeIds)
        .orderBy("srs.stop_order", "asc")
        .execute()
        .catch(() => [] as any[]);

      const stopsByRoute = new Map<string, any[]>();
      for (const s of stops as any[]) {
        const arr = stopsByRoute.get(s.route_id) ?? [];
        arr.push(s);
        stopsByRoute.set(s.route_id, arr);
      }

      return routes.map((r: any) =>
        mapRouteRowToAdmin(r, stopsByRoute.get(r.id) ?? []),
      );
    } catch {
      return [];
    }
  }

  async getRoutes(
    stateSlugOrId: string = "andhra-pradesh",
    options: { includeDrafts?: boolean; role?: AdminRole } = {},
  ): Promise<AdminPilgrimageRoute[]> {
    return this.listRoutes(stateSlugOrId, options);
  }

  async getRoute(
    stateSlugOrId: string = "andhra-pradesh",
    routeSlug: string,
    options: { includeDrafts?: boolean; role?: AdminRole } = {},
  ): Promise<AdminPilgrimageRoute | null> {
    try {
      assertCanViewDrafts(options.role, options.includeDrafts);
      const db = getDb();
      const state = await geographyRepository.getStateBySlug(stateSlugOrId);
      if (!state) return null;

      let q = db
        .selectFrom("sacred_routes as r")
        .selectAll("r")
        .where("r.slug", "=", routeSlug)
        .where("r.state_id", "=", state.id);

      if (!options.includeDrafts) {
        q = q.where("r.status", "=", "published");
      }

      const route = await q.executeTakeFirst();
      if (!route) return null;

      const stops = await db
        .selectFrom("sacred_route_stops as srs")
        .innerJoin("temples as t", "t.id", "srs.temple_id")
        .select([
          "srs.id",
          "srs.stop_order",
          "srs.note_en",
          "srs.note_te",
          "t.id as temple_id",
          "t.canonical_slug as temple_slug",
          "t.name_en as temple_name_en",
          "t.name_te as temple_name_te",
          "t.latitude",
          "t.longitude",
        ])
        .where("srs.route_id", "=", (route as any).id)
        .orderBy("srs.stop_order", "asc")
        .execute()
        .catch(() => [] as any[]);

      return mapRouteRowToAdmin(route, stops as any[]);
    } catch {
      return null;
    }
  }

  async getRouteBySlug(
    slug: string,
    stateSlug: string = "andhra-pradesh",
    options: { includeDrafts?: boolean; role?: AdminRole } = {},
  ): Promise<AdminPilgrimageRoute | null> {
    return this.getRoute(stateSlug, slug, options);
  }

  /**
   * Admin listSources — sources + claim_sources.
   */
  async listSources(
    options: { role?: AdminRole; limit?: number } = {},
  ): Promise<AdminSourceCitation[]> {
    try {
      assertCanViewDrafts(options.role, false);
      const db = getDb();
      const limit = Math.min(Math.max(options.limit ?? 50, 1), 100);
      const rows = await db
        .selectFrom("sources")
        .selectAll()
        .orderBy("created_at", "desc")
        .limit(limit)
        .execute();
      if (rows.length === 0) return [];
      // Optionally enrich with claim counts
      const sourceIds = rows.map((r: any) => r.id);
      let claimCounts: any[] = [];
      try {
        claimCounts = await db
          .selectFrom("claim_sources")
          .select(["source_id", db.fn.countAll().as("count")])
          .where("source_id", "in", sourceIds)
          .groupBy("source_id")
          .execute();
      } catch {}
      const countMap = new Map(
        claimCounts.map((c: any) => [c.source_id, Number(c.count)]),
      );
      return rows.map((r: any) => {
        const mapped = mapSourceRowToAdmin(r);
        const cnt = countMap.get(r.id);
        if (cnt !== undefined) mapped.templeCount = cnt;
        return mapped;
      });
    } catch {
      return [];
    }
  }

  /**
   * Admin listCorrections — correction_submissions with temple join.
   */
  async listCorrections(
    options: { role?: AdminRole; status?: string; limit?: number } = {},
  ): Promise<AdminCorrectionSubmission[]> {
    try {
      const db = getDb();
      const limit = Math.min(Math.max(options.limit ?? 50, 1), 100);
      let query = db
        .selectFrom("correction_submissions as cs")
        .leftJoin("temples as t", "t.id", "cs.temple_id")
        .selectAll("cs")
        .select(["t.canonical_slug as templeSlug", "t.name_en as templeNameEn"])
        .orderBy("cs.created_at", "desc")
        .limit(limit);

      if (options.status) {
        query = query.where("cs.status", "=", options.status as any);
      }

      const rows = await query.execute();
      return rows.map((r: any) =>
        mapCorrectionRowToAdmin(
          r,
          r.templeSlug
            ? { canonical_slug: r.templeSlug, name_en: r.templeNameEn }
            : undefined,
        ),
      );
    } catch {
      return [];
    }
  }

  /**
   * Admin getCorrection by ID.
   */
  async getCorrection(id: string): Promise<AdminCorrectionSubmission | null> {
    try {
      const db = getDb();
      const r = await db
        .selectFrom("correction_submissions as cs")
        .leftJoin("temples as t", "t.id", "cs.temple_id")
        .selectAll("cs")
        .select(["t.canonical_slug as templeSlug", "t.name_en as templeNameEn"])
        .where("cs.id", "=", id as any)
        .executeTakeFirst();
      if (!r) return null;
      return mapCorrectionRowToAdmin(
        r,
        (r as any).templeSlug
          ? {
              canonical_slug: (r as any).templeSlug,
              name_en: (r as any).templeNameEn,
            }
          : undefined,
      );
    } catch {
      return null;
    }
  }

  /**
   * Admin updateCorrectionStatus.
   *
   * On "approved", the admin's acceptance IS the manual verification event for
   * the correction's post-publish QA loop: a safe field mapping is applied
   * (sthala_purana → summary_en with status "verified"), a fact-check approval
   * row records the human decision, and the temple is republished through the
   * gated path. Records whose gates refuse stay in correction_required with the
   * fix applied — the admin can finish via the normal publish workbench.
   */
  async updateCorrectionStatus(
    id: string,
    status: string,
    notes?: string,
    options: { role?: AdminRole; reviewedBy?: string } = {},
  ): Promise<AdminCorrectionSubmission> {
    const db = getDb();
    const now = new Date().toISOString();
    const dbStatus =
      status === "approved"
        ? "accepted"
        : status === "rejected"
          ? "rejected"
          : "in_review";

    await db
      .updateTable("correction_submissions" as any)
      .set({
        status: dbStatus,
        reviewed_by: options.reviewedBy ?? "admin",
        reviewed_at: now,
        notes: notes ?? null,
        updated_at: now,
      } as any)
      .where("id", "=", id as any)
      .execute();

    if (status === "approved") {
      await this.applyApprovedCorrection(id, notes, options);
    }

    const updated = await this.getCorrection(id);
    if (!updated) {
      throw new Error(`Correction with ID '${id}' not found`);
    }
    return updated;
  }

  /**
   * Applies an approved correction: field update + human fact-check approval +
   * republish attempt. Best-effort republish — gate failures leave the temple
   * in correction_required with the fix already applied, surfaced in the audit
   * event.
   */
  private async applyApprovedCorrection(
    correctionId: string,
    notes?: string,
    options: { role?: AdminRole; reviewedBy?: string } = {},
  ): Promise<void> {
    const db = getDb();
    const correction = await db
      .selectFrom("correction_submissions")
      .selectAll()
      .where("id", "=", correctionId as any)
      .executeTakeFirst();
    if (!correction || !(correction as any).temple_id) return;

    const templeId = (correction as any).temple_id as string;
    const temple = await db
      .selectFrom("temples")
      .selectAll()
      .where("id", "=", templeId)
      .executeTakeFirst();
    if (!temple) return;

    const field = String((correction as any).field ?? "");
    const suggested = String(
      (correction as any).suggested_correction ?? "",
    ).trim();
    const actorId = "00000000-0000-0000-0000-000000000001";

    // Non-lore categories (epigraphy, architecture, logistics, coordinates, other)
    // require explicit editorial application in TempleEditorForm on the matching
    // tab. Keep the correction open ("accepted") until the editor saves the edit.
    if (!isAutoAppliedCorrectionCategory(field)) {
      return;
    }

    // Safe field mapping for sthala_purana: an admin-verified correction may
    // assert "verified" provenance on summary_en.
    const appliedFields: Record<string, unknown> = {};
    if (field === "sthala_purana" && suggested.length >= 10) {
      appliedFields.summary_en = suggested;
      appliedFields.summary_en_status = "verified";
    }
    if (Object.keys(appliedFields).length > 0) {
      appliedFields.updated_at = new Date().toISOString();
      await db
        .updateTable("temples")
        .set(appliedFields as any)
        .where("id", "=", templeId)
        .execute();
    }

    // Human verification event (the admin accepted this correction).
    const { publishTemple } = await import("@/lib/editorial/publishing");
    const { createUuidV7: uuid } = await import("@/lib/db");
    const latestRev: any = await db
      .selectFrom("record_revisions")
      .select(["id"])
      .where("entity_type", "=", "temple")
      .where("entity_id", "=", templeId)
      .orderBy("revision_number", "desc")
      .executeTakeFirst();
    const revisionId: string | undefined = latestRev?.id;
    await db
      .insertInto("editorial_reviews")
      .values({
        id: uuid(),
        record_id: templeId,
        revision_id: revisionId ?? uuid(),
        stage: "fact_check",
        decision: "approved",
        // reviewed_by is a UUID column (system actor); the human reviewer is
        // recorded in the reason text.
        reason:
          `Correction verified and applied by ${options.reviewedBy ?? "admin"}: ${notes ?? field}`.slice(
            0,
            2000,
          ),
        blocking_issues: [] as any,
        reviewed_by: "00000000-0000-0000-0000-000000000001",
        reviewed_at: new Date().toISOString(),
      } as any)
      .execute();

    await db
      .updateTable("temples")
      .set({
        status: "ready_to_publish",
        updated_at: new Date().toISOString(),
      } as any)
      .where("id", "=", templeId)
      .where("status", "=", "correction_required")
      .execute();

    // The admin's acceptance IS the resolution — close the correction before
    // republishing, because the publishing gate treats "accepted" corrections
    // as unresolved blockers. If the republish then fails, the audit event
    // records it and the admin can retry via the publish workbench.
    await db
      .updateTable("correction_submissions")
      .set({ status: "closed", updated_at: new Date().toISOString() } as any)
      .where("id", "=", correctionId as any)
      .execute();

    const evidenceTier = (temple as any).evidence_tier as string | undefined;
    try {
      await publishTemple({
        templeId,
        actorId: uuid(),
        actorRole: "administrator" as any,
        reason: `Republished after verified correction ${correctionId}`,
        requestId: uuid(),
        autoAdmission:
          evidenceTier === "source_attributed" ||
          evidenceTier === "community_attributed"
            ? {
                tier: evidenceTier as
                  "source_attributed" | "community_attributed",
                reason: "republished after manual correction verification",
              }
            : undefined,
      });
    } catch (e: any) {
      await db
        .insertInto("audit_events")
        .values({
          id: uuid(),
          actor_id: actorId,
          action: "correction_republish_failed",
          entity_type: "temple",
          entity_id: templeId,
          actor_role: options.role ?? "administrator",
          diff: {
            correctionId,
            error: String(e?.message || e).slice(0, 500),
            blockingIssues: e?.blockingIssues ?? [],
          } as any,
          request_id: uuid(),
          success: false,
        } as any)
        .execute();
    }
  }

  /**
   * Admin listAuditEvents — audit_events + record_revisions for diffBefore/diffAfter.
   */
  async listAuditEvents(
    options: { role?: AdminRole; entityType?: string; limit?: number } = {},
  ): Promise<AdminAuditEvent[]> {
    try {
      const db = getDb();
      const limit = Math.min(Math.max(options.limit ?? 50, 1), 100);
      let query = db
        .selectFrom("audit_events")
        .selectAll()
        .orderBy("created_at", "desc")
        .limit(limit);

      if (options.entityType) {
        query = query.where("entity_type", "=", options.entityType as any);
      }

      const rows = await query.execute();

      // Optionally join record_revisions for diff enrichment
      let revisions: any[] = [];
      try {
        const entityIds = [
          ...new Set(rows.map((r: any) => r.entity_id).filter(Boolean)),
        ];
        if (entityIds.length > 0) {
          revisions = await db
            .selectFrom("record_revisions")
            .selectAll()
            .where("entity_id", "in", entityIds)
            .orderBy("created_at", "desc")
            .limit(100)
            .execute();
        }
      } catch {}

      const revByEntity = new Map<string, any>();
      for (const rev of revisions) {
        if (!revByEntity.has(rev.entity_id))
          revByEntity.set(rev.entity_id, rev);
      }

      return rows.map((r: any) => {
        const mapped = mapAuditRowToAdmin(r);
        const rev = revByEntity.get(r.entity_id);
        if (rev && !mapped.diffAfter) {
          mapped.diffAfter = rev.snapshot;
        }
        return mapped;
      });
    } catch {
      return [];
    }
  }

  /**
   * Admin listMedia — media_assets with temple_media join.
   */
  async listMedia(
    options: {
      role?: AdminRole;
      limit?: number;
      moderationStatus?: string;
    } = {},
  ): Promise<AdminMediaItem[]> {
    try {
      const db = getDb();
      const limit = Math.min(Math.max(options.limit ?? 50, 1), 100);
      let query = db
        .selectFrom("media_assets")
        .selectAll()
        .orderBy("created_at", "desc")
        .limit(limit);

      if (options.moderationStatus) {
        query = query.where(
          "moderation_status",
          "=",
          options.moderationStatus as any,
        );
      }

      const rows = await query.execute();
      return rows.map((r: any) => mapMediaRowToAdmin(r));
    } catch {
      return [];
    }
  }

  /** Convenience: fetch additional temples via service with fallback to [] (per wiring spec) */
  async fetchAdditionalTemples(): Promise<AdminTemple[]> {
    try {
      const res = await this.listTemples({}, { includeDrafts: true });
      const items = Array.isArray(res) ? res : (res.items ?? []);
      // Return only non-flagship or extra items? For now return all with fallback to []
      return items;
    } catch {
      return [];
    }
  }
}

export const adminCatalogService = new AdminCatalogService();
