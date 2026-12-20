import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import { getDb, closeDb } from "../../src/lib/db";
import { adminCatalogService } from "../../src/lib/services/admin_catalog_service";
import { publicCatalogService } from "../../src/lib/services/public-catalog-service";

const RUN = Date.now().toString(36);
const SLUG_PREFIX = `test-editor-${RUN}`;

describe("Admin Temple Editor 6-Tab Persistence & Correction Handoff (integration)", () => {
  let districtSlug = "";
  let altDistrictSlug = "";
  let stateSlug = "andhra-pradesh";
  const createdTempleIds: string[] = [];
  const createdCorrectionIds: string[] = [];

  before(async () => {
    const db: any = getDb();
    const districts: any[] = await db
      .selectFrom("districts as d")
      .innerJoin("states as s", "s.id", "d.state_id")
      .select(["d.slug as district_slug", "s.slug as state_slug"])
      .where("s.slug", "=", "andhra-pradesh")
      .limit(2)
      .execute();

    assert.ok(districts.length >= 2, "Expected at least 2 seeded AP districts");
    districtSlug = districts[0].district_slug;
    altDistrictSlug = districts[1].district_slug;
    stateSlug = districts[0].state_slug;
  });

  after(async () => {
    const db: any = getDb();
    const templeRows: any[] = await db
      .selectFrom("temples")
      .select(["id"])
      .where("canonical_slug", "like", `${SLUG_PREFIX}%`)
      .execute();
    const ids = Array.from(
      new Set([...createdTempleIds, ...templeRows.map((r: any) => r.id)]),
    );

    if (createdCorrectionIds.length > 0) {
      await db
        .deleteFrom("correction_submissions")
        .where("id", "in", createdCorrectionIds)
        .execute();
    }

    if (ids.length > 0) {
      const claimRows: any[] = await db
        .selectFrom("temple_claims")
        .select(["id"])
        .where("temple_id", "in", ids)
        .execute();
      const cids = claimRows.map((c: any) => c.id);
      if (cids.length > 0) {
        await db
          .deleteFrom("claim_sources")
          .where("claim_id", "in", cids)
          .execute();
        await db.deleteFrom("temple_claims").where("id", "in", cids).execute();
      }
      await db
        .deleteFrom("correction_submissions")
        .where("temple_id", "in", ids)
        .execute();
      await db
        .deleteFrom("editorial_reviews")
        .where("record_id", "in", ids)
        .execute();
      await db
        .deleteFrom("record_revisions")
        .where("entity_id", "in", ids)
        .execute();
      await db
        .deleteFrom("audit_events")
        .where("entity_id", "in", ids)
        .execute();
      await db
        .deleteFrom("temple_traditions")
        .where("temple_id", "in", ids)
        .execute();
      await db
        .deleteFrom("temple_settings")
        .where("temple_id", "in", ids)
        .execute();
      await db
        .deleteFrom("temple_specialities")
        .where("temple_id", "in", ids)
        .execute();
      await db
        .deleteFrom("temple_schedules")
        .where("temple_id", "in", ids)
        .execute();
      await db
        .deleteFrom("temple_facilities")
        .where("temple_id", "in", ids)
        .execute();
      await db
        .deleteFrom("temple_media")
        .where("temple_id", "in", ids)
        .execute();
      await db.deleteFrom("temples").where("id", "in", ids).execute();
    }

    await db
      .deleteFrom("sources")
      .where("title", "like", `%[${RUN}]%`)
      .execute();

    await closeDb();
  });

  it("persists all 6 tabs on createTemple, writes draft claims, and hydrates without placeholders", async () => {
    const slug = `${SLUG_PREFIX}-full-create`;
    const created = await adminCatalogService.createTemple({
      slug,
      name: {
        en: "Sri Mallikarjuna Test Shrine",
        te: "శ్రీ మల్లికార్జున ఆలయం",
      },
      locality: { en: "Testpuram", te: "టెస్ట్‌పురం" },
      primaryDeity: "Shiva (Mallikarjuna)",
      deityTe: "మల్లికార్జున స్వామి",
      complexType: "Hilltop Jyotirlinga Complex",
      tradition: "Shaiva",
      dynasty: "Kakatiya",
      architectureStyle: "Vesara-Dravidian Fusion",
      century: "12th Century CE",
      centuryCe: 1185,
      districtSlug,
      stateSlug,
      setting: "Hill",
      coordinates: { lat: 15.8521, lng: 78.8687 },
      sthalaPurana:
        "According to the Skanda Purana, Lord Shiva manifested on Nallamala hill.",
      sthalaPuranaTe: "స్కంద పురాణం ప్రకారం నల్లమల కొండపై వెలిసిన క్షేత్రం.",
      sthalaVriksha: "Triphala / Bilva",
      sacredTirtha: "Patala Ganga",
      overview: "Historic hill temple complex overlooking the Krishna gorge.",
      architecturalHighlights: [
        "Carved Prakara wall with bas-reliefs",
        "Mukhamandapa with Kakatiya pillars",
      ],
      epigraphicalRecords: [
        {
          inscriptionId: `EP-${RUN}-01`,
          ruler: "Prola II",
          year: "1158 CE",
          centuryCe: 1158,
          language: "Sanskrit / Telugu",
          summary: "Records endowment of land for perpetual lamp worship.",
          sourceReference: `ASI Epigraphia Indica Vol. X [${RUN}]`,
        },
      ],
      logistics: {
        dressCode: "Traditional dhoti or saree required for inner darshan.",
        timings: "04:30 AM – 03:30 PM & 06:00 PM – 10:00 PM",
        morning: "04:30 AM – 03:30 PM",
        evening: "06:00 PM – 10:00 PM",
        nearestRail: "Markapur Road (85 km)",
        nearestAirport: "Rajiv Gandhi International Airport (213 km)",
        accommodationAvailable: true,
        annadanamAvailable: true,
        stepFreeApproach: false,
        photographyPolicy: "Cameras prohibited beyond the main gopuram.",
      },
      sources: [`Andhra Pradesh District Gazetteer [${RUN}]`],
      status: "draft",
      prominence: "flagship",
      tags: ["Jyotirlinga", "Nallamala"],
    });

    createdTempleIds.push(created.id);

    // Reload fresh from DB by ID and by slug
    const reloaded = await adminCatalogService.getTempleById(created.id);
    assert.ok(reloaded, "Reloaded temple must exist");
    const reloadedBySlug = await adminCatalogService.getTempleBySlug(slug);
    assert.ok(reloadedBySlug, "Reloaded temple by slug must exist");

    // Tab 1: General
    assert.equal(reloaded.name.en, "Sri Mallikarjuna Test Shrine");
    assert.equal(reloaded.name.te, "శ్రీ మల్లికార్జున ఆలయం");
    assert.equal(reloaded.primaryDeity, "Shiva (Mallikarjuna)");
    assert.notEqual(reloaded.primaryDeity, "Unknown");
    assert.equal(reloaded.tradition, "Shaiva");
    assert.equal(reloaded.setting, "Hill");
    assert.equal(reloaded.dynasty, "Kakatiya");
    assert.equal(reloaded.century, "12th Century CE");
    assert.equal(reloaded.centuryCe, 1185);
    assert.equal(reloaded.districtSlug, districtSlug);
    assert.equal(reloaded.stateSlug, stateSlug);

    // Tab 2: Sthala Purana
    assert.equal(
      reloaded.sthalaPurana,
      "According to the Skanda Purana, Lord Shiva manifested on Nallamala hill.",
    );
    assert.equal(
      reloaded.sthalaPuranaTe,
      "స్కంద పురాణం ప్రకారం నల్లమల కొండపై వెలిసిన క్షేత్రం.",
    );
    assert.equal(reloaded.sthalaVriksha, "Triphala / Bilva");
    assert.equal(reloaded.sacredTirtha, "Patala Ganga");

    // Tab 3: Architecture
    assert.equal(reloaded.architectureStyle, "Vesara-Dravidian Fusion");
    assert.deepEqual(reloaded.architecturalHighlights, [
      "Carved Prakara wall with bas-reliefs",
      "Mukhamandapa with Kakatiya pillars",
    ]);

    // Tab 4: Epigraphy & Sources
    assert.equal(reloaded.epigraphicalRecords.length, 1);
    assert.equal(reloaded.epigraphicalRecords[0].inscriptionId, `EP-${RUN}-01`);
    assert.equal(reloaded.epigraphicalRecords[0].ruler, "Prola II");
    assert.equal(reloaded.epigraphicalRecords[0].year, "1158 CE");
    assert.equal(reloaded.epigraphicalRecords[0].language, "Sanskrit / Telugu");
    assert.ok(
      reloaded.sources.includes(`Andhra Pradesh District Gazetteer [${RUN}]`),
    );

    // Tab 5: Logistics
    assert.equal(
      reloaded.logistics.dressCode,
      "Traditional dhoti or saree required for inner darshan.",
    );
    assert.equal(reloaded.logistics.morning, "04:30 AM – 03:30 PM");
    assert.equal(reloaded.logistics.evening, "06:00 PM – 10:00 PM");
    assert.equal(reloaded.logistics.nearestRail, "Markapur Road (85 km)");
    assert.equal(
      reloaded.logistics.nearestAirport,
      "Rajiv Gandhi International Airport (213 km)",
    );
    assert.equal(reloaded.logistics.accommodationAvailable, true);
    assert.equal(reloaded.logistics.annadanamAvailable, true);
    assert.equal(reloaded.logistics.stepFreeApproach, false);
    assert.equal(
      reloaded.logistics.photographyPolicy,
      "Cameras prohibited beyond the main gopuram.",
    );

    // Tab 6: Media & Geo
    assert.ok(Math.abs(reloaded.coordinates.lat - 15.8521) < 0.001);
    assert.ok(Math.abs(reloaded.coordinates.lng - 78.8687) < 0.001);
    assert.deepEqual(reloaded.tags, ["Jyotirlinga", "Nallamala"]);

    // Verify all claims created by the editor remain in draft review_status
    const db: any = getDb();
    const claimRows: any[] = await db
      .selectFrom("temple_claims")
      .select(["id", "review_status"])
      .where("temple_id", "=", created.id)
      .execute();
    assert.ok(claimRows.length > 0, "Expected normalized temple_claims rows");
    for (const row of claimRows) {
      assert.equal(
        row.review_status,
        "draft",
        "Draft editor saves must never auto-verify temple_claims",
      );
    }
  });

  it("updates all 6 tabs transactionally and preserves child tables on partial updates", async () => {
    const templeId = createdTempleIds[0];
    assert.ok(templeId);

    const updated = await adminCatalogService.updateTemple(templeId, {
      primaryDeity: "Shiva (Updated Deity)",
      districtSlug: altDistrictSlug,
      tradition: "Vaishnava",
      setting: "River",
      dynasty: "Vijayanagara",
      century: "15th Century CE",
      sthalaPurana: "Updated Sthala Purana narrative.",
      sthalaVriksha: "Banyan",
      sacredTirtha: "Krishna River",
      architectureStyle: "Vijayanagara Raya Gopuram",
      architecturalHighlights: ["Monolithic Garudastambha"],
      epigraphicalRecords: [
        {
          inscriptionId: `EP-${RUN}-02`,
          ruler: "Krishnadevaraya",
          year: "1515 CE",
          centuryCe: 1515,
          language: "Telugu",
          summary: "Records gold plating of the vimana.",
          sourceReference: `SII Vol. XVI [${RUN}]`,
        },
      ],
      logistics: {
        dressCode: "Updated dress code.",
        timings: "05:00 AM – 09:00 PM",
        morning: "05:00 AM – 12:00 PM",
        evening: "04:00 PM – 09:00 PM",
        nearestRail: "Vijayawada Jn (40 km)",
        nearestAirport: "Vijayawada Airport (55 km)",
        accommodationAvailable: false,
        annadanamAvailable: true,
        stepFreeApproach: true,
        photographyPolicy: "Allowed in outer prakara only.",
      },
      sources: [`Vijayanagara Inscriptions [${RUN}]`],
      tags: ["Vijayanagara", "Riverbank"],
    });

    assert.ok(updated, "Updated temple must be returned");
    assert.equal(updated.primaryDeity, "Shiva (Updated Deity)");
    assert.equal(updated.districtSlug, altDistrictSlug);
    assert.equal(updated.tradition, "Vaishnava");
    assert.equal(updated.setting, "River");
    assert.equal(updated.dynasty, "Vijayanagara");
    assert.equal(updated.sthalaPurana, "Updated Sthala Purana narrative.");
    assert.equal(updated.sthalaVriksha, "Banyan");
    assert.equal(updated.sacredTirtha, "Krishna River");
    assert.equal(updated.architectureStyle, "Vijayanagara Raya Gopuram");
    assert.deepEqual(updated.architecturalHighlights, [
      "Monolithic Garudastambha",
    ]);
    assert.equal(updated.epigraphicalRecords.length, 1);
    assert.equal(updated.epigraphicalRecords[0].ruler, "Krishnadevaraya");
    assert.equal(updated.logistics.accommodationAvailable, false);
    assert.equal(updated.logistics.stepFreeApproach, true);
    assert.deepEqual(updated.tags, ["Vijayanagara", "Riverbank"]);

    // Partial update (status only) must NOT wipe child tables
    await adminCatalogService.updateTemple(templeId, { status: "review" });
    const afterPartial = await adminCatalogService.getTempleById(templeId);
    assert.ok(afterPartial);
    assert.equal(afterPartial.status, "review");
    assert.equal(afterPartial.primaryDeity, "Shiva (Updated Deity)");
    assert.equal(afterPartial.epigraphicalRecords.length, 1);
    assert.deepEqual(afterPartial.architecturalHighlights, [
      "Monolithic Garudastambha",
    ]);
    assert.equal(afterPartial.logistics.nearestRail, "Vijayawada Jn (40 km)");
  });

  it("rolls back the entire transaction when a child write fails on create or update", async () => {
    const rollbackSlug = `${SLUG_PREFIX}-rollback`;
    await assert.rejects(
      () =>
        adminCatalogService.createTemple(
          {
            slug: rollbackSlug,
            name: { en: "Rollback Shrine", te: "రోల్‌బ్యాక్ ఆలయం" },
            districtSlug,
            stateSlug,
            primaryDeity: "Durga",
            architecturalHighlights: ["Should never commit"],
          },
          {
            beforeCommitHook: async () => {
              throw new Error("Simulated child table failure");
            },
          },
        ),
      /Simulated child table failure/,
    );

    const ghost = await adminCatalogService.getTempleBySlug(rollbackSlug);
    assert.equal(
      ghost,
      null,
      "Failed createTemple must not leave a parent row",
    );

    const templeId = createdTempleIds[0];
    const beforeUpdate = await adminCatalogService.getTempleById(templeId);
    assert.ok(beforeUpdate);

    await assert.rejects(
      () =>
        adminCatalogService.updateTemple(
          templeId,
          {
            primaryDeity: "Mutated Before Rollback",
            architecturalHighlights: ["Mutated Highlight"],
          },
          {
            beforeCommitHook: async () => {
              throw new Error("Simulated update child failure");
            },
          },
        ),
      /Simulated update child failure/,
    );

    const afterRollback = await adminCatalogService.getTempleById(templeId);
    assert.ok(afterRollback);
    assert.equal(afterRollback.primaryDeity, beforeUpdate.primaryDeity);
    assert.deepEqual(
      afterRollback.architecturalHighlights,
      beforeUpdate.architecturalHighlights,
    );
  });

  it("keeps non-lore corrections open on approval, routes to matching tab, and closes on editor save", async () => {
    const db: any = getDb();
    const templeId = createdTempleIds[0];
    assert.ok(templeId);

    const cases: Array<{ category: string; expectedTab: string }> = [
      { category: "epigraphy", expectedTab: "epigraphy" },
      { category: "architecture", expectedTab: "architecture" },
      { category: "logistics", expectedTab: "logistics" },
      { category: "coordinates", expectedTab: "media" },
      { category: "other", expectedTab: "general" },
    ];

    for (const c of cases) {
      const submitted = await publicCatalogService.submitCorrection({
        templeId,
        templeName: "Sri Mallikarjuna Test Shrine",
        submittedBy: "Dr. Test Scholar",
        email: "scholar@example.test",
        category: c.category as any,
        proposedChanges: `Proposed update for ${c.category} verified by scholar.`,
        sourceReferences: `Ref for ${c.category}`,
        consentGiven: true,
      });
      const corrId = submitted.id;
      createdCorrectionIds.push(corrId);

      const approved = await adminCatalogService.updateCorrectionStatus(
        corrId,
        "approved",
        `Verified ${c.category}`,
        { role: "admin", reviewedBy: "Integration Reviewer" },
      );

      assert.equal(approved.requiresEditorHandoff, true);
      assert.equal(approved.editorTab, c.expectedTab);
      assert.ok(
        approved.editorHref?.includes(`tab=${c.expectedTab}`) &&
          approved.editorHref?.includes(`correctionId=${corrId}`),
        `Expected editorHref to target tab=${c.expectedTab} and correctionId=${corrId}, got ${approved.editorHref}`,
      );
      // Must remain open (not prematurely closed) until editor saves
      assert.equal(approved.status, "in_review");

      const dbRow: any = await db
        .selectFrom("correction_submissions")
        .select(["status"])
        .where("id", "=", corrId)
        .executeTakeFirst();
      assert.equal(
        dbRow.status,
        "accepted",
        `Non-lore correction '${c.category}' must stay open in 'accepted' until editor saves`,
      );
    }

    // Now save the epigraphy correction via updateTemple with correctionId
    const epigraphyCorrId = createdCorrectionIds[0];
    await adminCatalogService.updateTemple(templeId, {
      correctionId: epigraphyCorrId,
      epigraphicalRecords: [
        {
          inscriptionId: `EP-${RUN}-03`,
          ruler: "Krishnadevaraya",
          year: "1516 CE",
          centuryCe: 1516,
          language: "Telugu",
          summary: "Applied from community epigraphy correction.",
          sourceReference: `SII Vol. XVI [${RUN}]`,
        },
      ],
    });

    const closedRow: any = await db
      .selectFrom("correction_submissions")
      .select(["status"])
      .where("id", "=", epigraphyCorrId)
      .executeTakeFirst();
    assert.equal(
      closedRow.status,
      "closed",
      "Saving temple editor with correctionId must close the correction",
    );

    const closedAdmin =
      await adminCatalogService.getCorrection(epigraphyCorrId);
    assert.equal(closedAdmin?.status, "approved");
  });
});
