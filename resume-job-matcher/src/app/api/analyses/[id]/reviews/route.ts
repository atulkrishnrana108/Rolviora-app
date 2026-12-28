import { NextRequest, NextResponse } from "next/server";
import { eq, desc } from "drizzle-orm";
import { db, dbReady } from "@/db";
import { reportReviews } from "@/db/schema";
import { ownsAnalysis, sameOrigin } from "@/lib/account-server";

type Context = { params: Promise<{ id: string }> };
export const dynamic = "force-dynamic";


export async function GET(_req: NextRequest, { params }: Context) {
  await dbReady;
  const { id } = await params;
  if (!await ownsAnalysis(id)) return NextResponse.json({ error: "Report not found." }, { status: 404 });
  const reviews = await db.select().from(reportReviews).where(eq(reportReviews.analysisId, id)).orderBy(desc(reportReviews.createdAt)).limit(50);
  return NextResponse.json({ reviews });
}

export async function POST(req: NextRequest, { params }: Context) {
  if (!sameOrigin(req)) return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  await dbReady;
  const { id } = await params;
  if (!await ownsAnalysis(id)) return NextResponse.json({ error: "Report not found." }, { status: 404 });
  const body = await req.json().catch(() => ({}));
  const rating = body.rating;
  const reviewer = typeof body.reviewer === "string" ? body.reviewer.trim() : "";
  const feedback = typeof body.feedback === "string" ? body.feedback.trim() : "";
  if (!Number.isInteger(rating) || rating < 1 || rating > 5 || reviewer.length > 60 || !feedback || feedback.length > 1000) {
    return NextResponse.json({ error: "Choose 1–5 stars and enter feedback up to 1,000 characters. Name can be up to 60 characters." }, { status: 400 });
  }
  const [review] = await db.insert(reportReviews).values({ analysisId: id, rating, reviewer: reviewer || "Anonymous", feedback }).returning();
  return NextResponse.json({ review }, { status: 201 });
}
