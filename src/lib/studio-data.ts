import "server-only";
import { listVehicles } from "@/lib/catalog";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";
import { isLiveAI } from "@/lib/ai/router";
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
  let credits: number | null = null;
  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    const { data } = await supabase.auth.getUser();
    signedIn = Boolean(data.user);
    if (data.user) {
      const { data: bal } = await supabase.rpc("credit_balance");
      credits = typeof bal === "number" ? bal : null;
    }
  }
  return { vehicles, signedIn, credits, liveAI: isLiveAI() };
}
