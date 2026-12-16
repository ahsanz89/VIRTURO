import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

/** Completes email confirmation, password reset and OAuth sign-in. */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const code = url.searchParams.get("code");
  const nextParam = url.searchParams.get("next") ?? "/garage";
  const next = nextParam.startsWith("/") && !nextParam.startsWith("//") ? nextParam : "/garage";
  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(next, url.origin));
  }
  return NextResponse.redirect(new URL(`/login?error=${encodeURIComponent("That link is invalid or has expired.")}`, url.origin));
}
