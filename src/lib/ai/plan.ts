/**
 * Turns a natural-language request plus structured Studio panel options into a TransformationPlan.
 *
 * This is a deterministic interpreter: it extracts colours, finishes, body changes, style words and
 * what to preserve, so every version stores a structured record (for history, comparison and the
 * future 3D path). The full original prompt is always passed to the image model as well, so
 * nothing the parser misses is lost. An LLM interpreter can replace it behind the same function.
 */
import type { BodyMode, BodyStyle, CategorySlug, PaintFinish, StudioMode, TransformationPlan, ViewAngle } from "@/lib/types";
import { isHex, normHex } from "@/lib/utils";

export const COLOR_NAMES: Record<string, string> = {
  "midnight blue": "#191970", "navy": "#1b2a4a", "royal blue": "#2850ad", "sky blue": "#7fb6e6", "teal": "#1f7a7a",
  "racing green": "#004225", "british racing green": "#004225", "forest green": "#2e4d2e", "olive": "#5f6b3a", "sage": "#9aa38f", "dark green": "#1f3d2b", "emerald": "#0f7b52", "lime": "#9bc23b", "green": "#2f7a3e",
  "black": "#0e0f11", "jet black": "#0a0a0b", "satin black": "#1a1b1d", "graphite": "#3a3d42", "gunmetal": "#4a4f57", "charcoal": "#36393e", "grey": "#7a7f87", "gray": "#7a7f87", "silver": "#b8bcc0", "titanium": "#b9c1cb",
  "white": "#f2f2f0", "pearl white": "#efeee8", "ivory": "#ece6d6", "cream": "#efe4c8", "sand": "#c9b78f", "desert tan": "#bfa37a", "beige": "#d6c7a6", "tan": "#b8936a",
  "champagne": "#c5a46d", "gold": "#c9a227", "bronze": "#8c6a3f", "copper": "#b06a3b", "brown": "#5b3a29",
  "red": "#b5221f", "crimson": "#9e1b32", "burgundy": "#5b1a24", "maroon": "#5b1a24", "candy red": "#c4161c", "orange": "#e0701f", "yellow": "#e9b23a",
  "purple": "#5b2a86", "violet": "#6b3fa0", "pink": "#d86a9b", "magenta": "#b3247a",
};

const FINISHES: [RegExp, PaintFinish][] = [
  [/colou?r[- ]?shift(ing)?|chameleon|iridescent/i, "color shifting"],
  [/carbon[- ]?fib(er|re)/i, "carbon fiber"],
  [/brushed (metal|aluminium|aluminum|steel)/i, "brushed metal"],
  [/chrome/i, "chrome"],
  [/pearl/i, "pearl"],
  [/metallic/i, "metallic"],
  [/satin/i, "satin"],
  [/matte?\b|flat finish/i, "matte"],
  [/gloss(y)?/i, "gloss"],
];

const BODY_RULES: [RegExp, string][] = [
  [/(extend|enlarg|lengthen|stretch|expand)\w*[^.]*?(rear )?(passenger )?cab(in)?/i, "Extend the rear passenger cabin"],
  [/(more|increase|larger|bigger)[^.]*?(rear )?cabin space/i, "Increase rear cabin space visually"],
  [/(shorten|reduc|smaller|shrink)\w*[^.]*?(cargo )?bed/i, "Shorten the cargo bed"],
  [/(extend|lengthen)\w*[^.]*?(cargo )?bed/i, "Extend the cargo bed"],
  [/(merge|integrat|unify|blend|join)\w*[^.]*?(cabin|bed|cargo|body)/i, "Merge the cabin and cargo section into one continuous body"],
  [/continuous (exterior )?body|one[- ]piece body/i, "Create a continuous exterior body"],
  [/(fully )?enclos\w*[^.]*?(rear|bed|cargo)/i, "Enclose the rear section as a passenger or utility compartment"],
  [/panoramic (glass )?roof|glass roof/i, "Add a panoramic glass roof"],
  [/(extend|lengthen)\w*[^.]*?roof|roof extension/i, "Extend the roof"],
  [/roof ?line|fastback|sloping roof|chop(ped)? (the )?roof/i, "Redesign the roofline"],
  [/rear windows?/i, "Change the rear windows"],
  [/(wider|widen|wide[- ]?body|flared? (arches|fenders))/i, "Widen the body with flared arches"],
  [/(lower(ed)?|slammed|stance)/i, "Lower the ride height"],
  [/(lift(ed)?|raise(d)?|taller ride|more ground clearance)/i, "Raise the ride height"],
  [/(longer|lengthen|stretch)\w*[^.]*?(body|wheelbase)/i, "Lengthen the body"],
  [/(door|doors)[^.]*?(gullwing|scissor|butterfly|suicide|coach|sliding)|(gullwing|scissor|butterfly|suicide|coach) doors?/i, "Change the door configuration"],
  [/tailgate/i, "Redesign the tailgate"],
  [/side panels?|side skirts?/i, "Redesign the side panels"],
  [/body ?kit/i, "Add a custom body kit"],
];

const ACCESSORY_RULES: [RegExp, string][] = [
  [/(oversized|bigger|larger|\d{2}[- ]?inch) wheels|wheels? \d{2}/i, "Oversized wheels"],
  [/(forged|alloy|turbine|mesh|multi[- ]spoke|aero) wheels?/i, "New wheel design"],
  [/(off[- ]road|all[- ]terrain|mud) tyres|tires/i, "All-terrain tyres"],
  [/spoiler|wing/i, "Rear spoiler"],
  [/roof ?rack|roof basket/i, "Roof rack"],
  [/light ?bar|led bar/i, "LED light bar"],
  [/bull ?bar|winch|skid plate|snorkel/i, "Off-road armour"],
  [/(new|redesign\w*|sharper|slim) (head ?lights|headlamps)/i, "Redesigned headlights"],
  [/(tail ?lights|rear lights|light band)/i, "Redesigned taillights"],
  [/grille/i, "Redesigned grille"],
  [/mirrors?/i, "New mirrors"],
  [/exhaust/i, "Exhaust styling"],
  [/bumpers?/i, "New bumpers"],
  [/(racing )?stripes?/i, "Racing stripes"],
  [/decals?|livery|graphics/i, "Custom livery"],
];

const INTERIOR_RULES: [RegExp, string][] = [
  [/lounge/i, "Lounge-style seating"],
  [/(minimal|clean) dash(board)?/i, "Minimal dashboard"],
  [/dash(board)?/i, "Redesigned dashboard"],
  [/ambient light/i, "Ambient lighting"],
  [/steering (wheel|yoke)|yoke/i, "New steering wheel"],
  [/seats?/i, "New seat design"],
  [/leather/i, "Leather upholstery"],
  [/alcantara|suede/i, "Alcantara/suede trim"],
  [/wood/i, "Open-pore wood trim"],
  [/(screen|display|infotainment)/i, "Large display concept"],
  [/(console|centre console|center console)/i, "Redesigned centre console"],
  [/headliner|roof lining|starlight/i, "Custom headliner"],
];

const STYLE_WORDS = [
  "futuristic", "luxury", "premium", "aggressive", "off-road", "rugged", "minimalist", "minimal", "retro", "vintage", "classic",
  "sporty", "elegant", "brutalist", "cyberpunk", "military", "expedition", "racing", "track", "electric", "sleek", "muscular", "art deco",
];

const TARGET_RULES: [RegExp, string][] = [
  [/suv[- ]inspired pickup|luxury pickup/i, "SUV-inspired luxury pickup"],
  [/(luxury|executive|vip) (passenger )?van|shuttle/i, "Luxury passenger van"],
  [/off[- ]road(er)? concept|overland/i, "Off-road concept"],
  [/supercar|hypercar/i, "Supercar"],
  [/\bsuv\b/i, "SUV"],
  [/pickup|\bute\b/i, "Pickup"],
  [/motorcycle|motorbike|bike\b/i, "Motorcycle"],
  [/sedan|saloon/i, "Sedan"],
  [/coupe|coupé/i, "Coupé"],
  [/van\b/i, "Van"],
  [/restomod|retro[- ]inspired/i, "Modern retro-inspired concept"],
];

function findColor(text: string): { hex?: string; colorName?: string } {
  const hex = text.match(/#([0-9a-f]{6})\b/i);
  if (hex) return { hex: normHex(hex[0]) };
  const rgb = text.match(/rgb\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*\)/i);
  if (rgb) {
    const h = "#" + [rgb[1], rgb[2], rgb[3]].map((n) => Math.min(255, +n).toString(16).padStart(2, "0")).join("");
    return { hex: h };
  }
  const lower = text.toLowerCase();
  const names = Object.keys(COLOR_NAMES).sort((a, b) => b.length - a.length);
  for (const n of names) {
    const re = new RegExp(`\\b${n}\\b`);
    if (re.test(lower)) {
      // capture modifiers like "deep metallic midnight blue"
      const m = lower.match(new RegExp(`((?:deep|dark|light|bright|pale|rich|metallic|matte|satin|pearl)\\s+)*${n}`));
      return { hex: COLOR_NAMES[n], colorName: (m?.[0] ?? n).replace(/\b(metallic|matte|satin|pearl)\b\s*/g, "").trim() };
    }
  }
  return {};
}

function findView(text: string): ViewAngle {
  if (/\binterior|cabin|cockpit|dashboard|seats?\b/i.test(text) && /\b(interior|cockpit|dashboard|redesign (the )?cabin)\b/i.test(text)) return "interior";
  if (/rear (view|three[- ]quarter|3\/4)|from (the )?(rear|back)/i.test(text)) return "rear-3q";
  if (/side (view|profile)|profile view/i.test(text)) return "side";
  if (/top[- ]down|from above|overhead/i.test(text)) return "top";
  if (/front view|head[- ]on/i.test(text)) return "front";
  return "front-3q";
}

export interface PanelOptions {
  bodyMode?: BodyMode;
  bodyChanges?: string[];
  paintHex?: string;
  paintFinish?: PaintFinish;
  twoTone?: string;
  accents?: string;
  interior?: string[];
  accessories?: string[];
  style?: string[];
  view?: ViewAngle;
  category?: string;
  preserveIdentity?: boolean;
  environment?: string;
}

export interface BaseVehicleInfo {
  slug: string;
  name: string;
  bodyStyle: BodyStyle;
  category: CategorySlug;
}

export function interpret(prompt: string, mode: StudioMode, base: BaseVehicleInfo | undefined, panel: PanelOptions = {}): TransformationPlan {
  const text = prompt.trim();
  const body = new Set<string>(panel.bodyChanges ?? []);
  for (const [re, label] of BODY_RULES) if (re.test(text)) body.add(label);

  let bodyMode: BodyMode = panel.bodyMode ?? "original";
  if (!panel.bodyMode) {
    if (/fully enclos|enclosed (rear|body|compartment)/i.test(text)) bodyMode = "enclosed";
    else if (/(merge|integrat|continuous|one[- ]piece)/i.test(text)) bodyMode = "integrated";
  }

  const color = findColor(text);
  let finish: PaintFinish | undefined = panel.paintFinish;
  if (!finish) for (const [re, f] of FINISHES) if (re.test(text)) { finish = f; break; }
  const paintHex = panel.paintHex && isHex(panel.paintHex) ? normHex(panel.paintHex) : color.hex;
  const twoTone = panel.twoTone ?? (/two[- ]tone/i.test(text) ? "Two-tone paint split" : undefined);
  const accentsMatch = text.match(/with ([\w -]+?) accents/i);
  const paint =
    paintHex || finish || twoTone || panel.accents || accentsMatch
      ? { hex: paintHex, colorName: color.colorName, finish, twoTone, accents: panel.accents ?? accentsMatch?.[1] }
      : null;

  const accessories = new Set(panel.accessories ?? []);
  for (const [re, label] of ACCESSORY_RULES) if (re.test(text)) accessories.add(label);
  const interior = new Set(panel.interior ?? []);
  const isInterior = /\binterior|cabin\b|cockpit|dashboard/i.test(text);
  if (isInterior) for (const [re, label] of INTERIOR_RULES) if (re.test(text)) interior.add(label);

  const style = new Set((panel.style ?? []).map((s) => s.toLowerCase()));
  for (const w of STYLE_WORDS) if (new RegExp(`\\b${w}\\b`, "i").test(text)) style.add(w);

  const proportions: string[] = [];
  if (/(longer|lengthen)/i.test(text)) proportions.push("Longer overall");
  if (/(wider|widen)/i.test(text)) proportions.push("Wider track and body");
  if (/(lower|slammed)/i.test(text)) proportions.push("Lower stance");
  if (/(taller|lift|raise)/i.test(text)) proportions.push("Taller stance");

  const preserve: string[] = [];
  if (mode === "transform" && base && panel.preserveIdentity !== false) {
    preserve.push(`Recognisable ${base.name} identity (front graphics, proportions where not changed)`);
  }
  const keep = text.match(/keep(?:ing)? (?:the )?([^.,;]+)/gi);
  keep?.forEach((k) => preserve.push(k.replace(/^keep(ing)? (the )?/i, "").trim()));

  let target = panel.category;
  if (!target) for (const [re, label] of TARGET_RULES) if (re.test(text)) { target = label; break; }

  const plan: TransformationPlan = {
    mode,
    baseVehicle: mode === "transform" ? base : undefined,
    targetCategory: target,
    summary: "",
    body: { mode: bodyMode, changes: [...body] },
    paint,
    interior: [...interior],
    accessories: [...accessories],
    proportions,
    style: [...style],
    preserve,
    view: panel.view ?? findView(text),
    environment: panel.environment ?? "minimal dark studio with soft reflections",
    originalPrompt: text,
  };
  plan.summary = summarize(plan);
  return plan;
}

export function summarize(p: TransformationPlan): string {
  const parts: string[] = [];
  if (p.mode === "transform" && p.baseVehicle) parts.push(`Transform the ${p.baseVehicle.name}`);
  else parts.push(`Create an original ${p.targetCategory?.toLowerCase() ?? "vehicle"} concept`);
  if (p.mode === "transform" && p.targetCategory) parts.push(`into a ${p.targetCategory.toLowerCase()}`);
  const bits: string[] = [];
  if (p.body.mode !== "original") bits.push(p.body.mode === "integrated" ? "integrated body" : "fully enclosed rear");
  bits.push(...p.body.changes.slice(0, 3).map((c) => c.toLowerCase()));
  if (p.paint) bits.push([p.paint.finish, p.paint.colorName ?? p.paint.hex, "paint"].filter(Boolean).join(" "));
  if (p.interior.length) bits.push(`interior: ${p.interior.slice(0, 2).join(", ").toLowerCase()}`);
  if (p.accessories.length) bits.push(p.accessories.slice(0, 2).join(", ").toLowerCase());
  if (p.style.length) bits.push(`${p.style.slice(0, 3).join(", ")} style`);
  return parts.join(" ") + (bits.length ? ` — ${bits.join("; ")}.` : ".");
}
