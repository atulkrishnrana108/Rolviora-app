import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { accounts } from "@/db/account-schema";
import { accountSchemaReady, identity, startSession, endSession, verifyPassword, allowAuthAttempt, sameOrigin } from "@/lib/account-server";
import { providerConfig } from "@/lib/otp-provider";

export const dynamic = "force-dynamic";
const reply = (data: unknown, status = 200) => NextResponse.json(data, { status, headers: { "Cache-Control": "no-store" } });
export async function GET() { return reply({ user: await identity(), otpConfigured: !!providerConfig() }); }
export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) return reply({ error: "Invalid request origin." }, 403);
  const body = await req.json().catch(() => ({}));
  if (!body || typeof body !== "object") return reply({ error: "Invalid request." }, 400);
  if (body.action === "logout") { await accountSchemaReady(); await endSession(); return reply({ ok: true }); }
  if (body.action !== "login") return reply({ error: "Use verified email or phone sign-in." }, 400);
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 12 || password.length > 128)
    return reply({ error: "Enter a valid email and a password of 12–128 characters." }, 400);
  if (!await allowAuthAttempt(req)) return reply({ error: "Too many attempts. Try again in 15 minutes." }, 429);
  const [existing] = await db.select().from(accounts).where(eq(accounts.email, email)).limit(1);
  if (!await verifyPassword(password, existing?.passwordHash)) return reply({ error: "Email or password is incorrect." }, 401);
  await startSession(existing.id);
  return reply({ user: { id: existing.id, email, phone: existing.phone } });
}
