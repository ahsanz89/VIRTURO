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
  const seed = Math.floor(Math.random() * 1e9);
  const cases = [
    { name: "text", edit: false, prompt: "Professional studio photograph of a modern double-cab pickup truck in satin dark green paint, three-quarter front view, clean grey background." },
    { name: "edit", edit: true, prompt: "Change the paint colour of this pickup truck to satin dark green. Keep the body shape, wheels, lights and camera angle the same. Professional automotive photo." },
  ];
  for (const p of providerChain()) {
    for (const c of cases) {
      if (c.edit && (!p.supportsEdit || !photo)) continue;
      const t0 = Date.now();
      try {
        const out = await p.generate({ prompt: c.prompt, images: c.edit ? [photo!] : [], width: 768, height: 432, seed });
        const thumb = await sharp(out.data).resize(320).jpeg({ quality: 70 }).toBuffer();
        results.push({ provider: p.id, case: c.name, ok: true, ms: Date.now() - t0, bytes: out.data.length, thumb: thumb.toString("base64") });
      } catch (e) {
        results.push({ provider: p.id, case: c.name, ok: false, ms: Date.now() - t0, error: e instanceof Error ? e.message : String(e), detail: (e as { detail?: string }).detail });
      }
    }
  }
  const sf = await findVehicle3D("Toyota", "Hilux Revo Rocco", 2024);
  return Response.json({ inputPhoto: Boolean(photo), seed, results, sketchfab: sf ? { name: sf.name, author: sf.author, license: sf.license } : null });
}
