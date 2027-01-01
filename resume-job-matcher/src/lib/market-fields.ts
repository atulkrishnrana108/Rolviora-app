export const MARKET_FIELDS = [
  {id:"ai",label:"AI & Machine Learning",skills:["Python","Machine Learning","Deep Learning","LLM","RAG","PyTorch","TensorFlow","MLOps","Prompt engineering","AI agents"]},
  {id:"software",label:"Software Engineering",skills:["JavaScript","TypeScript","React","Next.js","Node.js","Java","Python","SQL","Docker","Kubernetes","Git","C#","C++"]},
  {id:"data",label:"Data & Analytics",skills:["SQL","Python","Power BI","Tableau","Excel","Pandas","Statistics","Data Analysis","ETL","Spark"]},
  {id:"design",label:"Design & UX",skills:["Figma","UX Research","UI Design","Prototyping","Design Systems","Accessibility","Wireframing"]},
  {id:"finance",label:"Finance & Accounting",skills:["Excel","Accounting","Financial Reporting","Financial Modeling","Budgeting","Taxation","SAP","Tally","QuickBooks"]},
  {id:"marketing",label:"Marketing",skills:["SEO","Digital Marketing","Google Analytics","Content Writing","Advertising","Copywriting","CRM","Social Media"]},
  {id:"health",label:"Healthcare",skills:["Patient Care","Nursing","Clinical Research","Medical Coding","Healthcare","Patient Safety"]},
  {id:"education",label:"Education",skills:["Teaching","Lesson Planning","Curriculum Development","Tutoring","Assessment","Communication"]},
  {id:"operations",label:"Operations",skills:["Project Management","Supply Chain","Logistics","Inventory Management","Process Improvement","Excel","Scrum"]},
  {id:"sales",label:"Sales & Customer Success",skills:["Sales","CRM","Salesforce","Customer Service","Account Management","Communication"]}
] as const;
export type MarketField = typeof MARKET_FIELDS[number]["id"] | "all";
export const MARKET_COUNTRIES = ["All locations","India","United States","United Kingdom","Canada","Germany","Australia"] as const;
export const isMarketField=(v:string):v is MarketField=>v==="all" || MARKET_FIELDS.some(f=>f.id===v);

const titleRules:Record<Exclude<MarketField,"all">,RegExp> = {
  ai:/\b(?:ai|artificial intelligence|machine learning|ml engineer|llm|applied scientist|deep learning)\b/i,
  data:/\b(?:data analyst|data scientist|data engineer|analytics|business intelligence|bi analyst|statistician)\b/i,
  design:/\b(?:designer|ux researcher|ui researcher|user experience|visual design|ux design)\b/i,
  finance:/\b(?:finance|financial|accountant|accounting|auditor|bookkeeper|tax analyst)\b/i,
  marketing:/\b(?:marketing|marketer|seo|content writer|copywriter|growth marketer|brand manager)\b/i,
  health:/\b(?:nurse|nursing|physician|medical|clinical|healthcare|therapist|pharmacist)\b/i,
  education:/\b(?:teacher|teaching|tutor|lecturer|curriculum|education)\b/i,
  sales:/\b(?:sales|account executive|customer success|customer support|business development)\b/i,
  operations:/\b(?:operations|supply chain|logistics|project manager|program manager|procurement)\b/i,
  software:/\b(?:software|developer|programmer|frontend|backend|full.stack|devops|platform engineer|site reliability|web engineer|mobile engineer|qa engineer)\b/i
};
export function fieldForTitle(title:string):MarketField {
  for(const id of ["ai","data","design","finance","marketing","health","education","sales","operations","software"] as const)
    if(titleRules[id].test(title)) return id;
  return "all";
}

export type MarketJob = {
  id:string; title:string; company:string; location:string; type:string; workplace:string;
  skills:string[]; description:string; url:string; source:string; publishedAt:string; salary:string; logo:string;
};
export type MarketSkill = {skill:string; count:number; previousCount:number; share:number; changePoints:number|null};
export type MarketResponse = {
  field:MarketField; country:string; asOf:string; sources:{name:string;updatedAt:string|null;stale:boolean;available:boolean}[];
  fields:{id:Exclude<MarketField,"all">;count:number}[];
  currentCount:number; previousCount:number; skills:MarketSkill[]; rising:MarketSkill[]; jobs:MarketJob[];
};
