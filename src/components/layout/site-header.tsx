import Link from "next/link";
import { Coins, Shield } from "lucide-react";
import { getI18n } from "@/lib/i18n/server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";
import { buttonClass } from "@/components/ui/button";
import { Container } from "@/components/ui/section";
import { Logo } from "./logo";
import { MobileNav } from "./mobile-nav";
import { UserMenu } from "./user-menu";
import { NavLinks } from "./nav-links";

export async function SiteHeader() {
  const { m } = await getI18n();
  let user: { email?: string; name?: string; role?: string } | null = null;
  let credits: number | null = null;
  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    const { data } = await supabase.auth.getUser();
    if (data.user) {
      const [{ data: profile }, { data: bal }] = await Promise.all([
        supabase.from("profiles").select("display_name, role").eq("id", data.user.id).maybeSingle(),
        supabase.rpc("credit_balance"),
      ]);
      user = { email: data.user.email, name: profile?.display_name ?? data.user.email, role: profile?.role };
      credits = typeof bal === "number" ? bal : null;
    }
  }
  const links = [
    { href: "/explore", label: m.nav.explore },
    { href: "/studio", label: m.nav.studio },
    { href: "/studio/new?mode=imagine", label: m.nav.create },
    { href: "/community", label: m.nav.community },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-white/6 bg-midnight/75 backdrop-blur-xl">
      <Container className="flex h-16 items-center gap-6">
        <Logo />
        <NavLinks links={links} />
        <div className="ms-auto flex items-center gap-2">
          {user ? (
            <>
              {user.role === "admin" && (
                <Link href="/admin" className="hidden items-center gap-1.5 rounded-full px-3 py-1.5 text-sm text-titanium hover:bg-white/5 hover:text-porcelain md:inline-flex">
                  <Shield className="size-4" /> {m.nav.admin}
                </Link>
              )}
              {credits !== null && (
                <Link href="/settings#credits" className="hidden items-center gap-1.5 rounded-full border border-white/10 px-3 py-1.5 text-sm text-titanium hover:border-white/25 sm:inline-flex" title="Generation credits">
                  <Coins className="size-4 text-champagne" /> {credits} <span className="hidden lg:inline">{m.nav.credits}</span>
                </Link>
              )}
              <Link href="/garage" className={buttonClass("outline", "sm", "hidden md:inline-flex")}>{m.nav.garage}</Link>
              <UserMenu name={user.name ?? ""} email={user.email ?? ""} isAdmin={user.role === "admin"} labels={{ garage: m.nav.garage, settings: m.nav.settings, signOut: m.nav.signOut, admin: m.nav.admin }} />
            </>
          ) : (
            <>
              <Link href="/login" className={buttonClass("ghost", "sm", "hidden sm:inline-flex")}>{m.nav.signIn}</Link>
              <Link href="/register" className={buttonClass("primary", "sm")}>{m.nav.signUp}</Link>
            </>
          )}
          <MobileNav links={[...links, ...(user ? [{ href: "/garage", label: m.nav.garage }, { href: "/settings", label: m.nav.settings }] : [{ href: "/login", label: m.nav.signIn }])]} menuLabel={m.nav.menu} />
        </div>
      </Container>
    </header>
  );
}
