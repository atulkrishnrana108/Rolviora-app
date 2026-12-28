import { db } from "@/db";
import { analyses } from "@/db/schema";
import { owners } from "@/db/account-schema";
import { desc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { identity } from "@/lib/account-server";

export const dynamic = "force-dynamic";
export async function GET() {
  const user = await identity();
  if (!user?.verified) return NextResponse.json({ analyses: [] });
  const rows = await db.select({ analysis: analyses }).from(analyses).innerJoin(owners, eq(owners.analysisId, analyses.id))
    .where(eq(owners.accountId, user.id)).orderBy(desc(analyses.createdAt)).limit(30);
  return NextResponse.json({ analyses: rows.map(r => r.analysis) }, { headers: { "Cache-Control": "no-store" } });
}

