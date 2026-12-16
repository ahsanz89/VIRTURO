import { aiStatus } from "@/lib/ai/router";
import { isSupabaseConfigured } from "@/lib/env";
import { ok } from "@/lib/api/http";

export async function GET() {
  const ai = aiStatus();
  return ok({ status: "ok", database: isSupabaseConfigured() ? "configured" : "missing", ai: ai.demo ? "demo" : ai.primary, imageEditing: ai.editing, cost: "free", version: "v1" });
}
