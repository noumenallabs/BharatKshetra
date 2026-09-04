import { getDb } from "@/lib/db";
import { isHttpsPublicUrl } from "@/lib/security/url";

export async function handleLinkCheck() {
  const db = getDb();
  const sources = await db.selectFrom("sources").select(["id","url"]).where("url","is not", null).limit(20).execute().catch(()=>[]);
  for (const s of (sources as any[])) {
    const url: string = s.url;
    if (!isHttpsPublicUrl(url)) continue;
    try {
      const controller = new AbortController();
      const t = setTimeout(()=>controller.abort(), 10000);
      const res = await fetch(url, { method: "HEAD", signal: controller.signal });
      clearTimeout(t);
      if (res.status >=400) {
        await db.updateTable("sources").set({ note: `link-check:${res.status}` } as any).where("id","=",s.id).execute().catch(()=>{});
        // mark schedules stale if they reference this source
        await db.updateTable("temple_schedules").set({ verification_status: "stale" } as any).where("source_id","=",s.id).execute().catch(()=>{});
      }
    } catch {}
  }
}
