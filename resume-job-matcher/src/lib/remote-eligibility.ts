export function utcOffset(value: string | null | undefined): number | null {
  if (!value) return null;
  const m=value.trim().match(/(?:UTC|GMT)\s*([+-])(\d{1,2})(?::?(\d{2}))?\b/i);
  if (!m) return /\b(?:UTC|GMT)\b/i.test(value) ? 0 : null;
  const hours=Number(m[2]), mins=Number(m[3]||0);
  if(hours>14 || mins>=60 || (hours===14 && mins>0)) return null;
  return (m[1]==="-"?-1:1)*(hours*60+mins);
}
export function remoteEligible(job:{country:string; workplace:string; description:string}, offset:string|null, worldwide:boolean) {
  if ((offset || worldwide) && job.workplace!=="Remote") return false;
  if (offset && (utcOffset(offset)===null || utcOffset(job.description)!==utcOffset(offset))) return false;
  if (worldwide && !/^(worldwide|global|anywhere)$/i.test(job.country.trim()) && !/\b(?:worldwide|work from anywhere|global applicants)\b/i.test(job.description)) return false;
  return true;
}
