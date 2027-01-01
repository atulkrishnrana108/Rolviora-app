"use client";
import { useState } from "react";
import Link from "next/link";

export default function EmployersPage() {
  const [message,setMessage]=useState(""), [busy,setBusy]=useState(false);
  async function submit(e:React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); const f=new FormData(e.currentTarget); const form=e.currentTarget;
    const payload=Object.fromEntries(f.entries());
    const body={...payload,skills:String(payload.skills || "").split(",").map(s=>s.trim()).filter(Boolean)};
    setBusy(true);setMessage("");
    try {
      const r=await fetch("/api/employer-jobs",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
      const data=await r.json(); if(!r.ok) throw Error(data.error || "Could not submit.");
      setMessage("Submitted for review. Your listing appears in job search after approval."); form.reset();
    } catch(e) {setMessage(e instanceof Error ? e.message : "Could not submit.");}
    finally {setBusy(false);}
  }
  return <main className="mx-auto max-w-2xl space-y-5 px-5 py-10">
    <h1 className="text-3xl font-extrabold">Post a job</h1>
    <p>Submit an employer listing for review. Only approved listings appear in job search.</p>
    <form onSubmit={submit} className="space-y-4 rounded-2xl border p-5">
      {([["title","Job title",120],["company","Company",120],["country","Country",80],["city","City or Remote",80],["skills","Required skills, separated by commas",500],["applicationUrl","HTTPS application link",1000]] as const).map(([name,label,max])=><label key={name} className="block">{label}
        <input name={name} required maxLength={max} type={name==="applicationUrl"?"url":"text"} className="block w-full rounded-lg border p-2"/>
      </label>)}
      {([["type",["Full-time","Part-time","Contract","Internship"]],["workplace",["Remote","Hybrid","On-site"]]] as const).map(([name,options])=><label key={name} className="block capitalize">{name}
        <select name={name} className="block w-full rounded-lg border p-2">{options.map(o=><option key={o}>{o}</option>)}</select>
      </label>)}
      <label className="block">Description, including location and UTC requirements<textarea required name="description" minLength={80} maxLength={12000} rows={6} className="block w-full rounded-lg border p-2"/></label>
      <label className="block">Closing date<input required type="date" name="expires" className="block w-full rounded-lg border p-2"/></label>
      <button disabled={busy} className="rounded-full bg-indigo-700 px-5 py-2 font-bold text-white">{busy?"Submitting…":"Submit for review"}</button>
      {message && <p role="status">{message}</p>}
    </form>
    <Link href="/review-jobs" className="text-sm text-indigo-700 underline">Reviewer dashboard</Link>
  </main>;
}
