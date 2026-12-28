"use client";
import { useEffect, useState } from "react";
import { accountScope, DRAFT_KEY, WORKSPACE_KEY, readStored, writeStored } from "@/lib/account-storage";
import { registerPrivateFlush } from "@/lib/private-sync-client";

type Snapshot = { workspace: unknown; resumeDraft: unknown };
type Meta = { revision: number; hash: string };
type Choice = "local" | "remote";
const empty = (): Snapshot => ({ workspace: null, resumeDraft: null });
const snapshot = (v: Partial<Snapshot> | null): Snapshot => ({
  workspace: v?.workspace ?? null, resumeDraft: v?.resumeDraft ?? null
});
function canonical(value: unknown): string {
  if (Array.isArray(value)) return "[" + value.map(canonical).join(",") + "]";
  if (value && typeof value === "object") {
    const obj = value as Record<string, unknown>;
    return "{" + Object.keys(obj).sort().map(k => JSON.stringify(k) + ":" + canonical(obj[k])).join(",") + "}";
  }
  return JSON.stringify(value) ?? "null";
}
async function hash(value: Snapshot) {
  const bytes = new TextEncoder().encode(canonical(value));
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest), n => n.toString(16).padStart(2, "0")).join("");
}
const localCopy = (): Snapshot => ({ workspace: readStored(WORKSPACE_KEY), resumeDraft: readStored(DRAFT_KEY) });

export default function PrivateWorkspaceSync() {
  const [status, setStatus] = useState<"idle" | "error" | "conflict">("idle");
  const [busy, setBusy] = useState(false);
  const [retry, setRetry] = useState<((choice?: Choice) => Promise<boolean>) | null>(null);
  useEffect(() => {
    const id = accountScope();
    if (!id) return;
    const metaKey = "rolviora-sync-meta:" + id;
    let stopped = false, timer: ReturnType<typeof setTimeout> | undefined;
    let running: Promise<boolean> | null = null, conflictRevision: number | null = null;
    function meta(): Meta | null {
      try { return JSON.parse(localStorage.getItem(metaKey) || "null"); } catch { return null; }
    }
    function remember(revision: number, digest: string) {
      localStorage.setItem(metaKey, JSON.stringify({ revision, hash: digest }));
    }
    async function perform(choice?: Choice): Promise<boolean> {
      if (stopped || accountScope() !== id) return false;
      setBusy(true);
      try {
        const response = await fetch("/api/account/workspace", { cache: "no-store", signal: AbortSignal.timeout(15000) });
        if (!response.ok) throw Error();
        const remote = await response.json() as { accountId: string; revision: number; payload: Snapshot | null };
        if (remote.accountId !== id || accountScope() !== id || stopped) throw Error();
        const local = localCopy(), server = remote.payload ? snapshot(remote.payload) : empty();
        const [localHash, serverHash] = await Promise.all([hash(local), hash(server)]);
        const previous = meta();
        const conflict = () => {
          conflictRevision = remote.revision;
          if (!stopped) setStatus("conflict");
          return false;
        };
        if (accountScope() !== id || stopped) return false;
        if (canonical(localCopy()) !== canonical(local)) {
          if (!stopped) setStatus("error");
          return false;
        }
        if (choice === "local" && conflictRevision !== remote.revision) return conflict();
        if (localHash === serverHash) {
          remember(remote.revision, localHash);
        } else {
          const localEmpty = local.workspace === null && local.resumeDraft === null;
          const pull = choice === "remote" || (!choice && (
            (!previous && localEmpty) || (previous && localHash === previous.hash && remote.revision !== previous.revision)
          ));
          const push = choice === "local" || (!choice && (
            remote.revision === 0 || (previous && remote.revision === previous.revision)
          ));
          if (pull) {
            writeStored(WORKSPACE_KEY, server.workspace);
            writeStored(DRAFT_KEY, server.resumeDraft);
            remember(remote.revision, serverHash);
            window.dispatchEvent(new Event("skillmatch-workspace"));
            window.dispatchEvent(new Event("rolviora-draft-loaded"));
          } else if (push) {
            const put = await fetch("/api/account/workspace", { method: "PUT",
              headers: { "Content-Type": "application/json" },
              signal: AbortSignal.timeout(15000),
              body: JSON.stringify({ payload: local, expectedRevision: remote.revision, expectedAccountId: id }) });
            if (put.status === 409) {
              conflictRevision = null;
              if (!stopped) setStatus("error");
              return false;
            }
            if (!put.ok) throw Error();
            const result = await put.json();
            remember(result.revision, localHash);
          } else return conflict();
        }
        conflictRevision = null;
        if (!stopped) setStatus("idle");
        return true;
      } catch {
        if (!stopped) setStatus("error");
        return false;
      } finally { if (!stopped) setBusy(false); }
    }
    async function run(choice?: Choice): Promise<boolean> {
      while (running) await running;
      if (stopped) return false;
      const task = perform(choice);
      running = task;
      try { return await task; } finally { if (running === task) running = null; }
    }
    const queue = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => { void run(); }, 800);
    };
    const flush = async () => {
      if (timer) clearTimeout(timer);
      for (let attempt = 0; attempt < 3; attempt++) {
        if (!await run()) return false;
        const previous = meta();
        if (previous && await hash(localCopy()) === previous.hash) return true;
      }
      return false;
    };
    registerPrivateFlush(flush);
    setRetry(() => run);
    void run();
    window.addEventListener("skillmatch-workspace", queue);
    window.addEventListener("rolviora-draft-saved", queue);
    window.addEventListener("storage", queue);
    window.addEventListener("online", queue);
    window.addEventListener("focus", queue);
    return () => {
      stopped = true;
      if (timer) clearTimeout(timer);
      registerPrivateFlush(null);
      window.removeEventListener("skillmatch-workspace", queue);
      window.removeEventListener("rolviora-draft-saved", queue);
      window.removeEventListener("storage", queue);
      window.removeEventListener("online", queue);
      window.removeEventListener("focus", queue);
    };
  }, []);
  if (status === "idle") return null;
  return <aside role="status" className="border-b border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">
    <div className="mx-auto max-w-6xl space-y-2">
      <p>{status === "conflict" ? "Your browser and account copies differ. Choose which copy to keep." : "Your saved workspace has not synced yet."}</p>
      <div className="flex flex-wrap gap-3 font-bold underline">
        <button disabled={busy} onClick={() => void retry?.()}>Retry sync</button>
        {status === "conflict" && <>
          <button disabled={busy} onClick={() => { if (window.confirm("Replace this browser's saved workspace and draft with the account copy?")) void retry?.("remote"); }}>Use account copy</button>
          <button disabled={busy} onClick={() => { if (window.confirm("Replace the account copy with this browser's saved workspace and draft?")) void retry?.("local"); }}>Upload this browser</button>
        </>}
      </div>
    </div>
  </aside>;
}
