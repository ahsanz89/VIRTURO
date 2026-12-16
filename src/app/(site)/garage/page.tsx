import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { listMyDesigns } from "@/lib/designs";
import { listVehicles } from "@/lib/catalog";
import { createClient } from "@/lib/supabase/server";
import { Container } from "@/components/ui/section";
import { GarageView } from "@/components/garage/garage-view";
import { VehicleCard } from "@/components/vehicle/vehicle-card";
import { ButtonLink } from "@/components/ui/button";

export const metadata: Metadata = { title: "My Garage" };

export default async function GaragePage() {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect("/login?next=/garage");
  const [designs, { data: cols }, { data: items }, { data: saved }, { data: profile }] = await Promise.all([
    listMyDesigns(),
    supabase.from("collections").select("*").eq("owner_id", auth.user.id).order("created_at"),
    supabase.from("collection_items").select("collection_id, project_id"),
    supabase.from("saved_vehicles").select("vehicle_slug").eq("user_id", auth.user.id),
    supabase.from("profiles").select("display_name").eq("id", auth.user.id).maybeSingle(),
  ]);
  const savedSlugs = new Set((saved ?? []).map((s) => s.vehicle_slug));
  const vehicles = savedSlugs.size ? (await listVehicles({ limit: 200 })).filter((v) => savedSlugs.has(v.slug)) : [];
  const collections = (cols ?? []).map((c) => ({ id: c.id, name: c.name, projectIds: (items ?? []).filter((i) => i.collection_id === c.id).map((i) => i.project_id) }));

  return (
    <Container className="py-12">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-champagne">My Garage</p>
      <h1 className="mt-3 font-display text-4xl font-semibold tracking-tight">{profile?.display_name ? `${profile.display_name}’s garage` : "Your garage"}</h1>
      <div className="mt-10">
        <GarageView designs={designs} collections={collections}
          savedVehicles={vehicles.length ? (
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{vehicles.map((v) => <VehicleCard key={v.id} vehicle={v} />)}</div>
          ) : (
            <p className="text-sm text-titanium">No saved vehicles yet. <ButtonLink href="/explore" variant="ghost" size="sm">Explore vehicles</ButtonLink></p>
          )} />
      </div>
    </Container>
  );
}
