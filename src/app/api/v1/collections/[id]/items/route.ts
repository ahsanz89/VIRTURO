import { z } from "zod";
import { fail, ok, requireUser, zodFail } from "@/lib/api/http";

const Body = z.object({ projectId: z.string().uuid() });
type Ctx = { params: Promise<{ id: string }> };

export async function POST(req: Request, ctx: Ctx) {
  const r = await requireUser(req);
  if ("error" in r) return r.error;
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return zodFail(parsed.error);
  const { error } = await r.supabase.from("collection_items").upsert({ collection_id: (await ctx.params).id, project_id: parsed.data.projectId });
  return error ? fail(400, "add_failed", error.message) : ok({ added: true });
}

export async function DELETE(req: Request, ctx: Ctx) {
  const r = await requireUser(req);
  if ("error" in r) return r.error;
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return zodFail(parsed.error);
  await r.supabase.from("collection_items").delete().eq("collection_id", (await ctx.params).id).eq("project_id", parsed.data.projectId);
  return ok({ removed: true });
}
