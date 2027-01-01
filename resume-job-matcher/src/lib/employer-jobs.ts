import { sql } from "drizzle-orm";
import { db } from "@/db";
import { accountSchemaReady } from "@/lib/account-server";
import type { Posting } from "@/lib/live-jobs";
import { jobs } from "@/db/schema";

export type EmployerPayload = {
  title:string; company:string; country:string; city:string; type:string;
  workplace:string; description:string; skills:string[]; applicationUrl:string; expires:string;
};
let ready:Promise<void>|undefined;
export function employerSchemaReady() {
  if (!ready) ready=(async()=>{
    await accountSchemaReady();
    await db.transaction(async tx=>{
      if(process.env.USE_LOCAL_DB!=="1") await tx.execute(sql.raw("SELECT pg_advisory_xact_lock(742918604)"));
      await tx.execute(sql.raw("CREATE TABLE IF NOT EXISTS rolviora_employer_jobs (id uuid PRIMARY KEY, owner_id uuid NOT NULL REFERENCES rolviora_accounts(id) ON DELETE CASCADE, payload jsonb NOT NULL, status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')), created_at timestamptz NOT NULL DEFAULT now(), reviewed_at timestamptz)"));
      if(process.env.USE_LOCAL_DB!=="1") await tx.execute(sql.raw("ALTER TABLE rolviora_employer_jobs ENABLE ROW LEVEL SECURITY"));
    });
  })().catch(e=>{ready=undefined;throw e;});
  return ready;
}
export function reviewer(email:string|null|undefined) {
  return !!email && (process.env.ROLVIORA_JOB_REVIEWER_EMAILS || "").split(",").map(s=>s.trim().toLowerCase()).filter(Boolean).includes(email.toLowerCase());
}
// Cached employer listings remain searchable only while their approval is current.
export const visibleEmployerJob = sql`(${jobs.externalId} IS NULL OR ${jobs.externalId} NOT LIKE 'rolviora:%' OR EXISTS
  (SELECT 1 FROM rolviora_employer_jobs e WHERE 'rolviora:' || e.id::text = ${jobs.externalId}
   AND e.status = 'approved' AND e.payload->>'expires' >= to_char(CURRENT_DATE,'YYYY-MM-DD')))`;
export function validatePosting(input:unknown):EmployerPayload|null {
  if(!input || typeof input!=="object") return null;
  const x=input as Record<string,unknown>;
  const field=(k:string,max:number)=>typeof x[k]==="string" ? (x[k] as string).trim().slice(0,max) : "";
  const title=field("title",120), company=field("company",120), country=field("country",80), city=field("city",80);
  const type=field("type",30), workplace=field("workplace",30), description=field("description",12000);
  const applicationUrl=field("applicationUrl",1000), expires=field("expires",10);
  const skills=Array.isArray(x.skills) ? x.skills.filter((s):s is string=>typeof s==="string").map(s=>s.trim().slice(0,60)).filter(Boolean).slice(0,20) : [];
  try { const u=new URL(applicationUrl); if(u.protocol!=="https:" || u.username || u.password) return null; } catch { return null; }
  if(!title || !company || !country || !city || description.length<80 || !skills.length ||
    !["Full-time","Part-time","Contract","Internship"].includes(type) ||
    !["Remote","Hybrid","On-site"].includes(workplace) ||
    !/^\d{4}-\d{2}-\d{2}$/.test(expires) || !Number.isFinite(Date.parse(expires)) || expires<new Date().toISOString().slice(0,10)) return null;
  return {title,company,country,city,type,workplace,description,skills,applicationUrl,expires};
}
export async function approvedPostings():Promise<Posting[]> {
  await employerSchemaReady();
  const result=await db.execute(sql.raw("SELECT id, payload, created_at FROM rolviora_employer_jobs WHERE status = 'approved' ORDER BY created_at DESC LIMIT 500"));
  return result.rows.flatMap(row=>{
    const p=validatePosting(row.payload);
    if(!p) return [];
    return [{title:p.title,company:p.company,country:p.country,city:p.city,type:p.type,workplace:p.workplace,
      requiredSkills:p.skills,preferredSkills:[],salaryMin:null,salaryMax:null,currency:"",experienceLevel:"Unspecified",
      description:p.description,publishedAt:new Date(String(row.created_at)).toISOString(),postedDaysAgo:Math.max(0,Math.floor((Date.now()-new Date(String(row.created_at)).getTime())/86400000)),
      applicants:0,logoColor:"#6366F1",isFeatured:false,externalId:"rolviora:"+String(row.id),
      sourceName:"Rolviora employers",applicationUrl:p.applicationUrl,expiresAt:new Date(p.expires+"T23:59:59Z")}];
  });
}
