import { z } from "zod";
import { fail, ok, requireUser, zodFail } from "@/lib/api/http";

const Body = z.object({ slug: z.string().min(1).max(200) });

export async function GET(req: Request) {
  const r = await requireUser(req);
  if ("error" in r) return r.error;
  const { data } = await r.supabase.from("saved_vehicles").select("vehicle_slug, created_at").eq("user_id", r.user.id).order("created_at", { ascending: false });
  return ok(data ?? []);
}

export async function POST(req: Request) {
  const r = await requireUser(req);
  if ("error" in r) return r.error;
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return zodFail(parsed.error);
  const { error } = await r.supabase.from("saved_vehicles").upsert({ user_id: r.user.id, vehicle_slug: parsed.data.slug });
  return error ? fail(400, "save_failed", error.message) : ok({ saved: true });
}

export async function DELETE(req: Request) {
  const r = await requireUser(req);
  if ("error" in r) return r.error;
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return zodFail(parsed.error);
  await r.supabase.from("saved_vehicles").delete().eq("user_id", r.user.id).eq("vehicle_slug", parsed.data.slug);
  return ok({ saved: false });
}
