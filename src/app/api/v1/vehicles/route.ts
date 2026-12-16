import { listVehicles } from "@/lib/catalog";
import { ok } from "@/lib/api/http";

/** GET /api/v1/vehicles?q=&category=&manufacturer=&powertrain=&yearFrom=&yearTo=&sort=&limit= */
export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const n = (k: string) => (sp.get(k) ? Number(sp.get(k)) : undefined);
  const vehicles = await listVehicles({
    q: sp.get("q") ?? undefined,
    category: sp.get("category") ?? undefined,
    manufacturer: sp.get("manufacturer") ?? undefined,
    powertrain: sp.get("powertrain") ?? undefined,
    yearFrom: n("yearFrom"),
    yearTo: n("yearTo"),
    sort: (sp.get("sort") as never) ?? undefined,
    limit: n("limit"),
  });
  return ok(vehicles);
}
