import "server-only";
import { NextResponse } from "next/server";
import type { ZodError } from "zod";
import { createClientForRequest } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";

export const ok = <T,>(data: T, init?: ResponseInit) => NextResponse.json({ data }, init);
export const fail = (status: number, code: string, message: string, extra?: Record<string, unknown>) =>
  NextResponse.json({ error: { code, message, ...extra } }, { status });
export const zodFail = (e: ZodError) => fail(400, "invalid_request", e.issues.map((i) => `${i.path.join(".") || "body"}: ${i.message}`).join("; "));

/** Returns a Supabase client and the authenticated user, or a 401 response. */
export async function requireUser(req: Request) {
  if (!isSupabaseConfigured()) return { error: fail(503, "not_configured", "The database is not configured.") } as const;
  const supabase = await createClientForRequest(req);
  const { data } = await supabase.auth.getUser();
  if (!data.user) return { error: fail(401, "unauthorized", "Sign in to continue.") } as const;
  return { supabase, user: data.user } as const;
}

export async function requireAdmin(req: Request) {
  const r = await requireUser(req);
  if ("error" in r) return r;
  const { data } = await r.supabase.from("profiles").select("role").eq("id", r.user.id).maybeSingle();
  if (data?.role !== "admin") return { error: fail(403, "forbidden", "Admins only.") } as const;
  return r;
}
