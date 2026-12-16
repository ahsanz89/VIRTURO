import { z } from "zod";
import { fail, ok, requireAdmin, zodFail } from "@/lib/api/http";

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const r = await requireAdmin(req);
  if ("error" in r) return r.error;
  const parsed = z.object({ status: z.enum(["approved", "rejected", "unreviewed"]) }).safeParse(await req.json().catch(() => null));
  if (!parsed.success) return zodFail(parsed.error);
  const id = (await ctx.params).id;
  const { error } = await r.supabase.from("vehicle_assets").update({ verification_status: parsed.data.status }).eq("id", id);
  if (error) return fail(400, "update_failed", error.message);
  await r.supabase.from("audit_logs").insert({ actor_id: r.user.id, action: `asset.${parsed.data.status}`, entity: "vehicle_asset", entity_id: id });
  return ok({ id, status: parsed.data.status });
}
