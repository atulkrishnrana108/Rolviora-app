"use client";
import { useEffect, useState, type ReactNode } from "react";
import { setScope } from "@/lib/account-storage";
export default function AccountBoundary({ children }: { children: ReactNode }) {
  const [error, setError] = useState(false);
  useEffect(() => {
    let active = true;
    async function check() {
      try {
        if (localStorage.getItem("rolviora-active-account")) document.documentElement.dataset.accountPending = "1";
        const r = await fetch("/api/account", { cache: "no-store" });
        if (!r.ok) throw Error();
        const { user } = await r.json();
        if (!active) return;
        const next = user?.email ? user.id : null;
        const previous = localStorage.getItem("rolviora-active-account");
        if (previous !== next) {
          setScope(next);
          if (previous || next) { window.location.reload(); return; }
        }
        delete document.documentElement.dataset.accountPending;
        setError(false);
      } catch {
        if (!active) return;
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
  return <div className="account-content">{children}</div>;
}

