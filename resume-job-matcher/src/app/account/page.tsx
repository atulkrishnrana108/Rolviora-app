"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { DRAFT_KEY, WORKSPACE_KEY, readStored, writeStored, setScope } from "@/lib/account-storage";
import { useLanguage } from "@/lib/language";
import type { Channel } from "@/lib/otp-provider";
import CountryPhoneInput from "@/components/CountryPhoneInput";
import { phoneFromInput, type CountryCode } from "@/lib/phone-input";

const field = "w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5";
const primary = "rounded-full bg-indigo-700 px-5 py-2.5 font-bold text-white disabled:opacity-50";
const secondary = "rounded-full border border-indigo-200 bg-white px-4 py-2 text-sm font-bold text-indigo-700 disabled:opacity-50";
type User = { id: string; email: string | null; phone: string | null; verified: boolean };
export default function AccountPage() {
  const { t } = useLanguage();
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
    fetch("/api/account", { cache:"no-store" }).then(r => { if (!r.ok) throw Error(); return r.json(); })
      .then(d => { setUser(d.user); setConfigured(d.otpConfigured); })
      .catch(() => setMessage("Could not check your account. Please reload.")).finally(() => setLoaded(true));
  }, []);
  function reset() { setSent(false); setToken(""); setMessage(""); setPassword(""); }
  function changeChannel(next: Channel) {
    setChannel(next); reset();
    setPhoneNumber("");
    setIdentifier(linking && !user?.verified && next === "email" ? user?.email || "" : "");
  }
  function finish(id: string, upgradedGuest = false) {
    const w = upgradedGuest ? readStored(WORKSPACE_KEY, true) : null;
    const d = upgradedGuest ? readStored(DRAFT_KEY, true) : null;
    setScope(id);
    if ((w || d) && window.confirm("Copy this browser's original guest workspace and draft into your verified account?")) {
      writeStored(WORKSPACE_KEY, w); writeStored(DRAFT_KEY, d);
      localStorage.removeItem(WORKSPACE_KEY); localStorage.removeItem(DRAFT_KEY);
    }
    window.location.assign("/account");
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
      else finish(d.user.id, d.upgradedGuest === true);
    } catch (e) { setMessage(e instanceof Error ? e.message : "Please try again."); } finally { setBusy(false); }
  }
  async function accountAction(action: "login"|"logout") {
    setBusy(true); setMessage("");
    try {
      const r = await fetch("/api/account", { method:"POST", headers:{"Content-Type":"application/json"},
        body:JSON.stringify({ action, email:identifier, password }) });
      const d = await r.json(); if (!r.ok) throw Error(d.error || "Account request failed.");
      if (action === "logout") { setScope(null); window.location.assign("/account"); }
      else finish(d.user.id);
    } catch (e) { setMessage(e instanceof Error ? e.message : "Please try again."); } finally { setBusy(false); }
  }
  function beginLink() {
    setLinking(true); setLegacy(false); setChannel("email"); setIdentifier(user?.email || ""); setPhoneNumber(""); reset();
  }
  async function sync(action: "upload"|"load") {
    setBusy(true); setMessage("");
    try {
      const r = await fetch("/api/account/workspace", { cache:"no-store" });
      const d = await r.json(); if (!r.ok) throw Error(d.error || "Could not load account copy.");
      if (action === "upload") {
        if (!window.confirm("Replace the account copy with this browser's workspace and saved resume draft?")) return;
        const payload = { workspace:readStored(WORKSPACE_KEY), resumeDraft:readStored(DRAFT_KEY) };
        const put = await fetch("/api/account/workspace", { method:"PUT", headers:{"Content-Type":"application/json"},
          body:JSON.stringify({ payload, expectedRevision:d.revision }) });
        const result = await put.json(); if (!put.ok) throw Error(result.error || "Upload failed.");
        setMessage("Account copy updated.");
      } else {
        if (!d.payload) throw Error("There is no account copy yet.");
        if (!window.confirm("Replace this browser's account workspace and saved draft with the account copy?")) return;
        writeStored(WORKSPACE_KEY,d.payload.workspace); writeStored(DRAFT_KEY,d.payload.resumeDraft);
        setMessage("Account copy loaded."); window.dispatchEvent(new Event("skillmatch-workspace"));
      }
    } catch (e) { setMessage(e instanceof Error ? e.message : "Sync failed."); } finally { setBusy(false); }
  }
  return <main className="mx-auto max-w-xl space-y-5 px-4 py-10">
    <div><p className="text-xs font-bold uppercase tracking-widest text-indigo-700">Rolviora</p>
      <h1 className="mt-2 text-3xl font-extrabold">{signedIn ? t("Account") : t("Sign in")}</h1>
      <p className="mt-2 text-slate-600">Use a code sent to your email or phone to access your private account.</p></div>
    {message && <p role="status" className="rounded-xl bg-indigo-50 p-3 text-indigo-900">{message}</p>}
    {!loaded ? <p>Checking account…</p> : signedIn && !linking ? <section className="space-y-4 rounded-3xl border border-slate-200 bg-white p-5">
      <p>Signed in as <strong>{user?.email || user?.phone}</strong></p>
      {!user?.verified && <p className="text-sm text-amber-700">Verify your existing email to upgrade this password account.</p>}
      <button className={secondary} disabled={busy} onClick={beginLink}>{user?.verified ? "Link another login method" : "Verify existing email"}</button>
      <div className="flex flex-wrap gap-2">
        <button disabled={busy} className={secondary} onClick={() => void sync("upload")}>{t("Upload this browser")}</button>
        <button disabled={busy} className={secondary} onClick={() => void sync("load")}>{t("Load account copy")}</button>
      </div>
      <Link className={secondary} href="/career">{t("Career tools")}</Link>
      <button disabled={busy} className={secondary} onClick={() => {
        if (window.confirm("Sign out and remove this account's local workspace and draft from this browser? Upload your copy first if needed.")) void accountAction("logout");
      }}>{t("Sign out")}</button>
    </section> : <section className="space-y-4 rounded-3xl border border-slate-200 bg-white p-5">
      {linking && <h2 className="text-xl font-bold">{user?.verified ? "Link another login method" : "Verify existing email"}</h2>}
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
    <p className="text-sm text-slate-600">Your reports and saved jobs are available to the signed-in account. Workspace sync is manual. If you sign in to an existing account, guest reports are not merged.</p>
  </main>;
}

