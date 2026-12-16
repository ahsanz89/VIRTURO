import Link from "next/link";

export function Logo({ className }: { className?: string }) {
  return (
    <Link href="/" className={className} aria-label="VIRTURO home">
      <span className="flex items-center gap-2.5">
        <svg viewBox="0 0 32 32" className="size-7" aria-hidden>
          <defs>
            <linearGradient id="lg-v" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#e2cfa6" /><stop offset="1" stopColor="#c5a46d" /></linearGradient>
          </defs>
          <path d="M3 6h6.5L16 21.5 22.5 6H29L18.6 27h-5.2z" fill="url(#lg-v)" />
          <path d="M9.5 6 16 21.5l2.6-6.2" fill="none" stroke="#101318" strokeWidth="1.2" opacity=".35" />
        </svg>
        <span className="font-display text-[17px] font-semibold tracking-[0.28em]" dir="ltr">VIRTURO</span>
      </span>
    </Link>
  );
}
