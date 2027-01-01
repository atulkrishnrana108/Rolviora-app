"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Activity, ArrowRight, BarChart3, BriefcaseBusiness, GraduationCap, HeartPulse, Palette, RefreshCw, TrendingUp, Wallet, Megaphone, Code2, Database, Settings, Users } from "lucide-react";
import { MARKET_FIELDS, MARKET_COUNTRIES, type MarketField, type MarketResponse, type MarketJob } from "@/lib/market-fields";
import { useAccountAccess } from "@/lib/account-access";
import LoginAction from "@/components/LoginAction";

const icons={ai:Activity,software:Code2,data:Database,design:Palette,finance:Wallet,marketing:Megaphone,health:HeartPulse,education:GraduationCap,operations:Settings,sales:Users};
function JobRow({job}:{job:MarketJob}) {
  const [broken,setBroken]=useState(false);
  return <article className="flex min-w-0 flex-col gap-3 border-b border-slate-200 p-4 last:border-b-0 sm:flex-row sm:items-center">
    <div className="flex min-w-0 flex-1 items-center gap-3">
      <span className="grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-xl border border-slate-200 bg-indigo-50 font-extrabold text-indigo-800">
        {job.logo && !broken ? <img src={job.logo} alt="" referrerPolicy="no-referrer" onError={()=>setBroken(true)} className="h-full w-full object-contain"/> : job.company.slice(0,2).toUpperCase()}
      </span>
      <div className="min-w-0">
        <details>
          <summary className="cursor-pointer font-extrabold text-slate-900 hover:text-indigo-700">{job.title}</summary>
          <p className="mt-2 text-sm text-slate-600">{job.description}</p>
          <div className="mt-2 flex flex-wrap gap-2 text-xs">{job.skills.map(s=><span key={s} className="rounded-full bg-indigo-50 px-2 py-1 text-indigo-800">{s}</span>)}</div>
          <a href={job.url} target="_blank" rel="noopener noreferrer" className="mt-2 inline-block text-sm font-bold text-indigo-700 underline">Original listing ↗</a>
        </details>
        <p className="text-sm text-slate-600">{job.company} · {job.location}</p>
      </div>
    </div>
    <div className="shrink-0 text-sm sm:text-right">
      <p className="font-bold text-indigo-800">{job.salary || "Salary not listed"}</p>
      <p className="text-xs text-slate-500">{job.type} · {new Date(job.publishedAt).toLocaleDateString("en-GB",{timeZone:"UTC"})}</p>
    </div>
  </article>;
}
export type MarketView = "all" | "fields" | "demand" | "recent" | "readiness";
type MarketProps = {
  view?: MarketView; field?: MarketField; country?: string;
  onFieldChange?: (field: MarketField) => void; onCountryChange?: (country: string) => void;
};
export default function MarketExplorer({view="all",field:chosenField,country:chosenCountry,onFieldChange,onCountryChange}:MarketProps) {
  const [localField,setLocalField]=useState<MarketField>("all"), [localCountry,setLocalCountry]=useState("All locations");
  const field=chosenField ?? localField, country=chosenCountry ?? localCountry;
  const setField=onFieldChange ?? setLocalField, setCountry=onCountryChange ?? setLocalCountry;
  const [data,setData]=useState<MarketResponse|null>(null), [error,setError]=useState(""), [retry,setRetry]=useState(0);
  const [loading,setLoading]=useState(true);
  useEffect(()=>{
    const controller=new AbortController();
    setLoading(true);setError("");setData(null);
    const p=new URLSearchParams({field,country});
    fetch("/api/public/market?"+p,{signal:controller.signal}).then(async r=>{
      if(!r.ok) throw Error();return r.json();
    }).then(d=>{if(!controller.signal.aborted) setData(d);})
      .catch(()=>{if(!controller.signal.aborted) setError("Market data is temporarily unavailable.");})
      .finally(()=>{if(!controller.signal.aborted) setLoading(false);});
    return ()=>controller.abort();
  },[field,country,retry]);
  const selected=MARKET_FIELDS.find(f=>f.id===field)?.label || "All fields";
  return <section className={view==="all"?"mt-10 space-y-6":"space-y-5"} aria-label="Market explorer">
    {(view==="all" || view==="fields") && <>
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div><p className="section-kicker">Explore by field</p><h2 className="mt-1 text-2xl font-extrabold sm:text-3xl">Explore career fields</h2>
        <p className="mt-2 text-sm text-slate-600">Choose a field to see recent listings and requested skills.</p></div>
      <label className="text-sm font-bold text-slate-700">Location
        <select value={country} onChange={e=>setCountry(e.target.value)} className="mt-1 block rounded-xl border border-slate-300 bg-white px-3 py-2">
          {MARKET_COUNTRIES.map(c=><option key={c}>{c}</option>)}
        </select>
      </label>
    </div>
    <div className="market-field-grid grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
      {MARKET_FIELDS.map(f=>{
        const Icon=icons[f.id], count=data?.fields.find(x=>x.id===f.id)?.count;
        return <button key={f.id} type="button" aria-pressed={field===f.id} onClick={()=>setField(field===f.id?"all":f.id)}
          className={"rounded-2xl border p-4 text-left transition hover:border-indigo-400 "+(field===f.id?"border-indigo-600 bg-indigo-50 ring-1 ring-indigo-600":"border-slate-200 bg-white shadow-sm")}>
          <Icon size={22} className="mb-3 text-indigo-700"/>
          <span className="block font-extrabold text-slate-900">{f.label}</span>
          <span className="mt-1 block text-xs font-semibold text-slate-600">{count===undefined?"View field":count+" recent listings"}</span>
        </button>;
      })}
    </div>
    </>}
    {view!=="all" && view!=="fields" && <div className="grid gap-3 sm:grid-cols-2">
      <label className="text-sm font-bold text-slate-700">Career field
        <select value={field} onChange={e=>setField(e.target.value as MarketField)} className="mt-1 block w-full rounded-xl border border-slate-300 bg-white px-3 py-2">
          <option value="all">All fields</option>{MARKET_FIELDS.map(f=><option key={f.id} value={f.id}>{f.label}</option>)}
        </select>
      </label>
      <label className="text-sm font-bold text-slate-700">Location
        <select value={country} onChange={e=>setCountry(e.target.value)} className="mt-1 block w-full rounded-xl border border-slate-300 bg-white px-3 py-2">
          {MARKET_COUNTRIES.map(c=><option key={c}>{c}</option>)}
        </select>
      </label>
    </div>}
    {(view==="all" || view==="demand") && <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><p className="section-kicker">Market demand</p><h3 className="mt-1 text-2xl font-extrabold">{selected}</h3></div>
        {field!=="all" && <button onClick={()=>setField("all")} className="rounded-full border px-4 py-2 text-sm font-bold text-indigo-700">All fields</button>}
      </div>
      {loading ? <p role="status" className="mt-4">Loading market data…</p> : error ?
        <p role="alert" className="mt-4 text-red-700">{error} <button onClick={()=>setRetry(n=>n+1)} className="inline-flex items-center gap-1 font-bold underline"><RefreshCw size={14}/> Retry</button></p> : data && <>
        <p className="mt-2 text-sm text-slate-600">{data.currentCount} distinct listings in the last 30 days · {country}. Based on available source postings.</p>
        <div className={view==="all"?"mt-5 grid gap-4 md:grid-cols-2":"mt-5 grid gap-4"}>
          <section className="rounded-2xl bg-slate-50 p-4">
            <h4 className="flex items-center gap-2 font-extrabold"><BarChart3 size={19} className="text-indigo-700"/> Most requested skills</h4>
            {!data.skills.length && <p className="mt-3 text-sm text-slate-600">No recognized skills in this sample.</p>}
            <div className="mt-3 space-y-3">{data.skills.map(s=><div key={s.skill}>
              <div className="flex justify-between gap-2 text-sm"><span className="font-semibold">{s.skill}</span><span>{s.count} · {s.share}%</span></div>
              <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-200"><div className="h-full rounded-full bg-indigo-600" style={{width:s.share+"%"}}/></div>
            </div>)}</div>
          </section>
          <section className="rounded-2xl bg-slate-50 p-4">
            <h4 className="flex items-center gap-2 font-extrabold"><TrendingUp size={19} className="text-emerald-700"/> Rising skill share</h4>
            {data.rising.length ? <ul className="mt-3 space-y-3">{data.rising.map(s=><li key={s.skill} className="flex justify-between gap-2 text-sm">
              <span>{s.skill}</span><strong className="text-emerald-700">+{s.changePoints} pp</strong>
            </li>)}</ul> : <p className="mt-3 text-sm text-slate-600">No reliable increase to show yet. Both 30-day periods need at least 10 listings.</p>}
            <p className="mt-4 text-xs text-slate-500">Share change against the previous 30 days ({data.previousCount} listings). pp means percentage points.</p>
          </section>
        </div>
        <div className="mt-4 text-xs text-slate-500">
          {data.sources.map(s=><span key={s.name} className="mr-3">{s.name} · {s.available ? (s.stale?"cached, may be old":"available") : "unavailable"}{s.updatedAt ? " · "+new Date(s.updatedAt).toLocaleDateString("en-GB",{timeZone:"UTC"}) : ""}</span>)}
          <p className="mt-1">Online postings cover a limited sample. Skills are detected from listing text. Trends compare publication dates among listings still available in these sources and may reflect changes in coverage.</p>
        </div>
      </>}
    </div>}
    {(view==="all" || view==="recent") && <section>
      <div className="mb-3 flex items-center justify-between gap-3">
        <h3 className="flex items-center gap-2 text-xl font-extrabold"><BriefcaseBusiness size={20} className="text-indigo-700"/> Recent listings</h3>
        <Link href="/jobs" className="flex items-center gap-1 text-sm font-bold text-indigo-700">Browse jobs <ArrowRight size={16}/></Link>
      </div>
      {data?.jobs.length ? <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm md:grid md:grid-cols-2 md:divide-x md:divide-slate-200">
        {data.jobs.map(j=><JobRow key={j.id} job={j}/>)}
      </div> : !loading && <p className="text-sm text-slate-600">No recent listings available for this selection.</p>}
    </section>}
    {(view==="all" || view==="readiness") && <ReadinessPanel field={field}/>}
  </section>;
}

function ReadinessPanel({field}:{field:MarketField}) {
  const verified=useAccountAccess();
  const [skills,setSkills]=useState<string[]|null>(null);
  useEffect(()=>{
    if(!verified) {setSkills(null);return;}
    const controller=new AbortController();
    fetch("/api/account/readiness",{signal:controller.signal,cache:"no-store"}).then(r=>r.ok?r.json():null)
      .then(d=>{if(!controller.signal.aborted) setSkills(d?.analysis?.skills || null);}).catch(()=>{});
    return ()=>controller.abort();
  },[verified]);
  const target=MARKET_FIELDS.find(f=>f.id===field)?.skills;
  const matched=target && skills ? target.filter(s=>skills.some(x=>x.toLowerCase()===s.toLowerCase())).length : 0;
  return <section className="rounded-3xl bg-slate-900 p-6 text-white">
    <p className="text-xs font-bold uppercase tracking-widest text-indigo-200">Candidate readiness</p>
    <h3 className="mt-2 text-xl font-extrabold">{verified && skills && target ? matched+" of "+target.length+" listed skills matched" : "Compare your skills with a field"}</h3>
    <p className="mt-2 text-sm text-slate-300">This compares detected resume skills with the selected field's skill list. It is an estimate, not a hiring decision.</p>
    {!verified ? <LoginAction next="/analyze" label="Sign in to analyze your resume" className="mt-4 inline-block rounded-full bg-indigo-500 px-4 py-2 font-bold text-white"/> :
      <Link href="/analyze" className="mt-4 inline-block font-bold text-indigo-200 underline">{skills?"Update resume analysis":"Analyze a resume"}</Link>}
    {verified && skills && !target && <p className="mt-2 text-sm">Select a field above to see your comparison.</p>}
  </section>;
}
