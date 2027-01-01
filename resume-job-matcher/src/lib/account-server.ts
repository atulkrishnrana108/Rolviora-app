import { createHash, randomBytes, randomUUID, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { cookies } from "next/headers";
import type { NextRequest } from "next/server";
import { and, eq, gt, sql } from "drizzle-orm";
import { db, dbReady } from "@/db";
import { accounts, sessions, owners, privateSaved, authLimits } from "@/db/account-schema";

const derive = promisify(scrypt);
const cookieName = "rolviora_session";
const lifetime = 30 * 24 * 60 * 60;
let ready: Promise<void> | undefined;
const ddl = [
  "CREATE TABLE IF NOT EXISTS rolviora_accounts (id uuid PRIMARY KEY, email text UNIQUE, password_hash text, created_at timestamptz NOT NULL DEFAULT now())",
  "CREATE TABLE IF NOT EXISTS rolviora_sessions (token_hash text PRIMARY KEY, account_id uuid NOT NULL REFERENCES rolviora_accounts(id) ON DELETE CASCADE, expires_at timestamptz NOT NULL)",
  "CREATE TABLE IF NOT EXISTS rolviora_analysis_owners (analysis_id uuid PRIMARY KEY REFERENCES analyses(id) ON DELETE CASCADE, account_id uuid NOT NULL REFERENCES rolviora_accounts(id) ON DELETE CASCADE)",
  "CREATE INDEX IF NOT EXISTS rolviora_owner_account_idx ON rolviora_analysis_owners(account_id)",
  "CREATE TABLE IF NOT EXISTS rolviora_saved_jobs (account_id uuid NOT NULL REFERENCES rolviora_accounts(id) ON DELETE CASCADE, job_id uuid NOT NULL REFERENCES jobs(id) ON DELETE CASCADE, created_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(account_id,job_id))",
  "CREATE TABLE IF NOT EXISTS rolviora_workspaces (account_id uuid PRIMARY KEY REFERENCES rolviora_accounts(id) ON DELETE CASCADE, payload jsonb NOT NULL, revision integer NOT NULL, updated_at timestamptz NOT NULL DEFAULT now())",
  "CREATE TABLE IF NOT EXISTS rolviora_auth_limits (key text PRIMARY KEY, count integer NOT NULL, window_start timestamptz NOT NULL)",
  "ALTER TABLE rolviora_accounts ADD COLUMN IF NOT EXISTS phone text",
  "ALTER TABLE rolviora_accounts ADD COLUMN IF NOT EXISTS verified boolean NOT NULL DEFAULT false",
  "CREATE UNIQUE INDEX IF NOT EXISTS rolviora_accounts_phone_unique ON rolviora_accounts(phone)",
  "CREATE TABLE IF NOT EXISTS rolviora_auth_links (issuer text NOT NULL, subject text NOT NULL, account_id uuid NOT NULL REFERENCES rolviora_accounts(id) ON DELETE CASCADE, PRIMARY KEY(issuer, subject))"
];
export function accountSchemaReady() {
  if (!ready) ready = (async () => {
    await dbReady;
    const check = await db.execute(sql.raw("SELECT to_regclass('rolviora_accounts') IS NOT NULL AND to_regclass('rolviora_sessions') IS NOT NULL AND to_regclass('rolviora_analysis_owners') IS NOT NULL AND to_regclass('rolviora_saved_jobs') IS NOT NULL AND to_regclass('rolviora_workspaces') IS NOT NULL AND to_regclass('rolviora_auth_limits') IS NOT NULL AND to_regclass('rolviora_auth_links') IS NOT NULL AS ready"));
    if (check.rows[0]?.ready === true) return;
    if (process.env.USE_LOCAL_DB === "1") {
      for (const statement of ddl) await db.execute(sql.raw(statement));
    } else {
      await db.transaction(async tx => {
        await tx.execute(sql.raw("SELECT pg_advisory_xact_lock(742918603)"));
        for (const statement of ddl) await tx.execute(sql.raw(statement));
      });
    }
  })().catch(e => { ready = undefined; throw e; });
  return ready;
}
const digest = (value: string) => createHash("sha256").update(value).digest("hex");
export const validId = (id: unknown): id is string => typeof id === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
export function sameOrigin(req: Request) {
  const origin = req.headers.get("origin");
  if (!origin) return false;
  try { return new URL(origin).host === req.headers.get("host"); } catch { return false; }
}
export async function identity() {
  const token = (await cookies()).get(cookieName)?.value;
  if (!token || !/^[a-f0-9]{64}$/.test(token)) return null;
  await accountSchemaReady();
  const [row] = await db.select({ id: accounts.id, email: accounts.email, phone: accounts.phone, verified: accounts.verified, expiresAt: sessions.expiresAt }).from(sessions)
    .innerJoin(accounts, eq(sessions.accountId, accounts.id))
    .where(and(eq(sessions.tokenHash, digest(token)), gt(sessions.expiresAt, new Date()))).limit(1);
  if (!row) return null;
  const { expiresAt, ...user } = row;
  return { ...user, recent: expiresAt.getTime() - Date.now() > (lifetime - 600) * 1000 };
}
export async function startSession(id: string) {
  const jar = await cookies();
  const old = jar.get(cookieName)?.value;
  const token = randomBytes(32).toString("hex");
  await db.insert(sessions).values({ tokenHash: digest(token), accountId: id, expiresAt: new Date(Date.now() + lifetime * 1000) });
  if (old) await db.delete(sessions).where(eq(sessions.tokenHash, digest(old)));
  jar.set(cookieName, token, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: lifetime });
}
export async function endSession() {
  const jar = await cookies();
  const token = jar.get(cookieName)?.value;
  if (token) await db.delete(sessions).where(eq(sessions.tokenHash, digest(token)));
  jar.delete(cookieName);
}
export async function ensureIdentity() {
  const current = await identity();
  if (current) return current;
  await accountSchemaReady();
  const id = randomUUID();
  await db.insert(accounts).values({ id });
  await startSession(id);
  return { id, email: null, phone: null, verified: false, recent: true };
}
export async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const key = await derive(password, salt, 64) as Buffer;
  return salt + ":" + key.toString("hex");
}
export async function verifyPassword(password: string, hash: string | null | undefined) {
  const [salt, hex] = (hash || "").split(":");
  const good = !!salt && !!hex && /^[0-9a-f]{128}$/.test(hex);
  const key = await derive(password, good ? salt : "00000000000000000000000000000000", 64) as Buffer;
  return good && timingSafeEqual(key, Buffer.from(hex, "hex"));
}
export async function allowAuthAttempt(req: NextRequest, purpose = "auth") {
  await accountSchemaReady();
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const key = digest(purpose + ":" + ip);
  const now = new Date();
  const cutoff = new Date(Date.now() - 15 * 60 * 1000);
  const [row] = await db.insert(authLimits).values({ key, count: 1, windowStart: now }).onConflictDoUpdate({
    target: authLimits.key,
    set: {
      count: sql`CASE WHEN ${authLimits.windowStart} < ${cutoff} THEN 1 ELSE ${authLimits.count} + 1 END`,
      windowStart: sql`CASE WHEN ${authLimits.windowStart} < ${cutoff} THEN ${now} ELSE ${authLimits.windowStart} END`,
    },
  }).returning({ count: authLimits.count });
  return row.count <= 15;
}
export async function ownsAnalysis(id: unknown) {
  if (!validId(id)) return false;
  const user = await identity();
  if (!user?.verified) return false;
  const [row] = await db.select({ id: owners.analysisId }).from(owners)
    .where(and(eq(owners.analysisId, id), eq(owners.accountId, user.id))).limit(1);
  return !!row;
}
export async function savedIds() {
  const user = await identity();
  if (!user) return new Set<string>();
  const rows = await db.select({ id: privateSaved.jobId }).from(privateSaved).where(eq(privateSaved.accountId, user.id));
  return new Set(rows.map(r => r.id));
}

