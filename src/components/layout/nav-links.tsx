"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

export function NavLinks({ links }: { links: { href: string; label: string }[] }) {
  const path = usePathname();
  return (
    <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
      {links.map((l) => {
        const base = l.href.split("?")[0];
        const active = base === "/" ? path === "/" : path === base || (path.startsWith(base + "/") && !l.href.includes("?"));
        return (
          <Link key={l.href} href={l.href} aria-current={active ? "page" : undefined}
            className={cn("rounded-full px-3.5 py-2 text-sm transition", active ? "bg-white/8 text-porcelain" : "text-titanium hover:text-porcelain")}>
            {l.label}
          </Link>
        );
      })}
    </nav>
  );
}
