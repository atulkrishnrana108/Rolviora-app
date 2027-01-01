import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { identity, sameOrigin } from "@/lib/account-server";
import { providerConfig } from "@/lib/otp-provider";
import { googleCookie, googleAuthorizeUrl, makeGoogleFlow, safeReturn } from "@/lib/google-login";

export const runtime = "nodejs";
export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) return new NextResponse("Invalid origin", { status: 403 });
  const origin = req.headers.get("origin")!;
  const site = new URL(origin);
  if (site.protocol !== "https:" && !(process.env.NODE_ENV !== "production" && ["localhost", "127.0.0.1"].includes(site.hostname)))
    return new NextResponse("HTTPS is required", { status: 400 });
  const form = await req.formData();
  const next = safeReturn(form.get("next"));
  const linking = form.get("link") === "1";
  const current = await identity();
  const fail = (reason: string) => NextResponse.redirect(new URL("/account?google_error=" + reason + "&next=" + encodeURIComponent(next), site), 303);
  if (!providerConfig()) return fail("unavailable");
  if (linking && (!current?.verified || !current.recent)) return fail("recent");
  if (!linking && (current?.email || current?.phone)) return fail("signed_in");
  const { verifier, challenge } = makeGoogleFlow();
  const jar = await cookies();
  jar.set(googleCookie, Buffer.from(JSON.stringify({ verifier, next, linkId: linking ? current!.id : null })).toString("base64url"), {
    httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 600,
  });
  return NextResponse.redirect(googleAuthorizeUrl(providerConfig()!.origin, challenge, new URL("/api/auth/google/callback", site).href), 303);
}
