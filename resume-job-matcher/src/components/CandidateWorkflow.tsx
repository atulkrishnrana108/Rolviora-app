import Link from "next/link";
import { ArrowRight } from "lucide-react";
const steps=[
  {title:"Explore roles",text:"Browse current listings and the skills employers mention.",href:"/jobs"},
  {title:"Analyze your resume",text:"Sign in to compare your experience with a target role.",href:"/analyze"},
  {title:"Strengthen your profile",text:"Build your resume and record evidence for your skills.",href:"/skill-proof"},
  {title:"Apply and follow up",text:"Save opportunities and track your applications privately.",href:"/career"}
];
export default function CandidateWorkflow() {
  return <section className="mt-10">
    <p className="section-kicker">Candidate workflow</p>
    <h2 className="mt-1 text-2xl font-extrabold sm:text-3xl">From job search to stronger applications</h2>
    <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {steps.map((s,i)=><Link href={s.href} key={s.title} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-indigo-400">
        <span className="text-sm font-extrabold text-indigo-700">0{i+1}</span>
        <h3 className="mt-3 flex items-center gap-2 font-extrabold">{s.title} <ArrowRight size={15}/></h3>
        <p className="mt-2 text-sm text-slate-600">{s.text}</p>
      </Link>)}
    </div>
  </section>;
}
