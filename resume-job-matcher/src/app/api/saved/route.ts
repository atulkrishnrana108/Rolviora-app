import { db, dbReady } from "@/db";
import { jobs } from "@/db/schema";
import { privateSaved } from "@/db/account-schema";
import { and, eq, desc } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { identity, sameOrigin, validId } from "@/lib/account-server";

export const dynamic = "force-dynamic";
export async function GET() {
  await dbReady;
  const user = await identity();
  if (!user?.verified) return NextResponse.json({ jobs: [] });
  const rows = await db.select({ job: jobs, savedAt: privateSaved.createdAt }).from(privateSaved)
    .innerJoin(jobs, eq(privateSaved.jobId, jobs.id)).where(eq(privateSaved.accountId, user.id)).orderBy(desc(privateSaved.createdAt));
  return NextResponse.json({ jobs: rows.map(r => ({ ...r.job, savedAt: r.savedAt, isSaved: true })) });
}
export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  const body = await req.json().catch(() => ({}));
  if (!validId(body.jobId)) return NextResponse.json({ error: "Valid jobId required" }, { status: 400 });
  const user = await identity();
  if (!user?.verified) return NextResponse.json({ error: "Sign in and verify your account to save jobs." }, { status: 401 });
  const [job] = await db.select({ id: jobs.id }).from(jobs).where(eq(jobs.id, body.jobId)).limit(1);
  if (!job) return NextResponse.json({ error: "Job not found" }, { status: 404 });
  const where = and(eq(privateSaved.accountId, user.id), eq(privateSaved.jobId, job.id));
  const [existing] = await db.select().from(privateSaved).where(where).limit(1);
  if (existing) { await db.delete(privateSaved).where(where); return NextResponse.json({ saved: false }); }
  await db.insert(privateSaved).values({ accountId: user.id, jobId: job.id }).onConflictDoNothing();
  return NextResponse.json({ saved: true });
}

