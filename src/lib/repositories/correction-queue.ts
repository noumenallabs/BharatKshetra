import { getDb, createUuidV7, sql } from "@/lib/db";
import type { PublicCorrectionInput } from "@/lib/services/public-catalog-service";

export async function queueCorrection(input: PublicCorrectionInput) {
  const id = createUuidV7();
  const slug = input.templeSlug || input.templeId || null;
  // A report may describe a place missing from the registry. Retain the supplied
  // name for triage even if no active place matches.
  await sql`
    INSERT INTO correction_submissions
      (id, place_id, reported_name, field, suggested_correction, source_url, contact_email, consent_given, status)
    VALUES (
      ${id},
      COALESCE((SELECT id FROM public_places WHERE id::text = ${input.templeId ?? null}),
               (SELECT id FROM public_places WHERE slug = ${slug})),
      ${input.templeName}, ${input.category}, ${input.proposedChanges},
      ${input.sourceReferences || null}, ${input.email}, ${input.consentGiven ?? false}, 'new'
    )
  `.execute(getDb());
  return { id, status: "accepted" };
}
