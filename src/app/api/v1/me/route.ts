import { ok, requireUser } from "@/lib/api/http";
import { serverEnv } from "@/lib/env";

export async function GET(req: Request) {
  const r = await requireUser(req);
  if ("error" in r) return r.error;
  const [{ data: profile }, { data: imagesToday }] = await Promise.all([
    r.supabase.from("profiles").select("*").eq("id", r.user.id).maybeSingle(),
    r.supabase.rpc("images_today"),
  ]);
  return ok({ id: r.user.id, email: r.user.email, profile, usage: { imagesToday: imagesToday ?? 0, dailyLimit: serverEnv().dailyGenerationsPerUser } });
}

export async function PATCH(req: Request) {
  const r = await requireUser(req);
  if ("error" in r) return r.error;
  const body = (await req.json().catch(() => ({}))) as { displayName?: string };
  const name = (body.displayName ?? "").trim().slice(0, 60);
  if (!name) return Response.json({ error: { code: "invalid_request", message: "Display name is required." } }, { status: 400 });
  await r.supabase.from("profiles").update({ display_name: name }).eq("id", r.user.id);
  return ok({ displayName: name });
}
