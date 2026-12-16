import { z } from "zod";
import { fail, ok, requireUser, zodFail } from "@/lib/api/http";
import { getVehicle } from "@/lib/catalog";
import { interpret, summarize, type PanelOptions } from "@/lib/ai/plan";
import { compilePrompt } from "@/lib/ai/prompt";
import { screenPrompt } from "@/lib/ai/moderation";
import { providerChain } from "@/lib/ai/router";
import { loadInputImage, runGeneration } from "@/lib/ai/generate";
import { ProviderError } from "@/lib/ai/providers/types";
import { serverEnv } from "@/lib/env";
import { resolveAssets, mapVersion, type StoredAsset } from "@/lib/designs";
import type { SourceCredit, TransformationPlan } from "@/lib/types";

export const maxDuration = 120;

const Panel = z.object({
  bodyMode: z.enum(["original", "integrated", "enclosed"]).optional(),
  bodyChanges: z.array(z.string().max(120)).max(20).optional(),
  paintHex: z.string().regex(/^#?[0-9a-fA-F]{6}$/).optional(),
  paintFinish: z.enum(["gloss", "matte", "satin", "metallic", "pearl", "chrome", "brushed metal", "carbon fiber", "color shifting"]).optional(),
  twoTone: z.string().max(120).optional(),
  accents: z.string().max(120).optional(),
  interior: z.array(z.string().max(120)).max(20).optional(),
  accessories: z.array(z.string().max(120)).max(20).optional(),
  style: z.array(z.string().max(40)).max(10).optional(),
  view: z.enum(["front-3q", "side", "rear-3q", "front", "rear", "interior", "top"]).optional(),
  category: z.string().max(60).optional(),
  preserveIdentity: z.boolean().optional(),
}).strict();

const Body = z.object({
  prompt: z.string().trim().min(3, "Describe what you want to create.").max(2000),
  panel: Panel.optional(),
  count: z.number().int().min(1).max(4).default(2),
  referenceIds: z.array(z.string().uuid()).max(3).default([]),
  /** Refine: edit the chosen image of a previous version. */
  parentVersionId: z.string().uuid().optional(),
  parentAssetId: z.string().optional(),
});

function mergePlans(parent: TransformationPlan, child: TransformationPlan): TransformationPlan {
  const uniq = (a: string[], b: string[]) => [...new Set([...a, ...b])];
  const merged: TransformationPlan = {
    ...parent,
    body: { mode: child.body.mode !== "original" ? child.body.mode : parent.body.mode, changes: uniq(parent.body.changes, child.body.changes) },
    paint: child.paint ? { ...(parent.paint ?? {}), ...Object.fromEntries(Object.entries(child.paint).filter(([, v]) => v != null)) } : parent.paint,
    interior: uniq(parent.interior, child.interior),
    accessories: uniq(parent.accessories, child.accessories),
    proportions: uniq(parent.proportions, child.proportions),
    style: uniq(parent.style, child.style),
    preserve: uniq(parent.preserve, child.preserve),
    view: child.view !== "front-3q" ? child.view : parent.view,
    originalPrompt: child.originalPrompt,
  };
  merged.summary = summarize(merged);
  return merged;
}

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const r = await requireUser(req);
  if ("error" in r) return r.error;
  const { supabase, user } = r;
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return zodFail(parsed.error);
  const input = parsed.data;

  const screen = screenPrompt(input.prompt);
  if (!screen.ok) return fail(422, "content_blocked", screen.reason);

  const { data: recent } = await supabase.rpc("recent_generation_count", { p_seconds: 60 });
  if ((recent ?? 0) >= serverEnv().generationsPerMinute) return fail(429, "rate_limited", "You're generating very quickly. Please wait a minute and try again.");

  const e = serverEnv();
  const { data: usedBefore } = await supabase.rpc("images_today");
  const used = typeof usedBefore === "number" ? usedBefore : 0;
  const wanted = input.parentVersionId ? Math.min(input.count, 2) : input.count;
  if (used + wanted > e.dailyGenerationsPerUser) {
    return fail(429, "daily_limit", `You've used ${used} of today's ${e.dailyGenerationsPerUser} free images. The limit resets at midnight UTC.`);
  }

  const projectId = (await ctx.params).id;
  const { data: project } = await supabase.from("design_projects").select("*").eq("id", projectId).eq("owner_id", user.id).maybeSingle();
  if (!project) return fail(404, "not_found", "Design not found.");

  const vehicle = project.base_vehicle_slug ? await getVehicle(project.base_vehicle_slug) : null;
  const base = vehicle
    ? { slug: vehicle.slug, name: `${vehicle.manufacturer.name} ${vehicle.model} (${vehicle.year}${vehicle.trim ? `, ${vehicle.trim}` : ""})`, bodyStyle: vehicle.bodyStyle, category: vehicle.categories[0] }
    : undefined;

  let plan = interpret(input.prompt, project.mode, base, input.panel as PanelOptions | undefined);
  const imageUrls: string[] = [];
  let parentId: string | null = null;
  let refinement = false;
  let basedOn: SourceCredit | undefined;

  if (input.parentVersionId) {
    const { data: parent } = await supabase.from("design_versions").select("*").eq("id", input.parentVersionId).eq("project_id", projectId).maybeSingle();
    if (!parent || parent.status !== "completed") return fail(400, "invalid_parent", "Choose a completed version to refine.");
    parentId = parent.id;
    refinement = true;
    plan = mergePlans(parent.plan as TransformationPlan, plan);
    const assets = (parent.assets as StoredAsset[]) ?? [];
    const chosen = assets.find((a) => a.id === (input.parentAssetId ?? parent.selected_asset_id)) ?? assets[0];
    if (chosen) {
      const [resolved] = await resolveAssets(supabase, [chosen]);
      if (resolved && chosen.outputType !== "demo") imageUrls.push(resolved.url);
      basedOn = chosen.basedOn;
    }
  } else if (vehicle) {
    // Prefer a photo that allows any reuse; otherwise a ShareAlike photo, whose licence and credit
    // then travel with the AI concept (CC BY-SA requires adaptations to keep the same licence).
    const photos = vehicle.assets.filter((a) => a.kind === "photo" || a.kind === "render");
    const byAngle = (list: typeof photos) => list.find((a) => a.angle === "front-3q") ?? list[0];
    const free = byAngle(photos.filter((a) => a.permittedUses.includes("ai-reference")));
    const sa = byAngle(photos.filter((a) => a.license.derivatives && a.license.code.includes("-SA")));
    const ref = free ?? sa;
    if (ref) {
      imageUrls.push(ref.url);
      if (!free) basedOn = { author: ref.author, license: ref.license.label, licenseUrl: ref.license.url, sourceUrl: ref.sourceUrl };
    }
  }

  if (input.referenceIds.length) {
    const { data: refs } = await supabase.from("reference_images").select("*").in("id", input.referenceIds).eq("owner_id", user.id);
    if (refs?.length) {
      const { data: signed } = await supabase.storage.from("references").createSignedUrls(refs.map((x) => x.storage_path), 3600);
      signed?.forEach((s) => s.signedUrl && imageUrls.push(s.signedUrl));
      plan.style = [...plan.style];
    }
  }

  const chain = providerChain({ demoBody: vehicle?.bodyStyle ?? guessBody(plan), demoPaint: plan.paint?.hex ?? vehicle?.paintHex ?? "#8a94a3" });
  if (!chain.length) return fail(503, "ai_unavailable", "No AI image service is configured.");
  const count = wanted;
  const hasRefs = input.referenceIds.length > 0;
  let editPrompt = compilePrompt(plan, { edit: imageUrls.length > 0 && !hasRefs, refinement: refinement && imageUrls.length > 0 });
  if (hasRefs) editPrompt += "\nThe additional provided images are style and design references from the user — use them as inspiration for shapes, materials and colours, not as the vehicle to copy.";
  const textPrompt = compilePrompt(plan, { edit: false, refinement: false });

  const { count: priorCount } = await supabase.from("design_versions").select("id", { count: "exact", head: true }).eq("project_id", projectId);
  const { data: version, error: insErr } = await supabase
    .from("design_versions")
    .insert({
      project_id: projectId, owner_id: user.id, parent_version_id: parentId,
      label: refinement ? `Refinement ${(priorCount ?? 0) + 1}` : `Version ${(priorCount ?? 0) + 1}`,
      prompt: input.prompt, plan, provider: chain[0].id, model: chain[0].model, status: "queued", variation_count: count, reference_image_ids: input.referenceIds,
    })
    .select("*")
    .single();
  if (insErr || !version) return fail(400, "create_failed", insErr?.message ?? "Could not start the generation.");
  await supabase.rpc("start_version", { p_version_id: version.id, p_request_id: "sync" });

  try {
    const images = chain.some((p) => p.supportsEdit) ? (await Promise.all(imageUrls.slice(0, 4).map((u) => loadInputImage(u)))).filter((x) => x !== null) : [];
    const result = await runGeneration({ supabase, chain, ownerId: user.id, projectId, versionId: version.id, editPrompt, textPrompt, images, count, basedOn });
    await supabase.rpc("complete_version", { p_version_id: version.id, p_assets: result.assets, p_cost: 0, p_provider: result.provider.id, p_model: result.provider.model });
    await supabase.from("design_projects").update({ cover_path: result.assets[0].path, updated_at: new Date().toISOString() }).eq("id", projectId);
    const { data: done } = await supabase.from("design_versions").select("*").eq("id", version.id).single();
    const notices: string[] = [];
    if (result.fellBack) notices.push("Today's free FLUX.2 allowance is used up, so this was made with the free fallback service.");
    if (result.textOnly) notices.push("The fallback service can't edit photos, so this design was generated from your description rather than by editing the original image.");
    if (result.assets.length < count) notices.push(`Only ${result.assets.length} of ${count} variations could be made right now.`);
    return ok({
      version: mapVersion(done ?? version, await resolveAssets(supabase, result.assets)),
      provider: result.provider.label,
      usedToday: used + result.assets.length,
      notice: notices.join(" ") || null,
    });
  } catch (err) {
    const pe = err instanceof ProviderError ? err : null;
    if (!pe) console.error("generation failed", err);
    const message = pe?.message ?? "The AI service couldn't create this design. Please try again.";
    await supabase.rpc("fail_version", { p_version_id: version.id, p_error: message });
    return fail(pe?.code === "blocked" ? 422 : 502, pe?.code ?? "provider_error", `${message}${pe?.code === "quota" || pe?.code === "unavailable" ? " Nothing was counted against your daily limit." : ""}`);
  }
}

function guessBody(plan: TransformationPlan) {
  const t = `${plan.targetCategory ?? ""} ${plan.originalPrompt}`.toLowerCase();
  if (/motorcycle|motorbike|bike/.test(t)) return "motorcycle";
  if (/pickup|truck bed/.test(t)) return "pickup";
  if (/supercar|hypercar/.test(t)) return "supercar";
  if (/suv|off-road|crossover/.test(t)) return "suv";
  if (/van|shuttle/.test(t)) return "van";
  if (/bus|coach/.test(t)) return "bus";
  if (/coupe|coupé|sports car/.test(t)) return "coupe";
  return "sedan";
}
