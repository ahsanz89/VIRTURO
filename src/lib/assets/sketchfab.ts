import "server-only";

/**
 * Sketchfab public search (no account or key). Used only to EMBED community 3D models of real
 * vehicles in Sketchfab's own viewer, with author and licence credit. Models are never downloaded
 * and never sent to an AI model. https://sketchfab.com/developers/data-api/v3
 */
export interface Sketchfab3D {
  uid: string;
  name: string;
  embedUrl: string;
  viewerUrl: string;
  author: string;
  authorUrl: string;
  license: string;
  thumbnail: string | null;
}

interface SfResult {
  uid: string;
  name: string;
  viewerUrl: string;
  embedUrl: string;
  likeCount?: number;
  faceCount?: number;
  isAgeRestricted?: boolean;
  license?: { label?: string } | null;
  user?: { displayName?: string; username?: string; profileUrl?: string };
  thumbnails?: { images?: { url: string; width: number }[] };
}

const JUNK = /\b(toy|lego|zombie|wreck|wrecked|destroyed|crash|crashed|rusty|rust|abandoned|cartoon|stylized|stylised|chibi|minecraft|roblox|voxel|keychain|papercraft|game ?ready low|sketch|concept art|monster truck|police|fivem|gta|beamng)\b/i;
const GENERIC = new Set(["model", "class", "type", "super", "touring", "land", "id", "gt", "r", "s", "sl", "gs", "v4"]);

const norm = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, " ").trim();
const compact = (s: string) => norm(s).replace(/\s+/g, "");

/** Scores how well a Sketchfab title matches a vehicle; null = not a match. Exported for tests. */
export function matchScore(title: string, maker: string, model: string, year: number): number | null {
  if (JUNK.test(title)) return null;
  const t = compact(title);
  const makerKey = compact(maker.replace(/\b(motor company|motors|automobili|ag|group)\b/gi, ""));
  const tokens = norm(model).split(" ").filter(Boolean);
  if (!tokens.length) return null;
  // Join a lone letter with the number after it ("R 1300 GS" → "r1300").
  const first = tokens[0].length === 1 && tokens[1] ? tokens[0] + tokens[1] : tokens[0];
  if (!t.includes(first)) return null;
  const hasMaker = makerKey.length > 1 && t.includes(makerKey);
  if (!hasMaker && (first.length < 5 || GENERIC.has(tokens[0]))) return null;
  const present = tokens.filter((x) => t.includes(x)).length / tokens.length;
  if (!hasMaker && present < 0.5) return null;
  const years = (title.match(/\b(19|20)\d{2}\b/g) ?? []).map(Number);
  const yearBonus = years.length ? (years.some((y) => Math.abs(y - year) <= 3) ? 2 : -3) : 0;
  return present * 6 + (hasMaker ? 3 : 0) + yearBonus;
}

export async function findVehicle3D(maker: string, model: string, year: number): Promise<Sketchfab3D | null> {
  const q = `${maker} ${model}`;
  const url = `https://api.sketchfab.com/v3/search?type=models&categories=cars-vehicles&count=24&q=${encodeURIComponent(q)}`;
  let results: SfResult[] = [];
  try {
    const res = await fetch(url, { next: { revalidate: 60 * 60 * 24 * 3 }, signal: AbortSignal.timeout(8000), headers: { accept: "application/json" } });
    if (!res.ok) return null;
    results = ((await res.json()) as { results?: SfResult[] }).results ?? [];
  } catch {
    return null;
  }
  let best: { r: SfResult; s: number } | null = null;
  for (const r of results) {
    if (r.isAgeRestricted || !r.embedUrl) continue;
    const m = matchScore(r.name, maker, model, year);
    if (m == null) continue;
    const s = m + Math.log10((r.likeCount ?? 0) + 1) + ((r.faceCount ?? 0) > 40_000 ? 1 : (r.faceCount ?? 0) < 5_000 ? -2 : 0);
    if (!best || s > best.s) best = { r, s };
  }
  if (!best) return null;
  const r = best.r;
  const thumbs = (r.thumbnails?.images ?? []).sort((a, b) => b.width - a.width);
  const thumb = thumbs.find((i) => i.width <= 1024) ?? thumbs[0];
  return {
    uid: r.uid,
    name: r.name,
    embedUrl: r.embedUrl,
    viewerUrl: r.viewerUrl,
    author: r.user?.displayName || r.user?.username || "Sketchfab creator",
    authorUrl: r.user?.profileUrl ?? r.viewerUrl,
    license: r.license?.label ?? "Sketchfab Standard (view only)",
    thumbnail: thumb?.url ?? null,
  };
}
