"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Copy, FolderPlus, Heart, Loader2, Plus, Search, Sparkles, Trash2, Wand2 } from "lucide-react";
import type { DesignListItem } from "@/lib/designs";
import { cn } from "@/lib/utils";
import { DesignCard } from "./design-card";
import { Button, ButtonLink } from "@/components/ui/button";
import { Input } from "@/components/ui/field";
import { EmptyState } from "@/components/ui/section";

type Filter = "all" | "transform" | "imagine" | "favorites" | "shared" | `c:${string}`;
export interface CollectionItem { id: string; name: string; projectIds: string[] }

export function GarageView({ designs: initial, collections: initialCollections, savedVehicles }: { designs: DesignListItem[]; collections: CollectionItem[]; savedVehicles: React.ReactNode }) {
  const [designs, setDesigns] = useState(initial);
  const [collections, setCollections] = useState(initialCollections);
  const [filter, setFilter] = useState<Filter>("all");
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [newName, setNewName] = useState("");
  const router = useRouter();

  const list = useMemo(() => {
    let l = designs;
    if (filter === "transform" || filter === "imagine") l = l.filter((d) => d.mode === filter);
    if (filter === "favorites") l = l.filter((d) => d.isFavorite);
    if (filter === "shared") l = l.filter((d) => d.visibility !== "private");
    if (filter.startsWith("c:")) { const c = collections.find((x) => x.id === filter.slice(2)); l = l.filter((d) => c?.projectIds.includes(d.id)); }
    if (q.trim()) l = l.filter((d) => d.title.toLowerCase().includes(q.toLowerCase()));
    return l;
  }, [designs, filter, q, collections]);

  const act = async (id: string, kind: "delete" | "duplicate" | "favorite") => {
    setBusy(id + kind);
    if (kind === "delete") {
      if (!confirm("Delete this design and all of its versions? This can't be undone.")) { setBusy(null); return; }
      const res = await fetch(`/api/v1/projects/${id}`, { method: "DELETE" });
      if (res.ok) setDesigns((d) => d.filter((x) => x.id !== id));
    } else if (kind === "duplicate") {
      const res = await fetch(`/api/v1/projects/${id}/duplicate`, { method: "POST" });
      if (res.ok) router.refresh();
    } else {
      const d = designs.find((x) => x.id === id)!;
      const res = await fetch(`/api/v1/projects/${id}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ isFavorite: !d.isFavorite }) });
      if (res.ok) setDesigns((l) => l.map((x) => (x.id === id ? { ...x, isFavorite: !x.isFavorite } : x)));
    }
    setBusy(null);
  };

  const createCollection = async () => {
    const name = newName.trim();
    if (!name) return;
    const res = await fetch("/api/v1/collections", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name }) });
    if (res.ok) { const c = (await res.json()).data; setCollections((l) => [...l, { id: c.id, name: c.name, projectIds: [] }]); setNewName(""); }
  };
  const toggleInCollection = async (cid: string, pid: string) => {
    const c = collections.find((x) => x.id === cid)!;
    const inIt = c.projectIds.includes(pid);
    const res = await fetch(`/api/v1/collections/${cid}/items`, { method: inIt ? "DELETE" : "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ projectId: pid }) });
    if (res.ok) setCollections((l) => l.map((x) => (x.id === cid ? { ...x, projectIds: inIt ? x.projectIds.filter((p) => p !== pid) : [...x.projectIds, pid] } : x)));
  };

  const filters: { id: Filter; label: string }[] = [
    { id: "all", label: `All designs (${designs.length})` }, { id: "transform", label: "Transformations" }, { id: "imagine", label: "Original concepts" },
    { id: "favorites", label: "Favourites" }, { id: "shared", label: "Shared" },
    ...collections.map((c) => ({ id: `c:${c.id}` as Filter, label: `${c.name} (${c.projectIds.length})` })),
  ];

  return (
    <div className="grid gap-8 lg:grid-cols-[240px_1fr]">
      <aside className="space-y-6">
        <nav className="no-scrollbar flex gap-2 overflow-x-auto lg:flex-col lg:gap-1" aria-label="Garage filters">
          {filters.map((f) => (
            <button key={f.id} onClick={() => setFilter(f.id)} aria-pressed={filter === f.id}
              className={cn("shrink-0 rounded-xl px-3 py-2 text-start text-sm transition", filter === f.id ? "bg-white/8 text-porcelain" : "text-titanium hover:text-porcelain")}>{f.label}</button>
          ))}
        </nav>
        <div className="hidden lg:block">
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.16em] text-mist">New collection</p>
          <div className="flex gap-2">
            <Input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="e.g. Pickup ideas" maxLength={80} className="h-9" onKeyDown={(e) => e.key === "Enter" && createCollection()} />
            <Button size="sm" variant="outline" onClick={createCollection} aria-label="Create collection"><FolderPlus className="size-4" /></Button>
          </div>
        </div>
      </aside>
      <div>
        <div className="mb-6 flex flex-wrap items-center gap-3">
          <div className="relative min-w-56 flex-1">
            <Search className="pointer-events-none absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-mist" />
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search your designs" className="ps-10" aria-label="Search your designs" />
          </div>
          <ButtonLink href="/studio/new?mode=transform" variant="outline"><Wand2 className="size-4" />Transform</ButtonLink>
          <ButtonLink href="/studio/new?mode=imagine"><Plus className="size-4" />New concept</ButtonLink>
        </div>
        {list.length ? (
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {list.map((d) => (
              <div key={d.id} className="group relative">
                <DesignCard design={d} href={`/studio/${d.id}`} />
                <div className="absolute end-3 top-3 flex gap-1 opacity-0 transition group-hover:opacity-100 focus-within:opacity-100">
                  <Mini label={d.isFavorite ? "Unfavourite" : "Favourite"} onClick={() => act(d.id, "favorite")}><Heart className={cn("size-3.5", d.isFavorite && "fill-champagne text-champagne")} /></Mini>
                  <Mini label="Duplicate" onClick={() => act(d.id, "duplicate")}>{busy === d.id + "duplicate" ? <Loader2 className="size-3.5 animate-spin" /> : <Copy className="size-3.5" />}</Mini>
                  <Mini label="Delete" onClick={() => act(d.id, "delete")}><Trash2 className="size-3.5" /></Mini>
                </div>
                {collections.length > 0 && (
                  <details className="mt-2 text-xs text-mist">
                    <summary className="cursor-pointer hover:text-porcelain">Collections</summary>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {collections.map((c) => (
                        <button key={c.id} onClick={() => toggleInCollection(c.id, d.id)} aria-pressed={c.projectIds.includes(d.id)}
                          className={cn("rounded-full border px-2.5 py-1", c.projectIds.includes(d.id) ? "border-champagne/60 text-champagne-soft" : "border-white/10")}>{c.name}</button>
                      ))}
                    </div>
                  </details>
                )}
              </div>
            ))}
          </div>
        ) : designs.length ? (
          <EmptyState title="Nothing here" body="No designs match this filter." />
        ) : (
          <EmptyState icon={<Sparkles className="size-8" />} title="Your Garage is empty" body="Every concept you generate is saved here automatically, with its full version history."
            action={<div className="flex flex-wrap justify-center gap-3"><ButtonLink href="/studio/new?mode=transform"><Wand2 className="size-4" />Transform a vehicle</ButtonLink><ButtonLink href="/studio/new?mode=imagine" variant="outline">Create from imagination</ButtonLink></div>} />
        )}
        <section className="mt-14">
          <h2 className="mb-4 font-display text-xl font-semibold">Saved vehicles</h2>
          {savedVehicles}
        </section>
        <p className="mt-10 text-xs text-mist"><Link href="/settings" className="underline">Settings</Link> · Designs are private unless you share them.</p>
      </div>
    </div>
  );
}

function Mini({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return <button aria-label={label} title={label} onClick={(e) => { e.preventDefault(); onClick(); }} className="grid size-8 place-items-center rounded-full bg-black/60 text-titanium backdrop-blur hover:text-porcelain">{children}</button>;
}
