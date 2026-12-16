"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { Search, X } from "lucide-react";
import { Input } from "@/components/ui/field";
import { VehicleArt } from "@/components/vehicle/vehicle-art";

export interface PickerVehicle {
  slug: string;
  name: string;
  year: number;
  bodyStyle: string;
  paintHex: string;
  categories: string[];
  imageUrl?: string | null;
}

export function VehiclePicker({ vehicles, onPick, onClose }: { vehicles: PickerVehicle[]; onPick: (v: PickerVehicle) => void; onClose: () => void }) {
  const [q, setQ] = useState("");
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    ref.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  const list = useMemo(() => {
    const t = q.toLowerCase().trim();
    return t ? vehicles.filter((v) => `${v.name} ${v.year} ${v.categories.join(" ")} ${v.bodyStyle}`.toLowerCase().includes(t)) : vehicles;
  }, [q, vehicles]);
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-4 backdrop-blur-sm" role="dialog" aria-modal aria-label="Choose a vehicle" onClick={onClose}>
      <div className="flex max-h-[85dvh] w-full max-w-4xl animate-rise flex-col overflow-hidden rounded-[24px] border border-white/10 bg-graphite" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-3 border-b border-white/8 p-4">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-mist" />
            <Input ref={ref} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search vehicles to transform — Hilux, G-Class, motorcycle…" className="ps-10" aria-label="Search vehicles" />
          </div>
          <button onClick={onClose} aria-label="Close" className="grid size-10 place-items-center rounded-full text-titanium hover:bg-white/8"><X className="size-5" /></button>
        </div>
        <div className="grid flex-1 grid-cols-2 gap-3 overflow-y-auto p-4 sm:grid-cols-3 lg:grid-cols-4">
          {list.map((v) => (
            <button key={v.slug} onClick={() => onPick(v)} className="group overflow-hidden rounded-2xl border border-white/8 text-start transition hover:border-champagne/50">
              <div className="relative aspect-[16/10]">
                {v.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={v.imageUrl} alt="" className="absolute inset-0 h-full w-full object-cover" />
                ) : <VehicleArt bodyStyle={v.bodyStyle} paint={v.paintHex} className="absolute inset-0" idPrefix={`pk-${v.slug}`} />}
              </div>
              <div className="p-3">
                <p className="truncate text-sm font-medium">{v.name}</p>
                <p className="text-xs text-mist">{v.year} · <span className="capitalize">{v.bodyStyle}</span></p>
              </div>
            </button>
          ))}
          {!list.length && <p className="col-span-full py-10 text-center text-sm text-titanium">No vehicles match “{q}”. Switch to Imagine mode to create it from a description.</p>}
        </div>
      </div>
    </div>
  );
}
