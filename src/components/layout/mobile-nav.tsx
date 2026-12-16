"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { LocaleSwitcher } from "./locale-switcher";

export function MobileNav({ links, menuLabel }: { links: { href: string; label: string }[]; menuLabel: string }) {
  const path = usePathname();
  // Remember which page the menu was opened on, so navigating closes it without an effect.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === path;
  const setOpen = (fn: (o: boolean) => boolean) => setOpenOn(fn(open) ? path : null);
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [open]);
  return (
    <div className="md:hidden">
      <button aria-label={menuLabel} aria-expanded={open} onClick={() => setOpen((o) => !o)} className="grid size-10 place-items-center rounded-full text-porcelain hover:bg-white/8">
        {open ? <X className="size-5" /> : <Menu className="size-5" />}
      </button>
      {open && (
        <div className="fixed inset-x-0 top-16 bottom-0 z-50 animate-rise bg-midnight/97 backdrop-blur-xl">
          <nav className="flex flex-col gap-1 p-5" aria-label="Mobile">
            {links.map((l) => (
              <Link key={l.href} href={l.href} className="rounded-2xl px-4 py-4 font-display text-2xl text-porcelain hover:bg-white/5">{l.label}</Link>
            ))}
            <div className="mt-6 px-4"><LocaleSwitcher /></div>
          </nav>
        </div>
      )}
    </div>
  );
}
