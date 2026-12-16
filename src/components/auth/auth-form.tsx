"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2 } from "lucide-react";
import { getBrowserClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/field";

type Mode = "login" | "register" | "forgot" | "reset";

const safeNext = (n: string | null) => (n && n.startsWith("/") && !n.startsWith("//") ? n : "/garage");

export function AuthForm({ mode }: { mode: Mode }) {
  const router = useRouter();
  const sp = useSearchParams();
  const next = safeNext(sp.get("next"));
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(sp.get("error"));
  const [info, setInfo] = useState<string | null>(null);
  const supabase = getBrowserClient();
  const origin = typeof window !== "undefined" ? window.location.origin : "";

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setError(null); setInfo(null);
    try {
      if (mode === "login") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        router.push(next); router.refresh();
      } else if (mode === "register") {
        if (password.length < 8) throw new Error("Use at least 8 characters for your password.");
        const { data, error } = await supabase.auth.signUp({
          email, password,
          options: { data: { display_name: name.trim() || undefined }, emailRedirectTo: `${origin}/auth/callback?next=${encodeURIComponent(next)}` },
        });
        if (error) throw error;
        if (data.session) { router.push(next); router.refresh(); }
        else setInfo("Check your inbox to confirm your email, then sign in.");
      } else if (mode === "forgot") {
        const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${origin}/auth/callback?next=/reset-password` });
        if (error) throw error;
        setInfo("If an account exists for that email, a reset link is on its way.");
      } else {
        if (password.length < 8) throw new Error("Use at least 8 characters for your password.");
        const { error } = await supabase.auth.updateUser({ password });
        if (error) throw error;
        setInfo("Password updated.");
        router.push("/garage"); router.refresh();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  };

  const oauth = async (provider: "google") => {
    setError(null);
    const { error } = await supabase.auth.signInWithOAuth({ provider, options: { redirectTo: `${origin}/auth/callback?next=${encodeURIComponent(next)}` } });
    if (error) setError(error.message.includes("not enabled") ? "Google sign-in isn't enabled yet. Use email for now." : error.message);
  };

  const titles: Record<Mode, [string, string]> = {
    login: ["Welcome back", "Sign in to continue to your Garage and the AI Studio."],
    register: ["Create your account", "Free forever: save designs, keep full version history and generate AI concepts every day."],
    forgot: ["Reset your password", "We’ll email you a link to set a new one."],
    reset: ["Set a new password", "Choose a password with at least 8 characters."],
  };

  return (
    <div className="mx-auto w-full max-w-md">
      <h1 className="font-display text-3xl font-semibold tracking-tight">{titles[mode][0]}</h1>
      <p className="mt-2 text-sm text-titanium">{titles[mode][1]}</p>
      <form onSubmit={submit} className="mt-8 space-y-4" noValidate>
        {mode === "register" && (
          <div><Label htmlFor="name">Display name</Label><Input id="name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="nickname" maxLength={60} /></div>
        )}
        {mode !== "reset" && (
          <div><Label htmlFor="email">Email</Label><Input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" /></div>
        )}
        {mode !== "forgot" && (
          <div>
            <div className="flex items-center justify-between">
              <Label htmlFor="password">{mode === "reset" ? "New password" : "Password"}</Label>
              {mode === "login" && <Link href="/forgot-password" className="mb-1.5 text-xs text-titanium hover:text-porcelain">Forgot?</Link>}
            </div>
            <Input id="password" type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={mode === "login" ? "current-password" : "new-password"} />
          </div>
        )}
        {error && <p role="alert" className="rounded-xl border border-danger/30 bg-danger/10 px-3 py-2 text-sm text-danger">{error}</p>}
        {info && <p role="status" className="rounded-xl border border-success/30 bg-success/10 px-3 py-2 text-sm text-success">{info}</p>}
        <Button type="submit" size="lg" className="w-full" disabled={busy}>
          {busy && <Loader2 className="size-4 animate-spin" />}
          {{ login: "Sign in", register: "Create account", forgot: "Send reset link", reset: "Update password" }[mode]}
        </Button>
      </form>
      {(mode === "login" || mode === "register") && (
        <>
          <div className="my-6 flex items-center gap-3 text-xs text-mist"><span className="h-px flex-1 bg-white/10" />or<span className="h-px flex-1 bg-white/10" /></div>
          <Button variant="outline" size="lg" className="w-full" onClick={() => oauth("google")} type="button">Continue with Google</Button>
          <p className="mt-6 text-center text-sm text-titanium">
            {mode === "login" ? <>New to VIRTURO? <Link href={`/register?next=${encodeURIComponent(next)}`} className="text-champagne-soft hover:underline">Create an account</Link></> : <>Already have an account? <Link href={`/login?next=${encodeURIComponent(next)}`} className="text-champagne-soft hover:underline">Sign in</Link></>}
          </p>
        </>
      )}
      {mode === "register" && <p className="mt-4 text-center text-xs text-mist">By creating an account you agree that AI concepts are creative visuals, not engineering designs.</p>}
    </div>
  );
}
