import { vehicleSvg, ART_BODY_STYLES } from "@/lib/art/vehicle-svg";

/** Demo-mode output: a labelled illustration, never presented as AI output. */
export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const body = ART_BODY_STYLES.includes(sp.get("body") ?? "") ? sp.get("body")! : "sedan";
  const paint = /^#[0-9a-f]{6}$/i.test(sp.get("paint") ?? "") ? sp.get("paint")! : "#8a94a3";
  const v = Math.max(0, Math.min(8, Number(sp.get("v") ?? 0) || 0));
  const svg = vehicleSvg({ bodyStyle: body, paint, variant: v, label: "DEMO OUTPUT — NOT AI-GENERATED" });
  return new Response(svg, { headers: { "content-type": "image/svg+xml", "cache-control": "public, max-age=31536000, immutable" } });
}
