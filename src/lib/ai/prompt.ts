import type { TransformationPlan } from "@/lib/types";

const VIEW_TEXT: Record<TransformationPlan["view"], string> = {
  "front-3q": "front three-quarter view, camera at headlight height",
  side: "clean side profile view",
  "rear-3q": "rear three-quarter view",
  front: "straight-on front view",
  rear: "straight-on rear view",
  interior: "interior view from the rear seats looking forward across the cabin",
  top: "high top-down view",
};

const BODY_MODE_TEXT = {
  original: "",
  integrated:
    "Body: integrate the cabin and the rear section into one continuous exterior surface — no visible gap between cab and bed, a single flowing shoulder line, matching side glass.",
  enclosed:
    "Body: fully enclose the rear section as a passenger/utility compartment with its own side windows, a roof that continues from the cabin, and a redesigned tailgate/hatch.",
};

/**
 * Compiles a provider-neutral prompt. `edit` is true when a base image is supplied (image-to-image).
 * The user's own words always appear verbatim so the model sees everything that was asked.
 */
export function compilePrompt(plan: TransformationPlan, opts: { edit: boolean; refinement: boolean }): string {
  const lines: string[] = [];
  if (opts.refinement) {
    lines.push("Refine the vehicle in the provided image. Keep everything that is not mentioned exactly as it is — same vehicle, camera angle, lighting and background.");
    lines.push(`Requested change: ${plan.originalPrompt}`);
  } else if (opts.edit) {
    lines.push(
      `Using the provided image of the ${plan.baseVehicle?.name ?? "vehicle"} as the design base, produce a professional automotive design concept render of the transformed vehicle.`,
    );
    lines.push(`Design brief from the user: ${plan.originalPrompt}`);
  } else if (plan.mode === "transform" && plan.baseVehicle) {
    lines.push(
      `Professional automotive design concept render of a customised ${plan.baseVehicle.name}. Start from the real production vehicle's recognisable design and apply the brief.`,
    );
    lines.push(`Design brief from the user: ${plan.originalPrompt}`);
  } else {
    lines.push(
      `Professional automotive design concept render of an entirely original ${plan.targetCategory?.toLowerCase() ?? "vehicle"} that does not resemble any existing production model or brand.`,
    );
    lines.push(`Design brief from the user: ${plan.originalPrompt}`);
  }

  if (!opts.refinement) {
    if (BODY_MODE_TEXT[plan.body.mode]) lines.push(BODY_MODE_TEXT[plan.body.mode]);
    if (plan.body.changes.length) lines.push(`Structural changes: ${plan.body.changes.join("; ")}. Keep panels, glass and wheel arches consistent with these changes.`);
    if (plan.proportions.length) lines.push(`Proportions: ${plan.proportions.join("; ")}.`);
    if (plan.paint) {
      const p = plan.paint;
      const colour = p.colorName ? `${p.colorName}${p.hex ? ` (${p.hex})` : ""}` : p.hex;
      lines.push(
        `Paint: ${[p.finish, colour].filter(Boolean).join(" ")}${p.twoTone ? `, ${p.twoTone}` : ""}${p.accents ? `, ${p.accents} accents` : ""}.`,
      );
    }
    if (plan.interior.length) lines.push(`Interior: ${plan.interior.join("; ")}.`);
    if (plan.accessories.length) lines.push(`Details: ${plan.accessories.join("; ")}.`);
    if (plan.style.length) lines.push(`Design language: ${plan.style.join(", ")}.`);
    if (plan.preserve.length) lines.push(`Preserve: ${plan.preserve.join("; ")}.`);
    lines.push(`Camera: ${VIEW_TEXT[plan.view]}. Setting: ${plan.environment}.`);
  }
  lines.push(
    "Photorealistic, high detail, physically plausible proportions, correct wheel count and perspective. No text, no watermarks, no manufacturer logos, emblems or badges, no licence plates, no people.",
  );
  return lines.join("\n");
}
