import { z } from "zod";
import { fail, ok, requireUser, zodFail } from "@/lib/api/http";

export async function GET(req: Request) {
  const r = await requireUser(req);
  if ("error" in r) return r.error;
  const { data } = await r.supabase.from("collections").select("*, collection_items(project_id)").eq("owner_id", r.user.id).order("created_at");
  return ok(data ?? []);
}

export async function POST(req: Request) {
  const r = await requireUser(req);
  if ("error" in r) return r.error;
  const parsed = z.object({ name: z.string().trim().min(1).max(80) }).safeParse(await req.json().catch(() => null));
  if (!parsed.success) return zodFail(parsed.error);
  const { data, error } = await r.supabase.from("collections").insert({ owner_id: r.user.id, name: parsed.data.name }).select("*").single();
  return error ? fail(400, "create_failed", error.message) : ok(data, { status: 201 });
}
