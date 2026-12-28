"use client";
import { useEffect, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { setScope } from "@/lib/account-storage";
export default function AccountBoundary({ children }: { children: ReactNode }) {
  const [error, setError] = useState(false);
  const [verified, setVerified] = useState<boolean | null>(null);
  const path = usePathname();
  const privatePage = ["/analyze", "/resume-builder", "/career", "/saved", "/history", "/results", "/jd-match"]
    .some(p => path === p || path.startsWith(p + "/"));
  useEffect(() => {
    let active = true;
    async function check() {
      try {
        if (localStorage.getItem("rolviora-active-account")) document.documentElement.dataset.accountPending = "1";
        const r = await fetch("/api/account", { cache: "no-store" });
        if (!r.ok) throw Error();
        const { user } = await r.json();
        if (!active) return;
        setVerified(!!user?.verified);
        const next = user?.email || user?.phone ? user.id : null;
        const previous = localStorage.getItem("rolviora-active-account");
        if (previous !== next) {
          setScope(next);
          if (previous || next) { window.location.reload(); return; }
        }
        delete document.documentElement.dataset.accountPending;
        setError(false);
      } catch {
        if (!active) return;
        setVerified(false);
        if (localStorage.getItem("rolviora-active-account")) setError(true);
        else delete document.documentElement.dataset.accountPending;
      }
    }
    void check();
    const onStorage = (e: StorageEvent) => { if (e.key === "rolviora-active-account") window.location.reload(); };
    window.addEventListener("focus", check); window.addEventListener("storage", onStorage);
    return () => { active = false; window.removeEventListener("focus", check); window.removeEventListener("storage", onStorage); };
  }, []);
  if (error) return <div role="alert" className="p-8">Unable to verify your session. <button className="font-bold underline" onClick={() => window.location.reload()}>Retry</button></div>;
  if (privatePage && verified !== true) return <main className="mx-auto max-w-xl space-y-4 px-4 py-12">
    {verified === null ? <p>Checking your session…</p> : <>
      <h1 className="text-3xl font-extrabold">Sign in to continue</h1>
      <p>Verify your email or phone to keep your resume and career data in your private account.</p>
      <Link href="/account" className="inline-block rounded-full bg-indigo-700 px-5 py-2.5 font-bold text-white">Open sign in</Link>
    </>}
  </main>;
  return <div className="account-content">{children}</div>;
}

