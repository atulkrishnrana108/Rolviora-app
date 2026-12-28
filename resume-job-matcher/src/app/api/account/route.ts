import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { accounts } from "@/db/account-schema";
import { accountSchemaReady, identity, startSession, endSession, hashPassword, verifyPassword, allowAuthAttempt, sameOrigin } from "@/lib/account-server";

export const dynamic = "force-dynamic";
const reply = (data: unknown, status = 200) => NextResponse.json(data, { status, headers: { "Cache-Control": "no-store" } });
export async function GET() { return reply({ user: await identity() }); }
export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) return reply({ error: "Invalid request origin." }, 403);
  const body = await req.json().catch(() => ({}));
  if (body.action === "logout") { await accountSchemaReady(); await endSession(); return reply({ ok: true }); }
  if (body.action !== "login" && body.action !== "register") return reply({ error: "Invalid action." }, 400);
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 12 || password.length > 128)
    return reply({ error: "Enter a valid email and a password of 12–128 characters." }, 400);
  if (!await allowAuthAttempt(req)) return reply({ error: "Too many attempts. Try again in 15 minutes." }, 429);
  const [existing] = await db.select().from(accounts).where(eq(accounts.email, email)).limit(1);
  if (body.action === "login") {
    if (!await verifyPassword(password, existing?.passwordHash)) return reply({ error: "Email or password is incorrect." }, 401);
    await startSession(existing.id);
    return reply({ user: { id: existing.id, email } });
  }
  if (existing) return reply({ error: "This email is already registered. Please sign in." }, 409);
  const passwordHash = await hashPassword(password);
  const current = await identity();
  try {
    let id: string;
    if (current && !current.email) {
      id = current.id;
      await db.update(accounts).set({ email, passwordHash }).where(eq(accounts.id, id));
    } else {
      const { randomUUID } = await import("node:crypto");
      id = randomUUID();
      await db.insert(accounts).values({ id, email, passwordHash });
    }
    await startSession(id);
    return reply({ user: { id, email } }, 201);
  } catch (e) {
    if ((e as { cause?: { code?: string }; code?: string }).code === "23505" ||
        (e as { cause?: { code?: string } }).cause?.code === "23505")
      return reply({ error: "This email is already registered. Please sign in." }, 409);
    throw e;
  }
}

