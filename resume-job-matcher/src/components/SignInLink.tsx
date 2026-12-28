"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useLanguage } from "@/lib/language";
export default function SignInLink() {
  const { t } = useLanguage();
  const [signedIn,setSignedIn] = useState(false);
  useEffect(() => {
    let active = true;
    const check = () => fetch("/api/account", { cache:"no-store" }).then(r => r.json())
      .then(d => { if (active) setSignedIn(!!(d.user?.email || d.user?.phone)); }).catch(() => {});
    void check(); window.addEventListener("focus",check);
    return () => { active = false; window.removeEventListener("focus",check); };
  }, []);
  return <Link href="/account" className="rounded-full bg-indigo-700 px-3 py-2 text-sm font-bold text-white hover:bg-indigo-800">
    {t(signedIn ? "Account" : "Sign in")}</Link>;
}

