"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, ImageDown, Loader2, X } from "lucide-react";
import { Button } from "@/components/ui/button";

async function call(url: string, method: string, body?: unknown) {
  const res = await fetch(url, { method, headers: { "content-type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
  const json = await res.json().catch(() => ({}));
  return { ok: res.ok, json };
}

export function ImportImagesButton({ slug }: { slug: string }) {
  const [state, setState] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  return (
    <span className="inline-flex items-center gap-2">
      <Button size="sm" variant="outline" disabled={busy} onClick={async () => {
        setBusy(true); setState(null);
        const { ok, json } = await call(`/api/v1/admin/vehicles/${slug}/import-images`, "POST");
        setBusy(false);
        setState(ok ? (json.data.imported ? `Imported ${json.data.imported}` : "None found") : json.error?.message ?? "Failed");
        if (ok) router.refresh();
      }}>{busy ? <Loader2 className="size-3.5 animate-spin" /> : <ImageDown className="size-3.5" />}Find licensed photos</Button>
      {state && <span className="text-xs text-mist">{state}</span>}
    </span>
  );
}

export function ImportAllButton({ slugs }: { slugs: string[] }) {
  const [progress, setProgress] = useState<string | null>(null);
  const router = useRouter();
  return (
    <Button variant="outline" disabled={progress !== null && !progress.startsWith("Done")} onClick={async () => {
      let total = 0;
      for (const [i, s] of slugs.entries()) {
        setProgress(`${i + 1}/${slugs.length}…`);
        const { ok, json } = await call(`/api/v1/admin/vehicles/${s}/import-images`, "POST");
        if (ok) total += json.data.imported ?? 0;
      }
      setProgress(`Done — ${total} images imported`);
      router.refresh();
    }}><ImageDown className="size-4" />{progress ?? `Find photos for ${slugs.length} vehicles without images`}</Button>
  );
}

export function AssetReview({ id, status }: { id: string; status: string }) {
  const [s, setS] = useState(status);
  const set = async (next: string) => { const { ok } = await call(`/api/v1/admin/assets/${id}`, "PATCH", { status: next }); if (ok) setS(next); };
  return (
    <span className="inline-flex items-center gap-1">
      <span className="text-[11px] text-mist">{s}</span>
      <button aria-label="Approve" onClick={() => set("approved")} className="grid size-7 place-items-center rounded-full hover:bg-success/15 hover:text-success"><Check className="size-3.5" /></button>
      <button aria-label="Reject" onClick={() => set("rejected")} className="grid size-7 place-items-center rounded-full hover:bg-danger/15 hover:text-danger"><X className="size-3.5" /></button>
    </span>
  );
}

export function UserRow({ id, role, isSelf }: { id: string; role: string; isSelf: boolean }) {
  const [r, setR] = useState(role);
  const [msg, setMsg] = useState<string | null>(null);
  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <select value={r} disabled={isSelf} onChange={async (e) => { const v = e.target.value; const res = await call(`/api/v1/admin/users/${id}`, "PATCH", { role: v }); if (res.ok) setR(v); else setMsg(res.json.error?.message); }}
        className="rounded-lg border border-white/10 bg-graphite px-2 py-1 text-xs" aria-label="Role">
        {["user", "creator", "moderator", "admin"].map((x) => <option key={x}>{x}</option>)}
      </select>
      <button className="rounded-lg border border-white/10 px-2 py-1 text-xs hover:border-white/25" onClick={async () => { const res = await call(`/api/v1/admin/users/${id}`, "PATCH", { grantCredits: 20 }); setMsg(res.ok ? "+20 credits" : res.json.error?.message); }}>+20 credits</button>
      {msg && <span className="text-xs text-mist">{msg}</span>}
    </span>
  );
}

export function ReportActions({ id }: { id: string }) {
  const [done, setDone] = useState<string | null>(null);
  if (done) return <span className="text-xs text-mist">{done}</span>;
  return (
    <span className="inline-flex gap-2">
      <Button size="sm" variant="danger" onClick={async () => { const r = await call(`/api/v1/admin/reports/${id}`, "PATCH", { status: "actioned" }); if (r.ok) setDone("Made private"); }}>Make private</Button>
      <Button size="sm" variant="ghost" onClick={async () => { const r = await call(`/api/v1/admin/reports/${id}`, "PATCH", { status: "dismissed" }); if (r.ok) setDone("Dismissed"); }}>Dismiss</Button>
    </span>
  );
}
