"use client";
import { extraWords } from "./language-extra";
import { useSyncExternalStore } from "react";
export type Language = "en" | "hi" | "hinglish";
const key = "rolviora-language";
const words: Record<string, [string,string]> = {
  "Home":["होम","Home"], "Analyze":["विश्लेषण","Analyze"], "Build resume":["रिज़्यूमे बनाएं","Resume banao"],
  "Explore roles":["नौकरियां खोजें","Jobs dekho"], "More":["और","Aur"], "Career workspace":["करियर कार्यक्षेत्र","Career workspace"],
  "Job description match":["जॉब विवरण मिलान","Job description match"], "Career tools":["करियर टूल्स","Career tools"],
  "Saved jobs":["सहेजी गई नौकरियां","Saved jobs"], "Analysis history":["विश्लेषण इतिहास","Analysis history"],
  "Account":["खाता","Account"], "Language":["भाषा","Language"], "Dashboard":["डैशबोर्ड","Dashboard"],
  "Applications":["आवेदन","Applications"], "Alerts":["अलर्ट","Alerts"], "Resume versions":["रिज़्यूमे संस्करण","Resume versions"],
  "Interview practice":["इंटरव्यू अभ्यास","Interview practice"], "Cover letter":["आवरण पत्र","Cover letter"],
  "Resume improvements":["रिज़्यूमे सुधार","Resume improvements"], "Salary insights":["वेतन जानकारी","Salary insights"],
  "Portfolio":["पोर्टफोलियो","Portfolio"], "Resume tailor":["रिज़्यूमे अनुकूलन","Resume tailor"],
  "Job comparison":["नौकरियों की तुलना","Job comparison"], "Interview calendar":["इंटरव्यू कैलेंडर","Interview calendar"],
  "Scam checker":["धोखाधड़ी जांच","Scam checker"], "Skill progress":["कौशल प्रगति","Skill progress"],
  "Skill tests":["कौशल परीक्षा","Skill tests"], "Coding practice":["कोडिंग अभ्यास","Coding practice"],
  "Application analytics":["आवेदन विश्लेषण","Application analytics"], "Email assistant":["ईमेल सहायक","Email assistant"],
  "Offer comparison":["ऑफर की तुलना","Offer comparison"], "Career workspace ":["करियर कार्यक्षेत्र ","Career workspace "],
  "Find roles that fit":["अपने कौशल के अनुरूप","Apni skills ke hisaab se"], "your skills.":["भूमिकाएं खोजें।","roles dhundo."],
  "Check a resume, create one from scratch, or browse opportunities. Start wherever you are.":["रिज़्यूमे जांचें, नया बनाएं या अवसर खोजें। कहीं से भी शुरू करें।","Resume check karo, naya banao ya opportunities dekho. Kahin se bhi shuru karo."],
  "Try a sample resume":["नमूना रिज़्यूमे आजमाएं","Sample resume try karo"],
  "Your starting points":["शुरुआत करें","Shuruaat"], "Choose what to do":["क्या करना है चुनें","Kya karna hai chuno"],
  "Analyze a resume":["रिज़्यूमे जांचें","Resume analyze karo"], "Build a resume":["रिज़्यूमे बनाएं","Resume banao"],
  "Explore opportunities":["अवसर खोजें","Opportunities dekho"], "Start analysis":["जांच शुरू करें","Analysis shuru karo"],
  "Open builder":["बिल्डर खोलें","Builder kholo"], "Browse roles":["भूमिकाएं देखें","Roles dekho"],
  "More career tools":["और करियर टूल्स","Aur career tools"], "Analyze your resume":["अपना रिज़्यूमे जांचें","Apna resume analyze karo"],
  "Resume":["रिज़्यूमे","Resume"], "Preferences":["पसंद","Preferences"], "Review":["समीक्षा","Review"],
  "Add your resume":["अपना रिज़्यूमे जोड़ें","Apna resume add karo"], "Choose your preferences":["अपनी पसंद चुनें","Apni preferences chuno"],
  "Review and analyze":["समीक्षा और विश्लेषण","Review aur analyze"], "Choose a file":["फ़ाइल चुनें","File chuno"],
  "Paste resume text instead":["रिज़्यूमे का टेक्स्ट पेस्ट करें","Resume text paste karo"], "Back":["वापस","Wapas"],
  "Next":["आगे","Aage"], "Analyze and find matches":["जांचें और मिलान खोजें","Analyze karke matches dhundo"],
  "Start quiz":["परीक्षा शुरू करें","Quiz shuru karo"], "Next question":["अगला प्रश्न","Agla sawal"],
  "Save result":["परिणाम सहेजें","Result save karo"], "Show solution":["हल देखें","Solution dekho"],
  "Generate draft":["मसौदा बनाएं","Draft banao"], "Add offer":["ऑफर जोड़ें","Offer add karo"],
  "Sign in":["साइन इन","Sign in"], "Create account":["खाता बनाएं","Account banao"],
  "Sign out":["साइन आउट","Sign out"], "Upload this browser":["इस ब्राउज़र का डेटा अपलोड करें","Is browser ka data upload karo"],
  "Load account copy":["खाते की कॉपी लोड करें","Account copy load karo"]
};
function subscribe(fn: () => void) {
  window.addEventListener("storage", fn); window.addEventListener("rolviora-language", fn);
  return () => { window.removeEventListener("storage", fn); window.removeEventListener("rolviora-language", fn); };
}
function get(): Language { try { const v = localStorage.getItem(key); return v === "hi" || v === "hinglish" ? v : "en"; } catch { return "en"; } }
export function setLanguage(v: Language) {
  localStorage.setItem(key, v); document.documentElement.lang = v === "hi" ? "hi" : "en";
  window.dispatchEvent(new Event("rolviora-language"));
}
export function useLanguage() {
  const language = useSyncExternalStore(subscribe, get, () => "en" as Language);
  const t = (s: string) => language === "en" ? s : ((words[s] || extraWords[s])?.[language === "hi" ? 0 : 1] || s);
  return { language, t };
}

