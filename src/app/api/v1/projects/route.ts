import { z } from "zod";
import { fail, ok, requireUser, zodFail } from "@/lib/api/http";
import { getVehicle } from "@/lib/catalog";

const Create = z.object({
  mode: z.enum(["transform", "imagine"]),
  vehicleSlug: z.string().max(200).optional().nullable(),
  title: z.string().trim().min(1).max(120).optional(),
});

export async function GET(req: Request) {
  const r = await requireUser(req);
  if ("error" in r) return r.error;
  const { data } = await r.supabase.from("design_projects").select("*").eq("owner_id", r.user.id).order("updated_at", { ascending: false }).limit(200);
  return ok(data ?? []);
}

export async function POST(req: Request) {
  const r = await requireUser(req);
  if ("error" in r) return r.error;
  const parsed = Create.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return zodFail(parsed.error);
  const { mode, vehicleSlug } = parsed.data;
  let title = parsed.data.title;
  if (mode === "transform") {
    if (!vehicleSlug) return fail(400, "vehicle_required", "Choose a vehicle to transform.");
    const v = await getVehicle(vehicleSlug);
    if (!v) return fail(404, "vehicle_not_found", "That vehicle no longer exists.");
    title ??= `${v.manufacturer.name} ${v.model} transformation`;
  }
  title ??= "Untitled concept";
  const { data, error } = await r.supabase
    .from("design_projects")
    .insert({ owner_id: r.user.id, mode, base_vehicle_slug: mode === "transform" ? vehicleSlug : null, title })
    .select("*")
    .single();
  if (error) return fail(400, "create_failed", error.message);
  return ok(data, { status: 201 });
}
