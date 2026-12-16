"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut, Settings, Shield, Warehouse } from "lucide-react";
import { signOut } from "@/app/actions";

export function UserMenu({ name, email, isAdmin, labels }: { name: string; email: string; isAdmin: boolean; labels: Record<"garage" | "settings" | "signOut" | "admin", string> }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const router = useRouter();
  useEffect(() => {
    const onDoc = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onDoc); document.removeEventListener("keydown", onKey); };
  }, []);
  const initial = (name || email || "?").trim()[0]?.toUpperCase();
  return (
    <div className="relative hidden md:block" ref={ref}>
      <button onClick={() => setOpen((o) => !o)} aria-haspopup="menu" aria-expanded={open}
        className="grid size-9 place-items-center rounded-full bg-gradient-to-br from-champagne-soft to-champagne font-display text-sm font-semibold text-midnight">
        {initial}
      </button>
      {open && (
        <div role="menu" className="absolute end-0 top-12 w-64 animate-rise overflow-hidden rounded-2xl border border-white/10 bg-graphite shadow-[var(--shadow-lift)]">
          <div className="border-b border-white/8 px-4 py-3">
            <p className="truncate text-sm font-medium">{name}</p>
            <p className="truncate text-xs text-mist">{email}</p>
          </div>
          <div className="p-1.5 text-sm">
            <Link role="menuitem" href="/garage" className="flex items-center gap-2.5 rounded-xl px-3 py-2 hover:bg-white/6"><Warehouse className="size-4" />{labels.garage}</Link>
            <Link role="menuitem" href="/settings" className="flex items-center gap-2.5 rounded-xl px-3 py-2 hover:bg-white/6"><Settings className="size-4" />{labels.settings}</Link>
            {isAdmin && <Link role="menuitem" href="/admin" className="flex items-center gap-2.5 rounded-xl px-3 py-2 hover:bg-white/6"><Shield className="size-4" />{labels.admin}</Link>}
            <button role="menuitem" onClick={async () => { await signOut(); router.push("/"); router.refresh(); }}
              className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-start text-titanium hover:bg-white/6 hover:text-porcelain">
              <LogOut className="size-4 rtl:-scale-x-100" />{labels.signOut}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
