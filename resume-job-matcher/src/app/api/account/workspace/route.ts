import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { workspaces } from "@/db/account-schema";
import { identity, sameOrigin } from "@/lib/account-server";

export const dynamic = "force-dynamic";
const reply = (data: unknown, status = 200) => NextResponse.json(data, { status, headers: { "Cache-Control": "no-store" } });
export async function GET() {
  const user = await identity();
  if (!user?.verified) return reply({ error: "Verify your account first." }, 401);
  const [row] = await db.select().from(workspaces).where(eq(workspaces.accountId, user.id)).limit(1);
  return reply({ accountId: user.id, payload: row?.payload || null, revision: row?.revision || 0 });
}
export async function PUT(req: NextRequest) {
  if (!sameOrigin(req)) return reply({ error: "Invalid request origin." }, 403);
  const user = await identity();
  if (!user?.verified) return reply({ error: "Verify your account first." }, 401);
  const raw = await req.text();
  if (raw.length > 1000000) return reply({ error: "Workspace is too large." }, 413);
  let body: { payload?: Record<string, unknown>; expectedRevision?: number; expectedAccountId?: string };
  try { body = JSON.parse(raw); } catch { return reply({ error: "Invalid JSON." }, 400); }
  if (body?.expectedAccountId !== user.id) return reply({ error: "Account changed. Reload before syncing." }, 409);
  const payload = body?.payload;
  const workspace = payload?.workspace as Record<string, unknown> | null;
  if (!payload || typeof payload !== "object" || Array.isArray(payload) ||
      !Number.isSafeInteger(body.expectedRevision) || (body.expectedRevision ?? -1) < 0 ||
      (workspace !== null && (!workspace || !Array.isArray(workspace.applications) || !Array.isArray(workspace.alerts) || !Array.isArray(workspace.versions))) ||
      (payload.resumeDraft !== null && (typeof payload.resumeDraft !== "object" || Array.isArray(payload.resumeDraft))))
    return reply({ error: "Invalid workspace." }, 400);
  const revision = body.expectedRevision!;
  if (revision === 0) {
    const rows = await db.insert(workspaces).values({ accountId: user.id, payload, revision: 1 }).onConflictDoNothing().returning({ revision: workspaces.revision });
    if (!rows.length) return reply({ error: "Account copy changed. Reload and try again." }, 409);
    return reply({ revision: 1 });
  }
  const rows = await db.update(workspaces).set({ payload, revision: revision + 1, updatedAt: new Date() })
    .where(and(eq(workspaces.accountId, user.id), eq(workspaces.revision, revision))).returning({ revision: workspaces.revision });
  if (!rows.length) return reply({ error: "Account copy changed. Reload and try again." }, 409);
  return reply({ revision: revision + 1 });
}

