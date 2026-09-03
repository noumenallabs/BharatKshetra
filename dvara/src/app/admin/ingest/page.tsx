"use client";
import { useEffect, useState } from "react";

type Connector = { id:string; schedule:{cron:string}; sourceQuality:string; licenseAllowlist:string[]; status:string; lastWatermark:string|null };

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
      <p style={{color:"var(--color-soft-stone)", fontSize:13, marginBottom:18}}>Connectors propose drafts; publishing stays human-gated. All writes are idempotent and watermarked.</p>
      <div style={{display:"grid", gap:12}}>
        {data.map(c=> (
          <div key={c.id} style={{border:"1px solid var(--color-light-sandalwood)", background:"var(--color-jasmine-raised)", borderRadius:8, padding:"14px 16px", display:"flex", justifyContent:"space-between", gap:12}}>
            <div>
              <strong style={{fontSize:14}}>{c.id}</strong> <span style={{fontSize:11, padding:"2px 6px", borderRadius:4, background: c.status==="rejected"? "#fee2e2":"var(--color-pale-sandalwood)", color: c.status==="rejected"? "#b91c1c":"var(--color-black-stone)"}}>{c.status}</span>
              <div style={{fontSize:12, color:"var(--color-soft-stone)", marginTop:4}}>quality {c.sourceQuality} · cron {c.schedule.cron} · licenses {c.licenseAllowlist.join(", ")||"— (rejected)"} · watermark {c.lastWatermark||"none"}</div>
            </div>
            <button onClick={()=>trigger(c.id)} disabled={c.status==="rejected"} style={{padding:"8px 12px", borderRadius:6, border:"1px solid var(--color-light-sandalwood)", background: c.status==="rejected"?"#f5f5f5":"var(--color-kumkum)", color: c.status==="rejected"?"#999":"#fff", fontWeight:600, cursor: c.status==="rejected"?"not-allowed":"pointer"}}>{c.status==="rejected"?"Rejected":"Trigger"}</button>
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
        <a href="/admin" style={{padding:"8px 14px", border:"1px solid transparent", color:"var(--color-kumkum)", fontWeight:600}}>Back to Admin</a>
      </div>
    </div>
  );
}
