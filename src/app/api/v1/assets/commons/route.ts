import { fail, ok } from "@/lib/api/http";
import { getVehicle } from "@/lib/catalog";
import { findVehiclePhotos } from "@/lib/assets/wikimedia";

/**
 * GET /api/v1/assets/commons?vehicle=<slug>
 * Read-only: lists commercially licensed Wikimedia Commons photos that match a vehicle, with
 * author, licence and source. Writes nothing — an admin decides what to import.
 */
export async function GET(req: Request) {
  const slug = new URL(req.url).searchParams.get("vehicle");
  if (!slug) return fail(400, "vehicle_required", "Pass ?vehicle=<slug>.");
  const v = await getVehicle(slug);
  if (!v) return fail(404, "not_found", "Vehicle not found.");
  try {
    const photos = await findVehiclePhotos(v.manufacturer.name, v.model, 4, v.year);
    return ok({ vehicleId: v.id, slug: v.slug, photos }, { headers: { "cache-control": "public, s-maxage=3600" } });
  } catch (e) {
    return fail(502, "source_unavailable", e instanceof Error ? e.message : "Wikimedia Commons is unavailable.");
  }
}
