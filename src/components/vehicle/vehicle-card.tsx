import Link from "next/link";
import { ArrowUpRight, Box, Sparkles } from "lucide-react";
import type { VehicleWithMaker } from "@/lib/types";
import { bodyLabel, cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { VehicleImage } from "./vehicle-image";

export function VehicleCard({ vehicle, className, size = "md" }: { vehicle: VehicleWithMaker; className?: string; size?: "md" | "lg" }) {
  return (
    <article className={cn("group relative overflow-hidden rounded-[var(--radius-card)] border border-white/8 bg-graphite/60 transition duration-300 hover:-translate-y-0.5 hover:border-white/20 hover:shadow-[var(--shadow-lift)]", className)}>
      <Link href={`/vehicles/${vehicle.slug}`} className="block" aria-label={`${vehicle.manufacturer.name} ${vehicle.model} ${vehicle.year}`}>
        <div className={cn("relative", size === "lg" ? "aspect-[16/9]" : "aspect-[16/10]")}>
          <VehicleImage vehicle={vehicle} className="absolute inset-0 transition duration-500 group-hover:scale-[1.03]" />
          <div className="absolute inset-x-3 top-3 flex flex-wrap gap-1.5">
            {vehicle.capability >= 3 && <Badge tone="signal"><Box className="size-3" />3D</Badge>}
            {vehicle.trending && <Badge tone="champagne">Trending</Badge>}
          </div>
        </div>
        <div className="flex items-end justify-between gap-3 p-4">
          <div className="min-w-0">
            <p className="text-xs uppercase tracking-[0.14em] text-mist">{vehicle.manufacturer.name} · {vehicle.year}</p>
            <h3 className="mt-1 truncate font-display text-lg font-semibold">{vehicle.model}</h3>
            <p className="mt-0.5 truncate text-xs text-mist">{bodyLabel(vehicle.bodyStyle)} · {vehicle.powertrain.charAt(0).toUpperCase() + vehicle.powertrain.slice(1)}</p>
          </div>
          <ArrowUpRight className="size-5 shrink-0 text-mist transition group-hover:text-champagne rtl:-scale-x-100" />
        </div>
      </Link>
      <Link
        href={`/studio/new?mode=transform&vehicle=${vehicle.slug}`}
        className="absolute end-3 top-3 hidden items-center gap-1.5 rounded-full bg-midnight/80 px-3 py-1.5 text-xs font-medium text-champagne-soft opacity-0 backdrop-blur transition group-hover:opacity-100 sm:inline-flex"
      >
        <Sparkles className="size-3.5" /> Transform
      </Link>
    </article>
  );
}
