import { z } from "zod";
import { ok, zodFail } from "@/lib/api/http";
import { interpret, type PanelOptions } from "@/lib/ai/plan";
import { getVehicle } from "@/lib/catalog";

/** Preview how VIRTURO understood a request before spending credits. No auth needed; nothing is stored. */
const Body = z.object({ prompt: z.string().max(2000), mode: z.enum(["transform", "imagine"]), vehicleSlug: z.string().max(200).optional(), panel: z.record(z.string(), z.unknown()).optional() });

export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return zodFail(parsed.error);
  const v = parsed.data.vehicleSlug ? await getVehicle(parsed.data.vehicleSlug) : null;
  const base = v ? { slug: v.slug, name: `${v.manufacturer.name} ${v.model}`, bodyStyle: v.bodyStyle, category: v.categories[0] } : undefined;
  return ok(interpret(parsed.data.prompt, parsed.data.mode, base, parsed.data.panel as PanelOptions));
}
