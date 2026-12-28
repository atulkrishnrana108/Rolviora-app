import { NextRequest, NextResponse } from "next/server";
import { and, eq, sql } from "drizzle-orm";
import { randomUUID } from "node:crypto";
import { db } from "@/db";
import { accounts, authLinks, authLimits, sessions } from "@/db/account-schema";
import { accountSchemaReady, allowAuthAttempt, identity, sameOrigin, startSession } from "@/lib/account-server";
import { normalizeIdentifier, providerConfig, providerRequest, identifierDigest, type Channel } from "@/lib/otp-provider";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
const reply = (data: unknown, status = 200) => NextResponse.json(data, { status, headers: { "Cache-Control": "no-store" } });

async function allowSend(issuer: string, channel: Channel, identifier: string) {
  const key = identifierDigest("otp-send:" + issuer + ":" + channel + ":" + identifier);
  const now = new Date(), cutoff = new Date(Date.now() - 60_000);
  const [row] = await db.insert(authLimits).values({ key, count: 1, windowStart: now }).onConflictDoUpdate({
    target: authLimits.key,
    set: { count: 1, windowStart: now },
    setWhere: sql`${authLimits.windowStart} < ${cutoff}`,
  }).returning({ key: authLimits.key });
  return !!row;
}
export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) return reply({ error: "Invalid request origin." }, 403);
  if (!providerConfig()) return reply({ error: "Email and phone verification are not configured yet." }, 503);
  if (Number(req.headers.get("content-length") || 0) > 4096) return reply({ error: "Request too large." }, 413);
  const raw = await req.text();
  if (raw.length > 4096) return reply({ error: "Request too large." }, 413);
  let body: { action?: unknown; channel?: unknown; identifier?: unknown; token?: unknown; link?: unknown };
  try { body = JSON.parse(raw); } catch { return reply({ error: "Invalid request." }, 400); }
  if (!body || (body.action !== "send" && body.action !== "verify") || (body.channel !== "email" && body.channel !== "phone"))
    return reply({ error: "Invalid request." }, 400);
  const channel = body.channel, identifier = normalizeIdentifier(channel, body.identifier);
  if (!identifier) return reply({ error: channel === "email" ? "Enter a valid email." : "Enter a phone number with country code, for example +919876543210." }, 400);
  if (body.action === "verify" && (typeof body.token !== "string" || !/^\d{6,10}$/.test(body.token)))
    return reply({ error: "Enter the verification code." }, 400);
  if (!await allowAuthAttempt(req)) return reply({ error: "Too many attempts. Try again later." }, 429);
  const config = providerConfig()!;
  const current = await identity();
  const linking = body.link === true;
  if (linking && (!current || (!current.email && !current.phone) || !current.recent))
    return reply({ error: "Sign in again before linking another login method." }, 403);
  if (linking && !current!.verified && (channel !== "email" || identifier !== current!.email))
    return reply({ error: "First verify the email on your existing password account." }, 400);
  if (linking && current![channel] && current![channel] !== identifier)
    return reply({ error: "This account already has a login method of that type." }, 409);
  if (body.action === "send") {
    if (!await allowSend(config.origin, channel, identifier)) return reply({ error: "Wait 60 seconds before requesting another code." }, 429);
    try {
      const result = await providerRequest("/otp", { [channel]: identifier, create_user: true, ...(channel === "phone" ? { channel: "sms" } : {}) });
      if (!result.ok) return reply({ error: result.status === 429 ? "Too many requests. Try again later." : "Could not send the code. Check the address or try later." }, result.status === 429 ? 429 : 502);
      return reply({ ok: true });
    } catch { return reply({ error: "Verification service is unavailable. Try again later." }, 502); }
  }
  let verified;
  try { verified = await providerRequest("/verify", { [channel]: identifier, token: body.token, type: channel === "email" ? "email" : "sms" }); }
  catch { return reply({ error: "Verification service is unavailable. Try again later." }, 502); }
  if (!verified.ok) return reply({ error: "Code could not be verified. Request a new code if it expired." }, verified.status === 429 ? 429 : 400);
  const user = verified.data.user as Record<string, unknown> | undefined;
  const subject = user?.id;
  const providerIdentifier = user?.[channel];
  const returned = normalizeIdentifier(channel, channel === "phone" && typeof providerIdentifier === "string" && /^\d+$/.test(providerIdentifier)
    ? "+" + providerIdentifier : providerIdentifier);
  const confirmed = channel === "email" ? user?.email_confirmed_at : user?.phone_confirmed_at;
  if (typeof subject !== "string" || !subject || subject.length > 128 || returned !== identifier || !confirmed)
    return reply({ error: "The verification provider did not confirm this identity." }, 502);
  await accountSchemaReady();
  const [link] = await db.select().from(authLinks).where(and(eq(authLinks.issuer, verified.issuer), eq(authLinks.subject, subject))).limit(1);
  if (link) {
    if (linking && link.accountId !== current!.id) return reply({ error: "This login method belongs to another account. Accounts were not merged." }, 409);
    if (!linking && current && (current.email || current.phone) && current.id !== link.accountId)
      return reply({ error: "Sign out before using a different account." }, 409);
    if (linking) {
      try {
        await db.update(accounts).set({ [channel]: identifier }).where(eq(accounts.id, current!.id));
      } catch (e) {
        const code = (e as { code?: string; cause?: { code?: string } }).code || (e as { cause?: { code?: string } }).cause?.code;
        if (code === "23505") return reply({ error: "This login method belongs to another account." }, 409);
        throw e;
      }
    }
    await startSession(link.accountId);
    const [account] = await db.select({ id: accounts.id, email: accounts.email, phone: accounts.phone }).from(accounts).where(eq(accounts.id, link.accountId)).limit(1);
    return reply({ user: account });
  }
  if (!linking && current && (current.email || current.phone))
    return reply({ error: "Sign out to use a different account, or use Link another method in Account." }, 409);
  const [collision] = await db.select({ id: accounts.id }).from(accounts)
    .where(channel === "email" ? eq(accounts.email, identifier) : eq(accounts.phone, identifier)).limit(1);
  if (collision && (!linking || collision.id !== current!.id))
    return reply({ error: "An account already uses this identifier. Sign in with its existing password first, then verify it from Account." }, 409);
  const id = linking ? current!.id : current?.id || randomUUID();
  try {
    await db.transaction(async tx => {
      if (current && id === current.id) {
        await tx.update(accounts).set({ [channel]: identifier, verified: true, passwordHash: null }).where(eq(accounts.id, id));
        if (linking && !current.verified) await tx.delete(sessions).where(eq(sessions.accountId, id));
      } else {
        await tx.insert(accounts).values({ id, [channel]: identifier, verified: true });
      }
      await tx.insert(authLinks).values({ issuer: verified.issuer, subject, accountId: id });
    });
  } catch (e) {
    const code = (e as { code?: string; cause?: { code?: string } }).code || (e as { cause?: { code?: string } }).cause?.code;
    if (code === "23505") return reply({ error: "This login method is already linked. Sign in again." }, 409);
    throw e;
  }
  await startSession(id);
  const [account] = await db.select({ id: accounts.id, email: accounts.email, phone: accounts.phone }).from(accounts).where(eq(accounts.id, id)).limit(1);
  return reply({ user: account, upgradedGuest: !!current && !current.email && !current.phone && id === current.id });
}

