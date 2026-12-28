"use client";
import { useLanguage, setLanguage, type Language } from "@/lib/language";
export default function LanguagePicker() {
  const { language } = useLanguage();
  return <select aria-label="Language" title="Language" value={language} onChange={e => setLanguage(e.target.value as Language)}
    className="h-10 max-w-24 rounded-xl border border-slate-200 bg-white px-2 text-sm font-bold text-slate-700">
    <option value="en">English</option><option value="hi">हिन्दी</option><option value="hinglish">Hinglish</option>
  </select>;
}
export function Localized({ children }: { children: string }) {
  const { t } = useLanguage();
  return <>{t(children)}</>;
}

