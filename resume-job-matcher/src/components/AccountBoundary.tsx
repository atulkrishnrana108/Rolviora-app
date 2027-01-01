"use client";
import { useEffect, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import { setScope } from "@/lib/account-storage";
import { AccountAccess } from "@/lib/account-access";

export default function AccountBoundary({ children }: { children: ReactNode }) {
  const [error, setError] = useState(false);
  const [verified, setVerified] = useState<boolean | null>(null);
  const path = usePathname();
  const router = useRouter();
  const publicCategory = path.startsWith("/careers/");
  useEffect(() => {
    let active = true;
    let sequence = 0;
    async function check() {
      const request = ++sequence;
      try {
        if (localStorage.getItem("rolviora-active-account")) document.documentElement.dataset.accountPending = "1";
        const r = await fetch("/api/account", { cache: "no-store" });
        if (!r.ok) throw Error();
        const { user } = await r.json();
        if (!active || request !== sequence) return;
        const next = user?.email || user?.phone ? user.id : null;
        const previous = localStorage.getItem("rolviora-active-account");
        if (previous !== next) {
          setScope(next);
          if (previous || next) { window.location.reload(); return; }
        }
        delete document.documentElement.dataset.accountPending;
        setVerified(!!(user?.verified && next));
        setError(false);
      } catch {
        if (!active || request !== sequence) return;
        setVerified(null);
        setError(true);
      }
    }
    void check();
    const onStorage = (e: StorageEvent) => { if (e.key === "rolviora-active-account") window.location.reload(); };
    window.addEventListener("focus", check);
    window.addEventListener("storage", onStorage);
    return () => { active = false; window.removeEventListener("focus", check); window.removeEventListener("storage", onStorage); };
  }, []);
  useEffect(() => {
    if (verified === false && path !== "/account" && !publicCategory) {
      const next = window.location.pathname + window.location.search;
      router.replace("/account?next=" + encodeURIComponent(next));
    }
  }, [verified, path, router, publicCategory]);
  if (publicCategory) return <AccountAccess.Provider value={false}>{children}</AccountAccess.Provider>;
  if (error) return <main className="mx-auto max-w-md p-8" role="alert">
    Could not verify your session. <button className="font-bold underline" onClick={() => window.location.reload()}>Retry</button>
  </main>;
  if (verified === null || (!verified && path !== "/account")) return <main className="p-8 text-center">
    <p>Checking your session…</p><Link href="/account" className="font-bold underline">Open sign in</Link>
  </main>;
  return <AccountAccess.Provider value={verified}>
    <div className="account-content">{children}</div>
  </AccountAccess.Provider>;
}
