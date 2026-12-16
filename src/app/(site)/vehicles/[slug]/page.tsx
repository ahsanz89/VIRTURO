import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Box, CheckCircle2, CircleHelp, Images, Info, Sparkles, Wand2 } from "lucide-react";
import { getVehicle, similarVehicles } from "@/lib/catalog";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";
import { Container } from "@/components/ui/section";
import { Badge, OutputTypeBadge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { VehicleImage, imageKind } from "@/components/vehicle/vehicle-image";
import { VehicleCard } from "@/components/vehicle/vehicle-card";
import { Viewer3DLazy } from "@/components/vehicle/viewer-3d-lazy";
import { SaveVehicleButton } from "@/components/vehicle/save-vehicle-button";
import type { CapabilityLevel } from "@/lib/types";
import { SketchfabViewer } from "@/components/vehicle/sketchfab-viewer";
import { MediaTabs } from "@/components/vehicle/media-tabs";
import { findVehicle3D } from "@/lib/assets/sketchfab";

type Params = Promise<{ slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const v = await getVehicle((await params).slug);
  return v ? { title: `${v.manufacturer.name} ${v.model} ${v.year}`, description: v.summary } : { title: "Vehicle not found" };
}

const CAPABILITY: Record<CapabilityLevel, { label: string; body: string }> = {
  1: { label: "Image viewing", body: "Photos or illustrations only." },
  2: { label: "Gallery", body: "Images are available. No interactive 3D model exists for this vehicle yet — AI transformation works fully without one." },
  3: { label: "Interactive 3D", body: "A licensed 3D model you can rotate, zoom and repaint." },
  4: { label: "Editable 3D", body: "Component-level 3D customisation is available." },
  5: { label: "AI-assisted 3D", body: "AI-generated 3D concepts are available." },
};

export default async function VehiclePage({ params }: { params: Params }) {
  const { slug } = await params;
  const v = await getVehicle(slug);
  if (!v) notFound();
  const similar = await similarVehicles(v, 4);
  let saved = false;
  let signedIn = false;
  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    const { data } = await supabase.auth.getUser();
    signedIn = Boolean(data.user);
    if (data.user) {
      const { data: row } = await supabase.from("saved_vehicles").select("vehicle_slug").eq("user_id", data.user.id).eq("vehicle_slug", v.slug).maybeSingle();
      saved = Boolean(row);
    }
  }
  const cap = CAPABILITY[v.capability];
  const spin = !v.model3d && v.manufacturerSlug !== "virturo-studio" ? await findVehicle3D(v.manufacturer.name, v.model, v.year) : null;
  const kind = imageKind(v);
  const name = `${v.manufacturer.name} ${v.model}`;
  const credits = v.assets.filter((a) => a.license.requiresAttribution || a.author);

  const heroPhoto = (
    <div className="relative overflow-hidden rounded-[var(--radius-card)] border border-white/10">
      <VehicleImage vehicle={v} className="aspect-[16/9] w-full" priority sizes="(max-width: 1024px) 100vw, 60vw" />
      <OutputTypeBadge type={kind} className="absolute start-3 top-3" />
    </div>
  );

  return (
    <div>
      <Container className="pt-8">
        <nav aria-label="Breadcrumb" className="text-sm text-mist">
          <Link href="/explore" className="hover:text-porcelain">Explore</Link> <span className="mx-1.5">/</span>
          <Link href={`/manufacturers/${v.manufacturerSlug}`} className="hover:text-porcelain">{v.manufacturer.name}</Link> <span className="mx-1.5">/</span>
          <span className="text-titanium">{v.model}</span>
        </nav>
      </Container>

      <Container className="grid gap-10 py-8 lg:grid-cols-[1.5fr_1fr]">
        <div className="space-y-4">
          {v.model3d ? (
            <Viewer3DLazy url={v.model3d.url} paintable={v.model3d.paintableMaterials ?? []} title={name} className="aspect-[16/10] w-full" />
          ) : spin ? (
            <MediaTabs
              photo={heroPhoto}
              threeSixty={<SketchfabViewer model={spin} title={name} className="aspect-[16/9] w-full" autoLoad />}
            />
          ) : heroPhoto}
          <div className="flex flex-wrap items-center gap-2 text-xs text-mist">
            {v.model3d ? <OutputTypeBadge type="interactive-3d" /> : spin ? <Badge tone="signal">360° community 3D model</Badge> : <Badge><Images className="size-3" />{cap.label}</Badge>}
            <span>{spin ? "Real photos from Wikimedia Commons, plus a free interactive 3D model of this vehicle from Sketchfab." : cap.body}</span>
          </div>
          {!v.model3d && v.assets.length > 1 && (
            <div className="grid grid-cols-3 gap-3" aria-label="More photos">
              {v.assets.slice(1, 4).map((a) => (
                <a key={a.id} href={a.sourceUrl ?? a.url} target="_blank" rel="noreferrer" className="relative overflow-hidden rounded-xl border border-white/8 bg-graphite/50">
                  <VehicleImage vehicle={{ ...v, assets: [a] }} className="aspect-[16/10]" />
                  {a.angle && <span className="absolute bottom-1.5 start-1.5 rounded-full bg-black/60 px-2 py-0.5 text-[10px] capitalize text-titanium">{a.angle.replace("-3q", " ¾")}</span>}
                </a>
              ))}
            </div>
          )}
        </div>

        <div>
          <div className="flex flex-wrap gap-2">
            {v.isSample && <Badge tone="warning" title="Development data; specifications are not verified">Sample data</Badge>}
            {v.categories.map((c) => <Badge key={c} className="capitalize">{c}</Badge>)}
          </div>
          <p className="mt-5 text-sm uppercase tracking-[0.16em] text-mist">{v.manufacturer.name} · {v.year}{v.trim ? ` · ${v.trim}` : ""}</p>
          <h1 className="mt-2 font-display text-4xl font-semibold tracking-tight sm:text-5xl">{v.model}</h1>
          <p className="mt-4 leading-relaxed text-titanium">{v.summary}</p>

          <div className="mt-7 flex flex-wrap gap-3">
            <ButtonLink href={`/studio/new?mode=transform&vehicle=${v.slug}`} size="lg"><Wand2 className="size-5" />Transform with AI</ButtonLink>
            <SaveVehicleButton slug={v.slug} initialSaved={saved} signedIn={signedIn} />
          </div>
          {!v.model3d && !spin && (
            <p className="mt-3 flex items-start gap-2 text-xs text-mist"><Box className="mt-0.5 size-3.5 shrink-0" />360° view: no free 3D model of this vehicle was found yet.</p>
          )}

          <section className="mt-10">
            <h2 className="font-display text-lg font-semibold">Design highlights</h2>
            <ul className="mt-3 space-y-2">
              {v.designHighlights.map((h) => <li key={h} className="flex gap-2.5 text-sm text-titanium"><Sparkles className="mt-0.5 size-4 shrink-0 text-champagne" />{h}</li>)}
            </ul>
          </section>

          <section className="mt-10">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold">Specifications</h2>
              <span className="flex items-center gap-3 text-[11px] text-mist">
                <span className="flex items-center gap-1"><CheckCircle2 className="size-3 text-success" />Verified</span>
                <span className="flex items-center gap-1"><Info className="size-3 text-warning" />Estimated</span>
                <span className="flex items-center gap-1"><CircleHelp className="size-3" />Unknown</span>
              </span>
            </div>
            <dl className="mt-3 divide-y divide-white/6 rounded-2xl border border-white/8 bg-graphite/40">
              {v.specs.map((s) => (
                <div key={s.label} className="flex items-center justify-between gap-4 px-4 py-3 text-sm">
                  <dt className="text-mist">{s.label}</dt>
                  <dd className="flex items-center gap-2 text-end">
                    <span className={s.confidence === "unknown" ? "text-mist" : "text-porcelain"}>{s.value}</span>
                    {s.confidence === "verified" ? <CheckCircle2 className="size-3.5 text-success" aria-label="Verified" /> : s.confidence === "estimated" ? <Info className="size-3.5 text-warning" aria-label="Estimated" /> : <CircleHelp className="size-3.5 text-mist" aria-label="Unknown" />}
                  </dd>
                </div>
              ))}
              <div className="flex justify-between px-4 py-3 text-sm"><dt className="text-mist">Markets</dt><dd className="text-end">{v.markets.join(", ")}</dd></div>
            </dl>
          </section>

          <section className="mt-8 text-xs leading-relaxed text-mist">
            <h2 className="sr-only">Image and model credits</h2>
            {v.model3d && (
              <p>3D model: {v.model3d.author}. Licence: <a className="underline hover:text-porcelain" href={v.model3d.license.url} target="_blank" rel="noreferrer">{v.model3d.license.label}</a>. Source: <a className="underline hover:text-porcelain" href={v.model3d.sourceUrl} target="_blank" rel="noreferrer">Khronos glTF Sample Assets</a>.</p>
            )}
            {credits.map((a) => (
              <p key={a.id}>Image: {a.author ?? "Unknown author"} via {a.sourceUrl ? <a href={a.sourceUrl} target="_blank" rel="noreferrer" className="underline">{a.sourceName}</a> : a.sourceName}, {a.license.url ? <a className="underline" href={a.license.url} target="_blank" rel="noreferrer">{a.license.label}</a> : a.license.label}.</p>
            ))}
            {kind === "illustration" && <p>Image: VIRTURO illustration (not a photograph of this vehicle).</p>}
            <p className="mt-2">Brand and model names identify the vehicle only. VIRTURO is not affiliated with {v.manufacturer.name}.</p>
          </section>
        </div>
      </Container>

      {similar.length > 0 && (
        <Container className="py-12">
          <h2 className="mb-5 font-display text-2xl font-semibold">Similar vehicles</h2>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{similar.map((s) => <VehicleCard key={s.id} vehicle={s} />)}</div>
        </Container>
      )}
    </div>
  );
}
