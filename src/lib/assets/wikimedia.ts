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

export async function searchCommons(query: string, limit = 12): Promise<CommonsCandidate[]> {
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
    if (/logo|badge|emblem|interior|engine|dashboard|seat/i.test(page.title)) continue;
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
