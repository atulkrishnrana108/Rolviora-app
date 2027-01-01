"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { DRAFT_KEY, WORKSPACE_KEY, readStored, writeStored, setScope } from "@/lib/account-storage";
import { useLanguage } from "@/lib/language";
import type { Channel } from "@/lib/otp-provider";
import CountryPhoneInput from "@/components/CountryPhoneInput";
import { phoneFromInput, type CountryCode } from "@/lib/phone-input";
import { flushPrivateSync } from "@/lib/private-sync-client";
import { Sparkles, ShieldCheck } from "lucide-react";
import GoogleLoginButton from "@/components/GoogleLoginButton";
import { useAccountAccess } from "@/lib/account-access";

const field = "w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5";
const primary = "rounded-full bg-indigo-700 px-5 py-2.5 font-bold text-white disabled:opacity-50";
const secondary = "rounded-full border border-indigo-200 bg-white px-4 py-2 text-sm font-bold text-indigo-700 disabled:opacity-50";
type User = { id: string; email: string | null; phone: string | null; verified: boolean };
export default function AccountPage() {
  const { t } = useLanguage();
  const verifiedAccess = useAccountAccess();
  const [user,setUser] = useState<User | null>(null);
  const [loaded,setLoaded] = useState(false);
  const [configured,setConfigured] = useState(false);
  const [channel,setChannel] = useState<Channel>("email");
  const [identifier,setIdentifier] = useState("");
  const [country,setCountry] = useState<CountryCode>("IN");
  const [phoneNumber,setPhoneNumber] = useState("");
  const [token,setToken] = useState("");
  const [sent,setSent] = useState(false);
  const [legacy,setLegacy] = useState(false);
  const [password,setPassword] = useState("");
  const [linking,setLinking] = useState(false);
  const [busy,setBusy] = useState(false);
  const [message,setMessage] = useState("");
  const signedIn = !!(user?.email || user?.phone);
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const error = params.get("google_error");
    if (error) setMessage(({ unavailable:"Google login is not configured yet.", recent:"Sign in again before linking Google.",
      signed_in:"Sign out before switching accounts.", conflict:"This Google login belongs to another account.",
      link_required:"An account already uses this email. Sign in with your existing method, then link Google in Account.",
      cancelled:"Google sign-in was cancelled or expired. Please try again.", failed:"Google sign-in could not be completed. Please try again."
    } as Record<string,string>)[error] || "Google sign-in could not be completed.");
    fetch("/api/account", { cache:"no-store" }).then(r => { if (!r.ok) throw Error(); return r.json(); })
      .then(d => { setUser(d.user); setConfigured(d.otpConfigured); })
      .catch(() => setMessage("Could not check your account. Please reload.")).finally(() => setLoaded(true));
  }, []);
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (!verifiedAccess || !user?.verified || !params.has("google")) return;
    const next = params.get("next") || "/";
    let target = "/";
    try {
      const url = new URL(next, window.location.origin);
      if (next.startsWith("/") && !next.startsWith("//") && !next.includes("\\") && url.origin === window.location.origin && !url.pathname.startsWith("/api/"))
        target = url.pathname + url.search + url.hash;
    } catch { /* Use home. */ }
    window.location.replace(target);
  }, [verifiedAccess, user]);
  function reset() { setSent(false); setToken(""); setMessage(""); setPassword(""); }
  function changeChannel(next: Channel) {
    setChannel(next); reset();
    setPhoneNumber("");
    setIdentifier(linking && !user?.verified && next === "email" ? user?.email || "" : "");
  }
  function finish(id: string, upgradedGuest = false, stayOnAccount = false) {
    const w = upgradedGuest ? readStored(WORKSPACE_KEY, true) : null;
    const d = upgradedGuest ? readStored(DRAFT_KEY, true) : null;
    setScope(id);
    if ((w || d) && window.confirm("Copy this browser's original guest workspace and draft into your verified account?")) {
      writeStored(WORKSPACE_KEY, w); writeStored(DRAFT_KEY, d);
      localStorage.removeItem(WORKSPACE_KEY); localStorage.removeItem(DRAFT_KEY);
    }
    const next = new URLSearchParams(window.location.search).get("next");
    let safeNext: string | null = null;
    if (next?.startsWith("/") && !next.startsWith("//") && !next.includes("\\")) {
      try {
        const target = new URL(next, window.location.origin);
        if (target.origin === window.location.origin && !target.pathname.startsWith("/account"))
          safeNext = target.pathname + target.search + target.hash;
      } catch { /* Ignore invalid return addresses. */ }
    }
    window.location.assign(safeNext || (stayOnAccount ? "/account" : "/"));
  }
  async function otp(action: "send"|"verify") {
    const target = channel === "phone" && action === "send" ? phoneFromInput(phoneNumber, country) : identifier;
    if (!target) { setMessage("Enter a valid phone number for the selected country."); return; }
    setBusy(true); setMessage("");
    try {
      const r = await fetch("/api/account/otp", { method:"POST", headers:{"Content-Type":"application/json"},
        body:JSON.stringify({ action, channel, identifier:target, token, link:linking }) });
      const d = await r.json(); if (!r.ok) throw Error(d.error || "Verification failed.");
      if (action === "send") { setIdentifier(target); setSent(true); setMessage("Code sent. Check your " + (channel === "email" ? "email." : "messages.")); }
      else finish(d.user.id, d.upgradedGuest === true, linking);
    } catch (e) { setMessage(e instanceof Error ? e.message : "Please try again."); } finally { setBusy(false); }
  }
  async function accountAction(action: "login"|"logout") {
    setBusy(true); setMessage("");
    try {
      const r = await fetch("/api/account", { method:"POST", headers:{"Content-Type":"application/json"},
        body:JSON.stringify({ action, email:identifier, password }) });
      const d = await r.json(); if (!r.ok) throw Error(d.error || "Account request failed.");
      if (action === "logout") { setScope(null); window.location.assign("/account"); }
      else finish(d.user.id, false, true);
    } catch (e) { setMessage(e instanceof Error ? e.message : "Please try again."); } finally { setBusy(false); }
  }
  function beginLink() {
    setLinking(true); setLegacy(false); setChannel("email"); setIdentifier(user?.email || ""); setPhoneNumber(""); reset();
  }
  async function signOut() {
    setBusy(true);
    const synced = user?.verified ? await flushPrivateSync() : false;
    if (!synced && !window.confirm("Your local workspace or draft may not be synced. Sign out and remove this browser's account copy anyway?")) {
      setBusy(false); return;
    }
    await accountAction("logout");
  }
  return <main className={user?.verified ? "mx-auto max-w-xl space-y-5 px-4 py-10" :
    "flex min-h-screen items-center justify-center bg-gradient-to-br from-indigo-100 via-slate-50 to-violet-100 px-4 py-10"}>
    <div className={user?.verified ? "space-y-5" : "w-full max-w-md space-y-5 rounded-[2rem] border border-white bg-white/90 p-6 shadow-xl sm:p-8"}>
    {!user?.verified && <div className="flex items-center gap-3">
      <span className="grid h-11 w-11 place-items-center rounded-2xl bg-indigo-700 text-white"><Sparkles size={23}/></span>
      <span className="text-xl font-extrabold tracking-tight">Rolviora</span>
    </div>}
    <div><p className="text-xs font-bold uppercase tracking-widest text-indigo-700">Rolviora</p>
      <h1 className="mt-2 text-3xl font-extrabold">{signedIn ? t("Account") : "Sign in to continue"}</h1>
      <p className="mt-2 text-slate-600">Use a code sent to your email or phone to access your private account.</p></div>
    {message && <p role="status" className="rounded-xl bg-indigo-50 p-3 text-indigo-900">{message}</p>}
    {!loaded ? <p>Checking account…</p> : signedIn && !linking ? <section className="space-y-4 rounded-3xl border border-slate-200 bg-white p-5">
      <p>Signed in as <strong>{user?.email || user?.phone}</strong></p>
      {!user?.verified && <p className="text-sm text-amber-700">Verify your existing email to upgrade this password account.</p>}
      <button className={secondary} disabled={busy} onClick={beginLink}>{user?.verified ? "Link another login method" : "Verify existing email"}</button>
      {user?.verified && <GoogleLoginButton link/>}
      <Link className={secondary} href="/career">{t("Career tools")}</Link>
      <button disabled={busy} className={secondary} onClick={() => void signOut()}>{t("Sign out")}</button>
    </section> : <section className="space-y-4 rounded-3xl border border-slate-200 bg-white p-5">
      {linking && <h2 className="text-xl font-bold">{user?.verified ? "Link another login method" : "Verify existing email"}</h2>}
      {!linking && <><GoogleLoginButton/><div className="flex items-center gap-3 text-xs text-slate-500"><span className="h-px flex-1 bg-slate-200"/> or use a code <span className="h-px flex-1 bg-slate-200"/></div></>}
      {!configured && <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">Email and phone codes are not configured yet. Existing password accounts can still sign in.</p>}
      {legacy && !linking ? <form className="space-y-3" onSubmit={e => { e.preventDefault(); void accountAction("login"); }}>
        <h2 className="font-bold">Existing password account</h2>
        <label className="block">Email<input className={field} type="email" autoComplete="email" required value={identifier} onChange={e => setIdentifier(e.target.value)}/></label>
        <label className="block">Password<input className={field} type="password" autoComplete="current-password" minLength={12} maxLength={128} required value={password} onChange={e => setPassword(e.target.value)}/></label>
        <button disabled={busy} className={primary}>Sign in with password</button>
        <button type="button" className={secondary} onClick={() => { setLegacy(false); setIdentifier(""); reset(); }}>Use a code instead</button>
      </form> : <form className="space-y-4" onSubmit={e => { e.preventDefault(); void otp(sent ? "verify" : "send"); }}>
        {(!linking || user?.verified) && <div className="flex gap-2" role="group" aria-label="Login method">
          {(["email","phone"] as const).map(c => <button type="button" key={c} aria-pressed={channel === c} disabled={sent}
            className={channel === c ? primary : secondary} onClick={() => changeChannel(c)}>{c === "email" ? "Email" : "Phone"}</button>)}
        </div>}
        {channel === "email" ? <label className="block font-bold">Email address
          <input className={field+" mt-1 font-normal"} type="email" autoComplete="email" placeholder="you@example.com" required value={identifier}
            readOnly={sent || (linking && !user?.verified)} onChange={e => setIdentifier(e.target.value)}/></label>
          : <CountryPhoneInput country={country} number={phoneNumber} onCountryChange={setCountry} onNumberChange={setPhoneNumber} disabled={sent}/>}
        {sent && <label className="block font-bold">Verification code<input className={field+" mt-1 font-normal"} inputMode="numeric"
          autoComplete="one-time-code" pattern="[0-9]{6,10}" maxLength={10} required value={token} onChange={e => setToken(e.target.value.replace(/\D/g,""))}/></label>}
        <button disabled={busy || !configured} className={primary}>{sent ? "Verify and continue" : "Send code"}</button>
        {sent && <button type="button" className={secondary} disabled={busy} onClick={() => { setSent(false); setToken(""); setMessage("Request a new code when ready."); }}>Change or resend code</button>}
      </form>}
      {linking ? <button className={secondary} onClick={() => { setLinking(false); reset(); }}>Cancel</button> :
        !legacy && <button className={secondary} onClick={() => { setLegacy(true); setIdentifier(""); reset(); }}>Existing password account</button>}
    </section>}
    <p className="text-sm text-slate-600">Your reports and saved jobs belong to your account. Saved workspace changes and resume drafts sync automatically when connected. Unsaved editor changes are not synced.</p>
    {!user?.verified && <p className="flex items-start gap-2 text-sm text-slate-600"><ShieldCheck size={18} className="shrink-0"/> Verify your email or phone to access your private workspace.</p>}
    </div>
  </main>;
}

