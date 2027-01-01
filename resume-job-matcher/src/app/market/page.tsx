import type { Metadata } from "next";
import MarketExplorer from "@/components/MarketExplorer";
import CandidateWorkflow from "@/components/CandidateWorkflow";
export const metadata:Metadata={title:"Career Market Explorer | Rolviora",description:"Explore recent job listings and requested skills by career field and location."};
export default function MarketPage() {
  return <main className="page-shell">
    <h1 className="text-3xl font-extrabold sm:text-4xl">Career Market Explorer</h1>
    <p className="mt-2 text-slate-600">Explore available job postings and skill demand by field and location.</p>
    <MarketExplorer/><CandidateWorkflow/>
  </main>;
}
