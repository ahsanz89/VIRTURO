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
  const sp = new URL(req.url).searchParams;
  if (sp.get("raw")) {
    // Direct Workers AI probe: ?raw=1&model=...&prompt=...&w=&h=&json=1
    const model = sp.get("model") ?? "@cf/black-forest-labs/flux-2-klein-4b";
    const prompt = sp.get("prompt") ?? "a red apple on a wooden table";
    const w = sp.get("w") ?? "1024", h = sp.get("h") ?? "1024";
    const url = `https://api.cloudflare.com/client/v4/accounts/${process.env.CF_ACCOUNT_ID}/ai/run/${model}`;
    let body: BodyInit; const headers: Record<string, string> = { authorization: `Bearer ${process.env.CF_API_TOKEN}` };
    if (sp.get("json")) { body = JSON.stringify({ prompt, steps: 4 }); headers["content-type"] = "application/json"; }
    else { const f = new FormData(); f.append("prompt", prompt); f.append("width", w); f.append("height", h); body = f; }
    const t0 = Date.now();
    const r = await fetch(url, { method: "POST", headers, body });
    const text = await r.text();
    return Response.json({ status: r.status, ms: Date.now() - t0, body: text.length > 600 ? text.slice(0, 200) + `… (${text.length} chars)` : text });
  }
  const results: Record<string, unknown>[] = [];
  const photo = await loadInputImage("https://upload.wikimedia.org/wikipedia/commons/thumb/f/fb/Toyota_Hilux_FX_2024_%282%29.jpg/960px-Toyota_Hilux_FX_2024_%282%29.jpg");
  const seed = Math.floor(Math.random() * 1e9);
  const cases = [
    { name: "text", edit: false, prompt: "Professional studio photograph of a modern double-cab pickup truck in satin dark green paint, three-quarter front view, clean grey background. No text, no manufacturer logos, emblems or badges, no licence plates." },
    { name: "edit", edit: true, prompt: "Change the paint colour of this pickup truck to satin dark green. Keep the body shape, wheels, lights and camera angle the same. Professional automotive photo. No text, no manufacturer logos, emblems or badges, no licence plates." },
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
  if (sp.get("view")) {
    const html = results.map((r) => `<figure style="display:inline-block;margin:8px;font:12px sans-serif;color:#ddd"><figcaption>${r.provider} · ${r.case} · ${r.ok ? `${r.ms} ms` : r.error}</figcaption>${r.thumb ? `<img src="data:image/jpeg;base64,${r.thumb}" width="320">` : ""}</figure>`).join("");
    return new Response(`<!doctype html><body style="background:#101318">${html}</body>`, { headers: { "content-type": "text/html" } });
  }
  return Response.json({ inputPhoto: Boolean(photo), seed, results, sketchfab: sf ? { name: sf.name, author: sf.author, license: sf.license } : null });
}
