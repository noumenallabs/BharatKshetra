import { z } from "zod";
import {
  requireAdminSession,
  requirePermission,
  requireRecentAuth,
} from "@/lib/auth/guards";
import {
  DossierError,
  publishDossier,
  reviewDossier,
  saveDraft,
  unpublishDossier,
} from "@/lib/editorial/dossier";

const permissions = {
  save: "temple:edit_draft",
  review: "temple:editorial_review",
  publish: "temple:publish",
  unpublish: "temple:unpublish",
} as const;

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await requireAdminSession(request);
  if ("response" in auth) return auth.response;
  const requestId = request.headers.get("x-request-id") || crypto.randomUUID();
  const error = (status: number, message: string) =>
    Response.json(
      {
        error: {
          code: status === 412 ? "PRECONDITION_FAILED" : "DOSSIER_ERROR",
          message,
          requestId,
        },
      },
      { status, headers: { "x-request-id": requestId } },
    );
  const id = (await params).id;
  if (!z.uuid().safeParse(id).success) return error(400, "Invalid place ID");
  const revision = request.headers
    .get("if-match")
    ?.match(/^"(0|[1-9]\d{0,9})"$/);
  if (!revision)
    return error(428, "Supply the quoted draft revision in If-Match.");
  if (
    request.headers.get("content-type")?.split(";")[0] !== "application/json"
  ) {
    return error(415, "Expected JSON");
  }
  const parsed = z
    .object({
      action: z.enum(["save", "review", "publish", "unpublish"]),
      draft: z.unknown().optional(),
    })
    .safeParse(await request.json().catch(() => null));
  if (!parsed.success) return error(400, "Invalid action");
  const { action, draft } = parsed.data;
  const denied = requirePermission(auth.session, permissions[action], request);
  if (denied) return denied.response;
  if (action === "publish" || action === "unpublish") {
    const stale = requireRecentAuth(auth.session, request);
    if (stale) return stale.response;
  }
  try {
    const change = {
      save: saveDraft,
      review: reviewDossier,
      publish: publishDossier,
      unpublish: unpublishDossier,
    }[action];
    const next = await change(
      id,
      Number(revision[1]),
      auth.session.user.id,
      draft,
    );
    return Response.json(
      { data: { revision: next } },
      { headers: { ETag: `"${next}"`, "x-request-id": requestId } },
    );
  } catch (cause) {
    if (cause instanceof DossierError)
      return error(cause.status, cause.message);
    return error(500, "Could not save dossier changes.");
  }
}
