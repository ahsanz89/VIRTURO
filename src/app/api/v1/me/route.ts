import { ok, requireUser } from "@/lib/api/http";

export async function GET(req: Request) {
  const r = await requireUser(req);
  if ("error" in r) return r.error;
  const [{ data: profile }, { data: credits }] = await Promise.all([
    r.supabase.from("profiles").select("*").eq("id", r.user.id).maybeSingle(),
    r.supabase.rpc("credit_balance"),
  ]);
  return ok({ id: r.user.id, email: r.user.email, profile, credits });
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
