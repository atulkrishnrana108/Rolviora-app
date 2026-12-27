"use client";

import { useEffect, useRef, useState } from "react";
import { answerFeedback } from "@/lib/career-workspace";

type SpeechResult = { isFinal: boolean; 0: { transcript: string } };
type SpeechEvent = { results: ArrayLike<SpeechResult> };
type Recognition = {
  lang: string; continuous: boolean; interimResults: boolean;
  onresult: ((event: SpeechEvent) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void; stop: () => void; abort: () => void;
};
type SpeechWindow = Window & {
  SpeechRecognition?: new () => Recognition;
  webkitSpeechRecognition?: new () => Recognition;
};

const button = "rounded-full border border-indigo-200 bg-white px-4 py-2 text-sm font-bold text-indigo-700 hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-50";
const field = "w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900";
const languages = [["en-IN", "English (India)"], ["hi-IN", "Hindi (India)"], ["en-US", "English (US)"], ["en-GB", "English (UK)"]];

function recognitionError(error: string) {
  if (error === "not-allowed" || error === "service-not-allowed") return "Microphone access was denied. Check browser permissions or type your answer.";
  if (error === "audio-capture") return "No microphone was found. Check your device or type your answer.";
  if (error === "network") return "The browser speech service could not connect. Try again or type your answer.";
  if (error === "no-speech") return "No speech was detected. Try again or type your answer.";
  return "Speech input stopped. You can try again or type your answer.";
}

export default function VoiceInterview({ questions, onSave }: {
  questions: string[]; onSave: (question: string, answer: string) => void;
}) {
  const recognition = useRef<Recognition | null>(null);
  const speaking = useRef(false);
  const [supported, setSupported] = useState<boolean | null>(null);
  const [canSpeak, setCanSpeak] = useState(false);
  const [consent, setConsent] = useState(false);
  const [language, setLanguage] = useState("en-IN");
  const [session, setSession] = useState<string[] | null>(null);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<string[]>([]);
  const [reviewed, setReviewed] = useState(false);
  const [saved, setSaved] = useState<number[]>([]);
  const [listening, setListening] = useState(false);
  const [finished, setFinished] = useState(false);
  const [notice, setNotice] = useState("");
  const answer = answers[index] || "";

  useEffect(() => {
    const speechWindow = window as SpeechWindow;
    setSupported(!!(speechWindow.SpeechRecognition || speechWindow.webkitSpeechRecognition));
    setCanSpeak("speechSynthesis" in window && "SpeechSynthesisUtterance" in window);
    return () => {
      const current = recognition.current;
      recognition.current = null;
      if (current) { current.onresult = null; current.onerror = null; current.onend = null; current.abort(); }
      if (speaking.current && "speechSynthesis" in window) window.speechSynthesis.cancel();
    };
  }, []);

  function setAnswer(value: string) {
    setAnswers(previous => { const next = [...previous]; next[index] = value; return next; });
    setReviewed(false);
    setSaved(previous => previous.filter(i => i !== index));
  }
  function stopListening() {
    try { recognition.current?.stop(); } catch { setListening(false); }
  }
  function startListening() {
    if (!consent || recognition.current) return;
    const speechWindow = window as SpeechWindow;
    const Constructor = speechWindow.SpeechRecognition || speechWindow.webkitSpeechRecognition;
    if (!Constructor) { setNotice("Speech input is unavailable in this browser. Type your answer below."); return; }
    if (canSpeak) { window.speechSynthesis.cancel(); speaking.current = false; }
    const current = new Constructor();
    current.lang = language;
    current.continuous = true;
    current.interimResults = true;
    const prefix = answer.trim();
    current.onresult = event => {
      if (recognition.current !== current) return;
      const parts: string[] = [];
      for (let i = 0; i < event.results.length; i++) parts.push(event.results[i][0].transcript.trim());
      setAnswer([prefix, ...parts].filter(Boolean).join(" "));
    };
    current.onerror = event => {
      if (recognition.current !== current) return;
      setNotice(recognitionError(event.error));
      recognition.current = null;
      setListening(false);
    };
    current.onend = () => {
      if (recognition.current === current) { recognition.current = null; setListening(false); }
    };
    recognition.current = current;
    setNotice("");
    try { current.start(); setListening(true); }
    catch { recognition.current = null; setListening(false); setNotice("Could not start the microphone. Try again or type your answer."); }
  }
  function readQuestion() {
    if (!canSpeak || !session) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(session[index]);
    utterance.lang = "en-IN";
    utterance.onend = () => { speaking.current = false; };
    utterance.onerror = event => {
      speaking.current = false;
      if (event.error !== "canceled" && event.error !== "interrupted") setNotice("Read aloud is unavailable on this device.");
    };
    speaking.current = true;
    window.speechSynthesis.speak(utterance);
  }
  function startSession() {
    setSession([...questions]); setIndex(0); setAnswers([]); setSaved([]);
    setReviewed(false); setFinished(false); setNotice("");
  }
  function moveTo(next: number) {
    if (canSpeak) { window.speechSynthesis.cancel(); speaking.current = false; }
    setIndex(next); setReviewed(false); setNotice("");
  }
  function saveAnswer() {
    if (!session || !answer.trim() || saved.includes(index)) return;
    try { onSave(session[index], answer.trim()); setSaved(previous => [...previous, index]); setNotice("Answer saved in this browser."); }
    catch { setNotice("Could not save locally. Check browser storage settings."); }
  }

  return <section className="space-y-3 rounded-2xl border border-indigo-200 bg-slate-50 p-4 text-slate-900">
    <h3 className="text-lg font-extrabold">Voice mock interview</h3>
    <p className="text-sm">Practice role questions aloud, edit the transcript and review your answer. You can also type throughout.</p>
    {!session && <button type="button" className={button} disabled={!questions.length} onClick={startSession}>Start mock interview</button>}
    {session && !finished && <>
      <p className="text-xs font-bold text-indigo-700">Question {index + 1} of {session.length}</p>
      <p className="font-bold">{session[index]}</p>
      {canSpeak && <button type="button" className={button} disabled={listening} onClick={readQuestion}>Read question aloud</button>}
      {supported === false && <p className="text-sm text-amber-800">Speech input is unavailable in this browser. You can type your answer below.</p>}
      {supported && <div className="space-y-2 rounded-xl border border-slate-200 bg-white p-3">
        <p className="text-xs text-slate-600">Your browser may send microphone audio to its speech service for transcription. Rolviora does not upload or record audio itself.</p>
        <label className="flex items-start gap-2 text-sm"><input type="checkbox" checked={consent} disabled={listening} onChange={e => setConsent(e.target.checked)} /> I agree to use the browser speech service.</label>
        <label className="block text-sm">Speech language<select className={field} value={language} disabled={listening} onChange={e => setLanguage(e.target.value)}>{languages.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
        <button type="button" className={button} disabled={!consent} onClick={listening ? stopListening : startListening}>{listening ? "Stop microphone" : "Start microphone"}</button>
        {listening && <span role="status" className="ml-2 text-sm font-bold text-red-700">Listening…</span>}
      </div>}
      <label className="block text-sm">Answer transcript<textarea rows={5} className={field} value={answer} readOnly={listening} onChange={e => setAnswer(e.target.value)} placeholder="Speak or type your answer" /></label>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={button} disabled={!answer.trim() || listening} onClick={() => setReviewed(true)}>Review answer</button>
        <button type="button" className={button} disabled={!answer.trim() || listening || saved.includes(index)} onClick={saveAnswer}>{saved.includes(index) ? "Saved locally" : "Save answer locally"}</button>
      </div>
      {reviewed && <div className="space-y-1 rounded-xl bg-white p-3 text-sm"><p className="font-bold">Structure feedback</p>{answerFeedback(answer).map(item => <p key={item}>{item}</p>)}<p className="text-xs text-slate-500">Rule-based feedback works best in English.</p></div>}
      <div className="flex flex-wrap gap-2">
        <button type="button" className={button} disabled={index === 0 || listening} onClick={() => moveTo(index - 1)}>Previous</button>
        <button type="button" className={button} disabled={listening} onClick={() => index + 1 < session.length ? moveTo(index + 1) : setFinished(true)}>{index + 1 < session.length ? "Next question" : "Finish session"}</button>
      </div>
    </>}
    {session && finished && <div className="space-y-2">
      <p className="font-bold">Session complete · {answers.filter(a => a?.trim()).length} of {session.length} answered</p>
      <p className="text-sm">Answers remain in this session until you leave or start again. Save individual answers before leaving if you want to keep them.</p>
      <button type="button" className={button} onClick={() => { setFinished(false); moveTo(0); }}>Review session</button>
      <button type="button" className={button} onClick={() => { if (window.confirm("Start a new session? Unsaved answers will be cleared.")) startSession(); }}>Start new session</button>
    </div>}
    {notice && <p role="status" className="text-sm text-indigo-800">{notice}</p>}
  </section>;
}
