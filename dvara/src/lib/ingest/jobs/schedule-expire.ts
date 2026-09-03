import { getDb } from "@/lib/db";

export async function handleScheduleExpire() {
  const db = getDb();
  await db.updateTable("temple_schedules").set({ verification_status: "stale" } as any)
    .where("expires_at","<", new Date().toISOString() as any)
    .where("verification_status","=","verified")
    .execute().catch(()=>{});
}
