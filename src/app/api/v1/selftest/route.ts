import { timingSafeEqual } from "node:crypto";
import sharp from "sharp";
import { providerChain } from "@/lib/ai/router";
import { loadInputImage } from "@/lib/ai/generate";
import { findVehicle3D } from "@/lib/assets/sketchfab";

export const maxDuration = 120;

/**
 * Operator smoke test of the free AI chain. Disabled unless SELFTEST_TOKEN is set in the
 * environment; then it needs ?token=<that value>. Generates one small image per provider.
 */
export async function GET(req: Request) {
  const expected = process.env.SELFTEST_TOKEN ?? "";
  const given = new URL(req.url).searchParams.get("token") ?? "";
  if (expected.length < 24 || given.length !== expected.length || !timingSafeEqual(Buffer.from(given), Buffer.from(expected))) {
    return new Response("Not found", { status: 404 });
  }
  const results: Record<string, unknown>[] = [];
  const photo = await loadInputImage("https://upload.wikimedia.org/wikipedia/commons/thumb/f/fb/Toyota_Hilux_FX_2024_%282%29.jpg/960px-Toyota_Hilux_FX_2024_%282%29.jpg");
  for (const p of providerChain()) {
    const t0 = Date.now();
    try {
      const edit = p.supportsEdit && photo;
      const out = await p.generate({
        prompt: edit ? "Repaint this pickup truck in satin matte dark green, keep everything else identical, studio photo." : "Studio photograph of a modern pickup truck in satin matte dark green, three-quarter front view.",
        images: edit ? [photo!] : [], width: 768, height: 432, seed: 42,
      });
      const meta = await sharp(out.data).metadata();
      results.push({ provider: p.id, model: p.model, mode: edit ? "edit" : "text", ok: true, ms: Date.now() - t0, width: meta.width, height: meta.height, bytes: out.data.length });
    } catch (e) {
      results.push({ provider: p.id, ok: false, ms: Date.now() - t0, error: e instanceof Error ? e.message : String(e), detail: (e as { detail?: string }).detail });
    }
  }
  const sf = await findVehicle3D("Toyota", "Hilux Revo Rocco", 2024);
  return Response.json({ inputPhoto: Boolean(photo), results, sketchfab: sf ? { name: sf.name, author: sf.author, license: sf.license } : null });
}
