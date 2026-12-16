import { z } from "zod";
import { fail, ok, requireAdmin, zodFail } from "@/lib/api/http";

/** Resolve a content report. "actioned" also makes the design private. */
export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const r = await requireAdmin(req);
  if ("error" in r) return r.error;
  const parsed = z.object({ status: z.enum(["actioned", "dismissed"]) }).safeParse(await req.json().catch(() => null));
  if (!parsed.success) return zodFail(parsed.error);
  const id = (await ctx.params).id;
  const { data: report, error } = await r.supabase.from("content_reports").update({ status: parsed.data.status }).eq("id", id).select("*").maybeSingle();
  if (error || !report) return fail(404, "not_found", "Report not found.");
  if (parsed.data.status === "actioned") await r.supabase.from("design_projects").update({ visibility: "private" }).eq("id", report.project_id);
  await r.supabase.from("audit_logs").insert({ actor_id: r.user.id, action: `report.${parsed.data.status}`, entity: "content_report", entity_id: id });
  return ok(report);
}
