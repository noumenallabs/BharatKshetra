import { getDb, createUuidV7 } from "@/lib/db";
import { sql } from "kysely";
import { getWatermark, setWatermark } from "../watermark";
import { listConnectors, isLicenseAllowed } from "../registry";
import { hasProcessed, markProcessed, payloadChecksum } from "../idempotency";
import type { Connector, RawRecord } from "../connector";
import { WATERMARK_FRESH } from "../connector";
import { allIndiaStateSlugs } from "../india-states";
import { evaluateAdmission, type AdmissionCandidate } from "../admission-evaluator";
import { deriveEvidenceTier } from "../evidence-tier";
import { nonHinduFaith } from "../faith-scope";
import { nonShrineKind } from "../shrine-scope";
import {
  matchEntity,
  buildCoarseDistrictIndex,
  addToCoarseDistrictIndex,
  findCoarseDuplicateInIndex,
  type CoarseDistrictIndex,
  type MatchCandidate,
  type ExistingEntity,
} from "../entity-matcher";
import { createModuleLogger } from "@/lib/logger";

const log = createModuleLogger("ingest:import-process");

// ── Distributed India Ingest Processor ──────────────────────────────────────
// Staging in `raw_records` -> Dual-Pillar Admission -> Entity Resolution -> Cluster/Draft

export async function handleImportProcess(payload: {
  connector: string;
  stateSlug?: string | null;
  traceId?: string;
}) {
  const { isCircuitOpen, recordFailure, recordSuccess } = await import("../circuit-breaker");
  const connector = listConnectors().find((c) => c.id === payload.connector);
  if (!connector) throw new Error(`Unknown connector ${payload.connector}`);

  const traceId = payload.traceId || `ingest:${connector.id}:${payload.stateSlug || "all"}`;
  const states = payload.stateSlug
    ? [payload.stateSlug]
    : connector.shard?.perState
    ? await listStateSlugs()
    : [null as any];

  let total = 0;
  let failedTotal = 0;

  for (const stateSlug of states) {
    if (isCircuitOpen(connector.id, stateSlug)) {
      log.warn({ connector: connector.id, stateSlug, traceId }, "ingest skip: circuit open");
      continue;
    }

    const watermark = await getWatermark(connector.id, stateSlug);
    const districtIndexCache = new Map<string, CoarseDistrictIndex>();
    let processedInState = 0;
    let failedInState = 0;
    const max = connector.shard?.maxPerTick ?? 50;
    // Connector-owned pagination cursor for this tick. Connectors commit
    // incrementally; whatever was last committed is what the next tick resumes.
    let committed: string | null = null;
    let commitCalled = false;
    const session = {
      watermark,
      budget: max,
      commit: (cursor: string | null) => {
        commitCalled = true;
        committed = cursor;
      },
    };

    try {
      for await (const raw of connector.fetch(watermark, stateSlug as any, session)) {
        if (!isLicenseAllowed(connector, raw.license)) {
          log.warn(
            {
              connector: connector.id,
              stateSlug,
              license: raw.license,
              externalId: raw.externalId,
              traceId,
            },
            "ingest skip: license not allowlisted"
          );
          continue;
        }

        const checksum = computePayloadChecksum(raw.payload);

        if (await hasProcessed(connector.id, raw.externalId, checksum)) {
          continue;
        }

        try {
          await processSingleRawRecord(connector, raw, stateSlug, checksum, traceId, districtIndexCache);
          await markProcessed(connector.id, raw.externalId, checksum, raw);
          processedInState++;
          total++;
        } catch (e: any) {
          failedInState++;
          failedTotal++;
          log.error(
            {
              connector: connector.id,
              stateSlug,
              externalId: raw.externalId,
              error: String(e?.message || e),
              traceId,
            },
            "ingest per-record failed (routing to DLQ)"
          );

          // Route to Ingest Dead Letter Queue (DLQ)
          await routeToDeadLetterQueue(connector.id, raw, e, traceId);
          // Release the staged raw row so the record retries on a later pass:
          // failures may be transient (DB blip, slug race), and idempotency
          // would otherwise pin them as "processed" forever. The DLQ retains
          // the evidence; deterministic failures simply re-arrive there.
          await releaseStagedRaw(connector.id, raw, checksum);
        }

        if (processedInState >= max) {
          log.info(
            {
              connector: connector.id,
              stateSlug,
              count: processedInState,
              max,
              traceId,
            },
            "ingest maxPerTick reached"
          );
          break;
        }

        if (connector.shard?.ratePerSecond) {
          await new Promise((r) => setTimeout(r, 1000 / connector.shard!.ratePerSecond));
        }
      }

      // Persist the connector-owned cursor. A `null` commit (pass complete) or
      // a tick with no commits and no prior watermark restarts fresh next run;
      // otherwise the prior cursor is retained so partial passes resume.
      const nextWatermark = commitCalled ? (committed ?? WATERMARK_FRESH) : (watermark ?? WATERMARK_FRESH);
      await setWatermark(
        connector.id,
        nextWatermark,
        { count: processedInState, failed: failedInState, stateSlug, traceId },
        stateSlug
      );
      log.info(
        {
          connector: connector.id,
          stateSlug,
          processed: processedInState,
          failed: failedInState,
          traceId,
        },
        "ingest state tick done"
      );
      recordSuccess(connector.id, stateSlug);
    } catch (e: any) {
      recordFailure(connector.id, stateSlug);
      log.error(
        {
          connector: connector.id,
          stateSlug,
          error: String(e?.message || e),
          traceId,
        },
        "ingest state tick failed"
      );
      // An explicitly requested single-state run fails visibly; a periodic
      // multi-state sweep continues with the remaining states (the failure is
      // recorded above and retried on the next schedule).
      if (payload.stateSlug) throw e;
    }

    if (payload.stateSlug) break; // single-state manual trigger
  }

  return { totalProcessed: total, totalFailed: failedTotal };
}

// ── Single Record Processing Pipeline ───────────────────────────────────────

async function processSingleRawRecord(
  connector: Connector,
  raw: RawRecord,
  stateSlug: string | null | undefined,
  checksum: string,
  traceId?: string,
  districtIndexCache?: Map<string, CoarseDistrictIndex>
): Promise<void> {
  const db = getDb();
  const rawRecordId = createUuidV7();
  const patch = connector.normalize(raw, stateSlug);

  // ── Step 1: Admission Evaluation (Track A Heritage vs Track B Landmark) ──
  const admissionCandidate: AdmissionCandidate = {
    name: patch.nameEn,
    yearEstablished: extractYearEstablished(raw.payload),
    estimatedCentury: extractEstimatedCentury(raw.payload),
    inscriptions: extractInscriptions(raw.payload),
    dynasty: extractDynasty(raw.payload),
    protectionStatus: extractProtectionStatus(raw.payload),
    traditionalCircuits: extractTraditionalCircuits(raw.payload),
    isContemporaryLandmark: (raw.payload as any)?.isContemporaryLandmark || connector.id === "contemporary-trusts",
    publicTrustRegisteredYear: (raw.payload as any)?.publicTrustRegisteredYear,
    architecturalFeats: (raw.payload as any)?.architecturalFeat ? [(raw.payload as any).architecturalFeat] : undefined,
    annualFootfall: (raw.payload as any)?.annualFootfall,
    globalPhilosophicalSeat: (raw.payload as any)?.globalPhilosophicalSeat,
  };

  const evalResult = evaluateAdmission(admissionCandidate);

  // ── Step 2: Stage into raw_records & raw_record_evaluations ───────────────
  const rawRow = await db
    .insertInto("raw_records")
    .values({
      id: rawRecordId,
      connector_id: connector.id,
      external_id: raw.externalId,
      source_url: raw.sourceUrl || null,
      license: raw.license,
      state_slug: stateSlug || null,
      raw_payload: JSON.stringify(raw.payload),
      payload_checksum: checksum,
      admission_status: evalResult.status,
      admission_track: evalResult.track,
      admission_reasons: JSON.stringify(evalResult.reasons),
      fetched_at: raw.fetchedAt,
    })
    .onConflict((oc) =>
      oc.columns(["connector_id", "external_id", "payload_checksum"]).doUpdateSet({
        admission_status: evalResult.status,
        admission_track: evalResult.track,
        admission_reasons: JSON.stringify(evalResult.reasons),
      })
    )
    .returning("id")
    .executeTakeFirstOrThrow();

  const actualRawRecordId = rawRow.id;

  await db
    .insertInto("raw_record_evaluations")
    .values({
      raw_record_id: actualRawRecordId,
      admission_status: evalResult.status,
      admission_track: evalResult.track,
      admission_reasons: JSON.stringify(evalResult.reasons),
    })
    .onConflict((oc) =>
      oc.column("raw_record_id").doUpdateSet({
        admission_status: evalResult.status,
        admission_track: evalResult.track,
        admission_reasons: JSON.stringify(evalResult.reasons),
      })
    )
    .execute();

  // Admission failure quarantines instead of vanishing — but only for
  // placeable records (real coordinates + human-given name). Anything else
  // stays in the raw vault: a draft that cannot be placed or named is noise,
  // while a placed draft with an explicit evidence gap is reviewable work.
  // Quarantined drafts are status "draft" (public-invisible) with the
  // evaluator's reasons attached, and publishing gates refuse them until a
  // curator clears the quarantine.
  // Scope gate: the atlas maps Hindu shrines only. Open sources tag gurdwaras,
  // churches, Jain and Buddhist sites as places of worship; they stay in the
  // raw vault (staged above, auditable) and never become temple drafts.
  // Puja committees, clubs, parks and the like are tagged as places of worship
  // too, and are not shrines (shrine-scope.ts).
  const outOfScope = nonHinduFaith(admissionCandidate.name, patch.nameTe) ?? nonShrineKind(admissionCandidate.name);
  if (outOfScope) {
    log.info(
      {
        connector: connector.id,
        externalId: raw.externalId,
        scope: outOfScope,
        traceId,
      },
      "ingest scope: out-of-scope site kept in raw vault"
    );
    return;
  }

  const quarantined = !evalResult.admitted;
  if (quarantined && !isPlaceableForQuarantine(patch)) {
    return;
  }
  if (quarantined) {
    log.warn(
      {
        connector: connector.id,
        externalId: raw.externalId,
        stateSlug,
        reasons: evalResult.reasons,
        traceId,
      },
      "ingest quarantine: drafting for evidence review"
    );
  }

  // ── Step 2b: Coordinate gate ─────────────────────────────────────────────
  // Records without real coordinates stay in the raw vault: a draft pinned at
  // 0,0 (Null Island) or filed under a random district is worse than no draft.
  const hasCoords =
    typeof patch.latitude === "number" &&
    typeof patch.longitude === "number" &&
    Number.isFinite(patch.latitude) &&
    Number.isFinite(patch.longitude) &&
    !(patch.latitude === 0 && patch.longitude === 0);
  if (!hasCoords) {
    log.warn(
      {
        connector: connector.id,
        externalId: raw.externalId,
        stateSlug,
        traceId,
      },
      "ingest skip: no coordinates — staged in raw vault only"
    );
    return;
  }

  // ── Step 3: Spatial Containment & District Resolution ────────────────────
  const { districtId, stateId } = await resolveDistrictAndState(patch, stateSlug);

  // ── Step 4: Hierarchical Entity Resolution & Sub-Shrine Topology Guard ───
  let nearbyEntities: ExistingEntity[] = [];
  if (patch.latitude && patch.longitude) {
    nearbyEntities = await findNearbyTemples(patch.latitude, patch.longitude, 500);
  }

  const matchCandidate: MatchCandidate = {
    name: patch.nameEn,
    latitude: patch.latitude || 0,
    longitude: patch.longitude || 0,
    primaryDeity: patch.traditionSlugs?.[0],
  };

  const matchRes = matchEntity(matchCandidate, nearbyEntities);

  if (matchRes.action === "merge_cluster" && matchRes.matchedEntityId) {
    // Add member to existing cluster
    await registerClusterMember(matchRes.matchedEntityId, actualRawRecordId, connector.id, raw.externalId, matchRes);
    return;
  }

  // ── Step 4b: Coarse second-chance duplicate check ──────────────────────────
  // Article-level and village-centroid geotags miss the 250m local tier. For
  // non-precise patches only (precise OSM coords already had their chance),
  // scan the resolved district for a name-identical record: merge when close,
  // flag a coordinate conflict when far, otherwise proceed to insert.
  let coarseConflictNote: string | null = null;
  if (matchRes.action === "create_new_entity" && patch.pointAccuracy !== "precise" && districtId) {
    try {
      let districtIndex = districtIndexCache?.get(districtId);
      if (!districtIndex) {
        const districtRows: any = await sql`
          SELECT id, name_en AS name, latitude, longitude, shrine_type
          FROM temples
          WHERE district_id = ${districtId}
            AND status != 'archived'
          LIMIT 5000
        `.execute(db);
        const districtEntities: ExistingEntity[] = (districtRows.rows || []).map((r: any) => ({
          id: r.id,
          name: r.name,
          latitude: parseFloat(r.latitude),
          longitude: parseFloat(r.longitude),
          shrineType: r.shrine_type || "standalone",
        }));
        districtIndex = buildCoarseDistrictIndex(districtEntities);
        districtIndexCache?.set(districtId, districtIndex);
      }
      const coarse = findCoarseDuplicateInIndex(matchCandidate, districtIndex);
      if (coarse && coarse.tier === "merge") {
        await registerClusterMember(coarse.matchedEntityId, actualRawRecordId, connector.id, raw.externalId, {
          action: "merge_cluster",
          matchedEntityId: coarse.matchedEntityId,
          shrineType: "standalone",
          confidence: coarse.confidence,
          distanceMeters: coarse.distanceMeters,
          phoneticSimilarity: 1,
          reasons: coarse.reasons,
        });
        return;
      }
      if (coarse && (coarse.tier === "conflict" || coarse.tier === "review")) {
        coarseConflictNote = coarse.reasons.join("; ");
        log.warn(
          {
            connector: connector.id,
            externalId: raw.externalId,
            candidate: patch.nameEn,
            tier: coarse.tier,
            matchedEntityId: coarse.matchedEntityId,
            distanceMeters: coarse.distanceMeters,
            traceId,
          },
          "ingest possible duplicate (coarse tier)"
        );
      }
    } catch {
      // Second-chance lookup is advisory; a DB hiccup here must never block ingest.
    }
  }

  // ── Step 5: Insert Draft Temple ──────────────────────────────────────────
  const templeId = createUuidV7();
  // NOTE: uuidv7 is time-ordered — the leading hex chars are a timestamp shared
  // by every ID minted nearby in time. Uniqueness suffixes MUST use the random
  // tail (slice(-6)); slice(0, 6) repeats for ~2 minutes and collides on
  // same-name records ingested in one sweep (observed: two "Shrine" nodes).
  const slugBase =
    patch.nameEn
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 60) || `temple-${templeId.slice(-8)}`;

  let canonicalSlug = slugBase;
  const existingSlug = await db
    .selectFrom("temples")
    .select(["id"])
    .where("canonical_slug", "=", canonicalSlug)
    .executeTakeFirst();
  if (existingSlug) {
    canonicalSlug = `${slugBase}-${templeId.slice(-6)}`;
  }

  const geohash =
    patch.latitude && patch.longitude
      ? `${patch.latitude.toFixed(3)},${patch.longitude.toFixed(3)}`
      : "unknown";

  const sourceId = await ensureSourceRecord(connector, raw);

  // Tier assignment: how the record's public content is backed. Quarantined
  // intake stays "governed" (human review); admitted records carry the tier the
  // auto-admission publisher will later act on. Publication itself still
  // happens only through the gated editorial path.
  const tierResult = deriveEvidenceTier({
    evaluation: evalResult,
    sourceQuality: connector.sourceQuality,
    quarantined,
  });

  // Honesty rule for machine-written text (all status "raw", never "verified"):
  // assert only provenance, never facts. locality/summary stay empty or
  // provenance-only until a curator or enrichment supplies sourced content.
  await db
    .insertInto("temples")
    .values({
      id: templeId,
      state_id: stateId,
      district_id: districtId,
      canonical_slug: canonicalSlug,
      status: "draft",
      // Prominence is a curatorial decision — ingest confidence is admission
      // confidence, not veracity. Flagship is granted only by human review.
      prominence: "standard",
      name_en: patch.nameEn,
      name_en_status: "raw",
      name_te: patch.nameTe || null,
      name_te_status: patch.nameTe ? "raw" : null,
      locality_en: patch.localityEn || "",
      locality_en_status: "raw",
      locality_te: null,
      locality_te_status: null,
      summary_en: quarantined
        ? `Community-sourced record for ${patch.nameEn} via ${connector.id}: below admission threshold (quarantined at intake), name and location only. Verification pending.`
        : `Auto-ingested record for ${patch.nameEn} via ${connector.id} (admission track: ${evalResult.track}). Details pending verification.`,
      summary_en_status: "raw",
      summary_te: null,
      summary_te_status: null,
      latitude: patch.latitude || 0,
      longitude: patch.longitude || 0,
      point_accuracy: patch.pointAccuracy || "approximate",
      geohash,
      parent_temple_id: matchRes.action === "link_sub_shrine" ? matchRes.parentTempleId || null : null,
      shrine_type: matchRes.shrineType,
      // Quarantined drafts assert no track ("undecided") and name the evidence
      // gap in quarantine_reason. Era keeps the shared schema-default fallback;
      // the quarantine flag, not the era, is the review signal.
      era_category: evalResult.eraCategory || "ancient",
      admission_track: quarantined ? ("undecided" as const) : evalResult.track || "heritage_track_a",
      // Conflict notes ride on quarantine_reason only when already quarantined:
      // stamping it on an admitted record would silently block publication.
      // Admitted-but-suspicious pairs are logged for the dedup sweep instead.
      quarantine_reason: quarantined
        ? [...evalResult.reasons, ...(coarseConflictNote ? [`Possible duplicate: ${coarseConflictNote}`] : [])].join("; ").slice(0, 2000)
        : null,
      quarantine_at: quarantined ? new Date().toISOString() : null,
      evidence_tier: tierResult.tier,
      admission_confidence: tierResult.confidence,
      auto_admission_reason: tierResult.reason,
      spatial_environment: "plains",
      cultural_regions: [],
      linguistic_contexts: [],
      location_source_id: sourceId,
    })
    .execute();

  const cachedDistrictIndex = districtId ? districtIndexCache?.get(districtId) : undefined;
  if (cachedDistrictIndex) {
    addToCoarseDistrictIndex(cachedDistrictIndex, {
      id: templeId,
      name: patch.nameEn,
      latitude: patch.latitude || 0,
      longitude: patch.longitude || 0,
      shrineType: matchRes.shrineType,
    });
  }

  // Create new entity cluster entry. Machine-resolved clusters are provisional
  // until human review — "verified" is earned, not defaulted.
  const clusterId = createUuidV7();
  await db
    .insertInto("entity_clusters")
    .values({
      id: clusterId,
      canonical_temple_id: templeId,
      cluster_status: "provisional",
      confidence_score: evalResult.confidence,
      centroid_latitude: patch.latitude || 0,
      centroid_longitude: patch.longitude || 0,
      resolved_name_en: patch.nameEn,
      resolved_at: new Date().toISOString(),
    })
    .execute();

  await db
    .insertInto("entity_cluster_members")
    .values({
      id: createUuidV7(),
      cluster_id: clusterId,
      raw_record_id: actualRawRecordId,
      connector_id: connector.id,
      external_id: raw.externalId,
      match_method: matchRes.action,
      match_confidence: evalResult.confidence,
      is_anchor: true,
    })
    .execute();

  // ── Step 6: Sourced claims ───────────────────────────────────────────────
  // Connector-supplied claims (e.g. Wikidata descriptions) were previously
  // dropped on the floor. Every claim is stored with review_status "draft" and
  // linked to its source — public reads only ever see reviewed claims.
  const sourcedClaims: Array<{
    locale: "en" | "te";
    kind: string;
    text: string;
    confidence: "high" | "medium" | "low";
    detail: string;
  }> = [];
  for (const c of patch.claims || []) {
    if (!c?.text || typeof c.text !== "string" || !c.text.trim()) continue;
    sourcedClaims.push({
      locale: c.locale,
      kind: c.kind,
      text: c.text.slice(0, 2000),
      confidence: c.confidence,
      detail: connector.id,
    });
  }
  // OpenStreetMap tag facts: quoted verbatim with tag provenance, low
  // confidence — crowdsourced tags are leads, not evidence.
  if (connector.id === "osm") {
    sourcedClaims.push(...osmTagClaims(raw));
  }
  let displayOrder = 0;
  for (const c of sourcedClaims) {
    const claimId = createUuidV7();
    await db
      .insertInto("temple_claims")
      .values({
        id: claimId,
        temple_id: templeId,
        locale: c.locale,
        kind: c.kind,
        text: c.text,
        confidence: c.confidence,
        disputed: false,
        display_order: displayOrder++,
      } as any)
      .execute();
    await db
      .insertInto("claim_sources")
      .values({ claim_id: claimId, source_id: sourceId, detail: c.detail } as any)
      .execute();
  }

  // ── Step 6b: Connector-supplied settings ───────────────────────────────────
  // settingSlugs were previously dropped on the floor (no writer existed),
  // which closed the publish-gate setting check for every ingested record.
  // Unknown slugs are skipped with a warning — never invented.
  const settingSlugs = [...new Set((patch.settingSlugs || []).map((s) => String(s).trim().toLowerCase()).filter(Boolean))];
  if (settingSlugs.length > 0) {
    const settingRows = await db
      .selectFrom("settings")
      .select(["id", "slug"])
      .where("slug", "in", settingSlugs)
      .execute();
    const bySlug = new Map(settingRows.map((r) => [String((r as any).slug).toLowerCase(), (r as any).id]));
    for (const slug of settingSlugs) {
      const settingId = bySlug.get(slug);
      if (!settingId) {
        log.warn({ connector: connector.id, externalId: raw.externalId, slug, traceId }, "ingest unknown setting slug skipped");
        continue;
      }
      await db
        .insertInto("temple_settings")
        .values({ temple_id: templeId, setting_id: settingId } as any)
        .onConflict((oc) => oc.columns(["temple_id", "setting_id"]).doNothing())
        .execute();
    }
  }

  // ── Step 6c: Connector-supplied traditions ────────────────────────────────
  // traditionSlugs were dropped like settingSlugs were (only read for the
  // match candidate). Connector vocab differs from canonical tradition
  // slugs, so resolve through a small alias map; unknown slugs warn+skip.
  const TRADITION_ALIASES: Record<string, string> = {
    shaiva: "shiva", shaivism: "shiva", shiva: "shiva",
    vaishnava: "vishnu", vaishnavism: "vishnu", vishnu: "vishnu",
    shakta: "shakti", shaktism: "shakti", shakti: "shakti",
    ganapati: "ganapati", rama: "rama", hanuman: "hanuman",
    narasimha: "narasimha", subrahmanya: "subrahmanya", sun: "sun",
  };
  const traditionSlugs = [...new Set((patch.traditionSlugs || []).map((s) => String(s).trim().toLowerCase()).filter(Boolean))];
  if (traditionSlugs.length > 0) {
    const tradRows = await db
      .selectFrom("traditions")
      .select(["id", "slug"])
      .execute();
    const tradBySlug = new Map(tradRows.map((r) => [String((r as any).slug).toLowerCase(), (r as any).id]));
    let order = 0;
    for (const rawSlug of traditionSlugs) {
      const canonical = TRADITION_ALIASES[rawSlug] || rawSlug;
      const traditionId = tradBySlug.get(canonical);
      if (!traditionId) {
        log.warn({ connector: connector.id, externalId: raw.externalId, slug: rawSlug, traceId }, "ingest unknown tradition slug skipped");
        continue;
      }
      await db
        .insertInto("temple_traditions")
        .values({ temple_id: templeId, tradition_id: traditionId, is_primary: order === 0 } as any)
        .onConflict((oc) => oc.columns(["temple_id", "tradition_id"]).doNothing())
        .execute();
      order++;
    }
  }

  // ── Step 7: Best-effort media enrichment ─────────────────────────────────
  // Never fails the record: a draft without a photo is honest, a draft with an
  // unattributed photo is a violation. Assets land moderation_status "pending"
  // so public reads (approved-only) never see them before human review.
  try {
    await enrichMedia(db, connector, raw, templeId, patch.nameEn);
  } catch (err: any) {
    log.warn(
      {
        connector: connector.id,
        externalId: raw.externalId,
        error: String(err?.message || err),
        traceId,
      },
      "ingest media enrichment skipped"
    );
  }
}

// OSM tag facts worth preserving as low-confidence sourced claims.
function osmTagClaims(raw: RawRecord): Array<{
  locale: "en" | "te";
  kind: string;
  text: string;
  confidence: "high" | "medium" | "low";
  detail: string;
}> {
  const tags = (raw.payload as any)?.tags;
  if (!tags || typeof tags !== "object") return [];
  const out: Array<{ locale: "en" | "te"; kind: string; text: string; confidence: "high" | "medium" | "low"; detail: string }> = [];
  const push = (kind: string, key: string, value: unknown) => {
    if (typeof value !== "string" || !value.trim()) return;
    out.push({
      locale: "en",
      kind,
      text: `OpenStreetMap tag ${key}=${value.trim().slice(0, 300)}`,
      confidence: "low",
      detail: `osm-tag:${key}`,
    });
  };
  push("inscription", "inscription", tags.inscription);
  push("official_record", "architect", tags.architect);
  push("official_record", "start_date", tags.start_date);
  push("official_record", "heritage", tags.heritage);
  push("official_record", "heritage:operator", tags["heritage:operator"]);
  push("scholarly_interpretation", "wikipedia", tags.wikipedia);
  return out;
}

const ENRICH_IMAGE_LICENSES: Record<string, "cc_by_sa" | "cc_by" | "public_domain"> = {
  "CC-BY-SA-4.0": "cc_by_sa",
  "CC-BY-4.0": "cc_by_sa",
  "CC-BY-3.0": "cc_by",
  "CC0-1.0": "public_domain",
};

function stripHtml(s: string): string {
  return s.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
}

// Attach the Wikidata P18 lead image (via Commons imageinfo for real license,
// dimensions, and checksum). Skips anything not explicitly allowlisted.
async function enrichMedia(db: any, connector: Connector, raw: RawRecord, templeId: string, templeName: string): Promise<void> {
  if (connector.id !== "wikidata") return;
  const entity = (raw.payload as any)?.entity;
  const fileName = entity?.claims?.P18?.[0]?.mainsnak?.datavalue?.value;
  if (typeof fileName !== "string" || !fileName) return;

  const params = new URLSearchParams({
    action: "query",
    titles: `File:${fileName}`,
    prop: "imageinfo",
    iiprop: "url|size|mime|sha1|extmetadata",
    format: "json",
  });
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  let info: any;
  try {
    const res = await fetch(`https://commons.wikimedia.org/w/api.php?${params.toString()}`, {
      headers: { "User-Agent": "BharatKshetra/1.0 (https://bharatakshetras.org; ingest-bot)" },
      signal: controller.signal,
    });
    if (!res.ok) return;
    const json: any = await res.json();
    const pages = json.query?.pages ? Object.values(json.query.pages) : [];
    info = (pages[0] as any)?.imageinfo?.[0];
  } finally {
    clearTimeout(timeout);
  }
  if (!info?.url || !info?.sha1) return;

  const shortName: string = info.extmetadata?.LicenseShortName?.value || "";
  const license =
    ENRICH_IMAGE_LICENSES[shortName] ||
    (/CC0|public domain/i.test(shortName) ? "public_domain"
      : /BY-SA/i.test(shortName) ? "cc_by_sa"
      : /^CC BY(?!.*SA)/i.test(shortName) ? "cc_by"
      : undefined);
  if (!license) return; // unknown/restrictive license — never attach

  const objectKey = `remote:commons:${info.sha1}`;
  const existing = await db
    .selectFrom("media_assets")
    .select(["id"])
    .where("object_key", "=", objectKey)
    .executeTakeFirst();
  let mediaId: string;
  if (existing) {
    mediaId = (existing as any).id;
  } else {
    mediaId = createUuidV7();
    const artist = info.extmetadata?.Artist?.value ? stripHtml(String(info.extmetadata.Artist.value)).slice(0, 200) : null;
    const caption = info.extmetadata?.ImageDescription?.value
      ? stripHtml(String(info.extmetadata.ImageDescription.value)).slice(0, 500)
      : null;
    await db
      .insertInto("media_assets")
      .values({
        id: mediaId,
        object_key: objectKey,
        mime_type: typeof info.mime === "string" ? info.mime : "image/jpeg",
        width: Number(info.width) || 0,
        height: Number(info.height) || 0,
        bytes: Number(info.size) || 0,
        checksum_sha256: String(info.sha1),
        alt_text_en: templeName,
        alt_text_te: null,
        caption_en: caption,
        caption_te: null,
        creator: artist,
        source_url: info.descriptionurl || null,
        rights_holder: null,
        license,
        permission_evidence_key: null,
      } as any)
      .execute();
  }
  await db
    .insertInto("temple_media")
    .values({ temple_id: templeId, media_id: mediaId, is_primary: false, display_order: 0 } as any)
    .onConflict((oc: any) => oc.columns(["temple_id", "media_id"]).doNothing())
    .execute();
}

/**
 * Quarantine placeability: real coordinates (finite, non-zero) plus a
 * human-given name. Generated fallbacks ("OSM Hindu shrine …", "wikidata:…")
 * and stubs fail — they carry no identity a reviewer could verify.
 * Exported for unit tests.
 */
export function isPlaceableForQuarantine(patch: {
  latitude?: number;
  longitude?: number;
  nameEn?: string;
}): boolean {
  const { latitude, longitude } = patch;
  if (
    typeof latitude !== "number" ||
    typeof longitude !== "number" ||
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    (latitude === 0 && longitude === 0)
  ) {
    return false;
  }
  const name = (patch.nameEn || "").trim();
  if (name.length < 3) return false;
  if (/^OSM Hindu shrine\s/i.test(name)) return false;
  if (/^wikidata:/i.test(name)) return false;
  return true;
}

// ── Dead Letter Queue (DLQ) Handler ─────────────────────────────────────────

// Best-effort release of a staged raw row after a processing failure, so the
// record is retried on later passes instead of pinned by idempotency.
async function releaseStagedRaw(connectorId: string, raw: RawRecord, checksum: string): Promise<void> {
  try {
    const db = getDb();
    const rows: any[] = await db
      .selectFrom("raw_records")
      .select(["id"])
      .where("connector_id", "=", connectorId as any)
      .where("external_id", "=", raw.externalId as any)
      .where("payload_checksum", "=", checksum as any)
      .execute();
    const ids = rows.map((r: any) => r.id);
    if (ids.length === 0) return;
    await db.deleteFrom("raw_record_evaluations").where("raw_record_id", "in", ids).execute();
    await db.deleteFrom("entity_cluster_members").where("raw_record_id", "in", ids).execute().catch(() => {});
    await db.deleteFrom("raw_records").where("id", "in", ids).execute();
  } catch {}
}

async function routeToDeadLetterQueue(
  connectorId: string,
  raw: RawRecord,
  err: any,
  traceId?: string
): Promise<void> {
  try {
    const db = getDb();
    // One unresolved row per record: deterministic failures re-arrive every
    // pass (see releaseStagedRaw) and must not spam the queue.
    const existing = await db
      .selectFrom("ingest_dead_letters")
      .select(["id" as any])
      .where("connector_id", "=", connectorId as any)
      .where("external_id", "=", raw.externalId as any)
      .where("resolved", "=", false as any)
      .limit(1)
      .executeTakeFirst()
      .catch(() => null);
    if (existing) return;
    await db
      .insertInto("ingest_dead_letters")
      .values({
        connector_id: connectorId,
        external_id: raw.externalId,
        raw_payload: JSON.stringify(raw.payload),
        error_code: "RECORD_PROCESSING_FAILED",
        error_message: String(err?.message || err),
        stack_trace: err?.stack || null,
        trace_parent: traceId || null,
        resolved: false,
      })
      .execute();
  } catch (dlqErr) {
    console.error("Critical: Failed writing to ingest_dead_letters:", dlqErr);
  }
}

// ── Spatial Helpers ─────────────────────────────────────────────────────────

async function resolveDistrictAndState(
  patch: any,
  stateSlug?: string | null
): Promise<{ districtId: string; stateId: string }> {
  const db = getDb();
  let districtId: string | null = null;
  let stateId: string | null = null;

  // 1. Direct district slug or name resolution from patch metadata if available
  const explicitDistrictSlug = patch.districtSlug || (patch.localityEn ? patch.localityEn.toLowerCase().replace(/[^a-z0-9]+/g, "-") : null);
  const targetStateSlug = stateSlug || (patch.stateSlug ?? (patch as any).payload?.stateSlug ?? null);

  if (targetStateSlug) {
    const stateRow = (await db
      .selectFrom("states")
      .select(["id"])
      .where("slug", "=", targetStateSlug)
      .executeTakeFirst()) as any;
    if (stateRow) {
      stateId = stateRow.id;
      if (explicitDistrictSlug) {
        const districtRow = (await db
          .selectFrom("districts")
          .select(["id"])
          .where("state_id", "=", stateId)
          .where((eb) =>
            eb.or([
              eb("slug", "=", explicitDistrictSlug),
              eb("name_en", "ilike", patch.localityEn || explicitDistrictSlug),
            ])
          )
          .executeTakeFirst()) as any;
        if (districtRow) {
          districtId = districtRow.id;
        }
      }
    }
  }

  // 2. Spheroidal spatial containment via ST_Covers if geometry exists
  if (!districtId && patch.latitude && patch.longitude) {
    try {
      const result: any = await sql`
        SELECT d.id AS district_id, d.state_id
        FROM districts d
        JOIN boundary_versions bv ON bv.id = d.boundary_version_id
        WHERE bv.geometry IS NOT NULL
          AND ST_Covers(bv.geometry, ST_SetSRID(ST_MakePoint(${patch.longitude}, ${patch.latitude}), 4326))
        LIMIT 1
      `.execute(db);

      if (result.rows && result.rows.length > 0) {
        districtId = result.rows[0].district_id;
        stateId = result.rows[0].state_id;
      }
    } catch {}
  }

  // 3. Nearest district centroid, strictly within the already-resolved state.
  // Cross-state nearest matching files border temples under the wrong state,
  // so without a known state this step is skipped and the record quarantines.
  if (!districtId && stateId && patch.latitude && patch.longitude) {
    try {
      const nearest = await db
        .selectFrom("districts as d")
        .select(["d.id as district_id", "d.state_id"])
        .select(sql<number>`ST_Distance(
          ST_SetSRID(ST_MakePoint(d.centroid_lng, d.centroid_lat), 4326)::geography,
          ST_SetSRID(ST_MakePoint(${patch.longitude}, ${patch.latitude}), 4326)::geography
        )`.as("distance_m"))
        .where("d.centroid_lat", "is not", null)
        .where("d.centroid_lng", "is not", null)
        .where("d.state_id", "=", stateId)
        .orderBy("distance_m", "asc")
        .limit(1)
        .executeTakeFirst();
      if (nearest) {
        districtId = (nearest as any).district_id;
        stateId = (nearest as any).state_id;
      }
    } catch {}
  }

  // 4. Fail closed. Filing a temple under an arbitrary district (a sibling
  // district, let alone another state) fabricates geography on the public map.
  // Unresolvable records throw into the per-record DLQ; the raw vault keeps
  // the evidence for a curator to place by hand.
  if (!districtId || !stateId) {
    throw new DistrictUnresolvableError(
      `no district resolved (state=${targetStateSlug || "unknown"}, locality=${patch.localityEn || "unknown"})`
    );
  }

  return { districtId, stateId };
}

export class DistrictUnresolvableError extends Error {
  constructor(message: string) {
    super(`ingest: district unresolvable — ${message}`);
    this.name = "DistrictUnresolvableError";
  }
}

async function findNearbyTemples(
  lat: number,
  lng: number,
  radiusMeters: number
): Promise<ExistingEntity[]> {
  const db = getDb();
  try {
    const result: any = await sql`
      SELECT id, name_en AS name, latitude, longitude, shrine_type, parent_temple_id
      FROM temples
      WHERE location IS NOT NULL
        AND ST_DWithin(location::geography, ST_SetSRID(ST_MakePoint(${lng}, ${lat}), 4326)::geography, ${radiusMeters})
      LIMIT 10
    `.execute(db);

    return (result.rows || []).map((r: any) => ({
      id: r.id,
      name: r.name,
      latitude: parseFloat(r.latitude),
      longitude: parseFloat(r.longitude),
      shrineType: r.shrine_type || "standalone",
      parentTempleId: r.parent_temple_id,
    }));
  } catch {
    return [];
  }
}

async function registerClusterMember(
  canonicalTempleId: string,
  rawRecordId: string,
  connectorId: string,
  externalId: string,
  matchRes: any
): Promise<void> {
  const db = getDb();
  const cluster = await db
    .selectFrom("entity_clusters")
    .select(["id"])
    .where("canonical_temple_id", "=", canonicalTempleId)
    .executeTakeFirst();

  if (cluster) {
    await db
      .insertInto("entity_cluster_members")
      .values({
        id: createUuidV7(),
        cluster_id: cluster.id,
        raw_record_id: rawRecordId,
        connector_id: connectorId,
        external_id: externalId,
        match_method: matchRes.action,
        match_confidence: matchRes.confidence,
        is_anchor: false,
      })
      .onConflict((oc) => oc.columns(["cluster_id", "raw_record_id"]).doNothing())
      .execute();
  }
}

async function ensureSourceRecord(connector: Connector, raw: RawRecord): Promise<string> {
  const db = getDb();
  const sourceId = createUuidV7();
  await db
    .insertInto("sources")
    .values({
      id: sourceId,
      title: `${connector.id.toUpperCase()} Source Record: ${raw.externalId}`,
      url: raw.sourceUrl || null,
      type: "ingest",
      quality_level: connector.sourceQuality,
    })
    .execute()
    .catch(() => {});
  return sourceId;
}

// ── Extraction Helpers ──────────────────────────────────────────────────────

function computePayloadChecksum(payload: any): string {
  return payloadChecksum(payload);
}

/**
 * Wikidata inception (P571) value: { time: "+1010-00-00T00:00:00Z", precision }.
 * Precision 9/10/11 = year (or finer); 7 = century. BCE (negative years) and
 * coarser precisions are unusable for the >= 100-year gate — return null rather
 * than guess. Exported for unit tests.
 */
export function parseWikidataInception(value: any): { year: number | null; century: number | null } {
  const none = { year: null, century: null };
  if (!value || typeof value.time !== "string") return none;
  const m = value.time.match(/^([+-])(\d{1,4})-/);
  if (!m || m[1] === "-") return none; // BCE or malformed
  const year = parseInt(m[2], 10);
  if (!Number.isFinite(year)) return none;
  if (value.precision === 7) return { year: null, century: Math.floor(year / 100) + 1 };
  if (typeof value.precision === "number" && value.precision >= 9) return { year, century: null };
  return none;
}

/** First P571 inception value on a hydrated Wikidata entity, if any. */
function wikidataInception(entity: any): { year: number | null; century: number | null } {
  const claims = entity?.claims?.P571;
  if (!Array.isArray(claims)) return { year: null, century: null };
  for (const c of claims) {
    const parsed = parseWikidataInception(c?.mainsnak?.datavalue?.value);
    if (parsed.year != null || parsed.century != null) return parsed;
  }
  return { year: null, century: null };
}

/**
 * OSM start_date tag values ("1901", "c. 900", "12th century"). BCE and vague
 * ranges return null. Exported for unit tests.
 */
export function parseOsmStartDate(value: unknown): { year: number | null; century: number | null } {
  const none = { year: null, century: null };
  if (typeof value !== "string") return none;
  const s = value.trim();
  if (/bce|bc\b/i.test(s)) return none;
  let m = s.match(/(\d{1,2})(?:st|nd|rd|th)\s*century/i);
  if (m) {
    const c = parseInt(m[1], 10);
    return c >= 1 && c <= 21 ? { year: null, century: c } : none;
  }
  m = s.match(/(?:c\.?\s*)?(\d{3,4})\b/);
  if (m) {
    const y = parseInt(m[1], 10);
    return y >= 100 && y <= 2100 ? { year: y, century: null } : none;
  }
  return none;
}

export function extractYearEstablished(payload: any): number | null {
  if (!payload) return null;
  if (typeof payload.yearEstablished === "number") return payload.yearEstablished;
  if (payload.period && /\b(\d{3,4})\s*CE\b/i.test(payload.period)) {
    const m = payload.period.match(/\b(\d{3,4})\s*CE\b/i);
    if (m) return parseInt(m[1], 10);
  }
  // Connector-native shapes: Wikidata P571 inception, OSM start_date tag.
  const inception = wikidataInception(payload.entity);
  if (inception.year != null) return inception.year;
  const tags = payload.tags;
  if (tags && typeof tags === "object") {
    const parsed = parseOsmStartDate(tags.start_date);
    if (parsed.year != null) return parsed.year;
  }
  return null;
}

export function extractEstimatedCentury(payload: any): number | null {
  if (!payload) return null;
  if (typeof payload.estimatedCentury === "number") return payload.estimatedCentury;
  if (payload.period && /(\d{1,2})(?:st|nd|rd|th)\s+century/i.test(payload.period)) {
    const m = payload.period.match(/(\d{1,2})(?:st|nd|rd|th)\s+century/i);
    if (m) return parseInt(m[1], 10);
  }
  const inception = wikidataInception(payload.entity);
  if (inception.century != null) return inception.century;
  const tags = payload.tags;
  if (tags && typeof tags === "object") {
    const parsed = parseOsmStartDate(tags.start_date);
    if (parsed.century != null) return parsed.century;
  }
  return null;
}

export function extractInscriptions(payload: any): any[] | undefined {
  // Only real inscription arrays from the source payload. Manufacturing a
  // "Curated historical attribution" entry from a bare period string fabricates
  // epigraphic evidence — the admission evaluator must see absence as absence.
  if (payload?.inscriptions && Array.isArray(payload.inscriptions)) return payload.inscriptions;
  return undefined;
}

export function extractDynasty(payload: any): string | null {
  return payload?.dynasty || null;
}

/**
 * Wikidata P1435 (heritage designation) QIDs resolved 2026-09 via wbgetentities:
 * national register / UNESCO -> asi_national; state & listed municipal
 * designations -> state_protected. Unknown QIDs map to nothing (never guess).
 */
const WD_HERITAGE_NATIONAL = new Set(["Q9259", "Q17047513", "Q43113623"]);
const WD_HERITAGE_STATE = new Set(["Q17047640", "Q67008129", "Q51368786", "Q38080272", "Q5739200"]);
export function extractProtectionStatus(payload: any): any {
  if (payload?.amarsActCategory || payload?.monumentId?.startsWith("asi:")) {
    return "asi_national";
  }
  const p1435 = payload?.entity?.claims?.P1435;
  if (Array.isArray(p1435)) {
    let state = false;
    for (const c of p1435) {
      const qid = c?.mainsnak?.datavalue?.value?.id;
      if (c?.mainsnak?.snaktype !== "value" || typeof qid !== "string") continue;
      if (WD_HERITAGE_NATIONAL.has(qid)) return "asi_national";
      if (WD_HERITAGE_STATE.has(qid)) state = true;
    }
    if (state) return "state_protected";
  }
  // OSM-native ASI evidence: an ASI monument reference number or an explicit
  // Archaeological Survey operator. A bare heritage=yes tag proves nothing.
  const tags = payload?.tags;
  if (tags && typeof tags === "object") {
    if (typeof tags["ref:asi"] === "string" && tags["ref:asi"].trim()) return "asi_national";
    const op = tags["heritage:operator"];
    if (typeof op === "string" && op.toLowerCase().includes("archaeological survey")) return "asi_national";
  }
  return payload?.protectionStatus || null;
}

export function extractTraditionalCircuits(payload: any): string[] | undefined {
  return payload?.traditionalCircuits || undefined;
}

async function listStateSlugs(): Promise<string[]> {
  try {
    const db: any = getDb();
    const rows = (await db.selectFrom("states").select(["slug"]).execute()) as any[];
    if (rows?.length) return rows.map((r: any) => r.slug);
  } catch {}
  // DB unreachable: fall back to the full catalog, not a hand-picked subset —
  // a partial list silently starves every other state of coverage.
  return allIndiaStateSlugs();
}
