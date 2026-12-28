"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { DRAFT_KEY, WORKSPACE_KEY, readStored, writeStored, setScope } from "@/lib/account-storage";
import { useLanguage } from "@/lib/language";
const field = "w-full rounded-xl border border-slate-300 bg-white px-3 py-2";
const button = "rounded-full bg-indigo-700 px-5 py-2 font-bold text-white disabled:opacity-50";
const secondary = "rounded-full border border-indigo-200 bg-white px-4 py-2 text-sm font-bold text-indigo-700";
type User = { id: string; email: string | null };
export default function AccountPage() {
  const { t } = useLanguage();
  const [user,setUser] = useState<User | null>(null);
  const [mode,setMode] = useState<"login"|"register">("login");
  const [email,setEmail] = useState("");
  const [password,setPassword] = useState("");
  const [message,setMessage] = useState("");
  const [busy,setBusy] = useState(false);
  useEffect(() => { fetch("/api/account", { cache:"no-store" }).then(r => r.json()).then(d => setUser(d.user)).catch(() => setMessage("Could not check your account.")); }, []);
  async function auth(action: "login"|"register"|"logout") {
    setBusy(true); setMessage("");
    try {
      const r = await fetch("/api/account", { method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({ action, email, password }) });
      const d = await r.json(); if (!r.ok) throw Error(d.error || "Account request failed.");
      setScope(action === "logout" ? null : d.user.id);
      window.location.assign("/account");
    } catch (e) { setMessage(e instanceof Error ? e.message : "Please try again."); } finally { setBusy(false); }
  }
  async function sync(action: "upload"|"load") {
    setBusy(true); setMessage("");
    try {
      const r = await fetch("/api/account/workspace", { cache:"no-store" });
      const d = await r.json(); if (!r.ok) throw Error(d.error || "Could not load account copy.");
      if (action === "upload") {
        if (!window.confirm("Replace the account copy with this browser's workspace and saved resume draft?")) return;
        const payload = { workspace:readStored(WORKSPACE_KEY), resumeDraft:readStored(DRAFT_KEY) };
        const put = await fetch("/api/account/workspace", { method:"PUT", headers:{"Content-Type":"application/json"}, body:JSON.stringify({ payload, expectedRevision:d.revision }) });
        const result = await put.json(); if (!put.ok) throw Error(result.error || "Upload failed.");
        setMessage("Account copy updated.");
      } else {
        if (!d.payload) throw Error("There is no account copy yet.");
        if (!window.confirm("Replace this browser's account workspace and saved draft with the account copy?")) return;
        writeStored(WORKSPACE_KEY, d.payload.workspace); writeStored(DRAFT_KEY, d.payload.resumeDraft);
        setMessage("Account copy loaded."); window.dispatchEvent(new Event("skillmatch-workspace"));
      }
    } catch (e) { setMessage(e instanceof Error ? e.message : "Sync failed."); } finally { setBusy(false); }
  }
  function importGuest() {
    if (!window.confirm("Copy the original local guest workspace and draft into this account? This replaces the current browser's account copy.")) return;
    const w = readStored(WORKSPACE_KEY,true), d = readStored(DRAFT_KEY,true);
    if (!w && !d) { setMessage("No original guest data was found."); return; }
    writeStored(WORKSPACE_KEY,w); writeStored(DRAFT_KEY,d); setMessage("Guest data copied to this browser's account. Upload it to sync across devices.");
    window.dispatchEvent(new Event("skillmatch-workspace"));
  }
  return <main className="mx-auto max-w-2xl space-y-5 px-4 py-10">
    <h1 className="text-3xl font-extrabold">{t("Account")}</h1>
    <p className="text-slate-600">{t("Keep your workspace and saved resume draft available across devices. Sync is manual and asks before replacing a copy.")}</p>
    {message && <p role="status" className="rounded-xl bg-indigo-50 p-3 text-indigo-900">{message}</p>}
    {user?.email ? <section className="space-y-4 rounded-3xl border border-slate-200 bg-white p-5">
      <p>{t("Signed in as")} <strong>{user.email}</strong></p>
      <div className="flex flex-wrap gap-2">
        <button disabled={busy} className={secondary} onClick={() => void sync("upload")}>{t("Upload this browser")}</button>
        <button disabled={busy} className={secondary} onClick={() => void sync("load")}>{t("Load account copy")}</button>
        <button disabled={busy} className={secondary} onClick={importGuest}>{t("Import original guest data")}</button>
      </div>
      <Link className={secondary} href="/career">{t("Career tools")}</Link>
      <button disabled={busy} className={secondary} onClick={() => void auth("logout")}>{t("Sign out")}</button>
    </section> : <form className="space-y-4 rounded-3xl border border-slate-200 bg-white p-5" onSubmit={e => { e.preventDefault(); void auth(mode); }}>
      <div className="flex gap-2"><button type="button" className={secondary} onClick={() => setMode("login")}>{t("Sign in")}</button>
        <button type="button" className={secondary} onClick={() => setMode("register")}>{t("Create account")}</button></div>
      <label className="block">{t("Email")}<input required type="email" autoComplete="email" className={field} value={email} onChange={e => setEmail(e.target.value)}/></label>
      <label className="block">{t("Password")}<input required type="password" minLength={12} maxLength={128} autoComplete={mode === "login" ? "current-password" : "new-password"} className={field} value={password} onChange={e => setPassword(e.target.value)}/></label>
      <p className="text-sm text-slate-500">{t("Use at least 12 characters. Password recovery and email verification are not available yet.")}</p>
      <button disabled={busy} className={button}>{t(mode === "login" ? "Sign in" : "Create account")}</button>
    </form>}
    {!user?.email && <p className="text-sm text-slate-500">Creating an account keeps your current guest reports. Signing into an existing account does not transfer guest reports.</p>}
    <p className="text-sm text-slate-500">New analysis reports and saved jobs belong to your current session or account. Sign in to keep them available on another device.</p>
  </main>;
}

