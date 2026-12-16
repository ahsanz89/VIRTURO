import "server-only";
import { normalizeLicense, permittedUsesFor } from "@/lib/licenses";
import type { License, PermittedUse } from "@/lib/types";

/**
 * Wikimedia Commons importer. Searches Commons for a vehicle, keeps only images whose licence is
 * clearly commercial-use friendly (CC0, public domain, CC BY, CC BY-SA), and returns the author,
 * licence and source page for each so attribution is shown wherever the image appears.
 */
export interface CommonsCandidate {
  url: string;
  width: number;
  height: number;
  author: string;
  sourceUrl: string;
  title: string;
  license: License;
  permittedUses: PermittedUse[];
}

const UA = "VIRTURO/1.0 (vehicle design platform; asset importer)";
const strip = (html: string) => html.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();

export interface CommonsCandidateWithAngle extends CommonsCandidate { angle: "front-3q" | "rear-3q" | "side" | "interior" | null }

/** Best licensed photos for one vehicle: tries several queries and keeps titles that name the model. */
export async function findVehiclePhotos(maker: string, model: string, max = 4): Promise<CommonsCandidateWithAngle[]> {
  const core = model.replace(/\b(revo|rocco|competition|coupé|coupe|eq|edv)\b/gi, "").trim().split(/\s+/)[0] ?? model;
  const queries = [`${maker} ${model}`, `${maker} ${core}`];
  const seen = new Set<string>();
  const out: CommonsCandidateWithAngle[] = [];
  for (const q of queries) {
    for (const c of await searchCommons(q, 20, true)) {
      if (seen.has(c.url)) continue;
      seen.add(c.url);
      const t = c.title.toLowerCase();
      if (!t.includes(core.toLowerCase().replace(/[^a-z0-9 ]/g, "")) && !t.includes(core.toLowerCase())) continue;
      const angle = /interior|cockpit|dashboard|innen|inside/.test(t) ? "interior" : /rear|heck|back/.test(t) ? "rear-3q" : /side|profile|seite/.test(t) ? "side" : "front-3q";
      out.push({ ...c, angle });
    }
    if (out.filter((c) => c.angle !== "interior").length >= 2) break;
  }
  // Exterior front first, then other exterior angles, then at most one interior.
  const order = { "front-3q": 0, side: 1, "rear-3q": 2, interior: 3 } as const;
  const exterior = out.filter((c) => c.angle !== "interior").sort((a, b) => order[a.angle!] - order[b.angle!]);
  const interior = out.filter((c) => c.angle === "interior").slice(0, 1);
  return [...exterior.slice(0, max - interior.length), ...interior];
}

export async function searchCommons(query: string, limit = 12, allowInterior = false): Promise<CommonsCandidate[]> {
  const params = new URLSearchParams({
    action: "query", format: "json", origin: "*", generator: "search", gsrnamespace: "6",
    gsrsearch: `${query} filetype:bitmap`, gsrlimit: String(limit), prop: "imageinfo",
    iiprop: "url|size|extmetadata", iiurlwidth: "1600",
  });
  const res = await fetch(`https://commons.wikimedia.org/w/api.php?${params}`, { headers: { "user-agent": UA }, cache: "no-store" });
  if (!res.ok) throw new Error(`Wikimedia Commons returned ${res.status}`);
  const json = (await res.json()) as { query?: { pages?: Record<string, { title: string; imageinfo?: { thumburl?: string; url: string; width: number; height: number; thumbwidth?: number; thumbheight?: number; descriptionurl: string; extmetadata?: Record<string, { value: string }> }[] }> } };
  const out: CommonsCandidate[] = [];
  for (const page of Object.values(json.query?.pages ?? {})) {
    const info = page.imageinfo?.[0];
    if (!info) continue;
    const meta = info.extmetadata ?? {};
    const license = normalizeLicense(strip(meta.LicenseShortName?.value ?? ""), meta.LicenseUrl?.value);
    if (!license) continue;
    if (info.width < 1000 || info.width < info.height) continue; // landscape, reasonably large
    if (/logo|badge|emblem|engine|seat|wheel|crash|wreck|accident|toy|model car|lego|diecast/i.test(page.title)) continue;
    if (!allowInterior && /interior|dashboard|cockpit/i.test(page.title)) continue;
    out.push({
      url: info.thumburl ?? info.url,
      width: info.thumbwidth ?? info.width,
      height: info.thumbheight ?? info.height,
      author: strip(meta.Artist?.value ?? "Unknown"),
      sourceUrl: info.descriptionurl,
      title: page.title.replace(/^File:/, ""),
      license,
      permittedUses: permittedUsesFor(license),
    });
  }
  return out;
}
