import { fail, ok, requireUser } from "@/lib/api/http";

export async function DELETE(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const r = await requireUser(req);
  if ("error" in r) return r.error;
  const { data } = await r.supabase.from("reference_images").select("*").eq("id", (await ctx.params).id).eq("owner_id", r.user.id).maybeSingle();
  if (!data) return fail(404, "not_found", "Reference not found.");
  await r.supabase.storage.from("references").remove([data.storage_path]);
  await r.supabase.from("reference_images").delete().eq("id", data.id);
  return ok({ deleted: true });
}
