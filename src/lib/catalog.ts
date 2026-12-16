import "server-only";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";
import { CATEGORIES, MANUFACTURERS, VEHICLES } from "@/data/catalog-seed";
import type { Category, CategorySlug, Manufacturer, Vehicle, VehicleAsset, VehicleWithMaker } from "@/lib/types";

/* eslint-disable @typescript-eslint/no-explicit-any */
function mapVehicle(r: any): Vehicle {
  return {
    id: r.id,
    slug: r.slug,
    manufacturerSlug: r.manufacturer_slug,
    model: r.model,
    year: r.year,
    trim: r.trim ?? undefined,
    categories: r.categories ?? [],
    bodyStyle: r.body_style,
    powertrain: r.powertrain,
    markets: r.markets ?? [],
    priceBand: r.price_band ?? undefined,
    summary: r.summary,
    designHighlights: r.design_highlights ?? [],
    specs: r.specs ?? [],
    paintHex: r.paint_hex,
    capability: r.capability,
    model3d: r.model_3d ?? undefined,
    assets: (r.vehicle_assets ?? [])
      .sort((a: any, b: any) => a.sort - b.sort)
      .map(
        (a: any): VehicleAsset => ({
          id: a.id,
          kind: a.kind,
          url: a.url,
          angle: a.angle ?? undefined,
          width: a.width ?? undefined,
          height: a.height ?? undefined,
          author: a.author ?? undefined,
          sourceName: a.source_name,
          sourceUrl: a.source_url ?? undefined,
          license: a.license,
          permittedUses: a.permitted_uses ?? ["display"],
        }),
      ),
    isSample: r.is_sample,
    featured: r.featured,
    trending: r.trending,
    createdAt: r.created_at,
  };
}

const mapMaker = (m: any): Manufacturer => ({ slug: m.slug, name: m.name, country: m.country, founded: m.founded ?? undefined, summary: m.summary });

const SELECT = "*, vehicle_assets(*), manufacturers(*)";

function withMaker(rows: any[]): VehicleWithMaker[] {
  return rows.map((r) => ({ ...mapVehicle(r), manufacturer: mapMaker(r.manufacturers) }));
}

function seedWithMaker(list: Vehicle[]): VehicleWithMaker[] {
  return list.map((v) => ({ ...v, manufacturer: MANUFACTURERS.find((m) => m.slug === v.manufacturerSlug)! }));
}

export interface VehicleQuery {
  q?: string;
  category?: CategorySlug | string;
  manufacturer?: string;
  powertrain?: string;
  yearFrom?: number;
  yearTo?: number;
  sort?: "featured" | "newest" | "year-desc" | "year-asc" | "name";
  limit?: number;
}

export async function listVehicles(query: VehicleQuery = {}): Promise<VehicleWithMaker[]> {
  const limit = Math.min(query.limit ?? 60, 200);
  if (!isSupabaseConfigured()) return filterSeed(query).slice(0, limit);

  const supabase = await createClient();
  let req = supabase.from("vehicles").select(SELECT).eq("status", "published");
  if (query.category) req = req.contains("categories", [query.category]);
  if (query.manufacturer) req = req.eq("manufacturer_slug", query.manufacturer);
  if (query.powertrain) req = req.eq("powertrain", query.powertrain);
  if (query.yearFrom) req = req.gte("year", query.yearFrom);
  if (query.yearTo) req = req.lte("year", query.yearTo);
  if (query.q) {
    const term = query.q.replace(/[%,()]/g, " ").trim();
    // Match on model, or on manufacturer name via a separate lookup.
    const { data: makers } = await supabase.from("manufacturers").select("slug").ilike("name", `%${term}%`);
    const makerSlugs = (makers ?? []).map((m) => m.slug);
    req = makerSlugs.length
      ? req.or(`model.ilike.%${term}%,manufacturer_slug.in.(${makerSlugs.join(",")})`)
      : req.ilike("model", `%${term}%`);
  }
  switch (query.sort) {
    case "newest": req = req.order("created_at", { ascending: false }); break;
    case "year-asc": req = req.order("year", { ascending: true }); break;
    case "year-desc": req = req.order("year", { ascending: false }); break;
    case "name": req = req.order("model", { ascending: true }); break;
    default: req = req.order("featured", { ascending: false }).order("trending", { ascending: false }).order("created_at", { ascending: false });
  }
  const { data, error } = await req.limit(limit);
  if (error) throw new Error(`Catalog query failed: ${error.message}`);
  return withMaker(data ?? []);
}

function filterSeed(q: VehicleQuery) {
  let list = seedWithMaker(VEHICLES);
  if (q.category) list = list.filter((v) => v.categories.includes(q.category as CategorySlug));
  if (q.manufacturer) list = list.filter((v) => v.manufacturerSlug === q.manufacturer);
  if (q.powertrain) list = list.filter((v) => v.powertrain === q.powertrain);
  if (q.yearFrom) list = list.filter((v) => v.year >= q.yearFrom!);
  if (q.yearTo) list = list.filter((v) => v.year <= q.yearTo!);
  if (q.q) {
    const t = q.q.toLowerCase();
    list = list.filter((v) => `${v.manufacturer.name} ${v.model}`.toLowerCase().includes(t));
  }
  return list;
}

export async function getVehicle(slug: string): Promise<VehicleWithMaker | null> {
  if (!isSupabaseConfigured()) return seedWithMaker(VEHICLES).find((v) => v.slug === slug) ?? null;
  const supabase = await createClient();
  const { data } = await supabase.from("vehicles").select(SELECT).eq("slug", slug).maybeSingle();
  return data ? withMaker([data])[0] : null;
}

export async function listCategories(): Promise<(Category & { count: number })[]> {
  const vehicles = await listVehicles({ limit: 200 });
  return CATEGORIES.map((c) => ({ ...c, count: vehicles.filter((v) => v.categories.includes(c.slug)).length }));
}

export async function listManufacturers(): Promise<(Manufacturer & { count: number })[]> {
  if (!isSupabaseConfigured()) {
    return MANUFACTURERS.map((m) => ({ ...m, count: VEHICLES.filter((v) => v.manufacturerSlug === m.slug).length }));
  }
  const supabase = await createClient();
  const [{ data: makers }, { data: rows }] = await Promise.all([
    supabase.from("manufacturers").select("*").order("name"),
    supabase.from("vehicles").select("manufacturer_slug").eq("status", "published"),
  ]);
  return (makers ?? []).map((m) => ({ ...mapMaker(m), count: (rows ?? []).filter((r) => r.manufacturer_slug === m.slug).length }));
}

export async function getManufacturer(slug: string) {
  const makers = await listManufacturers();
  return makers.find((m) => m.slug === slug) ?? null;
}

export async function similarVehicles(v: Vehicle, n = 4) {
  const pool = await listVehicles({ limit: 200 });
  return pool
    .filter((o) => o.slug !== v.slug)
    .map((o) => ({ o, score: (o.bodyStyle === v.bodyStyle ? 3 : 0) + o.categories.filter((c) => v.categories.includes(c)).length + (o.manufacturerSlug === v.manufacturerSlug ? 1 : 0) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, n)
    .map((x) => x.o);
}

export const CATEGORY_LIST = CATEGORIES;
