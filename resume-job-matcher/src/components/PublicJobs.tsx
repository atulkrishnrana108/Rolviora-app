"use client";
import { useEffect, useState } from "react";
import { Briefcase, MapPin, Search } from "lucide-react";
import LoginAction from "@/components/LoginAction";
type Listing={id:string;title:string;company:string;country:string;city:string;type:string;workplace:string;skills:string[];description:string;source:string;url:string};
export default function PublicJobs() {
  const [input,setInput]=useState(""), [query,setQuery]=useState(""), [workplace,setWorkplace]=useState("All");
  const [ready,setReady]=useState(false), [loading,setLoading]=useState(true), [jobs,setJobs]=useState<Listing[]>([]);
  const [notice,setNotice]=useState("");
  useEffect(()=>{
    const p=new URLSearchParams(window.location.search), q=p.get("q") || "";
    setInput(q);setQuery(q);if(p.get("workplace")==="Remote") setWorkplace("Remote");setReady(true);
  },[]);
  useEffect(()=>{
    if(!ready) return;
    const controller=new AbortController();
    setLoading(true);setNotice("");
    const p=new URLSearchParams({q:query,workplace});
    fetch("/api/public/jobs?"+p,{signal:controller.signal}).then(async r=>{
      if(!r.ok) throw Error(); return r.json();
    }).then(d=>{
      if(!controller.signal.aborted) {setJobs(d.jobs || []);setNotice(d.partial?"Some sources are currently unavailable. Results may be incomplete.":"");}
    }).catch(()=>{if(!controller.signal.aborted) {setJobs([]);setNotice("Job listings could not be loaded. Please try again.");}})
      .finally(()=>{if(!controller.signal.aborted) setLoading(false);});
    return ()=>controller.abort();
  },[ready,query,workplace]);
  return <main className="page-shell space-y-6">
    <div>
      <p className="section-kicker">Career workspace</p>
      <h1 className="mt-1 text-3xl font-extrabold sm:text-4xl">Explore opportunities</h1>
      <p className="mt-2 text-slate-600">Browse job listings and requirements. Sign in to save roles or track applications.</p>
    </div>
    <form onSubmit={e=>{e.preventDefault();setQuery(input.trim());}} className="flex flex-wrap gap-3 rounded-2xl border border-slate-200 bg-white p-4">
      <label className="flex min-w-48 flex-1 items-center gap-2 rounded-xl border px-3"><Search size={18}/><input value={input} onChange={e=>setInput(e.target.value)} maxLength={80} placeholder="Job title or skill" className="w-full py-2 outline-none"/></label>
      <select aria-label="Work arrangement" value={workplace} onChange={e=>setWorkplace(e.target.value)} className="rounded-xl border px-3">
        {["All","Remote","Hybrid","On-site"].map(x=><option key={x} value={x}>{x==="All"?"Any arrangement":x}</option>)}
      </select>
      <button className="rounded-full bg-indigo-700 px-5 py-2 font-bold text-white">Search</button>
    </form>
    {notice && <p role="status" className="rounded-xl bg-amber-50 p-3 text-amber-900">{notice}</p>}
    {loading ? <p role="status">Loading listings…</p> : !jobs.length ? <p>No listings found. Try another keyword or arrangement.</p> :
      <div className="grid gap-4 md:grid-cols-2">{jobs.map(j=><article key={j.id} className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="text-xl font-extrabold">{j.title}</h2>
        <p className="font-semibold">{j.company}</p>
        <p className="flex items-center gap-2 text-sm text-slate-600"><MapPin size={15}/>{j.city}, {j.country}</p>
        <p className="flex items-center gap-2 text-sm text-slate-600"><Briefcase size={15}/>{j.type} · {j.workplace}</p>
        <p className="line-clamp-3 text-sm text-slate-600">{j.description}</p>
        <div className="flex flex-wrap gap-1">{j.skills.map(s=><span key={s} className="rounded-full bg-slate-100 px-2 py-1 text-xs">{s}</span>)}</div>
        <p className="text-xs text-slate-500">Source · {j.source}</p>
        <div className="flex flex-wrap gap-3 text-sm font-bold">
          <LoginAction label="Sign in to save or track" next={"/jobs?q="+encodeURIComponent(j.title)} className="text-indigo-700 underline"/>
          {/^https?:\/\//i.test(j.url) && <a href={j.url} target="_blank" rel="noopener noreferrer" className="text-indigo-700 underline">Original listing ↗</a>}
        </div>
      </article>)}</div>}
  </main>;
}
