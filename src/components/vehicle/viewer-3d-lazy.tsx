"use client";
import dynamic from "next/dynamic";

/** Loads three.js only when a vehicle actually has a 3D model, and never on the server. */
export const Viewer3DLazy = dynamic(() => import("./viewer-3d").then((m) => m.Viewer3D), {
  ssr: false,
  loading: () => <div className="skeleton aspect-[16/9] w-full rounded-[var(--radius-card)]" />,
});
