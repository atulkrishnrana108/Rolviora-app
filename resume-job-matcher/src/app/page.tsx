import Link from "next/link";
import { ArrowRight, ArrowUpRight, Briefcase, FileSearch, FileText, Layers, Sparkles } from "lucide-react";
import { Localized } from "@/components/LanguagePicker";
import SkillMatchHeroScene from "@/components/SkillMatchHeroScene";
import MarketExplorer from "@/components/MarketExplorer";
import CandidateWorkflow from "@/components/CandidateWorkflow";
import "./hero-scene.css";

const actions = [
  { href: "/analyze", title: "Analyze a resume", description: "Compare your skills with the roles you want and explore the gaps.", icon: FileSearch, action: "Start analysis", tone: "indigo" },
  { href: "/resume-builder", title: "Build a resume", description: "Create or edit a resume and download your finished PDF.", icon: FileText, action: "Open builder", tone: "violet" },
  { href: "/jobs", title: "Explore opportunities", description: "Find jobs, internships and part-time roles without uploading a resume.", icon: Briefcase, action: "Browse roles", tone: "teal" },
];

export default function HomePage() {
  return (
    <main className="page-shell">
      <section className="welcome-hero">
        <div className="relative z-10">
          <span className="eyebrow-pill"><Sparkles className="h-4 w-4" /> <Localized>Career workspace </Localized></span>
          <h1 className="welcome-title"><Localized>Find roles that fit</Localized> <span><Localized>your skills.</Localized></span></h1>
          <p className="mt-4 max-w-lg text-base leading-relaxed text-slate-600 sm:text-lg"><Localized>Check a resume, create one from scratch, or browse opportunities. Start wherever you are.</Localized></p>
          <Link href="/analyze?sample=1" className="hero-sample-link"><Localized>Try a sample resume</Localized> <ArrowRight className="h-4 w-4" /></Link>
        </div>
        <SkillMatchHeroScene />
      </section>
      <section className="mt-9" aria-labelledby="start-heading">
        <p className="section-kicker"><Localized>Your starting points</Localized></p>
        <h2 id="start-heading" className="mt-1 text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl"><Localized>Choose what to do</Localized></h2>
        <div className="mt-5 grid gap-4 md:grid-cols-3">
          {actions.map(({ href, title, description, icon: Icon, action, tone }) => (
            <article key={href} className="action-card">
              <span className={`action-icon action-icon-${tone}`}><Icon className="h-6 w-6" /></span>
              <h3 className="mt-4 text-xl font-extrabold tracking-tight text-slate-900"><Localized>{title}</Localized></h3>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-600"><Localized>{description}</Localized></p>
              <Link href={href} className="card-action"><Localized>{action}</Localized> <ArrowUpRight className="h-4 w-4" /></Link>
            </article>
          ))}
        </div>
      </section>
      <MarketExplorer />
      <CandidateWorkflow />
      <section className="more-tools">
        <h2 className="font-extrabold text-slate-800"><Layers className="mr-2 inline h-5 w-5 text-indigo-600" /> <Localized>More career tools</Localized></h2>
        <div className="mt-4 flex flex-wrap gap-2">
          {[["Job description match", "/jd-match"], ["Career tools", "/career"], ["Skill proof", "/skill-proof"], ["Post a job", "/employers"], ["Saved jobs", "/saved"], ["Analysis history", "/history"], ["Career categories", "/careers/remote-ai-jobs"]].map(([label, href]) =>
            <Link key={href} href={href} className="rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-bold text-indigo-700"><Localized>{label}</Localized></Link>)}
        </div>
      </section>
    </main>
  );
}
