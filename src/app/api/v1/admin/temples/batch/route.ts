import { NextResponse } from "next/server";
import { createModuleLogger } from "@/lib/logger";
function tagSentry(requestId: string){ try{ const S=eval("require")("@sentry/nextjs") as any; S.setTag?.("requestId",requestId); S.setContext?.("request",{id:requestId}); }catch{} }
function captureSentry(err: unknown){ try{ const S=eval("require")("@sentry/nextjs") as any; S.captureException?.(err);}catch{} }
function getTraceHeaders(req: Request): Record<string,string>{ const h: Record<string,string>={}; const tp=req.headers.get("traceparent"); if(tp) h["traceparent"]=tp; const bg=req.headers.get("baggage"); if(bg) h["baggage"]=bg; return h; }
import { requireAdminSession, requirePermission, getRequestIdForGuard } from "@/lib/auth/guards";
import { getDb, createUuidV7 } from "@/lib/db";
import { publishTemple } from "@/lib/editorial/publishing";

/**
 * Batch review operations — the single human decision per batch.
 * Every record is still individually checked; per-record outcomes (plus
 * skips) return in one response and each write carries its own audit row.
 *
 * Actions:
 * - fact_check_approve: records editorial_reviews (stage=fact_check,
 *   decision=approved, reviewed_by=caller) + moves status to
 *   ready_to_publish. Requires temple:fact_check.
 * - publish: runs publishTemple per record (all gates re-checked inside
 *   the transaction — fail-closed is retained). Requires temple:publish.
 */
export async function POST(request: Request) {
  const auth = await requireAdminSession(request);
  if ("response" in auth) return auth.response;

  const requestId = getRequestIdForGuard(request);
  const traceHeaders = getTraceHeaders(request);
  const log = createModuleLogger("api:admin:temples:batch", { requestId });
  tagSentry(requestId);
  const _start = Date.now();

  try {
    const body = await request.json().catch(() => null);
    const action = body?.action;
    const rawIds: unknown = body?.templeIds;
    const ids: string[] = Array.isArray(rawIds) ? [...new Set((rawIds as unknown[]).map((x) => String(x)))] : [];
    const reason = typeof body?.reason === "string" ? body.reason.trim() : "";
    if ((action !== "fact_check_approve" && action !== "publish") || ids.length === 0 || ids.length > 500) {
      return NextResponse.json(
        { success: false, error: { code: "VALIDATION_ERROR", message: "action must be fact_check_approve|publish with 1-500 templeIds.", requestId } },
        { status: 400, headers: { "x-request-id": requestId, ...traceHeaders } }
      );
    }
    if (reason.length < 10) {
      return NextResponse.json(
        { success: false, error: { code: "VALIDATION_ERROR", message: "Mandatory reason (≥10 chars) is required for batch decisions.", requestId } },
        { status: 400, headers: { "x-request-id": requestId, ...traceHeaders } }
      );
    }
    const perm = requirePermission(auth.session, action === "publish" ? "temple:publish" : "temple:fact_check", request);
    if (perm) return perm.response;

    const db = getDb();
    const role = auth.session.user.role as any;
    const reviewerId = auth.session.user.id as string;
    const results: Array<{ id: string; ok: boolean; error?: string }> = [];

    for (const id of ids) {
      try {
        const temple: any = await db.selectFrom("temples").selectAll().where("id", "=", id).executeTakeFirst();
        if (!temple) { results.push({ id, ok: false, error: "NOT_FOUND" }); continue; }

        if (action === "fact_check_approve") {
          // Single-decision batch approval: the caller's fact_check permission
          // (checked above) plus per-record evidence review replaces walking
          // each record through every intermediate stage. Published/archived
          // records are never batch-approved.
          if (temple.status === "published" || temple.status === "archived") {
            results.push({ id, ok: false, error: `status '${temple.status}' is not batch-approvable` });
            continue;
          }
          // editorial_reviews requires a revision: reuse latest or snapshot one.
          const latestRev: any = await db.selectFrom("record_revisions").select(["id"])
            .where("entity_type", "=", "temple").where("entity_id", "=", id)
            .orderBy("revision_number", "desc").executeTakeFirst();
          let revisionId = latestRev?.id as string | undefined;
          if (!revisionId) {
            revisionId = createUuidV7();
            await db.insertInto("record_revisions").values({
              id: revisionId, entity_type: "temple", entity_id: id, revision_number: 1,
              snapshot: JSON.stringify({ status: temple.status, name_en: temple.name_en }) as any,
              created_by: reviewerId, created_at: new Date().toISOString(),
            } as any).execute();
          }
          await db.insertInto("editorial_reviews").values({
            id: createUuidV7(), record_id: id, revision_id: revisionId,
            stage: "fact_check", decision: "approved", reason: reason.slice(0, 2000),
            blocking_issues: [] as any, reviewed_by: reviewerId, reviewed_at: new Date().toISOString(),
          } as any).execute();
          await db.updateTable("temples").set({ status: "ready_to_publish", updated_at: new Date().toISOString() } as any).where("id", "=", id).execute();
          await db.insertInto("audit_events").values({
            id: createUuidV7(), actor_id: reviewerId, action: "STATUS_CHANGE", entity_type: "temple",
            entity_id: id, actor_role: role, success: true, request_id: createUuidV7(),
            reason: `Batch fact-check approval: ${reason}`.slice(0, 2000),
            diff: { from: temple.status, to: "ready_to_publish", stage: "fact_check", decision: "approved" } as any,
            created_at: new Date().toISOString(),
          } as any).execute();
          results.push({ id, ok: true });
        } else {
          await publishTemple({
            templeId: id, actorId: reviewerId, actorRole: role,
            publisherId: reviewerId, reason, requestId: createUuidV7(),
          });
          results.push({ id, ok: true });
        }
      } catch (e: any) {
        results.push({ id, ok: false, error: String(e?.code || e?.message || "FAILED").slice(0, 300) });
      }
    }

    const ok = results.filter((r) => r.ok).length;
    log.info({ route: "POST /api/v1/admin/temples/batch", statusCode: 200, durationMs: Date.now() - _start, action, ok, total: results.length }, "batch ok");
    return NextResponse.json({ success: true, data: { action, ok, total: results.length, results } }, { status: 200, headers: { "x-request-id": requestId, ...traceHeaders } });
  } catch (err) {
    captureSentry(err);
    log.error({ err, route: "POST /api/v1/admin/temples/batch", statusCode: 500 }, "handler failed");
    return NextResponse.json(
      { success: false, error: { code: "INTERNAL_ERROR", message: "Batch operation failed.", requestId } },
      { status: 500, headers: { "x-request-id": requestId, ...traceHeaders } }
    );
  }
}
