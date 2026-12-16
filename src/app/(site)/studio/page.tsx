import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Sparkles, Wand2 } from "lucide-react";
import { listMyDesigns } from "@/lib/designs";
import { getUser } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";
import { aiStatus } from "@/lib/ai/router";
import { listVehicles } from "@/lib/catalog";
import { Container } from "@/components/ui/section";
import { ButtonLink } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { VehicleImage } from "@/components/vehicle/vehicle-image";
import { DesignCard } from "@/components/garage/design-card";

export const metadata: Metadata = { title: "AI Studio" };

export default async function StudioHome() {
  const user = isSupabaseConfigured() ? await getUser() : null;
  const recent = user ? (await listMyDesigns()).slice(0, 3) : [];
  const ai = aiStatus();
  const all = await listVehicles({ limit: 200, sort: "featured" });
  const pick = (styles: string[]) => all.find((v) => styles.includes(v.bodyStyle) && v.assets.some((a) => a.kind === "photo"));
  const cards = [
    { href: "/studio/new?mode=transform", icon: Wand2, t: "Transform an existing vehicle", d: "Choose a real vehicle from the library and redesign its body, proportions, paint, interior and parts.", v: pick(["pickup"]) },
    { href: "/studio/new?mode=imagine", icon: Sparkles, t: "Create from imagination", d: "Describe a vehicle that doesn’t exist. Pick a category and direction, then refine the best interpretation.", v: pick(["supercar", "coupe"]) },
  ];
  return (
    <Container className="py-14">
      <div className="max-w-3xl">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-champagne">AI Vehicle Transformation Studio</p>
        <h1 className="mt-3 font-display text-5xl font-semibold tracking-tight">What would you like to create?</h1>
        <p className="mt-4 text-titanium">Both modes use the same studio: describe your idea, generate variations, refine the one you like, and every version is saved.</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Badge tone="success">Free · no credits or payments</Badge>
          <Badge>{ai.editing ? "AI photo editing: FLUX.2 [klein] (open model)" : "AI generation: free FLUX service"}</Badge>
        </div>
      </div>
      <div className="mt-10 grid gap-5 md:grid-cols-2">
        {cards.map((c) => (
          <Link key={c.href} href={c.href} className="group overflow-hidden rounded-[28px] border border-white/8 bg-graphite/50 transition hover:border-champagne/40">
            <div className="relative aspect-[16/8] overflow-hidden bg-graphite">
              {c.v && <VehicleImage vehicle={c.v} className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]" sizes="(min-width: 768px) 50vw, 100vw" />}
            </div>
            <div className="p-7">
              <c.icon className="size-6 text-champagne" />
              <h2 className="mt-4 font-display text-2xl font-semibold">{c.t}</h2>
              <p className="mt-2 text-sm text-titanium">{c.d}</p>
              <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-champagne-soft">Open studio <ArrowRight className="size-4 transition group-hover:translate-x-1 rtl:-scale-x-100" /></span>
            </div>
          </Link>
        ))}
      </div>
      {recent.length > 0 && (
        <section className="mt-14">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="font-display text-2xl font-semibold">Continue where you left off</h2>
            <ButtonLink href="/garage" variant="outline" size="sm">My Garage</ButtonLink>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{recent.map((d) => <DesignCard key={d.id} design={d} href={`/studio/${d.id}`} />)}</div>
        </section>
      )}
    </Container>
  );
}
