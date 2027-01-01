"use client";
import Link from "next/link";
import { LockKeyhole, Sparkles } from "lucide-react";
import LoginAction from "@/components/LoginAction";
const features:Record<string,{title:string;description:string;items:string[]}> = {
  "/analyze":{title:"Analyze a resume",description:"Compare your resume with the roles you want and identify skill gaps.",items:["Upload a PDF, DOCX or text resume","Choose a target role and location","View your match and suggested next steps"]},
  "/resume-builder":{title:"Build a resume",description:"Create a structured resume and export your finished PDF.",items:["Add education, experience and projects","Preview the layout while editing","Save drafts and download a PDF"]},
  "/jd-match":{title:"Job description match",description:"Compare your experience with a specific job description.",items:["Paste a job description","Review matching and missing skills","Plan how to tailor your resume"]},
  "/career":{title:"Career tools",description:"Plan your next move with tools for applications and career preparation.",items:["Track applications and compare roles","Practice interview answers","Prepare cover letters and skill roadmaps"]},
  "/skill-proof":{title:"Skill proof",description:"Keep a private record of projects, certificates and work evidence.",items:["Record evidence for each skill","Compare evidence with role requirements","Request optional AI feedback"]},
  "/employers":{title:"Post a job",description:"Submit a company opportunity for review before it appears in search.",items:["Add role details and an application link","Specify location and working arrangements","Submit the listing for approval"]},
  "/saved":{title:"Saved jobs",description:"Keep a private shortlist of opportunities across your account.",items:["Save roles from job search","Return to your shortlist","Remove jobs whenever you want"]},
  "/history":{title:"Analysis history",description:"Return to your previous resume analyses privately.",items:["Review past reports","Compare your progress","Open a saved analysis"]},
  "/review-jobs":{title:"Job reviews",description:"Review employer submissions. Access is limited to authorized reviewers.",items:["Inspect submitted listings","Check company and application details","Approve or reject submissions"]}
};
export default function FeaturePreview({path}:{path:string}) {
  const f=features[path] || {title:"Private workspace",description:"Sign in to open your account workspace.",items:[]};
  return <main className="mx-auto max-w-3xl space-y-5 px-5 py-10">
    <span className="inline-flex items-center gap-2 rounded-full bg-indigo-50 px-3 py-1 text-sm font-bold text-indigo-700"><Sparkles size={16}/> Rolviora tools</span>
    <h1 className="text-3xl font-extrabold sm:text-4xl">{f.title}</h1>
    <p className="text-lg text-slate-600">{f.description}</p>
    {f.items.length>0 && <ul className="space-y-3 rounded-2xl border border-slate-200 bg-white p-6">
      {f.items.map(item=><li key={item} className="flex gap-3"><span className="text-indigo-700">✓</span>{item}</li>)}
    </ul>}
    <p className="flex items-center gap-2 text-sm text-slate-600"><LockKeyhole size={16}/> Sign in to use this tool and keep your workspace private.</p>
    <div className="flex flex-wrap gap-4">
      <LoginAction label="Sign in to use this tool" className="rounded-full bg-indigo-700 px-5 py-3 font-bold text-white"/>
      <Link href="/jobs" className="rounded-full border px-5 py-3 font-bold text-indigo-700">Browse jobs</Link>
    </div>
  </main>;
}
