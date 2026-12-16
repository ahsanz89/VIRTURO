import "server-only";
import { listVehicles } from "@/lib/catalog";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured, serverEnv } from "@/lib/env";
import { aiStatus } from "@/lib/ai/router";
import type { PickerVehicle } from "@/components/studio/vehicle-picker";
import type { VehicleWithMaker } from "@/lib/types";

export const toPicker = (v: VehicleWithMaker): PickerVehicle => ({
  slug: v.slug,
  name: `${v.manufacturer.name} ${v.model}`,
  year: v.year,
  bodyStyle: v.bodyStyle,
  paintHex: v.paintHex,
  categories: v.categories,
  imageUrl: v.assets.find((a) => a.kind === "photo" || a.kind === "render")?.url ?? null,
});

export async function studioContext() {
  const vehicles = (await listVehicles({ limit: 200, sort: "featured" })).map(toPicker);
  let signedIn = false;
  let usedToday: number | null = null;
  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    const { data } = await supabase.auth.getUser();
    signedIn = Boolean(data.user);
    if (data.user) {
      const { data: n } = await supabase.rpc("images_today");
      usedToday = typeof n === "number" ? n : null;
    }
  }
  const s = aiStatus();
  return { vehicles, signedIn, ai: { editing: s.editing, demo: s.demo, dailyLimit: serverEnv().dailyGenerationsPerUser, usedToday } };
}
