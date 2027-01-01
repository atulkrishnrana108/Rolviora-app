"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
export default function LoginAction({label="Sign in to continue", next, className=""}: {label?:string; next?:string; className?:string}) {
  const path=usePathname(), router=useRouter();
  const destination=next || path;
  return <Link href={"/account?next="+encodeURIComponent(destination)} className={className}
    onClick={e=>{
      if(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      router.push("/account?next="+encodeURIComponent(next || window.location.pathname+window.location.search));
    }}>{label}</Link>;
}
