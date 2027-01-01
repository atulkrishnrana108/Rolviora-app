import { createHash, randomBytes } from "node:crypto";
import { providerConfig } from "@/lib/otp-provider";

export const googleCookie = process.env.NODE_ENV === "production" ? "__Host-rolviora_google" : "rolviora_google";
export function safeReturn(value: unknown) {
  if (typeof value !== "string" || !value.startsWith("/") || value.startsWith("//") || value.includes("\\") || value.length > 1000) return "/";
  try {
    const url = new URL(value, "https://local.invalid");
    if (url.origin !== "https://local.invalid" || url.pathname.startsWith("/api/") || url.pathname.startsWith("/account")) return "/";
    return url.pathname + url.search + url.hash;
  } catch { return "/"; }
}
export function makeGoogleFlow() {
  const verifier = randomBytes(32).toString("base64url");
  const challenge = createHash("sha256").update(verifier).digest("base64url");
  return { verifier, challenge };
}
export function googleAuthorizeUrl(origin: string, challenge: string, callback: string) {
  const url = new URL("/auth/v1/authorize", origin);
  url.search = new URLSearchParams({ provider: "google", redirect_to: callback, code_challenge: challenge, code_challenge_method: "s256" }).toString();
  return url;
}
export async function exchangeGoogleCode(code: string, verifier: string) {
  const config = providerConfig();
  if (!config) throw Error("Google login is not configured.");
  const response = await fetch(config.origin + "/auth/v1/token?grant_type=pkce", {
    method: "POST", headers: { apikey: config.key, "Content-Type": "application/json" },
    body: JSON.stringify({ auth_code: code, code_verifier: verifier }), cache: "no-store", redirect: "error", signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw Error("Google sign-in could not be verified.");
  const data = await response.json();
  const user = data.user;
  const google = Array.isArray(user?.identities) && user.identities.some((i: { provider?: string }) => i.provider === "google");
  if (!google || typeof user?.id !== "string" || !/^[a-zA-Z0-9-]{1,128}$/.test(user.id) ||
      typeof user.email !== "string" || !user.email_confirmed_at) throw Error("Google did not confirm this email.");
  const email = user.email.trim().toLowerCase();
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw Error("Invalid Google email.");
  return { issuer: config.origin, subject: user.id as string, email };
}
