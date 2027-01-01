"use client";
import { useEffect, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { setScope } from "@/lib/account-storage";
import { AccountAccess } from "@/lib/account-access";
import FeaturePreview from "@/components/FeaturePreview";
import PublicJobs from "@/components/PublicJobs";

export default function AccountBoundary({ children }: { children: ReactNode }) {
  const [error, setError] = useState(false);
  const [verified, setVerified] = useState<boolean | null>(null);
  const path = usePathname();
  const publicPage = path === "/" || path === "/account" || path === "/market" || path.startsWith("/careers/");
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
  // Public pages remain available while a session is being checked.
  if (publicPage) return <AccountAccess.Provider value={!!verified}>{children}</AccountAccess.Provider>;
  if (!verified) return <AccountAccess.Provider value={false}>
    {error && <p role="status" className="px-5 pt-3 text-center text-sm">Session check unavailable. Public browsing is still available.</p>}
    {path === "/jobs" ? <PublicJobs /> : <FeaturePreview path={path} />}
  </AccountAccess.Provider>;
  return <AccountAccess.Provider value={verified}>
    <div className="account-content">{children}</div>
  </AccountAccess.Provider>;
}
