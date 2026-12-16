import { getVehicle } from "@/lib/catalog";
import { fail, ok } from "@/lib/api/http";

export async function GET(_req: Request, ctx: { params: Promise<{ slug: string }> }) {
  const v = await getVehicle((await ctx.params).slug);
  return v ? ok(v) : fail(404, "not_found", "Vehicle not found.");
}
