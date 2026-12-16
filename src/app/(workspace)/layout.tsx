import Link from "next/link";
import { Coins } from "lucide-react";
import { Logo } from "@/components/layout/logo";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";

/** Compact chrome for the immersive Studio. */
export default async function WorkspaceLayout({ children }: { children: React.ReactNode }) {
  let credits: number | null = null;
  let signedIn = false;
  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    const { data } = await supabase.auth.getUser();
    if (data.user) {
      signedIn = true;
      const { data: bal } = await supabase.rpc("credit_balance");
      credits = typeof bal === "number" ? bal : null;
    }
  }
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="flex h-14 items-center gap-4 border-b border-white/6 bg-midnight px-4">
        <Logo />
        <span className="hidden rounded-full border border-white/10 px-2.5 py-0.5 text-[11px] uppercase tracking-[0.16em] text-mist sm:inline">AI Studio</span>
        <nav className="ms-auto flex items-center gap-1 text-sm">
          <Link href="/explore" className="rounded-full px-3 py-1.5 text-titanium hover:text-porcelain">Explore</Link>
          {signedIn ? (
            <>
              <Link href="/garage" className="rounded-full px-3 py-1.5 text-titanium hover:text-porcelain">My Garage</Link>
              {credits != null && <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 px-3 py-1 text-titanium"><Coins className="size-3.5 text-champagne" />{credits}</span>}
            </>
          ) : (
            <Link href="/login" className="rounded-full px-3 py-1.5 text-titanium hover:text-porcelain">Sign in</Link>
          )}
        </nav>
      </header>
      <main id="main" className="flex-1">{children}</main>
    </div>
  );
}
