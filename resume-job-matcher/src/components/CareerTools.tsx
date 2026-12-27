"use client";
import { useState } from "react";
import Link from "next/link";
import { learningSteps, saveVersion, updateWorkspace, type Workspace } from "@/lib/career-workspace";
import { addComparisonJob, removeComparisonJob, downloadCalendar, scamSignals, tailorDraft } from "@/lib/career-tools";
import { extractSkills } from "@/lib/skills";
import { type ResumeDraft } from "@/lib/resume-builder";
import type { Job } from "./JobCard";

export type CareerTool = "Resume tailor" | "Job comparison" | "Interview calendar" | "Scam checker" | "Skill progress";
const button = "rounded-full border border-indigo-200 bg-white px-4 py-2 text-sm font-bold text-indigo-700 hover:bg-indigo-50 disabled:opacity-50";
const field = "w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm";
const card = "space-y-3 rounded-2xl border border-slate-200 bg-slate-50 p-4";

function allJobs(w: Workspace): Job[] {
  const jobs = [...(w.selectedJob ? [w.selectedJob] : []), ...(w.comparisonJobs || []), ...w.applications.map(a => a.job)];
  return Array.from(new Map(jobs.map(j => [j.id, j])).values());
}
function salary(job: Job) {
  const values = [job.salaryMin, job.salaryMax].filter((n): n is number => n !== null && n > 0);
  return values.length ? (job.currency || "Currency unspecified") + " " + values.map(n => n.toLocaleString()).join(" – ") : "Not disclosed";
}
function safeUrl(value?: string | null) {
  try { const u = new URL(value || ""); return ["https:", "http:"].includes(u.protocol) ? u.href : ""; } catch { return ""; }
}

function ResumeTailor({ w }: { w: Workspace }) {
  const [version, setVersion] = useState("");
  const [jobId, setJobId] = useState(w.selectedJob?.id || "");
  const [description, setDescription] = useState(w.selectedJob ? [w.selectedJob.title, w.selectedJob.description, w.selectedJob.requiredSkills.join(", ")].join("\n") : "");
  const [result, setResult] = useState<{ draft: ResumeDraft; matched: string[]; gaps: string[] } | null>(null);
  const [notice, setNotice] = useState("");
  const jobs = allJobs(w);
  const selected = w.versions.find(v => v.id === version);
  function generate() {
    if (!selected || !description.trim()) return;
    try {
      const job = jobs.find(j => j.id === jobId);
      const requirements = job ? job.requiredSkills : extractSkills(description);
      setResult(tailorDraft(selected.draft, description, requirements));
      setNotice("Review the reordered draft before saving. No new experience was added.");
    } catch { setNotice("Could not read this resume version."); }
  }
  function save() {
    if (!result) return;
    try { saveVersion((selected?.name || "Resume") + " tailored", result.draft); setNotice("Saved as a new resume version."); }
    catch { setNotice("Browser storage is unavailable or full."); }
  }
  async function pdf() {
    if (!result) return;
    try { const { downloadResume } = await import("@/lib/resume-export"); await downloadResume(result.draft); }
    catch (e) { setNotice(e instanceof Error ? e.message : "PDF could not be generated."); }
  }
  return <section className={card}>
    <h2 className="text-xl font-extrabold">Smart resume tailor</h2>
    <p className="text-sm">Choose a saved resume and a job description. Relevant existing skills and experience move to the top.</p>
    {!w.versions.length && <p className="text-sm">First save a version in <Link className="underline" href="/resume-builder">Resume Builder</Link>.</p>}
    <label className="block text-sm">Resume version<select className={field} value={version} onChange={e => {setVersion(e.target.value); setResult(null);}}>
      <option value="">Choose a version</option>{w.versions.map(v => <option key={v.id} value={v.id}>{v.name}</option>)}
    </select></label>
    <label className="block text-sm">Job from workspace<select className={field} value={jobId} onChange={e => {
      const j = jobs.find(x => x.id === e.target.value); setJobId(e.target.value); setDescription(j ? j.title + "\n" + j.description + "\n" + j.requiredSkills.join(", ") : ""); setResult(null);
    }}><option value="">Paste a custom description</option>{jobs.map(j => <option key={j.id} value={j.id}>{j.title} · {j.company}</option>)}</select></label>
    <label className="block text-sm">Job description<textarea rows={5} className={field} value={description} onChange={e => {setDescription(e.target.value); setJobId(""); setResult(null);}} /></label>
    <button className={button} disabled={!selected || !description.trim()} onClick={generate}>Tailor draft</button>
    {result && <div className={card}>
      <p className="text-sm"><b>Prioritized skills</b> · {result.matched.join(", ") || "No exact skill matches found"}</p>
      <p className="text-sm"><b>Requirements to review</b> · {result.gaps.join(", ") || "No unmatched listed requirements"}</p>
      <label className="block text-sm">Summary<textarea className={field} rows={4} value={result.draft.summary} onChange={e => setResult({ ...result, draft: { ...result.draft, summary: e.target.value } })}/></label>
      <label className="block text-sm">Skills<textarea className={field} rows={3} value={result.draft.skills} onChange={e => setResult({ ...result, draft: { ...result.draft, skills: e.target.value } })}/></label>
      <p className="text-sm">Project order · {result.draft.projects.map(p => p.title).filter(Boolean).join(" → ") || "No projects"}</p>
      <p className="text-sm">Experience order · {result.draft.experience.map(p => p.role).filter(Boolean).join(" → ") || "No experience entries"}</p>
      <div className="flex flex-wrap gap-2"><button className={button} onClick={save}>Save as new version</button><button className={button} onClick={() => void pdf()}>Download PDF</button></div>
      <p className="text-xs">Only include skills and experience you can support. Use Resume Builder to edit full entries.</p>
    </div>}
    {notice && <p role="status" className="text-sm">{notice}</p>}
  </section>;
}

function JobComparison({ w }: { w: Workspace }) {
  const [notice, setNotice] = useState("");
  const jobs = w.comparisonJobs || [];
  const options = allJobs(w).filter(j => !jobs.some(c => c.id === j.id));
  return <section className={card}>
    <h2 className="text-xl font-extrabold">Job comparison</h2>
    <p className="text-sm">Compare up to three listings. Add them from job cards or your application tracker.</p>
    <select aria-label="Add tracked job to comparison" className={field} value="" disabled={jobs.length >= 3} onChange={e => {
      const job = options.find(j => j.id === e.target.value); if (!job) return;
      try { setNotice(addComparisonJob(job) === "full" ? "Remove a job first." : "Job added."); } catch { setNotice("Browser storage is unavailable or full."); }
    }}><option value="">Add a tracked or selected job</option>{options.map(j => <option key={j.id} value={j.id}>{j.title} · {j.company}</option>)}</select>
    <Link className={button} href="/jobs">Browse job cards</Link>
    {jobs.length > 0 && <div className="grid gap-3 md:grid-cols-3">{jobs.map(j => <article key={j.id} className={card}>
      <h3 className="font-extrabold">{j.title}</h3><p className="text-sm">{j.company}</p>
      <p className="text-sm"><b>Location</b> · {[j.city,j.country,j.workplace].filter(Boolean).join(", ") || "Not listed"}</p>
      <p className="text-sm"><b>Salary</b> · {salary(j)}</p><p className="text-sm"><b>Type</b> · {j.type || "Not listed"}</p>
      <p className="text-sm"><b>Skills</b> · {j.requiredSkills.join(", ") || "Not listed"}</p>
      {safeUrl(j.applicationUrl) && <a className="text-sm text-indigo-700 underline" href={safeUrl(j.applicationUrl)} target="_blank" rel="noopener noreferrer">Original listing</a>}
      <button className={button} onClick={() => {try {removeComparisonJob(j.id);} catch {setNotice("Could not update browser storage.");}}}>Remove</button>
    </article>)}</div>}
    {notice && <p role="status" className="text-sm">{notice}</p>}
  </section>;
}

function InterviewCalendar({ w }: { w: Workspace }) {
  const [notice, setNotice] = useState("");
  return <section className={card}><h2 className="text-xl font-extrabold">Interview calendar</h2>
    <p className="text-sm">Export interview dates and application deadlines as all-day calendar events. Add dates in Applications first.</p>
    <button className={button} disabled={!w.applications.some(a => a.interview || a.deadline)} onClick={() => {
      const count = downloadCalendar(w.applications); setNotice(count ? "Calendar file downloaded. Import it into your calendar app." : "No valid dates to export.");
    }}>Download calendar (.ics)</button>
    {w.applications.filter(a => a.interview || a.deadline).map(a => <p key={a.job.id} className="text-sm"><b>{a.job.title} · {a.job.company}</b> {a.interview && "Interview " + a.interview} {a.deadline && "Deadline " + a.deadline}</p>)}
    <p className="text-xs">Import the file into your preferred calendar. Later date edits require a fresh export.</p>
    {notice && <p role="status" className="text-sm">{notice}</p>}
  </section>;
}

function ScamChecker({ w }: { w: Workspace }) {
  const [description, setDescription] = useState("");
  const [url, setUrl] = useState("");
  const [domain, setDomain] = useState("");
  const [signals, setSignals] = useState<string[] | null>(null);
  return <section className={card}><h2 className="text-xl font-extrabold">Job scam checker</h2>
    <p className="text-sm">Check text and link format for possible warning signs. This tool cannot verify an employer or guarantee a listing is safe.</p>
    {w.selectedJob && <button className={button} onClick={() => {setDescription(w.selectedJob!.description); setUrl(w.selectedJob!.applicationUrl || ""); setSignals(null);}}>Use selected job</button>}
    <label className="block text-sm">Job description<textarea className={field} rows={5} value={description} onChange={e => {setDescription(e.target.value);setSignals(null);}}/></label>
    <label className="block text-sm">Listing URL (optional)<input className={field} value={url} onChange={e => {setUrl(e.target.value);setSignals(null);}} placeholder="https://..."/></label>
    <label className="block text-sm">Official employer domain (optional)<input className={field} value={domain} onChange={e => {setDomain(e.target.value);setSignals(null);}} placeholder="company.com"/></label>
    <button className={button} disabled={!description.trim() && !url.trim()} onClick={() => setSignals(scamSignals(description,url,domain))}>Check warning signs</button>
    {signals && <div role="status" className="rounded-xl bg-white p-3 text-sm"><b>Review results</b>
      {signals.length ? <ul className="list-disc space-y-1 pl-5">{signals.map(s => <li key={s}>{s}</li>)}</ul> : <p>No specific warning signs found in the supplied text. Independent verification is still needed.</p>}
      <p className="mt-2">Verify the vacancy on the employer's official careers page before paying or sharing sensitive details.</p>
    </div>}
  </section>;
}

function SkillProgress({ w }: { w: Workspace }) {
  const [skill, setSkill] = useState("");
  const [notice, setNotice] = useState("");
  const roadmap = w.roadmap || [];
  const groups = new Map<string, { index: number; done: boolean; skill: string }[]>();
  roadmap.forEach((r, index) => { const key = r.skill.split(" · ")[0]; groups.set(key, [...(groups.get(key) || []), { ...r, index }]); });
  const completed = roadmap.filter(r => r.done).length;
  return <section className={card}><h2 className="text-xl font-extrabold">Skill progress dashboard</h2>
    <p className="text-sm">{completed} of {roadmap.length} learning steps completed.</p>
    <progress className="w-full accent-indigo-600" max={Math.max(1,roadmap.length)} value={completed} aria-label="Overall skill progress"/>
    <label className="block text-sm">Skill to learn<input className={field} value={skill} onChange={e => setSkill(e.target.value)} placeholder="e.g. TypeScript"/></label>
    <button className={button} disabled={!skill.trim()} onClick={() => {
      const s = skill.trim(); if ([...groups.keys()].some(k => k.toLowerCase() === s.toLowerCase())) {setNotice("A plan for this skill already exists.");return;}
      try {updateWorkspace(x => ({ ...x, roadmap: [...(x.roadmap || []), ...learningSteps(s).map((step,i) => ({skill:s + " · " + (i+1) + ". " + step, done:false}))] })); setSkill(""); setNotice("Learning plan added.");}
      catch {setNotice("Browser storage is unavailable or full.");}
    }}>Add learning plan</button>
    {[...groups].map(([name, steps]) => <div key={name} className={card}>
      <p className="font-bold">{name} · {steps.filter(s => s.done).length}/{steps.length}</p>
      <progress className="w-full accent-indigo-600" max={steps.length} value={steps.filter(s => s.done).length} aria-label={name + " progress"}/>
      {steps.map(s => <label key={s.index} className="flex items-start gap-2 text-sm"><input type="checkbox" checked={s.done} onChange={e => {
        const done = e.target.checked;
        try {updateWorkspace(x => ({ ...x, roadmap: (x.roadmap || []).map((r,i) => i === s.index ? { ...r, done } : r) }));}
        catch {setNotice("Could not save progress.");}
      }}/>{s.skill.includes(" · ") ? s.skill.slice(s.skill.indexOf(" · ") + 3) : s.skill}</label>)}
    </div>)}
    {notice && <p role="status" className="text-sm">{notice}</p>}
  </section>;
}

export default function CareerTools({ tool, workspace }: { tool: CareerTool; workspace: Workspace }) {
  if (tool === "Resume tailor") return <ResumeTailor w={workspace}/>;
  if (tool === "Job comparison") return <JobComparison w={workspace}/>;
  if (tool === "Interview calendar") return <InterviewCalendar w={workspace}/>;
  if (tool === "Scam checker") return <ScamChecker w={workspace}/>;
  return <SkillProgress w={workspace}/>;
}
