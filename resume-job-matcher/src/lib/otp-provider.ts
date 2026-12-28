import { createHash } from "node:crypto";
export type Channel = "email" | "phone";
export function normalizeIdentifier(channel: unknown, value: unknown): string | null {
  if ((channel !== "email" && channel !== "phone") || typeof value !== "string") return null;
  const v = value.trim();
  if (channel === "email") return v.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? v.toLowerCase() : null;
  const phone = v.replace(/[\s()-]/g, "");
  return /^\+[1-9]\d{7,14}$/.test(phone) ? phone : null;
}
export function providerConfig() {
  try {
    const url = new URL(process.env.SUPABASE_AUTH_URL || "");
    const localTest = process.env.USE_LOCAL_DB === "1" && url.hostname === "127.0.0.1" && url.protocol === "http:";
    const key = process.env.SUPABASE_AUTH_ANON_KEY;
    if ((!localTest && url.protocol !== "https:") || url.username || url.password || url.pathname !== "/" || url.search || url.hash || !key) return null;
    return { origin: url.origin, key };
  } catch { return null; }
}
export const identifierDigest = (v: string) => createHash("sha256").update(v).digest("hex");
export async function providerRequest(path: "/otp" | "/verify", body: Record<string, unknown>) {
  const config = providerConfig();
  if (!config) throw Error("Sign-in verification is not configured yet.");
  const response = await fetch(config.origin + "/auth/v1" + path, {
    method: "POST", headers: { apikey: config.key, "Content-Type": "application/json" },
    body: JSON.stringify(body), cache: "no-store", redirect: "error", signal: AbortSignal.timeout(15000),
  });
  const data = await response.json().catch(() => ({}));
  return { ok: response.ok, status: response.status, data: data as Record<string, unknown>, issuer: config.origin };
}

