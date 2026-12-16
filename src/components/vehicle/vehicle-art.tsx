import { vehicleSvg } from "@/lib/art/vehicle-svg";
import { cn } from "@/lib/utils";

/** Inline VIRTURO illustration. Our own markup (no user input), so inline SVG is safe. */
export function VehicleArt({ bodyStyle, paint, variant = 0, className, idPrefix }: { bodyStyle: string; paint: string; variant?: number; className?: string; idPrefix?: string }) {
  const svg = vehicleSvg({ bodyStyle, paint, variant, idPrefix });
  return <div className={cn("[&>svg]:block [&>svg]:h-full [&>svg]:w-full", className)} dangerouslySetInnerHTML={{ __html: svg }} />;
}
