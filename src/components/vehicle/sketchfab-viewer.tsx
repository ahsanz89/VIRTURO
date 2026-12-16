"use client";

import { useState } from "react";
import { Rotate3d, ExternalLink } from "lucide-react";
import { cn } from "@/lib/utils";

export interface SketchfabEmbed {
  uid: string;
  name: string;
  viewerUrl: string;
  author: string;
  authorUrl: string;
  license: string;
  thumbnail: string | null;
}

/** Click-to-load Sketchfab viewer, so the heavy 3D player only loads when someone wants it. */
export function SketchfabViewer({ model, title, className, autoLoad = false }: { model: SketchfabEmbed; title: string; className?: string; autoLoad?: boolean }) {
  const [on, setOn] = useState(autoLoad);
  const src = `https://sketchfab.com/models/${model.uid}/embed?autostart=1&ui_theme=dark&ui_infos=0&ui_watermark_link=0&ui_hint=2&dnt=1&preload=1`;
  return (
    <figure className="space-y-2">
      <div className={cn("relative overflow-hidden rounded-[var(--radius-card)] border border-white/10 bg-graphite", className)}>
        {on ? (
          <iframe title={`${title} — interactive 360° 3D model`} src={src} className="absolute inset-0 h-full w-full" allow="autoplay; fullscreen; xr-spatial-tracking" allowFullScreen />
        ) : (
          <button onClick={() => setOn(true)} className="group absolute inset-0 grid place-items-center" aria-label={`Load the interactive 360° model of ${title}`}>
            {model.thumbnail && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={model.thumbnail} alt="" className="absolute inset-0 h-full w-full object-cover opacity-80 transition group-hover:opacity-100" />
            )}
            <span className="relative inline-flex items-center gap-2 rounded-full bg-midnight/80 px-5 py-3 text-sm font-medium text-porcelain backdrop-blur transition group-hover:bg-champagne group-hover:text-midnight">
              <Rotate3d className="size-5" /> Rotate in 360°
            </span>
          </button>
        )}
      </div>
      <figcaption className="text-xs text-mist">
        Community 3D model “{model.name}” by <a href={model.authorUrl} target="_blank" rel="noreferrer" className="text-titanium underline-offset-2 hover:underline">{model.author}</a> · {model.license} ·{" "}
        <a href={model.viewerUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-0.5 text-titanium underline-offset-2 hover:underline">View on Sketchfab<ExternalLink className="size-3" /></a>
        . Made by an independent creator, so details may differ from the production vehicle.
      </figcaption>
    </figure>
  );
}
