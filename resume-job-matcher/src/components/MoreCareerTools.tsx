"use client";
import { useState } from "react";
import { useLanguage } from "@/lib/language";
import { quizzes, challenges } from "@/lib/practice-content";
import { updateWorkspace, uid, STATUSES, downloadText, type Workspace, type Offer } from "@/lib/career-workspace";

export const moreTools = ["Skill tests","Coding practice","Application analytics","Email assistant","Offer comparison"] as const;
export type MoreTool = typeof moreTools[number];
const field = "w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm";
const btn = "rounded-full border border-indigo-200 bg-white px-4 py-2 text-sm font-bold text-indigo-700 hover:bg-indigo-50 disabled:opacity-50";
const card = "space-y-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm";
function useCopy() {
  const [notice,setNotice] = useState("");
  async function copy(value: string) {
    try { await navigator.clipboard.writeText(value); setNotice("Copied."); }
    catch { setNotice("Copy is unavailable. Select and copy the text manually."); }
  }
  return { notice, copy };
}
function Quiz({ w }: { w: Workspace }) {
  const { t } = useLanguage();
  const [topic,setTopic] = useState("Frontend");
  const [index,setIndex] = useState(-1);
  const [answers,setAnswers] = useState<number[]>([]);
  const [saved,setSaved] = useState(false);
  const questions = quizzes[topic];
  const done = index === questions.length;
  const score = answers.reduce((n,a,i) => n + (a === questions[i]?.answer ? 1 : 0), 0);
  function start() { setAnswers([]); setSaved(false); setIndex(0); }
  return <section className={card}>
    <h2 className="text-xl font-extrabold">{t("Skill tests")}</h2>
    <p className="text-sm text-slate-600">{t("Practice fundamentals with short quizzes. Review each explanation and save your score.")}</p>
    <label className="block text-sm font-bold">{t("Topic")}<select className={field} value={topic} onChange={e => { setTopic(e.target.value); setIndex(-1); setAnswers([]); setSaved(false); }}>
      {Object.keys(quizzes).map(q => <option key={q}>{q}</option>)}
    </select></label>
    {index < 0 && <button className={btn} onClick={start}>{t("Start quiz")}</button>}
    {index >= 0 && !done && <div className="space-y-3">
      <p className="text-sm text-slate-500">{index+1} / {questions.length}</p>
      <h3 className="font-bold">{t(questions[index].prompt)}</h3>
      {questions[index].options.map((o,i) => <button key={o} className={btn+" block w-full text-left"} disabled={answers.length > index}
        onClick={() => setAnswers(a => [...a,i])}>{t(o)}</button>)}
      {answers.length > index && <><p role="status">{answers[index] === questions[index].answer ? t("Correct. ") : t("Correct answer: ")}{answers[index] === questions[index].answer ? "" : questions[index].options[questions[index].answer]+". "}{t(questions[index].explanation)}</p>
        <button className={btn} onClick={() => setIndex(i => i+1)}>{t("Next question")}</button></>}
    </div>}
    {done && <div className="space-y-2"><p className="font-bold">{t("Score")}: {score} / {questions.length}</p>
      <button className={btn} disabled={saved} onClick={() => { updateWorkspace(x => ({...x,quizResults:[{topic,score,total:questions.length,date:new Date().toISOString()},...(x.quizResults || [])].slice(0,100)})); setSaved(true); }}>{saved ? t("Saved") : t("Save result")}</button>
      <button className={btn} onClick={start}>{t("Retry")}</button></div>}
    {!!w.quizResults?.length && <details><summary className="cursor-pointer font-bold">{t("Score history")}</summary>
      {w.quizResults.map((r,i) => <p key={i} className="text-sm">{r.topic} · {r.score}/{r.total} · {r.date.slice(0,10)}</p>)}</details>}
  </section>;
}
function Coding({ w }: { w: Workspace }) {
  const { t } = useLanguage();
  const [id,setId] = useState(challenges[0].id);
  const [code,setCode] = useState(challenges[0].starter);
  const [solution,setSolution] = useState(false);
  const c = challenges.find(x => x.id === id)!;
  const completed = (w.completedChallenges || []).includes(id);
  return <section className={card}>
    <h2 className="text-xl font-extrabold">{t("Coding practice")}</h2>
    <p className="text-sm text-slate-600">{t("Guided exercises with sample solutions. Review your work in your own editor and mark it complete when ready.")}</p>
    <label className="block text-sm font-bold">{t("Challenge")}<select className={field} value={id} onChange={e => {
      const next = challenges.find(x => x.id === e.target.value)!; setId(next.id); setCode(next.starter); setSolution(false);
    }}>{challenges.map(x => <option key={x.id} value={x.id}>{x.topic+" · "+x.title}</option>)}</select></label>
    <h3 className="font-bold">{t(c.title)}</h3><p>{t(c.prompt)}</p><p className="text-sm text-slate-600">{t("Hint")} · {t(c.hint)}</p>
    <label className="block text-sm font-bold">{t("Your code")}<textarea rows={9} spellCheck={false} className={field+" font-mono"} value={code} onChange={e => setCode(e.target.value)}/></label>
    <button className={btn} onClick={() => setSolution(!solution)}>{solution ? t("Hide solution") : t("Show solution")}</button>
    {solution && <pre className="overflow-auto rounded-xl bg-slate-100 p-3 text-sm">{c.solution}</pre>}
    <button className={btn} onClick={() => updateWorkspace(x => ({...x,completedChallenges:completed ? (x.completedChallenges || []).filter(v => v !== id) : [...(x.completedChallenges || []),id]}))}>{completed ? t("Mark incomplete") : t("Mark complete")}</button>
    <p className="text-sm">{(w.completedChallenges || []).length} / {challenges.length} completed</p>
  </section>;
}
function Analytics({ w }: { w: Workspace }) {
  const { t } = useLanguage();
  const total = w.applications.length;
  const applied = w.applications.filter(a => ["Applied","Interview","Offer","Rejected"].includes(a.status)).length;
  const offers = w.applications.filter(a => a.status === "Offer").length;
  return <section className={card}><h2 className="text-xl font-extrabold">{t("Application analytics")}</h2>
    <p className="text-sm text-slate-600">{t("Current status of your tracked applications.")}</p>
    <div className="grid gap-3 sm:grid-cols-3">{[["Tracked",total],["Applied or later",applied],["Offers",offers]].map(([l,n]) =>
      <div className="rounded-xl bg-slate-100 p-3" key={l}><p className="text-2xl font-extrabold">{n}</p><p className="text-sm">{t(String(l))}</p></div>)}</div>
    {STATUSES.map(s => { const n=w.applications.filter(a => a.status === s).length; return <div key={s}>
      <div className="flex justify-between text-sm"><span>{t(s)}</span><b>{n}</b></div>
      <div className="mt-1 h-3 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-indigo-600" style={{width:(total ? n/total*100 : 0)+"%"}}/></div>
    </div>; })}
    <p className="text-sm">Offer share of applied or later: {applied ? Math.round(offers/applied*100)+"%" : "No data yet"}</p>
    <p className="text-xs text-slate-500">Statuses are manually maintained. Rejected applications are included in the denominator.</p>
  </section>;
}
function Email() {
  const { t, language } = useLanguage();
  const [kind,setKind] = useState("Follow-up");
  const [name,setName] = useState(""); const [company,setCompany] = useState(""); const [role,setRole] = useState("");
  const [sender,setSender] = useState(""); const [context,setContext] = useState("");
  const [draft,setDraft] = useState(""); const { notice, copy } = useCopy();
  function generate() {
    const who = name.trim() || "Hiring team", job = role.trim() || "[Role]", org = company.trim() || "[Company]";
    const en: Record<string,string> = {
      "Follow-up":"I am following up on my application for the "+job+" role at "+org+". I remain interested and would appreciate any updates on the next steps.",
      "Thank you":"Thank you for taking the time to discuss the "+job+" role at "+org+". I enjoyed learning about the team and remain interested in the opportunity.",
      "Interview confirmation":"Thank you for inviting me to interview for the "+job+" role at "+org+". I am writing to confirm my availability for the scheduled interview."
    };
    const hi: Record<string,string> = {
      "Follow-up":org+" में "+job+" पद के लिए अपने आवेदन की स्थिति जानना चाहता/चाहती हूँ। अगले चरण की जानकारी साझा कर सकें तो आभारी रहूँगा/रहूँगी।",
      "Thank you":org+" में "+job+" पद पर चर्चा के लिए धन्यवाद। टीम के बारे में जानकर अच्छा लगा। मेरी रुचि बनी हुई है।",
      "Interview confirmation":org+" में "+job+" पद के इंटरव्यू के निमंत्रण के लिए धन्यवाद। मैं निर्धारित समय पर अपनी उपलब्धता की पुष्टि करता/करती हूँ।"
    };
    const hing: Record<string,string> = {
      "Follow-up":org+" mein "+job+" role ke liye apni application ka update pooch raha/rahi hoon. Next steps ka update mile to helpful hoga.",
      "Thank you":org+" mein "+job+" role par baat karne ke liye thank you. Team ke baare mein jaan kar achha laga. Main ab bhi interested hoon.",
      "Interview confirmation":org+" mein "+job+" role ke interview invite ke liye thank you. Main scheduled time ke liye apni availability confirm kar raha/rahi hoon."
    };
    const text = language === "hi" ? hi[kind] : language === "hinglish" ? hing[kind] : en[kind];
    setDraft("Subject: "+kind+" — "+job+" at "+org+"\n\n"+(language === "hi" ? "नमस्ते " : "Hello ")+who+",\n\n"+text+
      (context.trim() ? "\n\n"+context.trim() : "")+"\n\n"+(language === "hi" ? "धन्यवाद" : "Thank you")+",\n"+(sender.trim() || "[Your name]"));
  }
  return <section className={card}><h2 className="text-xl font-extrabold">{t("Email assistant")}</h2>
    <p className="text-sm text-slate-600">{t("Create an editable draft in your selected language. Review it before sending from your email app.")}</p>
    <label className="block text-sm font-bold">{t("Email type")}<select className={field} value={kind} onChange={e => setKind(e.target.value)}>
      {["Follow-up","Thank you","Interview confirmation"].map(v => <option key={v}>{t(v)}</option>)}</select></label>
    {[[ "Recipient","",name,setName ],["Company","",company,setCompany],["Role","",role,setRole],["Your name","",sender,setSender]].map(([label,,value,set]) =>
      <label key={label as string} className="block text-sm font-bold">{t(label as string)}<input className={field} value={value as string} onChange={e => (set as (v:string)=>void)(e.target.value)}/></label>)}
    <label className="block text-sm font-bold">{t("Extra details")}<textarea className={field} value={context} onChange={e => setContext(e.target.value)}/></label>
    <button className={btn} onClick={generate}>{t("Generate draft")}</button>
    <label className="block text-sm font-bold">{t("Editable draft")}<textarea className={field} rows={10} value={draft} onChange={e => setDraft(e.target.value)}/></label>
    <div className="flex gap-2"><button className={btn} disabled={!draft.trim()} onClick={() => void copy(draft)}>{t("Copy")}</button>
      <button className={btn} disabled={!draft.trim()} onClick={() => downloadText("email-draft.txt",draft)}>{t("Download text")}</button></div>
    {notice && <p role="status">{notice}</p>}
  </section>;
}
function Offers({ w }: { w: Workspace }) {
  const { t } = useLanguage();
  const [company,setCompany] = useState(""); const [role,setRole] = useState(""); const [currency,setCurrency] = useState("INR");
  const [salary,setSalary] = useState(""); const [bonus,setBonus] = useState(""); const [workplace,setWorkplace] = useState("Remote");
  const [benefits,setBenefits] = useState(""); const [editing,setEditing] = useState("");
  const offers = w.offers || [];
  function save() {
    const item: Offer = {id:editing || uid(),company:company.trim(),role:role.trim(),currency,salary:Number(salary),bonus:Number(bonus || 0),workplace,benefits};
    if (!item.company || !item.role || !Number.isFinite(item.salary) || item.salary <= 0 || !Number.isFinite(item.bonus) || item.bonus < 0) return;
    updateWorkspace(x => ({...x,offers:editing ? (x.offers || []).map(o => o.id === editing ? item : o) : [...(x.offers || []),item]}));
    setEditing(""); setCompany(""); setRole(""); setSalary(""); setBonus(""); setBenefits("");
  }
  function edit(o: Offer) { setEditing(o.id); setCompany(o.company); setRole(o.role); setCurrency(o.currency); setSalary(String(o.salary)); setBonus(String(o.bonus)); setWorkplace(o.workplace); setBenefits(o.benefits); }
  return <section className={card}><h2 className="text-xl font-extrabold">{t("Offer comparison")}</h2>
    <p className="text-sm text-slate-600">{t("Enter annual amounts in the offer's own currency. Compare cash and benefits side by side.")}</p>
    <form className="space-y-3" onSubmit={e => { e.preventDefault(); save(); }}>
      <label className="block text-sm font-bold">{t("Company")}<input required className={field} value={company} onChange={e => setCompany(e.target.value)}/></label>
      <label className="block text-sm font-bold">{t("Role")}<input required className={field} value={role} onChange={e => setRole(e.target.value)}/></label>
      <label className="block text-sm font-bold">{t("Currency")}<select className={field} value={currency} onChange={e => setCurrency(e.target.value)}>{["INR","USD","EUR","GBP","CAD","AUD","AED","SGD"].map(c => <option key={c}>{c}</option>)}</select></label>
      <label className="block text-sm font-bold">{t("Annual base salary")}<input required type="number" min="0.01" step="any" className={field} value={salary} onChange={e => setSalary(e.target.value)}/></label>
      <label className="block text-sm font-bold">{t("Annual cash bonus")}<input type="number" min="0" step="any" className={field} value={bonus} onChange={e => setBonus(e.target.value)}/></label>
      <label className="block text-sm font-bold">{t("Workplace")}<select className={field} value={workplace} onChange={e => setWorkplace(e.target.value)}>{["Remote","Hybrid","On-site"].map(v => <option key={v}>{v}</option>)}</select></label>
      <label className="block text-sm font-bold">{t("Benefits and notes")}<textarea className={field} value={benefits} onChange={e => setBenefits(e.target.value)}/></label>
      <button className={btn}>{editing ? t("Update offer") : t("Add offer")}</button>
      {editing && <button type="button" className={btn} onClick={() => {setEditing("");setCompany("");setRole("");setSalary("");setBonus("");setBenefits("");}}>{t("Cancel")}</button>}
    </form>
    <div className="grid gap-3 md:grid-cols-2">{offers.map(o => <article key={o.id} className="space-y-2 rounded-xl bg-slate-100 p-4">
      <h3 className="font-bold">{o.company} · {o.role}</h3><p>Base: {o.currency} {o.salary.toLocaleString()}</p>
      <p>Bonus: {o.currency} {o.bonus.toLocaleString()}</p><p className="font-bold">Annual cash: {o.currency} {(o.salary+o.bonus).toLocaleString()}</p>
      <p>{o.workplace}</p><p className="whitespace-pre-wrap text-sm">{o.benefits}</p>
      <button className={btn} onClick={() => edit(o)}>{t("Edit")}</button> <button className={btn} onClick={() => {
        if (window.confirm("Remove this offer?")) { updateWorkspace(x => ({...x,offers:(x.offers || []).filter(v => v.id !== o.id)})); if (editing === o.id) setEditing(""); }
      }}>{t("Remove")}</button>
    </article>)}</div>
    <p className="text-xs text-slate-500">{t("Amounts are shown in their original currencies. No exchange rate or tax adjustment is applied.")}</p>
  </section>;
}
export default function MoreCareerTools({ tool, workspace }: { tool: MoreTool; workspace: Workspace }) {
  if (tool === "Skill tests") return <Quiz w={workspace}/>;
  if (tool === "Coding practice") return <Coding w={workspace}/>;
  if (tool === "Application analytics") return <Analytics w={workspace}/>;
  if (tool === "Email assistant") return <Email/>;
  return <Offers w={workspace}/>;
}

