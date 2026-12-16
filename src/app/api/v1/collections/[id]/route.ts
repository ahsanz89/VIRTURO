import { fail, ok, requireUser } from "@/lib/api/http";

export async function DELETE(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const r = await requireUser(req);
  if ("error" in r) return r.error;
  const { error } = await r.supabase.from("collections").delete().eq("id", (await ctx.params).id).eq("owner_id", r.user.id);
  return error ? fail(400, "delete_failed", error.message) : ok({ deleted: true });
}
