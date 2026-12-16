import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Sparkles, Wand2 } from "lucide-react";
import { listMyDesigns } from "@/lib/designs";
import { getUser } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";
import { isLiveAI } from "@/lib/ai/router";
import { Container } from "@/components/ui/section";
import { ButtonLink } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { VehicleArt } from "@/components/vehicle/vehicle-art";
import { DesignCard } from "@/components/garage/design-card";

export const metadata: Metadata = { title: "AI Studio" };

export default async function StudioHome() {
  const user = isSupabaseConfigured() ? await getUser() : null;
  const recent = user ? (await listMyDesigns()).slice(0, 3) : [];
  const live = isLiveAI();
  return (
    <Container className="py-14">
      <div className="max-w-3xl">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-champagne">AI Vehicle Transformation Studio</p>
        <h1 className="mt-3 font-display text-5xl font-semibold tracking-tight">What would you like to create?</h1>
        <p className="mt-4 text-titanium">Both modes use the same studio: describe your idea, generate variations, refine the one you like, and every version is saved.</p>
        {!live && <Badge tone="warning" className="mt-4">Demo mode — AI provider not connected yet</Badge>}
      </div>
      <div className="mt-10 grid gap-5 md:grid-cols-2">
        {[
          { href: "/studio/new?mode=transform", icon: Wand2, t: "Transform an existing vehicle", d: "Choose from the global library and redesign its body, proportions, paint, interior and parts.", art: ["pickup", "#2b2f36"] },
          { href: "/studio/new?mode=imagine", icon: Sparkles, t: "Create from imagination", d: "Describe a vehicle that doesn’t exist. Pick a category and direction, then refine the best interpretation.", art: ["supercar", "#c5a46d"] },
        ].map((c) => (
          <Link key={c.href} href={c.href} className="group overflow-hidden rounded-[28px] border border-white/8 bg-graphite/50 transition hover:border-champagne/40">
            <VehicleArt bodyStyle={c.art[0]} paint={c.art[1]} className="aspect-[16/8]" idPrefix={`sh-${c.art[0]}`} />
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
