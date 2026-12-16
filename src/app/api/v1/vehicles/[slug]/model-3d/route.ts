import { getVehicle } from "@/lib/catalog";
import { findVehicle3D } from "@/lib/assets/sketchfab";
import { fail, ok } from "@/lib/api/http";

/** The free 360° model for a vehicle (Sketchfab: display/embed only), or null. Used by web and mobile. */
export async function GET(_req: Request, ctx: { params: Promise<{ slug: string }> }) {
  const v = await getVehicle((await ctx.params).slug);
  if (!v) return fail(404, "not_found", "Vehicle not found.");
  if (v.model3d) return ok({ source: "virturo", ...v.model3d });
  const m = v.manufacturerSlug === "virturo-studio" ? null : await findVehicle3D(v.manufacturer.name, v.model, v.year);
  return ok(m ? { source: "sketchfab", ...m, usage: "embed-only" } : null);
}
