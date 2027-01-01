import { remotiveSnapshot } from "@/lib/extra-job-feeds";
import { approvedPostings } from "@/lib/employer-jobs";
import { MARKET_FIELDS, MARKET_COUNTRIES, fieldForTitle, type MarketField, type MarketJob, type MarketResponse, type MarketSkill } from "@/lib/market-fields";

const DAY=86400000;
const plain=(v:unknown)=>String(v || "").replace(/<[^>]*>/g," ").replace(/&nbsp;/gi," ").replace(/&amp;/gi,"&").replace(/&#39;|&apos;/gi,"'").replace(/&quot;/gi,'"').replace(/\s+/g," ").trim();
const https=(v:unknown)=>{try {const u=new URL(String(v));return u.protocol==="https:" && !u.username && !u.password ? u.href : "";} catch {return "";}};
const logoUrl=(v:unknown)=>{const s=https(v);if(!s) return "";const host=new URL(s).hostname;return host==="remotive.com" || host.endsWith(".remotive.com") ? s : "";};
const date=(v:unknown)=>{const t=Date.parse(String(v || ""));return Number.isFinite(t) && t<=Date.now()+DAY ? new Date(t).toISOString() : "";};
const allSkills=Array.from(new Set(MARKET_FIELDS.flatMap(f=>[...f.skills])));
const expressions=allSkills.map(skill=>({skill,re:new RegExp("(^|[^a-z0-9])"+skill.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")+"([^a-z0-9]|$)","i")}));
const skillList=(text:string)=>expressions.filter(x=>x.re.test(text)).map(x=>x.skill);
type SampleJob=MarketJob & {field:MarketField};
const types:Record<string,string>={full_time:"Full-time","full-time":"Full-time",part_time:"Part-time","part-time":"Part-time",contract:"Contract",freelance:"Freelance",internship:"Internship"};
const countries:Record<string,RegExp>={
  "India":/\bindia\b/i,"United States":/\b(?:united states|usa|u\.s\.|us)\b/i,
  "United Kingdom":/\b(?:united kingdom|uk|great britain)\b/i,"Canada":/\bcanada\b/i,
  "Germany":/\bgermany\b/i,"Australia":/\baustralia\b/i
};
export function locationMatches(location:string,country:string) {
  if(country==="All locations") return true;
  return !!countries[country]?.test(location) || /\b(?:worldwide|anywhere in the world|global applicants)\b/i.test(location);
}
export function summarizeMarket(rows:SampleJob[], field:MarketField, country:string, now=Date.now()) {
  const unique=new Map<string,SampleJob>();
  for(const j of rows) {
    if(!j.publishedAt || !locationMatches(j.location,country)) continue;
    const t=Date.parse(j.publishedAt);
    if(!Number.isFinite(t) || t>now+DAY || t<=now-60*DAY) continue;
    const key=[j.title,j.company,j.location].map(s=>s.toLowerCase().replace(/[^a-z0-9]+/g," ").trim()).join("|");
    const old=unique.get(key); if(!old || old.publishedAt<j.publishedAt) unique.set(key,j);
  }
  const all=Array.from(unique.values());
  const recent=(j:SampleJob)=>Date.parse(j.publishedAt)>now-30*DAY;
  const fields=MARKET_FIELDS.map(f=>({id:f.id,count:all.filter(j=>j.field===f.id && recent(j)).length}));
  const selected=all.filter(j=>field==="all" || j.field===field);
  const current=selected.filter(recent).sort((a,b)=>b.publishedAt.localeCompare(a.publishedAt));
  const previous=selected.filter(j=>!recent(j));
  const skillCounts:MarketSkill[]=allSkills.map(skill=>{
    const count=current.filter(j=>j.skills.includes(skill)).length, previousCount=previous.filter(j=>j.skills.includes(skill)).length;
    const share=current.length ? count/current.length*100 : 0;
    const changePoints=current.length>=10 && previous.length>=10 ? Math.round((share-previousCount/previous.length*100)*10)/10 : null;
    return {skill,count,previousCount,share:Math.round(share*10)/10,changePoints};
  }).filter(s=>s.count>0).sort((a,b)=>b.count-a.count || a.skill.localeCompare(b.skill));
  const rising=skillCounts.filter(s=>s.count>=3 && s.changePoints!==null && s.changePoints>0)
    .sort((a,b)=>(b.changePoints || 0)-(a.changePoints || 0)).slice(0,5);
  return {fields,currentCount:current.length,previousCount:previous.length,skills:skillCounts.slice(0,8),rising,
    jobs:current.slice(0,8).map(({field:unused,...job})=>{void unused;return job;})};
}
let cached:{until:number;promise:Promise<{rows:SampleJob[];sources:MarketResponse["sources"]}>}|undefined;
async function loadMarket() {
  if(cached && cached.until>Date.now()) return cached.promise;
  const promise=(async()=>{
    const [remote,employer]=await Promise.allSettled([remotiveSnapshot(),approvedPostings()]);
    const rows:SampleJob[]=[], sources:MarketResponse["sources"]=[];
    if(remote.status==="fulfilled") {
      const snap=remote.value;
      sources.push({name:"Remotive",updatedAt:snap.fetchedAt,stale:snap.stale || !!snap.fetchedAt && Date.now()-Date.parse(snap.fetchedAt)>7*3600000,available:true});
      for(const raw of snap.rows.slice(0,20000)) {
        if(!raw || typeof raw!=="object") continue;
        const title=plain(raw.title).slice(0,160), company=plain(raw.company_name).slice(0,120), url=https(raw.url), publishedAt=date(raw.publication_date);
        if(!raw.id || !title || !company || !url || !publishedAt) continue;
        const description=plain(raw.description).slice(0,5000), location=plain(raw.candidate_required_location).slice(0,120) || "Unspecified";
        rows.push({id:"remotive:"+raw.id,title,company,location,type:types[String(raw.job_type)] || "Unspecified",workplace:"Remote",
          skills:skillList(title+" "+description),description:description.slice(0,1200),url,source:"Remotive",publishedAt,
          salary:plain(raw.salary).slice(0,100),logo:logoUrl(raw.company_logo),field:fieldForTitle(title)});
      }
    } else sources.push({name:"Remotive",updatedAt:null,stale:false,available:false});
    if(employer.status==="fulfilled") {
      sources.push({name:"Rolviora employers",updatedAt:new Date().toISOString(),stale:false,available:true});
      for(const j of employer.value) {
        const publishedAt=date(j.publishedAt), url=https(j.applicationUrl);
        if(!publishedAt || !url) continue;
        rows.push({id:j.externalId,title:j.title,company:j.company,location:j.country,type:j.type,workplace:j.workplace,
          skills:skillList([j.title,j.description,...j.requiredSkills].join(" ")),description:j.description.slice(0,1200),
          url,source:j.sourceName,publishedAt,salary:"",logo:"",field:fieldForTitle(j.title)});
      }
    } else sources.push({name:"Rolviora employers",updatedAt:null,stale:false,available:false});
    return {rows,sources};
  })();
  cached={until:Date.now()+10*60*1000,promise};
  try {return await promise;} catch(e) {cached=undefined;throw e;}
}
export async function marketDemand(field:MarketField,country:string):Promise<MarketResponse> {
  if(!(MARKET_COUNTRIES as readonly string[]).includes(country)) country="All locations";
  const {rows,sources}=await loadMarket();
  return {field,country,asOf:new Date().toISOString(),sources,...summarizeMarket(rows,field,country)};
}
