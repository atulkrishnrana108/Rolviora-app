"use client";

import { useEffect, useRef, useState } from "react";
import { BarChart3, Briefcase, Clock, Grid2X2, Route, ShieldCheck, X } from "lucide-react";
import MarketExplorer, { type MarketView } from "@/components/MarketExplorer";
import PublicJobHighlights from "@/components/PublicJobHighlights";
import CandidateWorkflow from "@/components/CandidateWorkflow";
import type { MarketField } from "@/lib/market-fields";

type Panel = Exclude<MarketView,"all"> | "jobs" | "workflow";
const panels: {id:Panel; label:string; icon:typeof Briefcase}[] = [
  {id:"jobs",label:"Job listings",icon:Briefcase},
  {id:"fields",label:"Career fields",icon:Grid2X2},
  {id:"demand",label:"Market demand",icon:BarChart3},
  {id:"recent",label:"Recent listings",icon:Clock},
  {id:"readiness",label:"Readiness",icon:ShieldCheck},
  {id:"workflow",label:"Workflow",icon:Route},
];

export default function CareerPanelsDrawer({open,onClose}:{open:boolean;onClose:()=>void}) {
  const dialog=useRef<HTMLDialogElement>(null), content=useRef<HTMLDivElement>(null);
  const [panel,setPanel]=useState<Panel>("jobs");
  const [field,setField]=useState<MarketField>("all"), [country,setCountry]=useState("All locations");
  useEffect(()=>{
    const el=dialog.current;
    if(!el) return;
    if(open && !el.open) el.showModal();
    if(!open && el.open) el.close();
    if(!open) return;
    const previous=document.body.style.overflow;
    document.body.style.overflow="hidden";
    return ()=>{document.body.style.overflow=previous;};
  },[open]);
  useEffect(()=>{ if(content.current) content.current.scrollTop=0; },[panel]);
  const marketView: MarketView | null = panel==="jobs" || panel==="workflow" ? null : panel;
  return <dialog ref={dialog} className="career-drawer" aria-labelledby="career-drawer-title" onClose={onClose}
    onClick={e=>{if(e.target===e.currentTarget) onClose();}}>
    <div className="career-drawer-inner">
      <header className="career-drawer-header">
        <div><p className="section-kicker">Rolviora workspace</p><h2 id="career-drawer-title" className="mt-1 text-2xl font-extrabold">Career panels</h2></div>
        <button type="button" onClick={onClose} aria-label="Close career panels" className="drawer-close"><X size={20}/></button>
      </header>
      <nav aria-label="Career panels" className="career-drawer-nav">
        {panels.map(({id,label,icon:Icon})=><button key={id} type="button" aria-pressed={panel===id} onClick={()=>setPanel(id)}>
          <Icon size={16}/>{label}
        </button>)}
      </nav>
      <div ref={content} className="career-drawer-content" onClick={e=>{
        const link=(e.target as Element).closest("a");
        if(link && link.getAttribute("href")?.startsWith("/") && link.getAttribute("target")!=="_blank") onClose();
      }}>
        {open && (panel==="jobs" ? <PublicJobHighlights/> : panel==="workflow" ? <CandidateWorkflow/> : <>
          {marketView && <MarketExplorer view={marketView} field={field} country={country} onFieldChange={setField} onCountryChange={setCountry}/>}
          {panel==="fields" && field!=="all" && <div className="flex flex-wrap gap-2">
            <button type="button" className="drawer-action" onClick={()=>setPanel("demand")}>View demand</button>
            <button type="button" className="drawer-action" onClick={()=>setPanel("readiness")}>Compare readiness</button>
          </div>}
        </>)}
      </div>
    </div>
  </dialog>;
}
