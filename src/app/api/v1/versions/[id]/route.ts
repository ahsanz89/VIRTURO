import { z } from "zod";
import { fail, ok, requireUser, zodFail } from "@/lib/api/http";
import { mapVersion, resolveAssets, type StoredAsset } from "@/lib/designs";

type Ctx = { params: Promise<{ id: string }> };

const STALE_MS = 4 * 60 * 1000;

/** Read a version. A run that never finished (e.g. the server timed out) is marked failed. */
export async function GET(req: Request, ctx: Ctx) {
  const r = await requireUser(req);
  if ("error" in r) return r.error;
  const { data: row } = await r.supabase.from("design_versions").select("*").eq("id", (await ctx.params).id).maybeSingle();
  if (!row) return fail(404, "not_found", "Version not found.");
  let current = row;
  if (row.owner_id === r.user.id && ["queued", "running"].includes(row.status) && Date.now() - new Date(row.created_at).getTime() > STALE_MS) {
    await r.supabase.rpc("fail_version", { p_version_id: row.id, p_error: "This generation didn't finish. Nothing was counted — please try again." });
    current = (await r.supabase.from("design_versions").select("*").eq("id", row.id).single()).data ?? row;
  }
  const assets = await resolveAssets(r.supabase, (current.assets as StoredAsset[]) ?? []);
  return ok(mapVersion(current, assets));
}

const Patch = z.object({ label: z.string().trim().min(1).max(80).optional(), selectedAssetId: z.string().max(120).optional() });

export async function PATCH(req: Request, ctx: Ctx) {
  const r = await requireUser(req);
  if ("error" in r) return r.error;
  const parsed = Patch.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return zodFail(parsed.error);
  const id = (await ctx.params).id;
  const update: Record<string, unknown> = {};
  if (parsed.data.label) update.label = parsed.data.label;
  if (parsed.data.selectedAssetId) update.selected_asset_id = parsed.data.selectedAssetId;
  const { data, error } = await r.supabase.from("design_versions").update(update).eq("id", id).eq("owner_id", r.user.id).select("*").maybeSingle();
  if (error || !data) return fail(404, "not_found", "Version not found.");
  if (parsed.data.selectedAssetId) {
    const chosen = ((data.assets as StoredAsset[]) ?? []).find((a) => a.id === parsed.data.selectedAssetId);
    if (chosen) await r.supabase.from("design_projects").update({ cover_path: chosen.path ?? chosen.url }).eq("id", data.project_id);
  }
  return ok(mapVersion(data, await resolveAssets(r.supabase, (data.assets as StoredAsset[]) ?? [])));
}
