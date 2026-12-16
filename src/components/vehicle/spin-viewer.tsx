"use client";
import { useEffect, useRef, useState } from "react";
import { Loader2, MoveHorizontal } from "lucide-react";
import { imaginUrl, PREMIUM_ANGLES, STANDARD_ANGLES } from "@/lib/assets/imagin";
import { cn } from "@/lib/utils";

/**
 * 360° view of a real production model built from IMAGIN.studio angle renders.
 * Drag, swipe or use arrow keys to rotate. Frames load from their CDN on demand.
 */
export function SpinViewer({ params, premium, title, className }: { params: { make: string; modelFamily: string; modelYear: string }; premium: boolean; title: string; className?: string }) {
  const angles = premium ? PREMIUM_ANGLES : STANDARD_ANGLES;
  const [i, setI] = useState(0);
  const [loaded, setLoaded] = useState(0);
  const drag = useRef<{ x: number; i: number } | null>(null);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Preload every frame so rotation is instant.
    angles.forEach((a) => { const img = new Image(); img.onload = () => setLoaded((n) => n + 1); img.src = imaginUrl(params, a); });
  }, [angles, params]);

  const step = (d: number) => setI((n) => (n + d + angles.length) % angles.length);

  return (
    <div
      ref={box}
      tabIndex={0}
      role="slider"
      aria-label={`360° view of ${title}`}
      aria-valuemin={0} aria-valuemax={angles.length - 1} aria-valuenow={i}
      onKeyDown={(e) => { if (e.key === "ArrowLeft") step(-1); if (e.key === "ArrowRight") step(1); }}
      onPointerDown={(e) => { drag.current = { x: e.clientX, i }; (e.target as HTMLElement).setPointerCapture?.(e.pointerId); }}
      onPointerMove={(e) => {
        if (!drag.current || !box.current) return;
        const per = box.current.clientWidth / angles.length / (premium ? 1 : 0.5);
        const d = Math.round((drag.current.x - e.clientX) / per);
        setI(((drag.current.i + d) % angles.length + angles.length) % angles.length);
      }}
      onPointerUp={() => (drag.current = null)}
      className={cn("relative cursor-grab touch-pan-y select-none overflow-hidden rounded-[var(--radius-card)] border border-white/10 bg-[radial-gradient(70%_60%_at_50%_45%,#f4f5f6,#c9ced6)] active:cursor-grabbing", className)}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={imaginUrl(params, angles[i])} alt={`${title}, view ${i + 1} of ${angles.length}`} className="absolute inset-0 h-full w-full object-contain" draggable={false} />
      {loaded < angles.length && (
        <span className="absolute end-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-black/60 px-2.5 py-1 text-[11px] text-porcelain"><Loader2 className="size-3 animate-spin" />Loading views {loaded}/{angles.length}</span>
      )}
      <span className="pointer-events-none absolute bottom-3 start-1/2 inline-flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-black/60 px-3 py-1 text-[11px] text-porcelain"><MoveHorizontal className="size-3.5" />Drag to rotate 360°</span>
    </div>
  );
}
