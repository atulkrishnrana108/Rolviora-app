"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
type Highlight={id:string;title:string;company:string;country:string;type:string;workplace:string};
export default function PublicJobHighlights() {
  const [jobs,setJobs]=useState<Highlight[]>([]);
  useEffect(()=>{
    const controller=new AbortController();
    fetch("/api/public/jobs",{signal:controller.signal}).then(r=>r.ok?r.json():null)
      .then(d=>{if(d && !controller.signal.aborted) setJobs((d.jobs || []).slice(0,3));}).catch(()=>{});
    return ()=>controller.abort();
  },[]);
  return <section className="mt-9" aria-labelledby="public-jobs-heading">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h2 id="public-jobs-heading" className="text-2xl font-extrabold">Explore job listings</h2>
      <Link href="/jobs" className="font-bold text-indigo-700">Browse all jobs →</Link>
    </div>
    {jobs.length>0 && <div className="mt-4 grid gap-4 md:grid-cols-3">
      {jobs.map(j=><Link key={j.id} href={"/jobs?q="+encodeURIComponent(j.title)} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <h3 className="font-extrabold text-indigo-700">{j.title}</h3>
        <p className="mt-1 text-sm font-semibold">{j.company}</p>
        <p className="mt-2 text-sm text-slate-600">{j.country} · {j.type} · {j.workplace}</p>
      </Link>)}
    </div>}
    {!jobs.length && <p className="mt-2 text-sm text-slate-600">Open job search to explore available listings and requirements.</p>}
  </section>;
}
