import { z } from "zod";
import { fail, ok, requireUser, zodFail } from "@/lib/api/http";
import { getProjectWithVersions } from "@/lib/designs";

type Ctx = { params: Promise<{ id: string }> };
const Patch = z.object({
  title: z.string().trim().min(1).max(120).optional(),
  notes: z.string().max(4000).nullable().optional(),
  visibility: z.enum(["private", "link", "public"]).optional(),
  isFavorite: z.boolean().optional(),
  allowRemix: z.boolean().optional(),
});

export async function GET(req: Request, ctx: Ctx) {
  const r = await requireUser(req);
  if ("error" in r) return r.error;
  const data = await getProjectWithVersions((await ctx.params).id);
  return data ? ok(data) : fail(404, "not_found", "Design not found.");
}

export async function PATCH(req: Request, ctx: Ctx) {
  const r = await requireUser(req);
  if ("error" in r) return r.error;
  const parsed = Patch.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return zodFail(parsed.error);
  const p = parsed.data;
  const update: Record<string, unknown> = {};
  if (p.title !== undefined) update.title = p.title;
  if (p.notes !== undefined) update.notes = p.notes;
  if (p.visibility !== undefined) update.visibility = p.visibility;
  if (p.isFavorite !== undefined) update.is_favorite = p.isFavorite;
  if (p.allowRemix !== undefined) update.allow_remix = p.allowRemix;
  const { data, error } = await r.supabase.from("design_projects").update(update).eq("id", (await ctx.params).id).eq("owner_id", r.user.id).select("*").maybeSingle();
  if (error) return fail(400, "update_failed", error.message);
  return data ? ok(data) : fail(404, "not_found", "Design not found.");
}

export async function DELETE(req: Request, ctx: Ctx) {
  const r = await requireUser(req);
  if ("error" in r) return r.error;
  const id = (await ctx.params).id;
  const { data: files } = await r.supabase.storage.from("generations").list(`${r.user.id}/${id}`, { limit: 1000 });
  // Remove generated files (nested per version).
  for (const dir of files ?? []) {
    const { data: inner } = await r.supabase.storage.from("generations").list(`${r.user.id}/${id}/${dir.name}`, { limit: 100 });
    const paths = (inner ?? []).map((f) => `${r.user.id}/${id}/${dir.name}/${f.name}`);
    if (paths.length) await r.supabase.storage.from("generations").remove(paths);
  }
  const { error } = await r.supabase.from("design_projects").delete().eq("id", id).eq("owner_id", r.user.id);
  return error ? fail(400, "delete_failed", error.message) : ok({ deleted: true });
}
