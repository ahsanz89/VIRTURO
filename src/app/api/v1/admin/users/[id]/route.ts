import { z } from "zod";
import { fail, ok, requireAdmin, zodFail } from "@/lib/api/http";

const Body = z.object({ role: z.enum(["user", "creator", "moderator", "admin"]).optional(), grantCredits: z.number().int().min(1).max(10000).optional() });

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const r = await requireAdmin(req);
  if ("error" in r) return r.error;
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return zodFail(parsed.error);
  const id = (await ctx.params).id;
  if (parsed.data.role) {
    if (id === r.user.id && parsed.data.role !== "admin") return fail(400, "self_demotion", "You can't remove your own admin role.");
    const { error } = await r.supabase.from("profiles").update({ role: parsed.data.role }).eq("id", id);
    if (error) return fail(400, "update_failed", error.message);
  }
  if (parsed.data.grantCredits) {
    const { error } = await r.supabase.from("credit_ledger").insert({ user_id: id, delta: parsed.data.grantCredits, reason: "admin_grant" });
    if (error) return fail(400, "grant_failed", error.message);
  }
  await r.supabase.from("audit_logs").insert({ actor_id: r.user.id, action: "user.update", entity: "user", entity_id: id, data: parsed.data });
  return ok({ id, ...parsed.data });
}
