/**
 * VIRTURO's own vehicle illustrations: side-profile studio renders drawn from parameters.
 * Used as clearly labelled placeholders when no licensed photo exists, and by the demo provider.
 * Original work (licence: "original"). Pure function: safe on the server and in the browser.
 */
import { hash, luminance, shade } from "@/lib/utils";

type Profile = {
  x0: number; x1: number; // nose and tail
  wf: number; wr: number; r: number; // wheel centres and radius
  sill: number; // bottom of the body between wheels
  nose: number; tail: number; // height of front and rear ends
  belt: number; // shoulder line
  roof: number; // roof height
  aBase: number; aTop: number; cTop: number; cBase: number; // greenhouse x coordinates
  kind?: "car" | "pickup" | "van" | "bus" | "truck";
  bedEnd?: number;
  extraWheel?: number;
};

const G = 760; // ground line

const P: Record<string, Profile> = {
  sedan: { x0: 230, x1: 1370, wf: 455, wr: 1135, r: 82, sill: 680, nose: 600, tail: 575, belt: 545, roof: 405, aBase: 560, aTop: 720, cTop: 975, cBase: 1150 },
  hatch: { x0: 280, x1: 1310, wf: 480, wr: 1100, r: 80, sill: 680, nose: 600, tail: 560, belt: 540, roof: 400, aBase: 570, aTop: 720, cTop: 1060, cBase: 1270 },
  wagon: { x0: 230, x1: 1370, wf: 455, wr: 1140, r: 82, sill: 680, nose: 600, tail: 560, belt: 540, roof: 400, aBase: 560, aTop: 720, cTop: 1170, cBase: 1330 },
  coupe: { x0: 250, x1: 1350, wf: 470, wr: 1120, r: 84, sill: 685, nose: 615, tail: 590, belt: 565, roof: 445, aBase: 620, aTop: 790, cTop: 960, cBase: 1220 },
  supercar: { x0: 220, x1: 1380, wf: 450, wr: 1150, r: 86, sill: 700, nose: 640, tail: 600, belt: 590, roof: 480, aBase: 600, aTop: 800, cTop: 960, cBase: 1260 },
  classic: { x0: 230, x1: 1370, wf: 455, wr: 1140, r: 78, sill: 680, nose: 590, tail: 585, belt: 555, roof: 430, aBase: 640, aTop: 770, cTop: 960, cBase: 1180 },
  suv: { x0: 240, x1: 1360, wf: 465, wr: 1135, r: 92, sill: 660, nose: 545, tail: 520, belt: 505, roof: 345, aBase: 560, aTop: 690, cTop: 1215, cBase: 1320 },
  pickup: { x0: 200, x1: 1400, wf: 430, wr: 1165, r: 92, sill: 655, nose: 530, tail: 520, belt: 505, roof: 355, aBase: 545, aTop: 670, cTop: 885, cBase: 905, kind: "pickup", bedEnd: 1400 },
  van: { x0: 230, x1: 1370, wf: 430, wr: 1155, r: 82, sill: 670, nose: 560, tail: 470, belt: 500, roof: 280, aBase: 330, aTop: 470, cTop: 1355, cBase: 1365, kind: "van" },
  rv: { x0: 200, x1: 1400, wf: 420, wr: 1170, r: 86, sill: 660, nose: 550, tail: 450, belt: 490, roof: 250, aBase: 310, aTop: 450, cTop: 1385, cBase: 1395, kind: "van" },
  bus: { x0: 150, x1: 1450, wf: 380, wr: 1180, r: 80, sill: 690, nose: 250, tail: 250, belt: 480, roof: 230, aBase: 160, aTop: 170, cTop: 1440, cBase: 1440, kind: "bus" },
  truck: { x0: 200, x1: 1420, wf: 400, wr: 1080, r: 92, sill: 660, nose: 260, tail: 560, belt: 480, roof: 210, aBase: 210, aTop: 240, cTop: 520, cBase: 540, kind: "truck", extraWheel: 1270 },
};

export const ART_BODY_STYLES = [...Object.keys(P), "motorcycle"];

function arch(x: number, r: number) {
  const ar = r + 14;
  return `L ${x + ar} ${G - 8} A ${ar} ${ar} 0 0 0 ${x - ar} ${G - 8}`;
}

function bodyPath(p: Profile) {
  const bottom = G - 8;
  const fwd = [p.wf, p.wr, p.extraWheel].filter(Boolean).sort((a, b) => b! - a!) as number[];
  const arches = fwd.map((x) => arch(x, p.r)).join(" ");

  if (p.kind === "bus") {
    return `M ${p.x0 + 30} ${bottom} C ${p.x0} ${bottom} ${p.x0} ${bottom - 30} ${p.x0} ${bottom - 60} L ${p.x0 + 6} ${p.roof + 30} C ${p.x0 + 10} ${p.roof} ${p.x0 + 40} ${p.roof - 4} ${p.x0 + 80} ${p.roof - 4} L ${p.x1 - 40} ${p.roof - 4} C ${p.x1 - 8} ${p.roof} ${p.x1} ${p.roof + 20} ${p.x1} ${p.roof + 50} L ${p.x1} ${bottom - 30} C ${p.x1} ${bottom - 10} ${p.x1 - 10} ${bottom} ${p.x1 - 30} ${bottom} ${arches} Z`;
  }
  if (p.kind === "truck") {
    const cab = p.cBase + 30;
    return `M ${p.x0 + 20} ${bottom} C ${p.x0} ${bottom} ${p.x0} ${bottom - 20} ${p.x0} ${bottom - 50} L ${p.x0 + 4} ${p.roof + 30} C ${p.x0 + 8} ${p.roof} ${p.x0 + 30} ${p.roof - 10} ${p.x0 + 70} ${p.roof - 10} L ${cab - 30} ${p.roof - 10} C ${cab - 10} ${p.roof - 8} ${cab} ${p.roof + 10} ${cab} ${p.roof + 40} L ${cab} ${p.tail - 60} L ${p.x1 - 20} ${p.tail - 60} C ${p.x1} ${p.tail - 58} ${p.x1} ${p.tail - 40} ${p.x1} ${p.tail - 20} L ${p.x1} ${bottom - 20} C ${p.x1} ${bottom - 6} ${p.x1 - 6} ${bottom} ${p.x1 - 20} ${bottom} ${arches} Z`;
  }
  if (p.kind === "van") {
    return `M ${p.x0 + 40} ${bottom} C ${p.x0 + 10} ${bottom} ${p.x0} ${bottom - 30} ${p.x0} ${bottom - 70} C ${p.x0} ${p.nose} ${p.x0 + 20} ${p.nose - 30} ${p.x0 + 70} ${p.nose - 50} L ${p.aBase} ${p.belt - 20} C ${p.aBase + 60} ${p.roof + 80} ${p.aTop - 40} ${p.roof + 10} ${p.aTop + 30} ${p.roof} L ${p.x1 - 40} ${p.roof} C ${p.x1 - 10} ${p.roof + 4} ${p.x1} ${p.roof + 30} ${p.x1} ${p.roof + 60} L ${p.x1} ${bottom - 30} C ${p.x1} ${bottom - 10} ${p.x1 - 12} ${bottom} ${p.x1 - 30} ${bottom} ${arches} Z`;
  }
  if (p.kind === "pickup") {
    const bedTop = p.belt - 5;
    return `M ${p.x0 + 30} ${bottom} C ${p.x0 + 8} ${bottom} ${p.x0} ${bottom - 30} ${p.x0} ${bottom - 70} C ${p.x0} ${p.nose + 10} ${p.x0 + 10} ${p.nose - 12} ${p.x0 + 50} ${p.nose - 18} L ${p.aBase - 10} ${p.belt - 8} L ${p.aTop} ${p.roof} C ${p.aTop + 30} ${p.roof - 8} ${p.cTop - 30} ${p.roof - 8} ${p.cTop} ${p.roof} C ${p.cTop + 12} ${p.roof + 8} ${p.cBase} ${p.roof + 40} ${p.cBase} ${p.roof + 70} L ${p.cBase} ${bedTop} L ${p.x1 - 10} ${bedTop} C ${p.x1} ${bedTop + 4} ${p.x1} ${bedTop + 14} ${p.x1} ${bedTop + 24} L ${p.x1} ${bottom - 30} C ${p.x1} ${bottom - 10} ${p.x1 - 12} ${bottom} ${p.x1 - 30} ${bottom} ${arches} Z`;
  }
  // cars
  return `M ${p.x0 + 30} ${bottom} C ${p.x0 + 8} ${bottom} ${p.x0} ${bottom - 30} ${p.x0} ${bottom - 60} C ${p.x0} ${p.nose + 20} ${p.x0 + 10} ${p.nose} ${p.x0 + 60} ${p.nose - 10} L ${p.aBase} ${p.belt} C ${p.aBase + 70} ${p.belt - 60} ${p.aTop - 50} ${p.roof + 10} ${p.aTop} ${p.roof} C ${p.aTop + 60} ${p.roof - 8} ${p.cTop - 60} ${p.roof - 8} ${p.cTop} ${p.roof} C ${p.cTop + 80} ${p.roof + 20} ${p.cBase - 40} ${p.belt - 40} ${p.cBase} ${p.belt} L ${p.x1 - 40} ${p.tail} C ${p.x1 - 10} ${p.tail + 5} ${p.x1} ${p.tail + 25} ${p.x1} ${p.tail + 50} L ${p.x1} ${bottom - 30} C ${p.x1} ${bottom - 10} ${p.x1 - 12} ${bottom} ${p.x1 - 30} ${bottom} ${arches} Z`;
}

function glassPath(p: Profile) {
  if (p.kind === "bus") {
    const w = (p.x1 - p.x0 - 140) / 8;
    let d = "";
    for (let i = 0; i < 8; i++) {
      const x = p.x0 + 90 + i * w;
      d += `M ${x} ${p.roof + 40} h ${w - 18} v ${p.belt - p.roof - 70} h ${-(w - 18)} Z `;
    }
    d += `M ${p.x0 + 14} ${p.roof + 36} h 60 v ${p.belt - p.roof - 20} h -60 Z`;
    return d;
  }
  if (p.kind === "truck") {
    return `M ${p.x0 + 16} ${p.roof + 40} L ${p.cBase - 10} ${p.roof + 40} L ${p.cBase - 10} ${p.roof + 150} L ${p.x0 + 26} ${p.roof + 150} Z`;
  }
  if (p.kind === "van") {
    const y0 = p.roof + 28, y1 = p.belt - 30;
    return `M ${p.aBase + 30} ${y1} C ${p.aBase + 70} ${y0 + 60} ${p.aTop - 20} ${y0 + 6} ${p.aTop + 40} ${y0} L ${p.aTop + 230} ${y0} L ${p.aTop + 230} ${y1} Z M ${p.aTop + 260} ${y0} L ${p.x1 - 60} ${y0} L ${p.x1 - 60} ${y1} L ${p.aTop + 260} ${y1} Z`;
  }
  const inset = 18;
  const bt = p.belt - 6;
  if (p.kind === "pickup") {
    return `M ${p.aBase + 10} ${bt - 6} L ${p.aTop + 14} ${p.roof + inset} L ${p.cTop - 10} ${p.roof + inset} C ${p.cTop + 2} ${p.roof + 26} ${p.cBase - inset} ${p.roof + 50} ${p.cBase - inset} ${p.roof + 76} L ${p.cBase - inset} ${bt} Z`;
  }
  return `M ${p.aBase + 34} ${bt} C ${p.aBase + 90} ${bt - 50} ${p.aTop - 30} ${p.roof + inset + 8} ${p.aTop + 12} ${p.roof + inset} C ${p.aTop + 60} ${p.roof + inset - 6} ${p.cTop - 50} ${p.roof + inset - 6} ${p.cTop - 6} ${p.roof + inset} C ${p.cTop + 60} ${p.roof + inset + 20} ${p.cBase - 70} ${bt - 34} ${p.cBase - 40} ${bt} Z`;
}

function wheel(x: number, r: number, rim: string, id: string) {
  const cy = G - r;
  const spokes = Array.from({ length: 5 }, (_, i) => {
    const a = (i * 72 * Math.PI) / 180;
    return `<path d="M ${x} ${cy} L ${(x + Math.cos(a) * r * 0.55).toFixed(1)} ${(cy + Math.sin(a) * r * 0.55).toFixed(1)}" stroke="${rim}" stroke-width="${(r * 0.13).toFixed(1)}" stroke-linecap="round"/>`;
  }).join("");
  return `<g><circle cx="${x}" cy="${cy}" r="${r}" fill="#0b0c0e"/><circle cx="${x}" cy="${cy}" r="${r * 0.66}" fill="url(#${id}-rim)"/>${spokes}<circle cx="${x}" cy="${cy}" r="${r * 0.12}" fill="#1a1c20" stroke="${rim}" stroke-width="2"/></g>`;
}

function motorcycle(paint: string, id: string) {
  const r = 120, y = G - r, xf = 1130, xr = 470;
  const dark = shade(paint, -0.45);
  return `
  <g>
    <circle cx="${xr}" cy="${y}" r="${r}" fill="#0b0c0e"/><circle cx="${xr}" cy="${y}" r="${r * 0.78}" fill="url(#${id}-rim)"/><circle cx="${xr}" cy="${y}" r="${r * 0.68}" fill="#0b0c0e"/>
    <circle cx="${xf}" cy="${y}" r="${r}" fill="#0b0c0e"/><circle cx="${xf}" cy="${y}" r="${r * 0.78}" fill="url(#${id}-rim)"/><circle cx="${xf}" cy="${y}" r="${r * 0.68}" fill="#0b0c0e"/>
    <path d="M ${xr} ${y} L 700 520 L 900 520 L ${xf} ${y}" stroke="#2a2d33" stroke-width="22" fill="none" stroke-linejoin="round"/>
    <path d="M ${xf} ${y} L 1010 400" stroke="#9aa1ab" stroke-width="18" stroke-linecap="round"/>
    <rect x="690" y="520" width="200" height="120" rx="20" fill="#1d2026"/>
    <path d="M 640 470 C 680 400 880 380 960 430 C 990 450 980 500 930 510 L 690 520 C 650 520 630 500 640 470 Z" fill="url(#${id}-paint)"/>
    <path d="M 430 455 L 650 470 L 640 500 L 450 490 Z" fill="${dark}"/>
    <path d="M 980 395 L 1060 360" stroke="#c9ced6" stroke-width="10" stroke-linecap="round"/>
    <circle cx="1065" cy="430" r="26" fill="#e9f2ff" opacity="0.9"/>
    <path d="M 760 600 C 640 610 560 620 420 640" stroke="#7d848f" stroke-width="16" fill="none" stroke-linecap="round"/>
  </g>`;
}

export interface ArtOptions {
  bodyStyle: string;
  paint: string;
  /** Variation seed: changes light angle subtly. */
  variant?: number;
  label?: string;
  background?: "studio" | "transparent";
  idPrefix?: string;
}

export function vehicleSvg({ bodyStyle, paint, variant = 0, label, background = "studio", idPrefix }: ArtOptions): string {
  const id = idPrefix ?? `v${hash(bodyStyle + paint + variant).toString(36)}`;
  const p = P[bodyStyle] ?? P.sedan;
  const light = shade(paint, 0.35);
  const mid = paint;
  const darkC = shade(paint, -0.55);
  const isDarkPaint = luminance(paint) < 0.2;
  const rim = isDarkPaint ? "#9aa1ab" : "#c9ced6";
  const glow = 0.5 + ((hash(String(variant)) % 30) - 15) / 100;

  const defs = `
  <defs>
    <radialGradient id="${id}-bg" cx="50%" cy="38%" r="75%"><stop offset="0" stop-color="#2a313c"/><stop offset="0.55" stop-color="#161a21"/><stop offset="1" stop-color="#0d1015"/></radialGradient>
    <linearGradient id="${id}-paint" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${light}"/><stop offset="${glow.toFixed(2)}" stop-color="${mid}"/><stop offset="1" stop-color="${darkC}"/></linearGradient>
    <linearGradient id="${id}-glass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3d4a5c"/><stop offset="0.5" stop-color="#151a22"/><stop offset="1" stop-color="#0a0d12"/></linearGradient>
    <radialGradient id="${id}-rim" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#e5e8ec"/><stop offset="0.6" stop-color="#7c838d"/><stop offset="1" stop-color="#2b2f36"/></radialGradient>
    <radialGradient id="${id}-shadow" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#000" stop-opacity="0.75"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
    <linearGradient id="${id}-fade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0.22"/><stop offset="0.6" stop-color="#fff" stop-opacity="0"/></linearGradient>
    <mask id="${id}-refl"><rect x="0" y="${G}" width="1600" height="200" fill="url(#${id}-fade)"/></mask>
  </defs>`;

  let vehicle: string;
  if (bodyStyle === "motorcycle") {
    vehicle = motorcycle(paint, id);
  } else {
    const body = bodyPath(p);
    const glass = glassPath(p);
    const wheels = [p.wf, p.wr, p.extraWheel].filter(Boolean).map((x) => wheel(x!, p.r, rim, id)).join("");
    const headY = p.kind === "bus" || p.kind === "truck" ? G - 150 : p.nose + 8;
    const tailY = p.kind === "bus" || p.kind === "truck" ? G - 150 : p.tail + 22;
    const shoulder = p.kind === "bus" ? "" : `<path d="M ${p.x0 + 70} ${p.belt + 22} L ${p.x1 - 60} ${p.belt + 18}" stroke="${light}" stroke-opacity="0.55" stroke-width="3" fill="none"/>`;
    const sideSill = `<path d="M ${p.wf + p.r + 22} ${p.sill + 4} L ${p.wr - p.r - 22} ${p.sill + 4}" stroke="#000" stroke-opacity="0.35" stroke-width="6"/>`;
    vehicle = `
    <g>
      <path d="${body}" fill="url(#${id}-paint)"/>
      <path d="${glass}" fill="url(#${id}-glass)"/>
      ${shoulder}${sideSill}
      <rect x="${p.x0 + 4}" y="${headY}" width="46" height="12" rx="6" fill="#eaf3ff" opacity="0.95"/>
      <rect x="${p.x1 - 34}" y="${tailY}" width="30" height="12" rx="6" fill="#ff3b3b" opacity="0.9"/>
      ${wheels}
    </g>`;
  }

  const bg =
    background === "studio"
      ? `<rect width="1600" height="900" fill="url(#${id}-bg)"/><rect y="${G}" width="1600" height="${900 - G}" fill="#0b0d11"/><path d="M 0 ${G} H 1600" stroke="#ffffff" stroke-opacity="0.06"/>`
      : "";
  const shadow = `<ellipse cx="800" cy="${G + 4}" rx="640" ry="26" fill="url(#${id}-shadow)"/>`;
  const reflection = background === "studio" ? `<g transform="translate(0 ${2 * G}) scale(1 -1)" mask="url(#${id}-refl)" opacity="0.6">${vehicle}</g>` : "";
  const tag = label
    ? `<g><rect x="40" y="40" rx="14" width="${label.length * 11 + 40}" height="40" fill="#000" fill-opacity="0.55" stroke="#ffffff" stroke-opacity="0.18"/><text x="60" y="66" font-family="Inter, Arial, sans-serif" font-size="18" font-weight="600" fill="#e8e8e6">${escapeXml(label)}</text></g>`
    : "";

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900" role="img" aria-label="Illustration of a ${escapeXml(bodyStyle)} in ${escapeXml(paint)}">${defs}${bg}${reflection}${shadow}${vehicle}${tag}</svg>`;
}

function escapeXml(s: string) {
  return s.replace(/[<>&"']/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;", "'": "&apos;" })[c]!);
}

export const svgDataUri = (svg: string) => `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
