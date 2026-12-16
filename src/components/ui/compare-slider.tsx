"use client";
import { useCallback, useRef, useState } from "react";
import { MoveHorizontal } from "lucide-react";
import { cn } from "@/lib/utils";

/** Before/after comparison. Drag, click or use arrow keys. Works with touch. */
export function CompareSlider({ before, after, beforeLabel = "Original", afterLabel = "Transformed", className, initial = 50 }: {
  before: React.ReactNode; after: React.ReactNode; beforeLabel?: string; afterLabel?: string; className?: string; initial?: number;
}) {
  const [pos, setPos] = useState(initial);
  const ref = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);

  const update = useCallback((clientX: number) => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    let p = ((clientX - r.left) / r.width) * 100;
    if (getComputedStyle(el).direction === "rtl") p = 100 - p;
    setPos(Math.max(0, Math.min(100, p)));
  }, []);

  return (
    <div
      ref={ref}
      className={cn("relative select-none overflow-hidden touch-pan-y", className)}
      onPointerDown={(e) => { dragging.current = true; (e.target as HTMLElement).setPointerCapture?.(e.pointerId); update(e.clientX); }}
      onPointerMove={(e) => dragging.current && update(e.clientX)}
      onPointerUp={() => (dragging.current = false)}
      onPointerCancel={() => (dragging.current = false)}
    >
      <div className="absolute inset-0">{after}</div>
      <div className="absolute inset-0" style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }} data-side="before">
        <div className="absolute inset-0 rtl:[clip-path:none]">{before}</div>
      </div>
      <span className="pointer-events-none absolute start-3 bottom-3 rounded-full bg-black/55 px-2.5 py-1 text-[11px] font-medium text-porcelain backdrop-blur">{beforeLabel}</span>
      <span className="pointer-events-none absolute end-3 bottom-3 rounded-full bg-black/55 px-2.5 py-1 text-[11px] font-medium text-champagne-soft backdrop-blur">{afterLabel}</span>
      <div className="pointer-events-none absolute inset-y-0 w-px bg-white/80 shadow-[0_0_20px_rgba(255,255,255,0.5)]" style={{ insetInlineStart: `${pos}%` }} />
      <button
        type="button"
        role="slider"
        aria-label="Compare original and transformed"
        aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(pos)}
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft") setPos((p) => Math.max(0, p - 5));
          if (e.key === "ArrowRight") setPos((p) => Math.min(100, p + 5));
        }}
        className="absolute top-1/2 grid size-11 -translate-y-1/2 -translate-x-1/2 rtl:translate-x-1/2 place-items-center rounded-full border border-white/30 bg-midnight/80 text-porcelain backdrop-blur"
        style={{ insetInlineStart: `${pos}%` }}
      >
        <MoveHorizontal className="size-4" />
      </button>
    </div>
  );
}
