import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getProvider } from "./router";
import type { StoredAsset } from "@/lib/designs";

const TIMEOUT_MS = 10 * 60 * 1000;

/**
 * Advances one version: asks the provider for status and, when done, copies images into the
 * user's private storage. Safe to call repeatedly and concurrently (updates are conditional).
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function advanceVersion(supabase: SupabaseClient, row: any) {
  if (!["queued", "running"].includes(row.status) || !row.provider_request_id) return row;

  if (Date.now() - new Date(row.created_at).getTime() > TIMEOUT_MS) {
    return failVersion(supabase, row, "The generation timed out. Your credits were refunded — please try again.");
  }

  const provider = getProvider(row.provider);
  const status = await provider.status(row.provider_request_id, row.model);
  if (status.state === "queued" || status.state === "running") {
    if (row.status === "queued" && status.state === "running") {
      await supabase.from("design_versions").update({ status: "running" }).eq("id", row.id).eq("status", "queued");
      return { ...row, status: "running" };
    }
    return row;
  }
  if (status.state === "failed") return failVersion(supabase, row, status.error);
  if (status.state !== "completed") return row;

  const assets: StoredAsset[] = [];
  if (row.provider === "demo") {
    status.images.forEach((img, i) => assets.push({ id: `${row.id}-${i}`, url: img.url, width: img.width, height: img.height, outputType: "demo" }));
  } else {
    for (const [i, img] of status.images.entries()) {
      const res = await fetch(img.url);
      if (!res.ok) continue;
      const type = res.headers.get("content-type") ?? "image/png";
      const ext = type.includes("jpeg") ? "jpg" : type.includes("webp") ? "webp" : "png";
      const path = `${row.owner_id}/${row.project_id}/${row.id}/${i}.${ext}`;
      const { error } = await supabase.storage.from("generations").upload(path, await res.arrayBuffer(), { contentType: type, upsert: true });
      if (!error) assets.push({ id: `${row.id}-${i}`, path, width: img.width, height: img.height, outputType: "ai-concept" });
    }
    if (!assets.length) return failVersion(supabase, row, "The image was generated but could not be saved. Please try again.");
  }

  const { data: updated } = await supabase
    .from("design_versions")
    .update({ status: "completed", assets, selected_asset_id: assets[0].id, cost_usd: status.costUsd ?? null, completed_at: new Date().toISOString() })
    .eq("id", row.id)
    .in("status", ["queued", "running"])
    .select("*")
    .maybeSingle();
  if (updated) {
    await supabase.from("design_projects").update({ cover_path: assets[0].path ?? assets[0].url }).eq("id", row.project_id);
    return updated;
  }
  const { data: fresh } = await supabase.from("design_versions").select("*").eq("id", row.id).single();
  return fresh;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function failVersion(supabase: SupabaseClient, row: any, error: string) {
  const { data } = await supabase
    .from("design_versions")
    .update({ status: "failed", error, completed_at: new Date().toISOString() })
    .eq("id", row.id)
    .in("status", ["queued", "running"])
    .select("*")
    .maybeSingle();
  if (data) await supabase.rpc("refund_generation", { p_version_id: row.id });
  return data ?? row;
}
