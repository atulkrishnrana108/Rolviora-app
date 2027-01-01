"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, BriefcaseBusiness, MapPin } from "lucide-react";
type Highlight={id:string;title:string;company:string;country:string;type:string;workplace:string;url:string;source:string};
export default function PublicJobHighlights() {
  const [jobs,setJobs]=useState<Highlight[]>([]), [loading,setLoading]=useState(true), [failed,setFailed]=useState(false);
  useEffect(()=>{
    const controller=new AbortController();
    fetch("/api/public/jobs",{signal:controller.signal}).then(r=>{if(!r.ok) throw Error(); return r.json();})
      .then(d=>{if(!controller.signal.aborted) {setJobs((d.jobs || []).slice(0,6)); setFailed(!!d.partial && !d.jobs?.length);}})
      .catch(()=>{if(!controller.signal.aborted) setFailed(true);})
      .finally(()=>{if(!controller.signal.aborted) setLoading(false);});
    return ()=>controller.abort();
  },[]);
  return <section className="mt-10" aria-labelledby="public-jobs-heading">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div><p className="section-kicker">Public job board</p><h2 id="public-jobs-heading" className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">Explore job listings</h2></div>
      <Link href="/jobs" className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-indigo-700">Browse all jobs →</Link>
    </div>
    {jobs.length>0 && <div className="mt-5 grid gap-3 md:grid-cols-2">
      {jobs.map(j=><article key={j.id} className="listing-card">
        <span className="listing-icon"><BriefcaseBusiness size={20}/></span>
        <div className="min-w-0 flex-1"><h3 className="font-extrabold text-slate-900">{j.title}</h3>
        <p className="mt-1 text-sm font-semibold text-slate-600">{j.company}</p>
        <p className="mt-2 flex items-start gap-1.5 text-xs text-slate-600"><MapPin size={14} className="shrink-0"/>{j.country} · {j.type} · {j.workplace}</p>
        <div className="mt-3 flex flex-wrap gap-4 text-sm font-bold text-indigo-700">
          {/^https?:\/\//i.test(j.url) && <a href={j.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1">View source <ArrowUpRight size={14}/></a>}
          <Link href={"/jobs?q="+encodeURIComponent(j.title)}>Find in jobs →</Link>
        </div></div>
      </article>)}
    </div>}
    {!jobs.length && <p role="status" className="mt-3 text-sm text-slate-600">{loading ? "Loading listings…" : failed ? "Some job sources are unavailable. Try the job board again later." : "No listings available right now. Browse the job board for updates."}</p>}
    <p className="mt-3 text-xs text-slate-500">Browse without signing in. Sign in to save roles and use your private workspace.</p>
  </section>;
}
