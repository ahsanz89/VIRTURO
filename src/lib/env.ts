/** Central place to read configuration. Server-only values are read lazily so they never reach the client bundle. */
export const env = {
  supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
  supabaseKey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "",
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
};

export const isSupabaseConfigured = () => Boolean(env.supabaseUrl && env.supabaseKey);

export function serverEnv() {
  return {
    falKey: process.env.FAL_KEY ?? "",
    falModelGenerate: process.env.FAL_MODEL_GENERATE || "fal-ai/nano-banana-2",
    falModelEdit: process.env.FAL_MODEL_EDIT || "fal-ai/nano-banana-2/edit",
    generationsPerMinute: Number(process.env.GENERATIONS_PER_MINUTE || 6),
  };
}
