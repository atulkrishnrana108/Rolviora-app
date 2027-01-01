import Link from "next/link";
import { ArrowRight, FileSearch, FileText, Layers, Sparkles } from "lucide-react";
import { Localized } from "@/components/LanguagePicker";
import SkillMatchHeroScene from "@/components/SkillMatchHeroScene";
import MarketExplorer from "@/components/MarketExplorer";
import CandidateWorkflow from "@/components/CandidateWorkflow";
import PublicJobHighlights from "@/components/PublicJobHighlights";
import "./hero-scene.css";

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
      <section className="career-shortcuts" aria-label="Resume tools">
        <span className="text-sm font-bold text-slate-600"><Localized>Resume tools</Localized></span>
        <Link href="/analyze"><FileSearch size={18}/> <Localized>Analyze a resume</Localized></Link>
        <Link href="/resume-builder"><FileText size={18}/> <Localized>Build a resume</Localized></Link>
      </section>
      <PublicJobHighlights />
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
