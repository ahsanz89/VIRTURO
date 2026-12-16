import { fail, ok, requireUser } from "@/lib/api/http";

/** Duplicates a design: the copy keeps the original's latest completed version (files are shared by path). */
export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const r = await requireUser(req);
  if ("error" in r) return r.error;
  const id = (await ctx.params).id;
  const { data: p } = await r.supabase.from("design_projects").select("*").eq("id", id).eq("owner_id", r.user.id).maybeSingle();
  if (!p) return fail(404, "not_found", "Design not found.");
  const { data: copy, error } = await r.supabase
    .from("design_projects")
    .insert({ owner_id: r.user.id, mode: p.mode, base_vehicle_slug: p.base_vehicle_slug, title: `${p.title} (copy)`.slice(0, 120), notes: p.notes, cover_path: p.cover_path })
    .select("*")
    .single();
  if (error || !copy) return fail(400, "duplicate_failed", error?.message ?? "Could not duplicate.");
  const { data: last } = await r.supabase.from("design_versions").select("*").eq("project_id", id).eq("status", "completed").order("created_at", { ascending: false }).limit(1).maybeSingle();
  if (last) {
    await r.supabase.from("design_versions").insert({
      project_id: copy.id, owner_id: r.user.id, label: "Copied version", prompt: last.prompt, plan: last.plan, provider: last.provider, model: last.model,
      status: "completed", assets: last.assets, selected_asset_id: last.selected_asset_id, variation_count: last.variation_count, completed_at: new Date().toISOString(),
    });
  }
  return ok(copy, { status: 201 });
}
