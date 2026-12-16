import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Container } from "@/components/ui/section";
import { ProfileForm } from "@/components/garage/profile-form";
import { LocaleSwitcher } from "@/components/layout/locale-switcher";
import { serverEnv } from "@/lib/env";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect("/login?next=/settings");
  const [{ data: profile }, { data: used }] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", auth.user.id).maybeSingle(),
    supabase.rpc("images_today"),
  ]);
  const limit = serverEnv().dailyGenerationsPerUser;
  return (
    <Container className="max-w-3xl py-12">
      <h1 className="font-display text-4xl font-semibold tracking-tight">Settings</h1>
      <section className="mt-10 rounded-[var(--radius-card)] border border-white/8 bg-graphite/40 p-6">
        <h2 className="font-display text-lg font-semibold">Profile</h2>
        <p className="mt-1 text-sm text-mist">{auth.user.email}</p>
        <div className="mt-5"><ProfileForm displayName={profile?.display_name ?? ""} /></div>
      </section>
      <section className="mt-6 rounded-[var(--radius-card)] border border-white/8 bg-graphite/40 p-6">
        <h2 className="font-display text-lg font-semibold">Language</h2>
        <p className="mt-1 text-sm text-mist">Urdu and Arabic are previews: navigation is translated and layouts switch to right-to-left; other text is still in English.</p>
        <div className="mt-4"><LocaleSwitcher /></div>
      </section>
      <section id="usage" className="mt-6 scroll-mt-24 rounded-[var(--radius-card)] border border-white/8 bg-graphite/40 p-6">
        <div className="flex items-end justify-between gap-6">
          <div>
            <h2 className="font-display text-lg font-semibold">AI images today</h2>
            <p className="mt-1 text-sm text-mist">VIRTURO is free — no plans, credits or payments. A fair-use limit of {limit} images a day keeps the shared free AI allowance available for everyone. It resets at midnight UTC, and failed generations don&apos;t count.</p>
          </div>
          <p className="shrink-0 font-display text-4xl">{used ?? 0}<span className="text-lg text-mist">/{limit}</span></p>
        </div>
      </section>
    </Container>
  );
}
