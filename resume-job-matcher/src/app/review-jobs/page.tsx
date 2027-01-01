"use client";
import { useEffect, useState } from "react";
type Row={id:string;status:string;payload:{title:string;company:string;country:string;city:string;type:string;workplace:string;description:string;skills:string[];applicationUrl:string;expires:string}};
export default function ReviewJobsPage() {
  const [jobs,setJobs]=useState<Row[]>([]), [message,setMessage]=useState("Loading…");
  async function load() {
    try {
      const r=await fetch("/api/employer-jobs",{cache:"no-store"}); const d=await r.json();
      if(!r.ok) throw Error(d.error || "Access denied.");
      setJobs(d.jobs || []);setMessage("");
    } catch(e) {setMessage(e instanceof Error?e.message:"Could not load listings.");}
  }
  useEffect(()=>{void load();},[]);
  async function review(id:string,status:string) {
    try {
      const r=await fetch("/api/employer-jobs",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({id,status})});
      if(!r.ok) throw Error("Review could not be saved.");
      await load();
    } catch(e) {setMessage(e instanceof Error?e.message:"Review could not be saved.");}
  }
  return <main className="mx-auto max-w-3xl space-y-5 px-5 py-10">
    <h1 className="text-3xl font-extrabold">Job reviews</h1>
    {message && <p role="status">{message}</p>}
    {!message && !jobs.length && <p>No submissions yet.</p>}
    {jobs.map(j=><article key={j.id} className="space-y-2 rounded-2xl border p-5">
      <h2 className="text-xl font-bold">{j.payload.title} · {j.payload.company}</h2>
      <p>{j.status} · {j.payload.city}, {j.payload.country} · {j.payload.workplace} · {j.payload.type}</p>
      <p className="whitespace-pre-wrap">{j.payload.description}</p>
      <p>Skills: {j.payload.skills.join(", ")} · Closes {j.payload.expires}</p>
      {/^https:\/\//i.test(j.payload.applicationUrl) && <a href={j.payload.applicationUrl} target="_blank" rel="noopener noreferrer" className="text-indigo-700 underline">Check application link</a>}
      {j.status==="pending" && <div className="flex gap-4">
        <button onClick={()=>void review(j.id,"approved")} className="font-bold text-green-700">Approve</button>
        <button onClick={()=>void review(j.id,"rejected")} className="font-bold text-red-700">Reject</button>
      </div>}
    </article>)}
  </main>;
}
