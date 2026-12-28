export const WORKSPACE_KEY = "skillmatch-career-workspace-v1";
export const DRAFT_KEY = "skillmatch-resume-draft-v1";
const SCOPE_KEY = "rolviora-active-account";
export function accountScope(): string | null {
  try { return typeof window === "undefined" ? null : localStorage.getItem(SCOPE_KEY); } catch { return null; }
}
export function hasAccountScope() {
  try { return typeof window !== "undefined" && !!localStorage.getItem(SCOPE_KEY); } catch { return false; }
}
export function scopedKey(key: string) {
  if (typeof window === "undefined") return key;
  try { const id = localStorage.getItem(SCOPE_KEY); return key + ":" + (id || "unavailable"); } catch { return key + ":unavailable"; }
}
export function setScope(id: string | null) {
  const previous = localStorage.getItem(SCOPE_KEY);
  if (previous && previous !== id) {
    for (const key of [WORKSPACE_KEY, DRAFT_KEY]) localStorage.removeItem(key + ":" + previous);
    localStorage.removeItem("rolviora-sync-meta:" + previous);
  }
  if (id) localStorage.setItem(SCOPE_KEY, id); else localStorage.removeItem(SCOPE_KEY);
}
export function readStored(key: string, unscoped = false): unknown {
  try { return JSON.parse(localStorage.getItem(unscoped ? key : scopedKey(key)) || "null"); } catch { return null; }
}
export function writeStored(key: string, value: unknown) {
  if (value === null || value === undefined) localStorage.removeItem(scopedKey(key));
  else localStorage.setItem(scopedKey(key), JSON.stringify(value));
}

