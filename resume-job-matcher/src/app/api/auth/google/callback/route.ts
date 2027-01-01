import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { and, eq } from "drizzle-orm";
import { randomUUID } from "node:crypto";
import { db } from "@/db";
import { accounts, authLinks } from "@/db/account-schema";
import { accountSchemaReady, identity, startSession } from "@/lib/account-server";
import { exchangeGoogleCode, googleCookie, safeReturn } from "@/lib/google-login";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET(req: NextRequest) {
  const jar = await cookies();
  const raw = jar.get(googleCookie)?.value;
  jar.set(googleCookie, "", { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 0 });
  let flow: { verifier?: string; next?: string; linkId?: string | null } = {};
  try { if (raw) flow = JSON.parse(Buffer.from(raw, "base64url").toString("utf8")); } catch { /* Invalid flow. */ }
  const next = safeReturn(flow.next);
  const redirect = (path: string) => new NextResponse(null, { status: 303, headers: { Location: path, "Cache-Control": "no-store" } });
  const fail = (reason: string) => redirect("/account?google_error=" + reason + "&next=" + encodeURIComponent(next));
  const code = req.nextUrl.searchParams.get("code");
  if (!code || !flow.verifier || !/^[A-Za-z0-9_-]{43}$/.test(flow.verifier)) return fail("cancelled");
  try {
    const google = await exchangeGoogleCode(code, flow.verifier);
    await accountSchemaReady();
    const current = await identity();
    if (flow.linkId && (!current?.verified || current.id !== flow.linkId || !current.recent)) return fail("recent");
    if (!flow.linkId && (current?.email || current?.phone)) return fail("signed_in");
    const [link] = await db.select().from(authLinks).where(and(eq(authLinks.issuer, google.issuer), eq(authLinks.subject, google.subject))).limit(1);
    if (link && flow.linkId && link.accountId !== flow.linkId) return fail("conflict");
    let id = link?.accountId;
    let created = false;
    if (!id) {
      const [existing] = await db.select({ id: accounts.id }).from(accounts).where(eq(accounts.email, google.email)).limit(1);
      if (existing && existing.id !== flow.linkId) return fail("link_required");
      id = flow.linkId || current?.id || randomUUID();
      created = !flow.linkId;
      const accountId = id;
      await db.transaction(async tx => {
        if (current && current.id === accountId) {
          await tx.update(accounts).set({ ...(current.email ? {} : { email: google.email }), verified: true }).where(eq(accounts.id, accountId));
        } else {
          await tx.insert(accounts).values({ id: accountId, email: google.email, verified: true });
        }
        await tx.insert(authLinks).values({ issuer: google.issuer, subject: google.subject, accountId });
      });
    }
    await startSession(id);
    return redirect("/account?google=" + (created ? "created" : "done") + "&next=" + encodeURIComponent(flow.linkId ? "/account" : next));
  } catch { return fail("failed"); }
}
