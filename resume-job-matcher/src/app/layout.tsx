import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import AccountBoundary from "@/components/AccountBoundary";
import AppShell from "@/components/AppShell";
import { accentBootstrap } from "@/lib/theme-accent";

export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#f6f2eb" };

export const metadata: Metadata = {
  verification: { google: 'fEx1dR7ugiOpYN_XbipJThumgZtB89KIrk5Vsz8_9OY' },
  title: "Rolviora — Resume to Job AI | Test Your Resume, Find Jobs You Qualify For",
  description: "Upload your resume, discover which jobs you can get with your current skills, what skills & projects to add, and search jobs by country, city, full-time, part-time, hybrid & more.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: `try{var t=localStorage.getItem('skillmatch-theme');document.documentElement.dataset.theme=t==='dark'||t==='light'?t:matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'}catch(e){}` }} />
        <script dangerouslySetInnerHTML={{ __html: accentBootstrap }} />
        <script dangerouslySetInnerHTML={{ __html: "try{if(localStorage.getItem('rolviora-active-account'))document.documentElement.dataset.accountPending='1';var l=localStorage.getItem('rolviora-language');if(l==='hi')document.documentElement.lang='hi'}catch(e){}" }} />
      </head>
      <body className="text-slate-900 antialiased">
        <AccountBoundary>
        <AppShell>{children}</AppShell>
        </AccountBoundary>
      </body>
    </html>
  );
}
