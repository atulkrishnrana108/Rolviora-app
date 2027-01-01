"use client";
import { useEffect, useState } from "react";
import { readWorkspace, updateWorkspace, uid, type SkillProof } from "@/lib/career-workspace";

const normalize=(s:string)=>s.trim().toLowerCase().replace(/\s+/g," ");
export default function SkillProofPage() {
  const [proof,setProof]=useState<SkillProof[]>([]);
  const [skill,setSkill]=useState(""), [kind,setKind]=useState("Project");
  const [description,setDescription]=useState(""), [url,setUrl]=useState("");
  const [target,setTarget]=useState(""), [message,setMessage]=useState("");
  const [feedback,setFeedback]=useState<Record<string,string>>({});
  const [busy,setBusy]=useState("");
  useEffect(()=>{
    const sync=()=>setProof(readWorkspace().skillProof || []);
    sync(); window.addEventListener("skillmatch-workspace",sync);
    return ()=>window.removeEventListener("skillmatch-workspace",sync);
  },[]);
  function add(e:React.FormEvent) {
    e.preventDefault();
    if(url) { try { const u=new URL(url); if(u.protocol!=="https:" || u.username || u.password) throw Error(); } catch {setMessage("Use a valid HTTPS link.");return;} }
    const item={id:uid(),skill:skill.trim(),kind,description:description.trim(),url:url.trim()};
    if(!item.skill || item.description.length<20) {setMessage("Add a skill and at least 20 characters of evidence.");return;}
    try { const next=updateWorkspace(w=>({...w,skillProof:[item,...(w.skillProof || [])].slice(0,100)}));setProof(next.skillProof || []);setSkill("");setDescription("");setUrl("");setMessage("Evidence saved."); }
    catch {setMessage("Sign in to save evidence.");}
  }
  async function assess(p:SkillProof) {
    setBusy(p.id); setMessage("");
    try {
      const r=await fetch("/api/skill-feedback",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({skill:p.skill,description:p.description})});
      const data=await r.json(); if(!r.ok) throw Error(data.error || "Feedback unavailable.");
      setFeedback(old=>({...old,[p.id]:data.text}));
    } catch(e) {setMessage(e instanceof Error ? e.message : "Feedback unavailable.");}
    finally {setBusy("");}
  }
  const required=Array.from(new Set(target.split(",").map(s=>s.trim()).filter(Boolean)));
  const covered=required.filter(s=>proof.some(p=>normalize(p.skill)===normalize(s)));
  return <main className="mx-auto max-w-3xl space-y-6 px-5 py-10">
    <h1 className="text-3xl font-extrabold">Skill proof</h1>
    <p>Keep private evidence of projects, certificates and work. Evidence is self-reported and has not been independently verified.</p>
    <form onSubmit={add} className="space-y-3 rounded-2xl border p-5">
      <label className="block">Skill<input required maxLength={60} value={skill} onChange={e=>setSkill(e.target.value)} className="block w-full rounded-lg border p-2"/></label>
      <label className="block">Evidence type<select value={kind} onChange={e=>setKind(e.target.value)} className="block w-full rounded-lg border p-2">{["Project","Certificate","Work"].map(k=><option key={k}>{k}</option>)}</select></label>
      <label className="block">What did you do and what was the result?<textarea required minLength={20} maxLength={2000} value={description} onChange={e=>setDescription(e.target.value)} className="block w-full rounded-lg border p-2"/></label>
      <label className="block">Evidence link (optional)<input type="url" value={url} onChange={e=>setUrl(e.target.value)} className="block w-full rounded-lg border p-2" placeholder="https://"/></label>
      <button className="rounded-full bg-indigo-700 px-5 py-2 font-bold text-white">Save evidence</button>
    </form>
    <section className="rounded-2xl border p-5">
      <h2 className="text-xl font-bold">Role readiness</h2>
      <label>Required skills, separated by commas<input value={target} onChange={e=>setTarget(e.target.value)} className="block w-full rounded-lg border p-2" placeholder="Python, SQL"/></label>
      {required.length>0 && <p className="mt-2">{covered.length} of {required.length} skills have matching evidence. {required.filter(s=>!covered.includes(s)).map(s=><span key={s} className="mr-2">Missing: {s}</span>)}</p>}
    </section>
    {message && <p role="status">{message}</p>}
    {proof.map(p=><article key={p.id} className="space-y-2 rounded-2xl border p-5">
      <h2 className="font-bold">{p.skill} · {p.kind}</h2><p className="whitespace-pre-wrap">{p.description}</p>
      {p.url && /^https:\/\//i.test(p.url) && <a href={p.url} target="_blank" rel="noopener noreferrer" className="text-indigo-700 underline">Open evidence</a>}
      <p className="text-sm">AI feedback sends this skill and description to OpenAI when you choose it.</p>
      <button disabled={!!busy} onClick={()=>void assess(p)} className="mr-4 font-bold text-indigo-700">{busy===p.id?"Reviewing…":"Get AI feedback"}</button>
      <button onClick={()=>{try {updateWorkspace(w=>({...w,skillProof:(w.skillProof || []).filter(x=>x.id!==p.id)}));}catch {setMessage("Could not remove evidence.");}}} className="font-bold text-red-700">Remove</button>
      {feedback[p.id] && <p className="whitespace-pre-wrap">{feedback[p.id]}</p>}
    </article>)}
  </main>;
}
