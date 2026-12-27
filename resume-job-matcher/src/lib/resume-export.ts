import type { jsPDF as PdfDocument } from "jspdf";
import type { ResumeDraft } from "./resume-builder";
import { resumeLayout, resumeContact, needsPrintFonts } from "./resume-layout";

let fontPromise: Promise<[string,string]> | undefined;
async function fonts(): Promise<[string,string]> {
  if (!fontPromise) {
    fontPromise = Promise.all(["Regular","Bold"].map(async weight => {
      const r = await fetch("/fonts/NotoSans-" + weight + ".ttf");
      if (!r.ok) throw Error("Could not load PDF fonts.");
      const bytes = new Uint8Array(await r.arrayBuffer());
      let binary = "";
      for (let i=0;i<bytes.length;i+=8192) binary += String.fromCharCode(...bytes.subarray(i,i+8192));
      return btoa(binary);
    })).then(v => [v[0],v[1]] as [string,string]).catch(e => { fontPromise = undefined; throw e; });
  }
  return fontPromise;
}

export async function downloadResume(d: ResumeDraft) {
  if (needsPrintFonts(d)) throw Error("For these characters, use Print / Save as PDF to preserve your device fonts.");
  const [{ jsPDF }, [regular,bold]] = await Promise.all([import("jspdf"), fonts()]);
  const doc = new jsPDF({ unit: "mm", format: "a4", compress: true });
  renderResumePdf(d,doc,regular,bold);
  const filename = d.name.trim().replace(/[^\p{L}\p{N} -]/gu,"").replace(/\s+/g,"-") || "Resume";
  doc.save(filename + "-resume.pdf");
}

export async function downloadCoverLetter(letter: string, name: string) {
  if (!letter.trim()) throw Error("Write a letter first.");
  if (/[^\u0000-\u024f\u1e00-\u1eff\u2000-\u206f\u20a0-\u20cf]/u.test(letter)) {
    throw Error("Use Print / Save PDF for characters outside the included font.");
  }
  const [{ jsPDF }, [regular]] = await Promise.all([import("jspdf"), fonts()]);
  const doc = new jsPDF({ unit: "mm", format: "a4", compress: true });
  doc.addFileToVFS("NotoSans-Regular.ttf", regular);
  doc.addFont("NotoSans-Regular.ttf", "NotoSans", "normal");
  doc.setFont("NotoSans", "normal");
  doc.setFontSize(11);
  doc.setTextColor("#172033");
  let y = 24;
  for (const paragraph of letter.replace(/\r\n?/g, "\n").split("\n")) {
    const lines = paragraph.trim() ? doc.splitTextToSize(paragraph.trim(), 170) as string[] : [""];
    for (const line of lines) {
      if (y > 273) { doc.addPage(); y = 24; }
      if (line) doc.text(line, 20, y);
      y += 5.5;
    }
  }
  const filename = name.trim().replace(/[^\p{L}\p{N} -]/gu, "").replace(/\s+/g, "-") || "Rolviora";
  doc.save(filename + "-cover-letter.pdf");
}

export function renderResumePdf(d: ResumeDraft, doc: PdfDocument, regular: string, bold: string) {
  doc.addFileToVFS("NotoSans-Regular.ttf", regular);
  doc.addFont("NotoSans-Regular.ttf", "NotoSans", "normal");
  doc.addFileToVFS("NotoSans-Bold.ttf", bold);
  doc.addFont("NotoSans-Bold.ttf", "NotoSans", "bold");
  const left=19, right=191, width=right-left, bottom=276;
  let y=20;
  function room(h: number) { if (y+h>bottom) { doc.addPage(); y=20; } }
  function write(text: string, size: number, weight: "normal"|"bold", color: string, gap=0) {
    if (!text.trim()) return;
    doc.setFont("NotoSans", weight); doc.setFontSize(size); doc.setTextColor(color);
    const lines = doc.splitTextToSize(text.trim(),width) as string[];
    const lineHeight = size * 0.46;
    for (const line of lines) { room(lineHeight); doc.text(line,left,y+lineHeight*0.75); y+=lineHeight; }
    y+=gap;
  }
  write(d.name, 23, "bold", "#172554", 1.5);
  write(d.headline, 12, "normal", "#334155", 1);
  write(resumeContact(d), 9, "normal", "#475569", 3);
  doc.setDrawColor("#cbd5e1"); doc.line(left,y,right,y); y+=4;
  for (const section of resumeLayout(d)) {
    room(15); write(section.heading.toUpperCase(), 10, "bold", "#3730a3", 1.5);
    for (const block of section.blocks) {
      room(10); write(block.title, 11, "bold", "#172033", 0.5);
      write(block.subtitle, 9, "normal", "#475569", 0.5);
      write(block.body, 10, "normal", "#1e293b", 0.5);
      if (block.link) write(block.link, 9, "normal", "#3730a3", 0.5);
      y+=2;
    }
    y+=2;
  }
}
