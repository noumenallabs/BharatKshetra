"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { InlineFeedbackBanner } from "@/components/feedback/InlineFeedbackBanner";
import {
  formatIngestFeedback,
  type IngestFeedbackMessage,
} from "@/lib/feedback/ingest-messages";

type ConnectorState = { stateSlug:string|null; updatedAt:string|null; processed:number|null; failed:number|null; cursor:string|null };
type Connector = { id:string; schedule:{cron:string}; sourceQuality:string; licenseAllowlist:string[]; status:string; lastWatermark:string|null; states?:ConnectorState[] };

export default function IngestPage(){
  const [data,setData]=useState<Connector[]>([]);
  const [jobs,setJobs]=useState<any[]>([]);
  const [feedback,setFeedback]=useState<IngestFeedbackMessage | null>(null);
  useEffect(()=>{
    fetch("/api/v1/admin/ingest").then(r=>r.json()).then(j=> setData(j.data||[])).catch(()=>{});
    fetch("/api/v1/admin/imports").then(r=>r.json()).then(j=> setJobs(j.data||[])).catch(()=>{});
  },[]);
  const trigger= async (id?:string)=>{
    setFeedback(null);
    try {
      const res = await fetch("/api/v1/admin/ingest",{method:"POST", headers:{"Content-Type":"application/json"}, body: JSON.stringify({connector:id})});
      const j = await res.json().catch(()=>({}));
      const count = typeof j?.data?.count === "number" ? j.data.count : undefined;
      setFeedback(formatIngestFeedback({ ok: res.ok, status: res.status, connector: id, count }));
    } catch {
      setFeedback(formatIngestFeedback({ ok: false, connector: id, networkError: true }));
    }
  };
  return (
    <div className="max-w-[960px] mx-auto px-5 py-6">
      <h1 className="text-[22px] font-bold mb-1.5 text-text-primary">Auto-Maintenance — Ingest</h1>
      <p className="text-text-muted text-[13px] mb-4.5">Connectors propose drafts; publishing stays human-gated. All writes are idempotent and watermarked.</p>
      {feedback && (
        <InlineFeedbackBanner
          variant={feedback.variant}
          message={feedback.message}
          onDismiss={() => setFeedback(null)}
          className="mb-4"
        />
      )}
      <div className="grid gap-3">
        {data.map(c=> (
          <div key={c.id} className="border border-border bg-surface rounded-md px-4 py-3.5 flex justify-between items-start gap-3">
            <div className="flex-1 min-w-0">
              <strong className="text-sm text-text-primary">{c.id}</strong>{" "}
              <span className={`text-[11px] px-1.5 py-0.5 rounded-sm ${c.status==="rejected" ? "bg-accent-soft text-accent" : "bg-surface-alt text-text-primary"}`}>{c.status}</span>
              <div className="text-xs text-text-muted mt-1">quality {c.sourceQuality} · cron {c.schedule.cron} · licenses {c.licenseAllowlist.join(", ")||"— (rejected)"} · updated {c.lastWatermark? new Date(c.lastWatermark).toLocaleString():"none"}</div>
              {(c.states||[]).length>0 && (
                <table className="w-full text-xs border-collapse mt-2">
                  <thead><tr className="text-left text-text-muted"><th className="py-1 pr-2">state</th><th className="py-1 px-2">last tick</th><th className="py-1 px-2">cursor</th><th className="py-1 pl-2">updated</th></tr></thead>
                  <tbody>
                    {c.states!.map(s=>(
                      <tr key={s.stateSlug||"global"} className="border-t border-border">
                        <td className="py-1 pr-2 font-semibold text-text-primary">{s.stateSlug||"global"}</td>
                        <td className="py-1 px-2 text-text-primary">{s.processed==null?"—":`+${s.processed}/+${s.failed??0}`}</td>
                        <td className="py-1 px-2 text-text-primary">{s.cursor||"—"}</td>
                        <td className="py-1 pl-2 text-text-muted">{s.updatedAt? new Date(s.updatedAt).toLocaleString():"—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
            <button onClick={()=>trigger(c.id)} disabled={c.status==="rejected"} className={`shrink-0 self-start px-3 py-2 rounded-sm border border-border font-semibold whitespace-nowrap ${c.status==="rejected" ? "bg-surface-alt text-text-muted cursor-not-allowed" : "bg-accent hover:bg-accent-strong text-surface cursor-pointer"}`}>{c.status==="rejected"?"Rejected":"Trigger"}</button>
          </div>
        ))}
      </div>
      <h2 className="mt-6 text-base font-bold text-text-primary">Recent import jobs</h2>
      <div className="border border-border rounded-md overflow-hidden mt-2 bg-surface">
        <table className="w-full text-xs border-collapse">
          <thead><tr className="bg-surface-alt text-left text-text-primary"><th className="py-2 px-2.5">connector</th><th className="py-2 px-2.5">external</th><th className="py-2 px-2.5">status</th><th className="py-2 px-2.5">watermark</th></tr></thead>
          <tbody>
            {jobs.slice(0,20).map((j:any)=>(<tr key={j.id} className="border-t border-border text-text-primary"><td className="py-2 px-2.5">{j.connector}</td><td className="py-2 px-2.5 max-w-[240px] truncate">{j.external_id||j.watermark||"—"}</td><td className="py-2 px-2.5">{j.status}</td><td className="py-2 px-2.5">{j.watermark||""}</td></tr>))}
            {jobs.length===0 && <tr><td colSpan={4} className="py-3.5 px-2.5 text-text-muted">No jobs yet — trigger a connector or wait for schedule.</td></tr>}
          </tbody>
        </table>
      </div>
      <div className="mt-4 flex gap-2.5">
        <button onClick={()=>trigger()} className="px-3.5 py-2 rounded-sm border border-border bg-surface text-text-primary font-semibold hover:bg-surface-alt cursor-pointer">Trigger all (weekly sweep)</button>
        <Link href="/admin" className="px-3.5 py-2 border border-transparent text-accent font-semibold no-underline hover:underline">Back to Admin</Link>
      </div>
    </div>
  );
}
