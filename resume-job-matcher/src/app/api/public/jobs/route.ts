import { remotive } from "@/lib/extra-job-feeds";
import { approvedPostings } from "@/lib/employer-jobs";
import { matchesSearch } from "@/lib/job-preferences";
import type { Posting } from "@/lib/live-jobs";
import type { NextRequest } from "next/server";
export const dynamic="force-dynamic";
export async function GET(req:NextRequest) {
  const p=req.nextUrl.searchParams;
  const query=(p.get("q") || "").trim().slice(0,80);
  const workplace=p.get("workplace") || "All";
  const tasks:Promise<Posting[]>[]=[approvedPostings()];
  if(workplace==="All" || workplace==="Remote") tasks.push(remotive({query}));
  const results=await Promise.allSettled(tasks);
  const rows=results.flatMap(r=>r.status==="fulfilled"?r.value:[])
    .filter(j=>(workplace==="All" || j.workplace===workplace) &&
      matchesSearch([j.title,j.company,j.description,...j.requiredSkills].join(" "),query))
    .slice(0,60)
    .map(j=>({id:j.externalId,title:j.title,company:j.company,country:j.country,city:j.city,type:j.type,
      workplace:j.workplace,skills:j.requiredSkills.slice(0,8),description:j.description.slice(0,1800),
      source:j.sourceName,url:j.applicationUrl}));
  const unavailable=results.some(r=>r.status==="rejected");
  return Response.json({jobs:rows,partial:unavailable},{headers:{"Cache-Control":"public, s-maxage=300, stale-while-revalidate=600"}});
}
