import { db } from "@/db";
import { analyses } from "@/db/schema";
import { owners } from "@/db/account-schema";
import { identity } from "@/lib/account-server";
import { desc, eq } from "drizzle-orm";
export const dynamic="force-dynamic";
export async function GET() {
  const user=await identity();
  if(!user?.verified) return Response.json({error:"Sign in first."},{status:401,headers:{"Cache-Control":"no-store"}});
  const [row]=await db.select({skills:analyses.extractedSkills,createdAt:analyses.createdAt}).from(analyses)
    .innerJoin(owners,eq(owners.analysisId,analyses.id)).where(eq(owners.accountId,user.id)).orderBy(desc(analyses.createdAt)).limit(1);
  return Response.json({analysis:row?{skills:row.skills || [],createdAt:row.createdAt}:null},{headers:{"Cache-Control":"no-store"}});
}
