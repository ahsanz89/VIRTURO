import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export const cn = (...inputs: ClassValue[]) => twMerge(clsx(inputs));

export const vehicleName = (v: { model: string; year: number; trim?: string | null }, maker?: { name: string } | null) =>
  [maker?.name, v.model].filter(Boolean).join(" ");

export const isHex = (s: string) => /^#?[0-9a-f]{6}$/i.test(s.trim());
export const normHex = (s: string) => (s.startsWith("#") ? s : `#${s}`).toLowerCase();

export function hexToRgb(hex: string): [number, number, number] {
  const h = normHex(hex).slice(1);
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}
export const rgbToHex = (r: number, g: number, b: number) =>
  "#" + [r, g, b].map((n) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, "0")).join("");

/** Lighten (amt>0) or darken (amt<0) a hex colour. */
export function shade(hex: string, amt: number) {
  const [r, g, b] = hexToRgb(hex);
  const f = (c: number) => (amt >= 0 ? c + (255 - c) * amt : c * (1 + amt));
  return rgbToHex(f(r), f(g), f(b));
}

export const luminance = (hex: string) => {
  const [r, g, b] = hexToRgb(hex).map((c) => c / 255);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

export function relativeTime(iso: string, locale = "en") {
  const diff = (new Date(iso).getTime() - Date.now()) / 1000;
  const rtf = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });
  const steps: [number, Intl.RelativeTimeFormatUnit][] = [
    [60, "second"], [60, "minute"], [24, "hour"], [7, "day"], [4.35, "week"], [12, "month"], [Infinity, "year"],
  ];
  let v = diff;
  for (const [n, unit] of steps) {
    if (Math.abs(v) < n) return rtf.format(Math.round(v), unit);
    v /= n;
  }
  return "";
}

/** Small deterministic hash, used for stable per-item visual variation. */
export function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

const BODY_LABELS: Record<string, string> = { suv: "SUV", rv: "RV / camper", hatch: "Hatchback", supercar: "Supercar" };
export const bodyLabel = (b: string) => BODY_LABELS[b] ?? b.charAt(0).toUpperCase() + b.slice(1);
