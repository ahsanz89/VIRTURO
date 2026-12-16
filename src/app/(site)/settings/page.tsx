import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Container } from "@/components/ui/section";
import { ProfileForm } from "@/components/garage/profile-form";
import { LocaleSwitcher } from "@/components/layout/locale-switcher";
import { relativeTime } from "@/lib/utils";

export const metadata: Metadata = { title: "Settings" };

const REASONS: Record<string, string> = { welcome_grant: "Welcome credits", generation: "Generation", refund: "Refund (failed generation)" };

export default async function SettingsPage() {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect("/login?next=/settings");
  const [{ data: profile }, { data: balance }, { data: ledger }] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", auth.user.id).maybeSingle(),
    supabase.rpc("credit_balance"),
    supabase.from("credit_ledger").select("*").eq("user_id", auth.user.id).order("created_at", { ascending: false }).limit(20),
  ]);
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
      <section id="credits" className="mt-6 scroll-mt-24 rounded-[var(--radius-card)] border border-white/8 bg-graphite/40 p-6">
        <div className="flex items-end justify-between">
          <div>
            <h2 className="font-display text-lg font-semibold">Credits & plan</h2>
            <p className="mt-1 text-sm text-mist">Free plan · 1 credit = 1 generated image · failed generations are refunded automatically.</p>
          </div>
          <p className="font-display text-4xl">{balance ?? 0}</p>
        </div>
        <p className="mt-4 rounded-xl border border-white/8 p-3 text-sm text-titanium">Paid plans (Plus, Creator, Business) are prepared in the system but not on sale yet — no payments are taken.</p>
        {ledger?.length ? (
          <ul className="mt-5 divide-y divide-white/6 text-sm">
            {ledger.map((l) => (
              <li key={l.id} className="flex justify-between py-2.5"><span className="text-titanium">{REASONS[l.reason] ?? l.reason} <span className="text-mist">· {relativeTime(l.created_at)}</span></span><span className={l.delta > 0 ? "text-success" : "text-porcelain"}>{l.delta > 0 ? "+" : ""}{l.delta}</span></li>
            ))}
          </ul>
        ) : null}
      </section>
    </Container>
  );
}
