import Image from "next/image";
import type { Vehicle } from "@/lib/types";
import { cn } from "@/lib/utils";
import { VehicleArt } from "./vehicle-art";

/** Shows the first licensed photo/render if one exists, otherwise the labelled VIRTURO illustration. */
export function VehicleImage({ vehicle, className, priority, sizes = "(max-width: 768px) 100vw, 33vw" }: { vehicle: Vehicle; className?: string; priority?: boolean; sizes?: string }) {
  const asset = vehicle.assets.find((a) => a.kind === "photo" || a.kind === "render" || a.kind === "ai-concept");
  if (asset) {
    return (
      <div className={cn("relative overflow-hidden bg-graphite", className)}>
        <Image src={asset.url} alt={`${vehicle.model} ${vehicle.year}`} fill sizes={sizes} priority={priority} className="object-cover" />
      </div>
    );
  }
  return <VehicleArt bodyStyle={vehicle.bodyStyle} paint={vehicle.paintHex} className={className} idPrefix={`va-${vehicle.id}`} />;
}

export function imageKind(vehicle: Vehicle): "photo" | "illustration" | "ai-concept" {
  const a = vehicle.assets.find((x) => x.kind === "photo" || x.kind === "render" || x.kind === "ai-concept");
  if (!a) return "illustration";
  return a.kind === "ai-concept" ? "ai-concept" : "photo";
}
