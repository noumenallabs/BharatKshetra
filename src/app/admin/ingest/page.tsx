"use client";
import Link from "next/link";
import { useEffect, useState } from "react";

type ConnectorState = { stateSlug:string|null; updatedAt:string|null; processed:number|null; failed:number|null; cursor:string|null };
type Connector = { id:string; schedule:{cron:string}; sourceQuality:string; licenseAllowlist:string[]; status:string; lastWatermark:string|null; states?:ConnectorState[] };

export default function IngestPage(){
  const [data,setData]=useState<Connector[]>([]);
  const [jobs,setJobs]=useState<any[]>([]);
  useEffect(()=>{
    fetch("/api/v1/admin/ingest").then(r=>r.json()).then(j=> setData(j.data||[])).catch(()=>{});
    fetch("/api/v1/admin/imports").then(r=>r.json()).then(j=> setJobs(j.data||[])).catch(()=>{});
  },[]);
  const trigger= async (id?:string)=>{
    const res = await fetch("/api/v1/admin/ingest",{method:"POST", headers:{"Content-Type":"application/json"}, body: JSON.stringify({connector:id})});
    const j= await res.json().catch(()=>({}));
    alert(res.ok? `Enqueued ${j.data?.jobId||''}` : `Failed ${res.status} ${j.error?.message||''}`);
  };
  return (
    <div style={{maxWidth:960, margin:"0 auto", padding:"24px 20px"}}>
      <h1 style={{fontSize:22, fontWeight:700, marginBottom:6}}>Auto-Maintenance — Ingest</h1>
      <p style={{color:"var(--color-text-muted)", fontSize:13, marginBottom:18}}>Connectors propose drafts; publishing stays human-gated. All writes are idempotent and watermarked.</p>
      <div style={{display:"grid", gap:12}}>
        {data.map(c=> (
          <div key={c.id} style={{border:"1px solid var(--color-border)", background:"var(--color-surface)", borderRadius:8, padding:"14px 16px", display:"flex", justifyContent:"space-between", alignItems:"flex-start", gap:12}}>
            <div style={{flex:1, minWidth:0}}>
              <strong style={{fontSize:14}}>{c.id}</strong> <span style={{fontSize:11, padding:"2px 6px", borderRadius:4, background: c.status==="rejected"? "var(--color-accent-soft)":"var(--color-surface-alt)", color: c.status==="rejected"? "var(--color-accent)":"var(--color-text-primary)"}}>{c.status}</span>
              <div style={{fontSize:12, color:"var(--color-text-muted)", marginTop:4}}>quality {c.sourceQuality} · cron {c.schedule.cron} · licenses {c.licenseAllowlist.join(", ")||"— (rejected)"} · updated {c.lastWatermark? new Date(c.lastWatermark).toLocaleString():"none"}</div>
              {(c.states||[]).length>0 && (
                <table style={{width:"100%", fontSize:12, borderCollapse:"collapse", marginTop:8}}>
                  <thead><tr style={{textAlign:"left", color:"var(--color-text-muted)"}}><th style={{padding:"4px 8px 4px 0"}}>state</th><th style={{padding:"4px 8px"}}>last tick</th><th style={{padding:"4px 8px"}}>cursor</th><th style={{padding:"4px 0 4px 8px"}}>updated</th></tr></thead>
                  <tbody>
                    {c.states!.map(s=>(
                      <tr key={s.stateSlug||"global"} style={{borderTop:"1px solid var(--color-border)"}}>
                        <td style={{padding:"4px 8px 4px 0", fontWeight:600}}>{s.stateSlug||"global"}</td>
                        <td style={{padding:"4px 8px"}}>{s.processed==null?"—":`+${s.processed}/+${s.failed??0}`}</td>
                        <td style={{padding:"4px 8px"}}>{s.cursor||"—"}</td>
                        <td style={{padding:"4px 0 4px 8px", color:"var(--color-text-muted)"}}>{s.updatedAt? new Date(s.updatedAt).toLocaleString():"—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
            <button onClick={()=>trigger(c.id)} disabled={c.status==="rejected"} style={{flex:"0 0 auto", alignSelf:"flex-start", padding:"8px 12px", borderRadius:6, border:"1px solid var(--color-border)", background: c.status==="rejected"?"var(--color-surface-alt)":"var(--color-accent)", color: c.status==="rejected"?"var(--color-text-muted)":"var(--color-text-inverse)", fontWeight:600, cursor: c.status==="rejected"?"not-allowed":"pointer", whiteSpace:"nowrap"}}>{c.status==="rejected"?"Rejected":"Trigger"}</button>
          </div>
        ))}
      </div>
      <h2 style={{marginTop:24, fontSize:16, fontWeight:700}}>Recent import jobs</h2>
      <div style={{border:"1px solid var(--color-border)", borderRadius:8, overflow:"hidden", marginTop:8}}>
        <table style={{width:"100%", fontSize:12, borderCollapse:"collapse"}}>
          <thead><tr style={{background:"var(--color-surface-alt)", textAlign:"left"}}><th style={{padding:"8px 10px"}}>connector</th><th style={{padding:"8px 10px"}}>external</th><th style={{padding:"8px 10px"}}>status</th><th style={{padding:"8px 10px"}}>watermark</th></tr></thead>
          <tbody>
            {jobs.slice(0,20).map((j:any)=>(<tr key={j.id} style={{borderTop:"1px solid var(--color-border)"}}><td style={{padding:"8px 10px"}}>{j.connector}</td><td style={{padding:"8px 10px", maxWidth:240, overflow:"hidden", textOverflow:"ellipsis"}}>{j.external_id||j.watermark||"—"}</td><td style={{padding:"8px 10px"}}>{j.status}</td><td style={{padding:"8px 10px"}}>{j.watermark||""}</td></tr>))}
            {jobs.length===0 && <tr><td colSpan={4} style={{padding:"14px 10px", color:"var(--color-text-muted)"}}>No jobs yet — trigger a connector or wait for schedule.</td></tr>}
          </tbody>
        </table>
      </div>
      <div style={{marginTop:16, display:"flex", gap:10}}>
        <button onClick={()=>trigger()} style={{padding:"8px 14px", borderRadius:6, border:"1px solid var(--color-border)", background:"var(--color-surface)", fontWeight:600}}>Trigger all (weekly sweep)</button>
        <Link href="/admin" style={{padding:"8px 14px", border:"1px solid transparent", color:"var(--color-accent)", fontWeight:600}}>Back to Admin</Link>
      </div>
    </div>
  );
}
