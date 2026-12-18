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
    <div style={{maxWidth:960, margin:"0 auto", padding:"24px 20px"}}>
      <h1 style={{fontSize:22, fontWeight:700, marginBottom:6}}>Auto-Maintenance — Ingest</h1>
      <p style={{color:"var(--color-soft-stone)", fontSize:13, marginBottom:18}}>Connectors propose drafts; publishing stays human-gated. All writes are idempotent and watermarked.</p>
      {feedback && (
        <InlineFeedbackBanner
          variant={feedback.variant}
          message={feedback.message}
          onDismiss={() => setFeedback(null)}
          className="mb-4"
        />
      )}
      <div style={{display:"grid", gap:12}}>
        {data.map(c=> (
          <div key={c.id} style={{border:"1px solid var(--color-light-sandalwood)", background:"var(--color-jasmine-raised)", borderRadius:8, padding:"14px 16px", display:"flex", justifyContent:"space-between", alignItems:"flex-start", gap:12}}>
            <div style={{flex:1, minWidth:0}}>
              <strong style={{fontSize:14}}>{c.id}</strong> <span style={{fontSize:11, padding:"2px 6px", borderRadius:4, background: c.status==="rejected"? "#fee2e2":"var(--color-pale-sandalwood)", color: c.status==="rejected"? "#b91c1c":"var(--color-black-stone)"}}>{c.status}</span>
              <div style={{fontSize:12, color:"var(--color-soft-stone)", marginTop:4}}>quality {c.sourceQuality} · cron {c.schedule.cron} · licenses {c.licenseAllowlist.join(", ")||"— (rejected)"} · updated {c.lastWatermark? new Date(c.lastWatermark).toLocaleString():"none"}</div>
              {(c.states||[]).length>0 && (
                <table style={{width:"100%", fontSize:12, borderCollapse:"collapse", marginTop:8}}>
                  <thead><tr style={{textAlign:"left", color:"var(--color-soft-stone)"}}><th style={{padding:"4px 8px 4px 0"}}>state</th><th style={{padding:"4px 8px"}}>last tick</th><th style={{padding:"4px 8px"}}>cursor</th><th style={{padding:"4px 0 4px 8px"}}>updated</th></tr></thead>
                  <tbody>
                    {c.states!.map(s=>(
                      <tr key={s.stateSlug||"global"} style={{borderTop:"1px solid var(--color-light-sandalwood)"}}>
                        <td style={{padding:"4px 8px 4px 0", fontWeight:600}}>{s.stateSlug||"global"}</td>
                        <td style={{padding:"4px 8px"}}>{s.processed==null?"—":`+${s.processed}/+${s.failed??0}`}</td>
                        <td style={{padding:"4px 8px"}}>{s.cursor||"—"}</td>
                        <td style={{padding:"4px 0 4px 8px", color:"var(--color-soft-stone)"}}>{s.updatedAt? new Date(s.updatedAt).toLocaleString():"—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
            <button onClick={()=>trigger(c.id)} disabled={c.status==="rejected"} style={{flex:"0 0 auto", alignSelf:"flex-start", padding:"8px 12px", borderRadius:6, border:"1px solid var(--color-light-sandalwood)", background: c.status==="rejected"?"#f5f5f5":"var(--color-kumkum)", color: c.status==="rejected"?"#999":"#fff", fontWeight:600, cursor: c.status==="rejected"?"not-allowed":"pointer", whiteSpace:"nowrap"}}>{c.status==="rejected"?"Rejected":"Trigger"}</button>
          </div>
        ))}
      </div>
      <h2 style={{marginTop:24, fontSize:16, fontWeight:700}}>Recent import jobs</h2>
      <div style={{border:"1px solid var(--color-light-sandalwood)", borderRadius:8, overflow:"hidden", marginTop:8}}>
        <table style={{width:"100%", fontSize:12, borderCollapse:"collapse"}}>
          <thead><tr style={{background:"var(--color-pale-sandalwood)", textAlign:"left"}}><th style={{padding:"8px 10px"}}>connector</th><th style={{padding:"8px 10px"}}>external</th><th style={{padding:"8px 10px"}}>status</th><th style={{padding:"8px 10px"}}>watermark</th></tr></thead>
          <tbody>
            {jobs.slice(0,20).map((j:any)=>(<tr key={j.id} style={{borderTop:"1px solid var(--color-light-sandalwood)"}}><td style={{padding:"8px 10px"}}>{j.connector}</td><td style={{padding:"8px 10px", maxWidth:240, overflow:"hidden", textOverflow:"ellipsis"}}>{j.external_id||j.watermark||"—"}</td><td style={{padding:"8px 10px"}}>{j.status}</td><td style={{padding:"8px 10px"}}>{j.watermark||""}</td></tr>))}
            {jobs.length===0 && <tr><td colSpan={4} style={{padding:"14px 10px", color:"var(--color-soft-stone)"}}>No jobs yet — trigger a connector or wait for schedule.</td></tr>}
          </tbody>
        </table>
      </div>
      <div style={{marginTop:16, display:"flex", gap:10}}>
        <button onClick={()=>trigger()} style={{padding:"8px 14px", borderRadius:6, border:"1px solid var(--color-light-sandalwood)", background:"var(--color-jasmine-raised)", fontWeight:600}}>Trigger all (weekly sweep)</button>
        <Link href="/admin" style={{padding:"8px 14px", border:"1px solid transparent", color:"var(--color-kumkum)", fontWeight:600}}>Back to Admin</Link>
      </div>
    </div>
  );
}
