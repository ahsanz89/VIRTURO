import { fail, ok, requireAdmin } from "@/lib/api/http";
import { getVehicle } from "@/lib/catalog";
import { findVehiclePhotos } from "@/lib/assets/wikimedia";

/** POST: find licensed photos on Wikimedia Commons for this vehicle and attach up to 3. */
export async function POST(req: Request, ctx: { params: Promise<{ slug: string }> }) {
  const r = await requireAdmin(req);
  if ("error" in r) return r.error;
  const v = await getVehicle((await ctx.params).slug);
  if (!v) return fail(404, "not_found", "Vehicle not found.");
  if (v.isSample && v.manufacturerSlug === "virturo-studio") return fail(400, "not_applicable", "Concept vehicles have no real-world photos.");
  let candidates;
  try {
    candidates = await findVehiclePhotos(v.manufacturer.name, v.model, 4, v.year);
  } catch (e) {
    return fail(502, "source_unavailable", e instanceof Error ? e.message : "Wikimedia Commons is unavailable.");
  }
  const picked = candidates;
  if (!picked.length) return ok({ imported: 0, message: "No commercially usable images found on Wikimedia Commons." });
  const rows = picked.map((c, i) => ({
    vehicle_id: v.id, kind: "photo", url: c.url, angle: c.angle, width: c.width, height: c.height, author: c.author,
    source_name: "Wikimedia Commons", source_url: c.sourceUrl, license: c.license, permitted_uses: c.permittedUses,
    verification_status: "unreviewed", sort: i,
  }));
  const { error } = await r.supabase.from("vehicle_assets").upsert(rows, { onConflict: "vehicle_id,url" });
  if (error) return fail(400, "save_failed", error.message);
  await r.supabase.from("audit_logs").insert({ actor_id: r.user.id, action: "assets.import", entity: "vehicle", entity_id: v.id, data: { source: "wikimedia", count: rows.length } });
  return ok({ imported: rows.length, items: picked.map((p) => ({ title: p.title, license: p.license.label, author: p.author })) });
}
