"use client";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { Input, Select } from "@/components/ui/field";
import { cn } from "@/lib/utils";

interface Opt { value: string; label: string }

export function ExploreFilters({ categories, manufacturers, total }: { categories: Opt[]; manufacturers: Opt[]; total: number }) {
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();
  const [pending, start] = useTransition();
  const [q, setQ] = useState(sp.get("q") ?? "");

  const set = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(sp.toString());
    for (const [k, v] of Object.entries(patch)) {
      if (v) next.set(k, v);
      else next.delete(k);
    }
    start(() => router.replace(`${pathname}?${next.toString()}`, { scroll: false }));
  };

  useEffect(() => {
    const t = setTimeout(() => { if ((sp.get("q") ?? "") !== q) set({ q: q || null }); }, 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  const active = ["category", "manufacturer", "powertrain", "era", "q"].filter((k) => sp.get(k));
  const cat = sp.get("category");

  return (
    <div className="space-y-4">
      <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 sm:mx-0 sm:flex-wrap sm:px-0">
        <Chip active={!cat} onClick={() => set({ category: null })}>All</Chip>
        {categories.map((c) => <Chip key={c.value} active={cat === c.value} onClick={() => set({ category: cat === c.value ? null : c.value })}>{c.label}</Chip>)}
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr_1fr_1fr]">
        <div className="relative">
          <Search className="pointer-events-none absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-mist" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search a make or model — e.g. Hilux, Taycan, Defender" className="ps-10" aria-label="Search vehicles" />
        </div>
        <Select aria-label="Manufacturer" value={sp.get("manufacturer") ?? ""} onChange={(e) => set({ manufacturer: e.target.value || null })}>
          <option value="">All manufacturers</option>
          {manufacturers.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
        </Select>
        <Select aria-label="Powertrain" value={sp.get("powertrain") ?? ""} onChange={(e) => set({ powertrain: e.target.value || null })}>
          <option value="">Any powertrain</option>
          {["electric", "hybrid", "plug-in hybrid", "petrol", "diesel"].map((p) => <option key={p} value={p} className="capitalize">{p[0].toUpperCase() + p.slice(1)}</option>)}
        </Select>
        <Select aria-label="Model year" value={sp.get("era") ?? ""} onChange={(e) => set({ era: e.target.value || null })}>
          <option value="">Any year</option>
          <option value="2025-2100">2025 and newer</option>
          <option value="2020-2024">2020–2024</option>
          <option value="2000-2019">2000–2019</option>
          <option value="1885-1999">Before 2000</option>
        </Select>
        <Select aria-label="Sort" value={sp.get("sort") ?? "featured"} onChange={(e) => set({ sort: e.target.value === "featured" ? null : e.target.value })}>
          <option value="featured">Featured first</option>
          <option value="newest">Recently added</option>
          <option value="year-desc">Newest model year</option>
          <option value="year-asc">Oldest model year</option>
          <option value="name">Name A–Z</option>
        </Select>
      </div>
      <div className="flex items-center justify-between text-sm text-mist">
        <span className={cn("transition", pending && "opacity-50")} aria-live="polite"><SlidersHorizontal className="me-1.5 inline size-4" />{total} {total === 1 ? "vehicle" : "vehicles"}</span>
        {active.length > 0 && (
          <button onClick={() => { setQ(""); start(() => router.replace(pathname, { scroll: false })); }} className="inline-flex items-center gap-1 text-titanium hover:text-porcelain">
            <X className="size-4" /> Clear filters
          </button>
        )}
      </div>
    </div>
  );
}

function Chip({ active, children, onClick }: { active?: boolean; children: React.ReactNode; onClick: () => void }) {
  return (
    <button onClick={onClick} aria-pressed={active}
      className={cn("shrink-0 rounded-full border px-4 py-2 text-sm transition", active ? "border-champagne/60 bg-champagne/12 text-champagne-soft" : "border-white/10 text-titanium hover:border-white/25 hover:text-porcelain")}>
      {children}
    </button>
  );
}
