/** Central place to read configuration. Server-only values are read lazily so they never reach the client bundle. */
export const env = {
  supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
  supabaseKey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "",
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
};

export const isSupabaseConfigured = () => Boolean(env.supabaseUrl && env.supabaseKey);

export function serverEnv() {
  return {
    /** Cloudflare Workers AI (free plan). Both must be set to enable it. */
    cfAccountId: process.env.CF_ACCOUNT_ID ?? "",
    cfApiToken: process.env.CF_API_TOKEN ?? "",
    cfModel: process.env.CF_IMAGE_MODEL || "@cf/black-forest-labs/flux-2-klein-4b",
    /** "auto" (default), "demo" (offline illustrations) or "cloudflare-only" (no fallback). */
    aiProvider: process.env.AI_PROVIDER ?? "auto",
    dailyGenerationsPerUser: Number(process.env.DAILY_GENERATIONS_PER_USER || 12),
    generationsPerMinute: Number(process.env.GENERATIONS_PER_MINUTE || 6),
  };
}
