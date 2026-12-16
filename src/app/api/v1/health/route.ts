import { isLiveAI } from "@/lib/ai/router";
import { isSupabaseConfigured } from "@/lib/env";
import { ok } from "@/lib/api/http";

export async function GET() {
  return ok({ status: "ok", database: isSupabaseConfigured() ? "configured" : "missing", ai: isLiveAI() ? "live" : "demo", version: "v1" });
}
