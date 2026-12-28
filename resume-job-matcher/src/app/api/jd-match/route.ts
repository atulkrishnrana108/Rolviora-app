import { ownsAnalysis, sameOrigin } from "@/lib/account-server";
import { db, dbReady } from "@/db";
import { analyses } from "@/db/schema";
import { eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { jdMatch } from "@/lib/insights";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  await dbReady;
  const body = await req.json().catch(() => ({}));
  const { analysisId, jdText, resumeSkills } = body;

  let skills: string[] = resumeSkills || [];
  if (analysisId) {
    if (!await ownsAnalysis(analysisId)) return NextResponse.json({ error: "Analysis not found" }, { status: 404 });
    const [a] = await db.select().from(analyses).where(eq(analyses.id, analysisId)).limit(1);
    if (a) skills = a.extractedSkills || [];
  }

  if (!jdText || jdText.trim().length < 80) {
    return NextResponse.json({ error: "Please paste a full job description (at least a few lines)." }, { status: 400 });
  }
  if (!skills.length) {
    return NextResponse.json({ error: "No resume skills found. Please analyze a resume first." }, { status: 400 });
  }

  const result = jdMatch(skills, jdText);
  return NextResponse.json(result);
}
