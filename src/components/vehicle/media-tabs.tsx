"use client";

import { useState } from "react";
import { Image as ImageIcon, Rotate3d } from "lucide-react";
import { cn } from "@/lib/utils";

/** Switches the vehicle hero between real photos and the interactive 360° model. */
export function MediaTabs({ photo, threeSixty }: { photo: React.ReactNode; threeSixty: React.ReactNode }) {
  const [tab, setTab] = useState<"photo" | "360">("photo");
  return (
    <div className="space-y-3">
      <div role="tablist" aria-label="Vehicle media" className="inline-flex rounded-full bg-white/6 p-0.5 text-sm">
        {([["photo", "Photos", ImageIcon], ["360", "360° 3D view", Rotate3d]] as const).map(([id, label, Icon]) => (
          <button key={id} role="tab" aria-selected={tab === id} onClick={() => setTab(id)}
            className={cn("inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 font-medium transition", tab === id ? "bg-porcelain text-midnight" : "text-titanium hover:text-porcelain")}>
            <Icon className="size-4" />{label}
          </button>
        ))}
      </div>
      <div role="tabpanel">{tab === "photo" ? photo : threeSixty}</div>
    </div>
  );
}
