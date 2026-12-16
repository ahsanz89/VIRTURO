"use client";
import { useRef, useState } from "react";
import { Check, ImagePlus, Loader2, Trash2 } from "lucide-react";
import type { PanelOptions } from "@/lib/ai/plan";
import type { BodyMode, PaintFinish, ViewAngle } from "@/lib/types";
import { cn, hexToRgb, isHex, normHex, rgbToHex } from "@/lib/utils";
import { Input, Label, Select } from "@/components/ui/field";

export const PAINT_PRESETS: { name: string; hex: string }[] = [
  { name: "Midnight blue", hex: "#191970" }, { name: "Obsidian", hex: "#0e0f11" }, { name: "Pearl white", hex: "#efeee8" },
  { name: "Racing green", hex: "#004225" }, { name: "Dark green", hex: "#1f3d2b" }, { name: "Champagne", hex: "#c5a46d" },
  { name: "Gunmetal", hex: "#4a4f57" }, { name: "Silver", hex: "#b8bcc0" }, { name: "Candy red", hex: "#c4161c" },
  { name: "Burgundy", hex: "#5b1a24" }, { name: "Desert tan", hex: "#bfa37a" }, { name: "Sky blue", hex: "#7fb6e6" },
  { name: "Orange", hex: "#e0701f" }, { name: "Lime", hex: "#9bc23b" }, { name: "Violet", hex: "#6b3fa0" }, { name: "Bronze", hex: "#8c6a3f" },
];
export const FINISHES: PaintFinish[] = ["gloss", "metallic", "pearl", "satin", "matte", "chrome", "brushed metal", "carbon fiber", "color shifting"];

export const BODY_OPTIONS = [
  "Extend the rear passenger cabin", "Increase rear cabin space visually", "Shorten the cargo bed", "Extend the cargo bed",
  "Merge the cabin and cargo section into one continuous body", "Add a panoramic glass roof", "Extend the roof", "Redesign the roofline",
  "Change the rear windows", "Lengthen the body", "Widen the body with flared arches", "Lower the ride height", "Raise the ride height",
  "Change the door configuration", "Redesign the side panels", "Redesign the tailgate", "Add a custom body kit", "Futuristic body styling",
];
export const INTERIOR_OPTIONS = [
  "Premium lounge seating", "Minimal dashboard", "Full-width display", "Ambient lighting", "Yoke-style steering wheel", "Quilted leather seats",
  "Black and tan leather theme", "Alcantara trim", "Open-pore wood trim", "Starlight headliner", "Floating centre console", "Futuristic instrument cluster",
];
export const ACCESSORY_OPTIONS = [
  "Oversized wheels", "Forged multi-spoke wheels", "Aero turbine wheels", "All-terrain tyres", "Rear spoiler", "Roof rack", "LED light bar",
  "Off-road armour", "Redesigned headlights", "Redesigned taillights", "Redesigned grille", "New bumpers", "Side skirts", "Exhaust styling", "Racing stripes", "Custom livery",
];
export const STYLE_OPTIONS = ["futuristic", "luxury", "aggressive", "off-road", "minimalist", "retro", "sporty", "elegant", "rugged", "electric"];
export const CATEGORY_OPTIONS = ["SUV", "Pickup", "Sedan", "Coupé", "Supercar", "Hatchback", "Van", "Motorcycle", "Truck", "Bus", "Off-road concept", "Luxury passenger van"];
export const VIEW_OPTIONS: { value: ViewAngle; label: string }[] = [
  { value: "front-3q", label: "Front ¾" }, { value: "side", label: "Side" }, { value: "rear-3q", label: "Rear ¾" },
  { value: "front", label: "Front" }, { value: "rear", label: "Rear" }, { value: "interior", label: "Interior" }, { value: "top", label: "Top" },
];

export function ChipToggle({ options, value, onChange, max }: { options: string[]; value: string[]; onChange: (v: string[]) => void; max?: number }) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => {
        const on = value.includes(o);
        return (
          <button key={o} type="button" aria-pressed={on}
            disabled={!on && max != null && value.length >= max}
            onClick={() => onChange(on ? value.filter((x) => x !== o) : [...value, o])}
            className={cn("inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs capitalize transition disabled:opacity-40",
              on ? "border-champagne/60 bg-champagne/12 text-champagne-soft" : "border-white/10 text-titanium hover:border-white/25 hover:text-porcelain")}>
            {on && <Check className="size-3" />}{o}
          </button>
        );
      })}
    </div>
  );
}

export function BodyPanel({ panel, set, isPickupLike }: { panel: PanelOptions; set: (p: Partial<PanelOptions>) => void; isPickupLike: boolean }) {
  const modes: { v: BodyMode; t: string; d: string }[] = [
    { v: "original", t: "Original configuration", d: "Keep the existing body layout." },
    { v: "integrated", t: "Integrated body", d: "One continuous surface between cabin and rear section." },
    { v: "enclosed", t: "Fully enclosed", d: "Turn the rear into an enclosed passenger/utility compartment." },
  ];
  return (
    <div className="space-y-5">
      <div>
        <Label>Body design mode</Label>
        <div className="grid gap-2" role="radiogroup">
          {modes.map((m) => (
            <button key={m.v} type="button" role="radio" aria-checked={(panel.bodyMode ?? "original") === m.v} onClick={() => set({ bodyMode: m.v })}
              className={cn("rounded-xl border p-3 text-start transition", (panel.bodyMode ?? "original") === m.v ? "border-champagne/60 bg-champagne/8" : "border-white/10 hover:border-white/25")}>
              <span className="block text-sm font-medium">{m.t}</span>
              <span className="block text-xs text-mist">{m.d}</span>
            </button>
          ))}
        </div>
        {!isPickupLike && panel.bodyMode && panel.bodyMode !== "original" && (
          <p className="mt-2 text-xs text-warning">These modes are designed for pickups and vans; on other bodies the result is more interpretive.</p>
        )}
      </div>
      <div>
        <Label>Structural changes</Label>
        <ChipToggle options={BODY_OPTIONS} value={panel.bodyChanges ?? []} onChange={(v) => set({ bodyChanges: v })} />
      </div>
      <p className="text-xs leading-relaxed text-mist">Structural changes are creative visual concepts, not validated engineering designs.</p>
    </div>
  );
}

export function PaintPanel({ panel, set }: { panel: PanelOptions; set: (p: Partial<PanelOptions>) => void }) {
  const [hexDraft, setHexDraft] = useState(panel.paintHex ?? "");
  const rgb = panel.paintHex && isHex(panel.paintHex) ? hexToRgb(panel.paintHex) : null;
  const setHex = (h: string) => { setHexDraft(h); if (isHex(h)) set({ paintHex: normHex(h) }); };
  return (
    <div className="space-y-5">
      <div>
        <Label>Preset colours</Label>
        <div className="grid grid-cols-8 gap-2">
          {PAINT_PRESETS.map((p) => (
            <button key={p.hex} type="button" title={p.name} aria-label={p.name} aria-pressed={panel.paintHex === p.hex}
              onClick={() => setHex(p.hex)}
              className={cn("aspect-square rounded-full border-2 transition", panel.paintHex === p.hex ? "scale-110 border-champagne" : "border-white/15 hover:border-white/40")}
              style={{ background: `radial-gradient(circle at 35% 30%, color-mix(in oklab, ${p.hex} 55%, white), ${p.hex} 55%)` }} />
          ))}
        </div>
      </div>
      <div className="grid grid-cols-[auto_1fr] items-end gap-3">
        <label className="relative block size-11 cursor-pointer overflow-hidden rounded-xl border border-white/15" style={{ background: panel.paintHex ?? "#2a2f38" }} title="Pick a custom colour">
          <input type="color" className="absolute inset-0 cursor-pointer opacity-0" value={panel.paintHex ?? "#2a2f38"} onChange={(e) => setHex(e.target.value)} aria-label="Custom colour picker" />
        </label>
        <div>
          <Label htmlFor="hex">HEX</Label>
          <Input id="hex" value={hexDraft} onChange={(e) => setHex(e.target.value)} placeholder="#1F3D2B" maxLength={7} aria-invalid={hexDraft !== "" && !isHex(hexDraft)} />
        </div>
      </div>
      <div className="grid grid-cols-3 gap-2">
        {(["R", "G", "B"] as const).map((c, i) => (
          <div key={c}>
            <Label htmlFor={`rgb-${c}`}>{c}</Label>
            <Input id={`rgb-${c}`} type="number" min={0} max={255} value={rgb ? rgb[i] : ""} placeholder="0–255"
              onChange={(e) => { const base = rgb ?? [0, 0, 0]; const next = [...base] as [number, number, number]; next[i] = Math.max(0, Math.min(255, Number(e.target.value) || 0)); setHex(rgbToHex(...next)); }} />
          </div>
        ))}
      </div>
      <div>
        <Label htmlFor="finish">Finish</Label>
        <Select id="finish" value={panel.paintFinish ?? ""} onChange={(e) => set({ paintFinish: (e.target.value || undefined) as PaintFinish | undefined })}>
          <option value="">Let AI decide</option>
          {FINISHES.map((f) => <option key={f} value={f}>{f[0].toUpperCase() + f.slice(1)}</option>)}
        </Select>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <Label htmlFor="twotone">Two-tone</Label>
          <Input id="twotone" value={panel.twoTone ?? ""} onChange={(e) => set({ twoTone: e.target.value || undefined })} placeholder="e.g. black roof and pillars" />
        </div>
        <div>
          <Label htmlFor="accents">Accents</Label>
          <Input id="accents" value={panel.accents ?? ""} onChange={(e) => set({ accents: e.target.value || undefined })} placeholder="e.g. champagne" />
        </div>
      </div>
      {(panel.paintHex || panel.paintFinish || panel.twoTone || panel.accents) && (
        <button type="button" className="text-xs text-titanium underline hover:text-porcelain" onClick={() => { setHexDraft(""); set({ paintHex: undefined, paintFinish: undefined, twoTone: undefined, accents: undefined }); }}>Clear paint settings</button>
      )}
    </div>
  );
}

export interface RefImage { id: string; name: string; url: string | null }

export function ReferencesPanel({ refs, selected, onToggle, onUploaded, onDeleted, signedIn }: {
  refs: RefImage[]; selected: string[]; onToggle: (id: string) => void; onUploaded: (r: RefImage) => void; onDeleted: (id: string) => void; signedIn: boolean;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const upload = async (file: File) => {
    setError(null);
    if (file.size > 10 * 1024 * 1024) return setError("Images must be 10 MB or smaller.");
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) return setError("Use a PNG, JPEG or WebP image.");
    setBusy(true);
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch("/api/v1/references", { method: "POST", body: fd });
    const json = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return setError(json.error?.message ?? "Upload failed.");
    onUploaded(json.data);
    if (selected.length < 3) onToggle(json.data.id);
  };
  if (!signedIn) return <p className="text-sm text-titanium">Sign in to upload reference images. They stay private to your account.</p>;
  return (
    <div className="space-y-4">
      <button type="button" onClick={() => input.current?.click()} disabled={busy}
        onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (f) upload(f); }}
        className="flex w-full flex-col items-center gap-2 rounded-2xl border border-dashed border-white/15 px-4 py-6 text-sm text-titanium transition hover:border-champagne/50 hover:text-porcelain">
        {busy ? <Loader2 className="size-6 animate-spin" /> : <ImagePlus className="size-6" />}
        {busy ? "Uploading…" : "Drop an image or click to upload"}
        <span className="text-xs text-mist">PNG, JPEG or WebP · up to 10 MB · private</span>
      </button>
      <input ref={input} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) upload(f); e.target.value = ""; }} />
      {error && <p className="text-xs text-danger" role="alert">{error}</p>}
      {refs.length > 0 && (
        <div className="grid grid-cols-3 gap-2">
          {refs.map((r) => {
            const on = selected.includes(r.id);
            return (
              <div key={r.id} className={cn("group relative overflow-hidden rounded-xl border-2", on ? "border-champagne" : "border-transparent")}>
                <button type="button" onClick={() => onToggle(r.id)} aria-pressed={on} aria-label={`Use ${r.name} as reference`} className="block aspect-square w-full bg-graphite">
                  {r.url && (
                    // Signed, short-lived storage URLs: not worth sending through the image optimiser.
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={r.url} alt={r.name} className="h-full w-full object-cover" />
                  )}
                </button>
                {on && <span className="absolute start-1.5 top-1.5 grid size-5 place-items-center rounded-full bg-champagne text-midnight"><Check className="size-3" /></span>}
                <button type="button" aria-label={`Delete ${r.name}`} onClick={async () => { const res = await fetch(`/api/v1/references/${r.id}`, { method: "DELETE" }); if (res.ok) onDeleted(r.id); }}
                  className="absolute end-1.5 top-1.5 grid size-6 place-items-center rounded-full bg-black/60 text-titanium opacity-0 transition hover:text-danger group-hover:opacity-100 focus:opacity-100">
                  <Trash2 className="size-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      )}
      <p className="text-xs text-mist">Select up to 3. Only upload images you have the right to use. References are never made public automatically.</p>
    </div>
  );
}
