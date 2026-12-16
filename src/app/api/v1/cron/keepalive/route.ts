import { createClient } from "@supabase/supabase-js";
import { env, isSupabaseConfigured } from "@/lib/env";

/**
 * Daily Vercel cron (free on Hobby). One tiny read keeps the Supabase Free project from
 * pausing after 7 idle days. Reads only public catalog data.
 */
export async function GET() {
  if (!isSupabaseConfigured()) return Response.json({ ok: false, reason: "not configured" });
  const supabase = createClient(env.supabaseUrl, env.supabaseKey, { auth: { persistSession: false } });
  const { count, error } = await supabase.from("vehicles").select("id", { count: "exact", head: true });
  return Response.json({ ok: !error, vehicles: count ?? null, at: new Date().toISOString() });
}
