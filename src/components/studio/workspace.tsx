"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle, ArrowLeft, Check, ChevronDown, Columns2, Copy, Download, Globe2, Heart, History, Link2, Loader2, Lock,
  Maximize2, Minimize2, Redo2, RefreshCw, RotateCcw, Share2, Sparkles, Undo2, Wand2, X,
} from "lucide-react";
import type { PanelOptions } from "@/lib/ai/plan";
import type { DesignAsset, DesignVersion, StudioMode, TransformationPlan, Visibility } from "@/lib/types";
import { cn, relativeTime } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { OutputTypeBadge, Badge } from "@/components/ui/badge";
import { Label, Select, Textarea } from "@/components/ui/field";
import { CompareSlider } from "@/components/ui/compare-slider";
import { VehicleArt } from "@/components/vehicle/vehicle-art";
import {
  ACCESSORY_OPTIONS, BodyPanel, CATEGORY_OPTIONS, ChipToggle, INTERIOR_OPTIONS, PaintPanel, ReferencesPanel, STYLE_OPTIONS, VIEW_OPTIONS, type RefImage,
} from "./panels";
import { VehiclePicker, type PickerVehicle } from "./vehicle-picker";

export interface WorkspaceProps {
  mode: StudioMode;
  vehicle: PickerVehicle | null;
  vehicles: PickerVehicle[];
  project: { id: string; title: string; visibility: Visibility; isFavorite: boolean } | null;
  initialVersions: DesignVersion[];
  signedIn: boolean;
  ai: { editing: boolean; demo: boolean; dailyLimit: number; usedToday: number | null };
  initialPrompt?: string;
}

type Tab = "describe" | "body" | "paint" | "interior" | "wheels" | "refs";

const TRANSFORM_IDEAS = [
  "Extend the rear passenger cabin, shorten the cargo bed and merge them into one continuous body with a panoramic roof and a premium metallic dark green finish.",
  "Turn it into an aggressive off-road concept: lifted, wide arches, all-terrain tyres, roof rack and LED light bar, satin black.",
  "Redesign it as a futuristic electric concept with a closed grille, slim light bars and aero wheels in pearl white.",
  "Give it a luxury interior: quilted black and tan leather, ambient lighting and a minimal dashboard.",
];
const IMAGINE_IDEAS = [
  "A futuristic electric SUV with a muscular off-road body, panoramic glass roof, premium luxury interior, oversized wheels and a minimal exterior.",
  "A low electric supercar with a teardrop canopy, glowing light blade across the rear and colour-shifting paint.",
  "A retro-inspired 1960s-style coupé reimagined as a modern electric grand tourer in racing green.",
  "A rugged expedition van with a pop-up roof, external storage and desert tan paint.",
];

const POLL_MS = 2000;

export function StudioWorkspace(props: WorkspaceProps) {
  const router = useRouter();
  const [mode, setMode] = useState<StudioMode>(props.mode);
  const [vehicle, setVehicle] = useState<PickerVehicle | null>(props.vehicle);
  const [pickerOpen, setPickerOpen] = useState(props.mode === "transform" && !props.vehicle && !props.project);
  const [project, setProject] = useState(props.project);
  const [versions, setVersions] = useState<DesignVersion[]>(props.initialVersions);
  const [prompt, setPrompt] = useState(props.initialPrompt ?? "");
  const [panel, setPanelState] = useState<PanelOptions>({ preserveIdentity: true });
  const [count, setCount] = useState(2);
  const [tab, setTab] = useState<Tab>("describe");
  const [refs, setRefs] = useState<RefImage[]>([]);
  const [selectedRefs, setSelectedRefs] = useState<string[]>([]);
  const [plan, setPlan] = useState<TransformationPlan | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ message: string; retry?: boolean } | null>(null);
  const [usedToday, setUsedToday] = useState(props.ai.usedToday);
  const [notice, setNotice] = useState<string | null>(null);
  const [compare, setCompare] = useState(false);
  const [full, setFull] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [showControls, setShowControls] = useState(true);

  // View history: which version is on screen. Undo/redo walk this stack; nothing is ever deleted.
  const lastCompleted = [...props.initialVersions].reverse().find((v) => v.status === "completed");
  const [stack, setStack] = useState<(string | null)[]>([lastCompleted?.id ?? null]);
  const [cursor, setCursor] = useState(0);
  const currentId = stack[cursor] ?? null;
  const show = useCallback((id: string | null) => {
    setStack((s) => [...s.slice(0, cursor + 1), id]);
    setCursor((c) => c + 1);
    setCompare(false);
  }, [cursor]);

  const current = versions.find((v) => v.id === currentId) ?? null;
  const [assetIdx, setAssetIdx] = useState<Record<string, number>>({});
  const currentAsset: DesignAsset | null = current?.assets.length
    ? current.assets[Math.min(assetIdx[current.id] ?? Math.max(0, current.assets.findIndex((a) => a.id === current.selectedAssetId)), current.assets.length - 1)]
    : null;
  const pending = versions.filter((v) => v.status === "queued" || v.status === "running");
  const viewer = useRef<HTMLDivElement>(null);

  const setPanel = (p: Partial<PanelOptions>) => setPanelState((s) => ({ ...s, ...p }));

  // Restore a draft saved before sign-in.
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem("virturo:draft");
      if (!raw) return;
      const d = JSON.parse(raw);
      if (d.mode === props.mode && (!props.vehicle || d.vehicle === props.vehicle.slug)) {
        // Restoring a draft from sessionStorage (an external store) after sign-in.
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setPrompt(d.prompt ?? "");
        setPanelState(d.panel ?? {});
        setCount(d.count ?? 2);
      }
      sessionStorage.removeItem("virturo:draft");
    } catch { /* storage unavailable */ }
  }, [props.mode, props.vehicle]);

  useEffect(() => {
    if (!props.signedIn) return;
    fetch("/api/v1/references").then((r) => (r.ok ? r.json() : null)).then((j) => j && setRefs(j.data)).catch(() => {});
  }, [props.signedIn]);

  // Live interpretation preview (free, nothing stored).
  useEffect(() => {
    if (prompt.trim().length < 6) return;
    const t = setTimeout(async () => {
      const res = await fetch("/api/v1/interpret", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ prompt, mode, vehicleSlug: vehicle?.slug, panel }) }).catch(() => null);
      if (res?.ok) setPlan((await res.json()).data);
    }, 450);
    return () => clearTimeout(t);
  }, [prompt, mode, vehicle?.slug, panel]);

  // Poll running versions.
  useEffect(() => {
    if (!pending.length) return;
    const t = setInterval(async () => {
      for (const v of pending) {
        if (v.id.startsWith("local-")) continue;
        const res = await fetch(`/api/v1/versions/${v.id}`).catch(() => null);
        if (!res?.ok) continue;
        const next: DesignVersion = (await res.json()).data;
        setVersions((list) => list.map((x) => (x.id === next.id ? next : x)));
        if (next.status === "completed") {
          show(next.id);
          router.refresh();
        }
        if (next.status === "failed") {
          setError({ message: next.error ?? "Generation failed.", retry: true });
          router.refresh();
        }
      }
    }, POLL_MS);
    return () => clearInterval(t);
  }, [pending, show, router]);

  useEffect(() => {
    const on = () => setFull(document.fullscreenElement === viewer.current);
    document.addEventListener("fullscreenchange", on);
    return () => document.removeEventListener("fullscreenchange", on);
  }, []);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 2600); return () => clearTimeout(t); } }, [toast]);

  const ensureProject = async () => {
    if (project) return project;
    const res = await fetch("/api/v1/projects", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ mode, vehicleSlug: vehicle?.slug }) });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error?.message ?? "Could not create the design.");
    const p = { id: json.data.id, title: json.data.title, visibility: json.data.visibility, isFavorite: json.data.is_favorite };
    setProject(p);
    window.history.replaceState(null, "", `/studio/${p.id}`);
    return p;
  };

  const generate = async (opts: { refine?: boolean } = {}) => {
    setError(null);
    if (!props.signedIn) {
      try { sessionStorage.setItem("virturo:draft", JSON.stringify({ mode, vehicle: vehicle?.slug, prompt, panel, count })); } catch {}
      const next = `/studio/new?mode=${mode}${vehicle ? `&vehicle=${vehicle.slug}` : ""}`;
      router.push(`/login?next=${encodeURIComponent(next)}`);
      return;
    }
    if (mode === "transform" && !vehicle) { setPickerOpen(true); return; }
    if (prompt.trim().length < 3) { setError({ message: "Describe what you want to create first." }); return; }
    const n = opts.refine ? Math.min(count, 2) : count;
    if (usedToday != null && usedToday + n > props.ai.dailyLimit) {
      setError({ message: `You've used ${usedToday} of today's ${props.ai.dailyLimit} free images. The limit resets at midnight UTC.` });
      return;
    }
    setBusy(true);
    setNotice(null);
    const localId = `local-${crypto.randomUUID()}`;
    try {
      const p = await ensureProject();
      const body = {
        prompt, panel, count: n, referenceIds: selectedRefs,
        ...(opts.refine && current ? { parentVersionId: current.id, parentAssetId: currentAsset?.id } : {}),
      };
      const placeholder: DesignVersion = {
        id: localId, projectId: p.id, parentVersionId: opts.refine ? current?.id ?? null : null, label: "Generating…", prompt,
        plan: plan ?? ({} as TransformationPlan), provider: "", model: "", status: "running", error: null, assets: [], selectedAssetId: null, costUsd: null,
        createdAt: new Date().toISOString(),
      };
      setVersions((list) => [...list, placeholder]);
      if (window.innerWidth < 1024) viewer.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      const res = await fetch(`/api/v1/projects/${p.id}/generations`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error?.message ?? "Generation failed. Please try again.");
      const v: DesignVersion = json.data.version;
      setVersions((list) => [...list.filter((x) => x.id !== localId), v]);
      if (typeof json.data.usedToday === "number") setUsedToday(json.data.usedToday);
      if (json.data.notice) setNotice(json.data.notice);
      if (v.status === "completed") { show(v.id); router.refresh(); }
    } catch (e) {
      setVersions((list) => list.filter((x) => x.id !== localId));
      setError({ message: e instanceof Error ? e.message : "Something went wrong.", retry: true });
    } finally {
      setBusy(false);
    }
  };

  const patchProject = async (patch: Record<string, unknown>) => {
    if (!project) return null;
    const res = await fetch(`/api/v1/projects/${project.id}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify(patch) });
    if (!res.ok) { setToast("Couldn't save that change."); return null; }
    const j = (await res.json()).data;
    const p = { id: j.id, title: j.title, visibility: j.visibility, isFavorite: j.is_favorite };
    setProject(p);
    return p;
  };

  const selectAsset = async (i: number) => {
    if (!current) return;
    setAssetIdx((m) => ({ ...m, [current.id]: i }));
    fetch(`/api/v1/versions/${current.id}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ selectedAssetId: current.assets[i].id }) });
  };

  const download = async () => {
    if (!currentAsset) return;
    const res = await fetch(currentAsset.url);
    const blob = await res.blob();
    const ext = blob.type.includes("svg") ? "svg" : blob.type.includes("jpeg") ? "jpg" : blob.type.includes("webp") ? "webp" : "png";
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${(project?.title ?? "virturo-concept").replace(/[^\w-]+/g, "-").toLowerCase()}-${current?.label.replace(/\s+/g, "-").toLowerCase()}.${ext}`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const parentOf = (v: DesignVersion | null) => (v?.parentVersionId ? versions.find((x) => x.id === v.parentVersionId) ?? null : null);
  const beforeNode = (() => {
    const parent = parentOf(current);
    const pa = parent?.assets.find((a) => a.id === parent.selectedAssetId) ?? parent?.assets[0];
    if (pa) return <Img src={pa.url} alt="Previous version" />;
    if (vehicle) return vehicle.imageUrl ? <Img src={vehicle.imageUrl} alt={vehicle.name} /> : <VehicleArt bodyStyle={vehicle.bodyStyle} paint={vehicle.paintHex} className="h-full w-full" idPrefix="ws-before" />;
    return null;
  })();
  const beforeLabel = parentOf(current) ? parentOf(current)!.label : "Original";

  const ideas = mode === "transform" ? TRANSFORM_IDEAS : IMAGINE_IDEAS;
  const isPickupLike = vehicle ? ["pickup", "van", "rv", "suv"].includes(vehicle.bodyStyle) : true;
  const tabs: { id: Tab; label: string; dot?: boolean }[] = [
    { id: "describe", label: "Describe" },
    { id: "body", label: "Body", dot: Boolean(panel.bodyChanges?.length || (panel.bodyMode && panel.bodyMode !== "original")) },
    { id: "paint", label: "Paint", dot: Boolean(panel.paintHex || panel.paintFinish) },
    { id: "interior", label: "Interior", dot: Boolean(panel.interior?.length) },
    { id: "wheels", label: "Wheels & parts", dot: Boolean(panel.accessories?.length) },
    { id: "refs", label: "References", dot: selectedRefs.length > 0 },
  ];

  return (
    <div className="grid min-h-[calc(100dvh-56px)] lg:grid-cols-[minmax(0,1fr)_440px]">
      {/* ---------- VISUALISATION ---------- */}
      <section className="flex min-w-0 flex-col border-white/6 lg:border-e" aria-label="Design canvas">
        <div className="flex flex-wrap items-center gap-2 border-b border-white/6 px-4 py-2.5">
          <ModeSwitch mode={mode} disabled={Boolean(project)} onChange={(m) => { setMode(m); if (m === "transform" && !vehicle) setPickerOpen(true); }} />
          {mode === "transform" && (
            <button onClick={() => !project && setPickerOpen(true)} disabled={Boolean(project)}
              className="inline-flex min-w-0 items-center gap-2 rounded-full border border-white/10 px-3 py-1.5 text-sm text-titanium hover:border-white/25 disabled:cursor-default disabled:hover:border-white/10">
              <span className="truncate">{vehicle ? vehicle.name : "Choose a vehicle"}</span>{!project && <ChevronDown className="size-4 shrink-0" />}
            </button>
          )}
          {project && <EditableTitle key={project.title} title={project.title} onSave={(t) => patchProject({ title: t })} />}
          <div className="ms-auto flex items-center gap-1">
            <IconBtn label="Undo" disabled={cursor === 0} onClick={() => setCursor((c) => Math.max(0, c - 1))}><Undo2 className="size-4 rtl:-scale-x-100" /></IconBtn>
            <IconBtn label="Redo" disabled={cursor >= stack.length - 1} onClick={() => setCursor((c) => Math.min(stack.length - 1, c + 1))}><Redo2 className="size-4 rtl:-scale-x-100" /></IconBtn>
            <IconBtn label="Reset to original" disabled={!currentId} onClick={() => show(null)}><RotateCcw className="size-4" /></IconBtn>
            <IconBtn label="Compare with original" disabled={!currentAsset || !beforeNode} active={compare} onClick={() => setCompare((c) => !c)}><Columns2 className="size-4" /></IconBtn>
            <IconBtn label="Download image" disabled={!currentAsset} onClick={download}><Download className="size-4" /></IconBtn>
            <IconBtn label={full ? "Exit fullscreen" : "Fullscreen"} onClick={() => (full ? document.exitFullscreen() : viewer.current?.requestFullscreen?.())}>{full ? <Minimize2 className="size-4" /> : <Maximize2 className="size-4" />}</IconBtn>
          </div>
        </div>

        <div ref={viewer} className="relative flex flex-1 flex-col bg-[radial-gradient(80%_70%_at_50%_40%,#1f252f,#0d1014)]">
          <div className="relative m-3 flex flex-1 items-center overflow-hidden rounded-[20px] sm:m-5">
            <div className="relative mx-auto aspect-[16/9] max-h-full w-full">
              {current && currentAsset ? (
                compare && beforeNode ? (
                  <CompareSlider className="absolute inset-0" before={beforeNode} after={<Img src={currentAsset.url} alt={current.label} />} beforeLabel={beforeLabel} afterLabel={current.label} />
                ) : (
                  <Img src={currentAsset.url} alt={`${project?.title ?? "Concept"} — ${current.label}`} />
                )
              ) : vehicle && mode === "transform" ? (
                vehicle.imageUrl ? <Img src={vehicle.imageUrl} alt={vehicle.name} /> : <VehicleArt bodyStyle={vehicle.bodyStyle} paint={vehicle.paintHex} className="absolute inset-0" idPrefix="ws-base" />
              ) : (
                <div className="absolute inset-0 grid place-items-center p-6 text-center">
                  <div className="max-w-md">
                    <Sparkles className="mx-auto size-8 text-champagne" />
                    <p className="mt-4 font-display text-2xl">{mode === "imagine" ? "Describe a vehicle that doesn’t exist yet." : "Choose a vehicle to transform."}</p>
                    <p className="mt-2 text-sm text-titanium">Your concepts will appear here. Each run creates a saved version you can compare, refine and restore.</p>
                  </div>
                </div>
              )}

              {pending.length > 0 && <ProgressOverlay version={pending[pending.length - 1]} />}

              <div className="pointer-events-none absolute start-3 top-3 flex flex-wrap gap-1.5">
                {current && currentAsset ? <OutputTypeBadge type={currentAsset.outputType} /> : vehicle && mode === "transform" ? <OutputTypeBadge type={vehicle.imageUrl ? "photo" : "illustration"} /> : null}
                {current && <Badge>{current.label}</Badge>}
                {!current && vehicle && mode === "transform" && <Badge>Original</Badge>}
              </div>
            </div>
          </div>

          {current && current.assets.length > 1 && (
            <div className="no-scrollbar flex gap-2 overflow-x-auto px-5 pb-4" role="listbox" aria-label="Variations">
              {current.assets.map((a, i) => (
                <button key={a.id} role="option" aria-selected={currentAsset?.id === a.id} onClick={() => selectAsset(i)}
                  className={cn("relative aspect-[16/9] w-36 shrink-0 overflow-hidden rounded-xl border-2 transition", currentAsset?.id === a.id ? "border-champagne" : "border-transparent opacity-70 hover:opacity-100")}>
                  <Img src={a.url} alt={`Variation ${i + 1}`} />
                  <span className="absolute bottom-1 start-1 rounded-full bg-black/60 px-1.5 text-[10px]">{i + 1}</span>
                </button>
              ))}
            </div>
          )}

          {current && (
            <div className="border-t border-white/6 px-5 py-3 text-xs text-mist">
              <span className="text-titanium">{current.plan?.summary}</span>
              <span className="ms-2">· {current.model} · free</span>
              {currentAsset?.basedOn && (
                <p className="mt-1">
                  Edited from a photo{currentAsset.basedOn.author ? ` by ${currentAsset.basedOn.author}` : ""} ({currentAsset.basedOn.sourceUrl ? <a href={currentAsset.basedOn.sourceUrl} target="_blank" rel="noreferrer" className="underline-offset-2 hover:underline">Wikimedia Commons</a> : "Wikimedia Commons"}, {currentAsset.basedOn.license}). This concept is shared under the same licence.
                </p>
              )}
            </div>
          )}
        </div>

        <HistoryStrip versions={versions} currentId={currentId} onSelect={show} />
      </section>

      {/* ---------- CONTROLS ---------- */}
      <aside className="flex min-w-0 flex-col bg-graphite/40" aria-label="AI controls">
        <button className="flex items-center justify-between border-b border-white/6 px-5 py-3 text-sm font-medium lg:hidden" onClick={() => setShowControls((s) => !s)} aria-expanded={showControls}>
          AI controls <ChevronDown className={cn("size-4 transition", showControls && "rotate-180")} />
        </button>
        <div className={cn("flex min-h-0 flex-1 flex-col", !showControls && "hidden lg:flex")}>
          <div className="no-scrollbar flex gap-1 overflow-x-auto border-b border-white/6 px-3 py-2" role="tablist">
            {tabs.map((t) => (
              <button key={t.id} role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)}
                className={cn("relative shrink-0 rounded-full px-3 py-1.5 text-xs font-medium transition", tab === t.id ? "bg-white/10 text-porcelain" : "text-titanium hover:text-porcelain")}>
                {t.label}{t.dot && <span className="absolute end-1 top-1 size-1.5 rounded-full bg-champagne" />}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto p-5">
            {tab === "describe" && (
              <div className="space-y-5">
                <div>
                  <Label htmlFor="prompt">{current ? "Describe a change or a new direction" : mode === "transform" ? "How should it change?" : "Describe your vehicle"}</Label>
                  <Textarea id="prompt" rows={6} value={prompt} onChange={(e) => setPrompt(e.target.value)} maxLength={2000}
                    placeholder={mode === "transform" ? "e.g. Extend the rear cabin, shorten the bed, merge them into one body, panoramic roof, metallic dark green" : "e.g. A futuristic electric SUV with a muscular off-road body and oversized wheels"}
                    onKeyDown={(e) => { if ((e.metaKey || e.ctrlKey) && e.key === "Enter") generate(); }} />
                  <div className="mt-1.5 flex justify-between text-[11px] text-mist"><span>⌘/Ctrl + Enter to generate</span><span>{prompt.length}/2000</span></div>
                </div>
                {!prompt && (
                  <div>
                    <Label>Try an idea</Label>
                    <div className="space-y-2">
                      {ideas.map((i) => <button key={i} onClick={() => setPrompt(i)} className="block w-full rounded-xl border border-white/8 p-3 text-start text-xs leading-relaxed text-titanium transition hover:border-white/25 hover:text-porcelain">{i}</button>)}
                    </div>
                  </div>
                )}
                {mode === "imagine" && (
                  <>
                    <div>
                      <Label htmlFor="category">Vehicle category</Label>
                      <Select id="category" value={panel.category ?? ""} onChange={(e) => setPanel({ category: e.target.value || undefined })}>
                        <option value="">Infer from my description</option>
                        {CATEGORY_OPTIONS.map((c) => <option key={c}>{c}</option>)}
                      </Select>
                    </div>
                    <div><Label>Design direction</Label><ChipToggle options={STYLE_OPTIONS} value={panel.style ?? []} onChange={(v) => setPanel({ style: v })} max={4} /></div>
                  </>
                )}
                {mode === "transform" && (
                  <label className="flex items-start gap-3 rounded-xl border border-white/8 p-3 text-sm">
                    <input type="checkbox" className="mt-0.5 accent-[#c5a46d]" checked={panel.preserveIdentity !== false} onChange={(e) => setPanel({ preserveIdentity: e.target.checked })} />
                    <span><span className="block font-medium">Keep it recognisable</span><span className="text-xs text-mist">Preserve the original vehicle’s identity where it isn’t being changed.</span></span>
                  </label>
                )}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label htmlFor="view">Camera</Label>
                    <Select id="view" value={panel.view ?? ""} onChange={(e) => setPanel({ view: (e.target.value || undefined) as PanelOptions["view"] })}>
                      <option value="">Auto</option>
                      {VIEW_OPTIONS.map((v) => <option key={v.value} value={v.value}>{v.label}</option>)}
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="count">Variations</Label>
                    <Select id="count" value={count} onChange={(e) => setCount(Number(e.target.value))}>
                      {[1, 2, 3, 4].map((n) => <option key={n} value={n}>{n}</option>)}
                    </Select>
                  </div>
                </div>
              </div>
            )}
            {tab === "body" && <BodyPanel panel={panel} set={setPanel} isPickupLike={isPickupLike} />}
            {tab === "paint" && <PaintPanel panel={panel} set={setPanel} />}
            {tab === "interior" && (
              <div className="space-y-3">
                <Label>Interior concepts</Label>
                <ChipToggle options={INTERIOR_OPTIONS} value={panel.interior ?? []} onChange={(v) => setPanel({ interior: v })} />
                <p className="text-xs text-mist">Tip: set Camera to “Interior” on the Describe tab to render the cabin.</p>
              </div>
            )}
            {tab === "wheels" && (
              <div className="space-y-3">
                <Label>Wheels, accessories & modifications</Label>
                <ChipToggle options={ACCESSORY_OPTIONS} value={panel.accessories ?? []} onChange={(v) => setPanel({ accessories: v })} />
              </div>
            )}
            {tab === "refs" && (
              <ReferencesPanel refs={refs} selected={selectedRefs} signedIn={props.signedIn}
                onToggle={(id) => setSelectedRefs((s) => (s.includes(id) ? s.filter((x) => x !== id) : s.length < 3 ? [...s, id] : s))}
                onUploaded={(r) => setRefs((l) => [r, ...l])} onDeleted={(id) => { setRefs((l) => l.filter((x) => x.id !== id)); setSelectedRefs((s) => s.filter((x) => x !== id)); }} />
            )}

            {plan && prompt.trim().length >= 6 && (plan.body.changes.length + plan.accessories.length + plan.interior.length + plan.style.length > 0 || plan.paint) && (
              <div className="mt-6 rounded-2xl border border-white/8 bg-midnight/50 p-4">
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-champagne">VIRTURO understood</p>
                <p className="mt-2 text-sm text-titanium">{plan.summary}</p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {plan.body.mode !== "original" && <Badge tone="champagne">{plan.body.mode} body</Badge>}
                  {plan.body.changes.map((c) => <Badge key={c}>{c}</Badge>)}
                  {plan.paint && <Badge><span className="size-2.5 rounded-full" style={{ background: plan.paint.hex ?? "transparent" }} />{[plan.paint.finish, plan.paint.colorName ?? plan.paint.hex].filter(Boolean).join(" ")}</Badge>}
                  {[...plan.interior, ...plan.accessories, ...plan.style].map((c) => <Badge key={c}>{c}</Badge>)}
                </div>
              </div>
            )}
          </div>

          <div className="sticky bottom-0 space-y-3 border-t border-white/6 bg-graphite/95 p-4 backdrop-blur">
            {error && (
              <div role="alert" className="flex items-start gap-2 rounded-xl border border-danger/30 bg-danger/10 p-3 text-sm text-danger">
                <AlertTriangle className="mt-0.5 size-4 shrink-0" />
                <span className="flex-1">{error.message}</span>
                {error.retry && <button onClick={() => generate()} className="inline-flex items-center gap-1 text-xs underline"><RefreshCw className="size-3" />Retry</button>}
                <button aria-label="Dismiss" onClick={() => setError(null)}><X className="size-4" /></button>
              </div>
            )}
            {notice && (
              <p className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-titanium">{notice}</p>
            )}
            {props.ai.demo && (
              <p className="rounded-xl border border-warning/25 bg-warning/8 px-3 py-2 text-xs text-warning">Offline demo mode: results are labelled illustrations, not AI images.</p>
            )}
            <div className="flex gap-2">
              <Button className="flex-1" size="lg" onClick={() => generate()} disabled={busy}>
                {busy ? <Loader2 className="size-5 animate-spin" /> : <Wand2 className="size-5" />}
                {current ? `Generate ${count} new` : `Generate ${count === 1 ? "design" : `${count} variations`}`}
              </Button>
              {current && (
                <Button variant="outline" size="lg" onClick={() => generate({ refine: true })} disabled={busy || !currentAsset} title="Apply the change to the image on screen">
                  Refine this
                </Button>
              )}
            </div>
            <div className="flex items-center justify-between text-[11px] text-mist">
              <span title="VIRTURO is free. A daily fair-use limit keeps the shared free AI allowance available for everyone.">Free · {usedToday != null ? `${Math.max(0, props.ai.dailyLimit - usedToday)} of ${props.ai.dailyLimit} images left today` : `${props.ai.dailyLimit} images a day`}</span>
              {project && <ProjectActions project={project} onPatch={patchProject} onToast={setToast} />}
            </div>
          </div>
        </div>
      </aside>

      {pickerOpen && (
        <VehiclePicker vehicles={props.vehicles} onClose={() => { setPickerOpen(false); if (!vehicle) setMode("imagine"); }}
          onPick={(v) => { setVehicle(v); setPickerOpen(false); window.history.replaceState(null, "", `/studio/new?mode=transform&vehicle=${v.slug}`); }} />
      )}
      {toast && <div role="status" className="fixed bottom-6 start-1/2 z-50 -translate-x-1/2 rtl:translate-x-1/2 animate-rise rounded-full border border-white/10 bg-graphite px-4 py-2 text-sm shadow-[var(--shadow-lift)]">{toast}</div>}
    </div>
  );
}

function Img({ src, alt }: { src: string; alt: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={alt} className="absolute inset-0 h-full w-full object-contain" draggable={false} />;
}

function IconBtn({ label, onClick, disabled, active, children }: { label: string; onClick: () => void; disabled?: boolean; active?: boolean; children: React.ReactNode }) {
  return (
    <button aria-label={label} title={label} onClick={onClick} disabled={disabled}
      className={cn("grid size-9 place-items-center rounded-full transition disabled:opacity-30", active ? "bg-champagne/20 text-champagne-soft" : "text-titanium hover:bg-white/8 hover:text-porcelain")}>
      {children}
    </button>
  );
}

function ModeSwitch({ mode, onChange, disabled }: { mode: StudioMode; onChange: (m: StudioMode) => void; disabled: boolean }) {
  return (
    <div className="flex rounded-full bg-white/6 p-0.5 text-xs" role="radiogroup" aria-label="Creation mode">
      {(["transform", "imagine"] as const).map((m) => (
        <button key={m} role="radio" aria-checked={mode === m} disabled={disabled && mode !== m} onClick={() => onChange(m)}
          className={cn("rounded-full px-3 py-1.5 font-medium transition disabled:opacity-30", mode === m ? "bg-porcelain text-midnight" : "text-titanium hover:text-porcelain")}>
          {m === "transform" ? "Transform" : "Imagine"}
        </button>
      ))}
    </div>
  );
}

function EditableTitle({ title, onSave }: { title: string; onSave: (t: string) => void }) {
  const [v, setV] = useState(title);
  return (
    <input value={v} onChange={(e) => setV(e.target.value)} onBlur={() => v.trim() && v !== title && onSave(v.trim())} onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
      aria-label="Design title" maxLength={120}
      className="min-w-0 max-w-64 rounded-lg bg-transparent px-2 py-1 font-display text-sm font-semibold text-porcelain outline-none hover:bg-white/5 focus:bg-white/8" />
  );
}

function ProgressOverlay({ version }: { version: DesignVersion }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 500); return () => clearInterval(t); }, []);
  const secs = Math.max(0, Math.round((now - new Date(version.createdAt).getTime()) / 1000));
  const stage = secs < 2 ? "Interpreting your design brief" : secs < 25 ? "Generating design variations" : "Free AI service is busy — still working";
  const pct = Math.min(95, 8 + secs * 3);
  return (
    <div className="absolute inset-0 grid place-items-center bg-midnight/70 backdrop-blur-sm" role="status" aria-live="polite">
      <div className="w-72 text-center">
        <Loader2 className="mx-auto size-8 animate-spin text-champagne" />
        <p className="mt-4 font-display text-lg">{stage}…</p>
        <div className="mt-4 h-1 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-champagne transition-all duration-500" style={{ width: `${pct}%` }} /></div>
        <p className="mt-2 text-xs text-mist">{secs}s · usually 5–30s on the free AI service</p>
      </div>
    </div>
  );
}

function HistoryStrip({ versions, currentId, onSelect }: { versions: DesignVersion[]; currentId: string | null; onSelect: (id: string) => void }) {
  if (!versions.length) return null;
  return (
    <div className="border-t border-white/6 px-4 py-3">
      <p className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-mist"><History className="size-3.5" />Design history</p>
      <ol className="no-scrollbar flex gap-2 overflow-x-auto">
        {[...versions].reverse().map((v) => {
          const a = v.assets.find((x) => x.id === v.selectedAssetId) ?? v.assets[0];
          return (
            <li key={v.id}>
              <button onClick={() => v.status === "completed" && onSelect(v.id)} disabled={v.status !== "completed"} aria-current={currentId === v.id}
                title={v.prompt}
                className={cn("w-40 shrink-0 overflow-hidden rounded-xl border text-start transition", currentId === v.id ? "border-champagne" : "border-white/8 hover:border-white/25", v.status !== "completed" && "cursor-default")}>
                <div className="relative aspect-[16/9] bg-graphite">
                  {a && <Img src={a.url} alt={v.label} />}
                  {(v.status === "queued" || v.status === "running") && <div className="absolute inset-0 grid place-items-center"><Loader2 className="size-5 animate-spin text-champagne" /></div>}
                  {v.status === "failed" && <div className="absolute inset-0 grid place-items-center text-[11px] text-danger">Failed</div>}
                </div>
                <div className="p-2">
                  <p className="truncate text-xs font-medium">{v.label}</p>
                  <p className="truncate text-[11px] text-mist">{relativeTime(v.createdAt)}</p>
                </div>
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function ProjectActions({ project, onPatch, onToast }: { project: { id: string; visibility: Visibility; isFavorite: boolean }; onPatch: (p: Record<string, unknown>) => Promise<unknown>; onToast: (s: string) => void }) {
  const [open, setOpen] = useState(false);
  const link = typeof window !== "undefined" ? `${window.location.origin}/d/${project.id}` : "";
  const VisIcon = project.visibility === "public" ? Globe2 : project.visibility === "link" ? Link2 : Lock;
  const vis = useMemo(() => [
    { v: "private" as const, t: "Private", d: "Only you" },
    { v: "link" as const, t: "Anyone with the link", d: "Not listed in the gallery" },
    { v: "public" as const, t: "Public", d: "Shown in the community gallery" },
  ], []);
  return (
    <div className="relative flex items-center gap-1">
      <button onClick={async () => { await onPatch({ isFavorite: !project.isFavorite }); onToast(project.isFavorite ? "Removed from favourites" : "Saved to My Garage favourites"); }}
        className="inline-flex items-center gap-1 rounded-full px-2 py-1 hover:bg-white/8 hover:text-porcelain" aria-pressed={project.isFavorite}>
        <Heart className={cn("size-3.5", project.isFavorite && "fill-champagne text-champagne")} />{project.isFavorite ? "Saved" : "Save"}
      </button>
      <button onClick={() => setOpen((o) => !o)} className="inline-flex items-center gap-1 rounded-full px-2 py-1 hover:bg-white/8 hover:text-porcelain" aria-expanded={open}>
        <Share2 className="size-3.5" />Share
      </button>
      <Link href="/garage" className="inline-flex items-center gap-1 rounded-full px-2 py-1 hover:bg-white/8 hover:text-porcelain"><ArrowLeft className="size-3.5 rtl:-scale-x-100" />Garage</Link>
      {open && (
        <div className="absolute bottom-9 end-0 z-30 w-72 animate-rise rounded-2xl border border-white/10 bg-graphite p-3 text-sm text-porcelain shadow-[var(--shadow-lift)]">
          <p className="mb-2 flex items-center gap-1.5 text-xs text-mist"><VisIcon className="size-3.5" />Who can see this design</p>
          {vis.map((o) => (
            <button key={o.v} onClick={() => onPatch({ visibility: o.v })} className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-start hover:bg-white/6">
              <span><span className="block">{o.t}</span><span className="block text-xs text-mist">{o.d}</span></span>
              {project.visibility === o.v && <Check className="size-4 text-champagne" />}
            </button>
          ))}
          {project.visibility !== "private" && (
            <button onClick={async () => { await navigator.clipboard.writeText(link); onToast("Link copied"); }} className="mt-2 flex w-full items-center gap-2 rounded-xl border border-white/10 px-3 py-2 text-xs text-titanium hover:border-white/25">
              <Copy className="size-3.5" /><span className="truncate">{link}</span>
            </button>
          )}
          <p className="mt-2 px-1 text-[11px] text-mist">Reference images are never shared.</p>
        </div>
      )}
    </div>
  );
}
