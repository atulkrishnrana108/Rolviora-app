import type { Job } from "@/components/JobCard";
import { downloadText, listingWarnings, readWorkspace, updateWorkspace, type Application } from "./career-workspace";
import { readDraft, draftToText, type ResumeDraft } from "./resume-builder";

export function addComparisonJob(job: Job): "added" | "exists" | "full" {
  const jobs = readWorkspace().comparisonJobs || [];
  if (jobs.some(j => j.id === job.id)) return "exists";
  if (jobs.length >= 3) return "full";
  updateWorkspace(w => ({ ...w, comparisonJobs: [...(w.comparisonJobs || []), job].slice(0, 3) }));
  return "added";
}

export function removeComparisonJob(id: string) {
  updateWorkspace(w => ({ ...w, comparisonJobs: (w.comparisonJobs || []).filter(j => j.id !== id) }));
}

function includesPhrase(text: string, phrase: string) {
  const escaped = phrase.trim().replace(/[.*+?^{}()|[\]\\$]/g, "\\$&");
  return !!escaped && new RegExp("(^|[^\\p{L}\\p{N}])" + escaped + "(?=$|[^\\p{L}\\p{N}])", "iu").test(text);
}

export function tailorDraft(source: ResumeDraft, description: string, requirements: string[]) {
  const draft = readDraft(source);
  if (!draft) throw Error("The selected resume could not be read.");
  const skills = draft.skills.split(/[,;\n]/).map(s => s.trim()).filter(Boolean);
  const relevant = (s: string) => includesPhrase(description, s) || requirements.some(r => r.toLowerCase() === s.toLowerCase());
  const matched = skills.filter(relevant);
  draft.skills = [...matched, ...skills.filter(s => !relevant(s))].join(", ");
  const score = (text: string) => matched.filter(s => includesPhrase(text, s)).length;
  draft.projects.sort((a, b) => score(b.title + " " + b.details) - score(a.title + " " + a.details));
  draft.experience.sort((a, b) => score(b.role + " " + b.details) - score(a.role + " " + a.details));
  const original = draftToText(source);
  const gaps = requirements.filter(s => !includesPhrase(original, s));
  return { draft, matched, gaps };
}

function calendarDate(value: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const d = new Date(value + "T00:00:00Z");
  return Number.isFinite(d.getTime()) && d.toISOString().slice(0, 10) === value ? value.replace(/-/g, "") : null;
}
const escapeIcs = (s: string) => s.replace(/\\/g, "\\\\").replace(/\r?\n/g, "\\n").replace(/;/g, "\\;").replace(/,/g, "\\,");
function foldIcs(line: string) {
  const encoder = new TextEncoder();
  const parts: string[] = [];
  let part = "", size = 0;
  for (const ch of line) {
    const bytes = encoder.encode(ch).length;
    if (size + bytes > 75) { parts.push(part); part = " "; size = 1; }
    part += ch; size += bytes;
  }
  parts.push(part);
  return parts.join("\r\n");
}
export function calendarContent(applications: Application[]) {
  const stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Rolviora//Career Calendar//EN", "CALSCALE:GREGORIAN"];
  let count = 0;
  for (const a of applications) for (const [kind, value] of [["Interview", a.interview], ["Deadline", a.deadline]]) {
    const date = calendarDate(value);
    if (!date) continue;
    const next = new Date(value + "T00:00:00Z"); next.setUTCDate(next.getUTCDate() + 1);
    const end = next.toISOString().slice(0, 10).replace(/-/g, "");
    const id = encodeURIComponent(a.job.id + "-" + kind + "-" + value);
    lines.push("BEGIN:VEVENT", "UID:" + id + "@rolviora.local", "DTSTAMP:" + stamp,
      "DTSTART;VALUE=DATE:" + date, "DTEND;VALUE=DATE:" + end,
      "SUMMARY:" + escapeIcs(kind + " · " + a.job.title + " · " + a.job.company), "END:VEVENT");
    count++;
  }
  lines.push("END:VCALENDAR");
  return { count, text: lines.map(foldIcs).join("\r\n") + "\r\n" };
}
export function downloadCalendar(applications: Application[]) {
  const result = calendarContent(applications);
  if (result.count) downloadText("rolviora-career-calendar.ics", result.text, "text/calendar;charset=utf-8");
  return result.count;
}

export function scamSignals(description: string, url: string, employerDomain: string) {
  const signals = listingWarnings(description);
  if (/\b(?:whatsapp|telegram|signal)\b/i.test(description))
    signals.push("The listing mentions a messaging app. Verify the recruiter through the employer's official channels.");
  if (/\b(?:crypto(?:currency)?|bitcoin|gift cards?|wire transfer|bank details|social security|passport copy)\b/i.test(description))
    signals.push("The listing mentions payments or sensitive information. Verify the employer before sharing or paying.");
  if (url.trim()) {
    try {
      const parsed = new URL(url.trim());
      if (!["https:", "http:"].includes(parsed.protocol)) signals.push("The link is not a standard web address.");
      else {
        if (parsed.protocol === "http:") signals.push("The link uses HTTP. Check the official secure website.");
        const expected = employerDomain.trim().toLowerCase().replace(/^https?:\/\//, "").split("/")[0].replace(/^www\./, "");
        const host = parsed.hostname.toLowerCase().replace(/^www\./, "");
        if (expected && host !== expected && !host.endsWith("." + expected))
          signals.push("The link domain differs from the employer domain you entered. Check whether it is an authorized hiring platform.");
      }
    } catch { signals.push("Enter a complete listing URL beginning with https:// to check its format."); }
  }
  return signals;
}
