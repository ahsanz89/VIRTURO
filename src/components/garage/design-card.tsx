import Link from "next/link";
import Image from "next/image";
import { Heart, Lock, Globe2, Link2, Sparkles, Wand2 } from "lucide-react";
import type { DesignListItem } from "@/lib/designs";
import { relativeTime } from "@/lib/utils";
import { OutputTypeBadge } from "@/components/ui/badge";

export function DesignCard({ design, href }: { design: DesignListItem; href: string }) {
  const VisIcon = design.visibility === "public" ? Globe2 : design.visibility === "link" ? Link2 : Lock;
  return (
    <Link href={href} className="group block overflow-hidden rounded-[var(--radius-card)] border border-white/8 bg-graphite/60 transition hover:-translate-y-0.5 hover:border-white/20">
      <div className="relative aspect-[16/10] bg-graphite-2">
        {design.coverUrl ? (
          <Image src={design.coverUrl} alt={design.title} fill sizes="(max-width: 768px) 100vw, 33vw" className="object-cover transition duration-500 group-hover:scale-[1.03]" unoptimized={design.coverType === "demo"} />
        ) : (
          <div className="grid h-full place-items-center text-sm text-mist">No image yet</div>
        )}
        {design.coverType && <OutputTypeBadge type={design.coverType} className="absolute start-3 top-3" />}
        {design.isFavorite && <Heart className="absolute end-3 top-3 size-5 fill-champagne text-champagne" />}
      </div>
      <div className="flex items-center justify-between gap-3 p-4">
        <div className="min-w-0">
          <h3 className="truncate font-display text-base font-semibold">{design.title}</h3>
          <p className="mt-0.5 flex items-center gap-1.5 text-xs text-mist">
            {design.mode === "transform" ? <Wand2 className="size-3" /> : <Sparkles className="size-3" />}
            {design.mode === "transform" ? "Transformation" : "Original concept"}
            {design.ownerName ? ` · ${design.ownerName}` : ""}
            {design.versionCount ? ` · ${design.versionCount} versions` : ""}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2 text-xs text-mist">
          <VisIcon className="size-3.5" aria-label={design.visibility} />
          <time dateTime={design.updatedAt}>{relativeTime(design.updatedAt)}</time>
        </div>
      </div>
    </Link>
  );
}
