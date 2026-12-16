/**
 * First-line prompt screening before anything is sent to a provider (providers also run their own
 * safety filters). Deliberately narrow: VIRTURO is a vehicle design tool.
 */
const BLOCKED: [RegExp, string][] = [
  [/\b(nude|naked|nsfw|porn|sexual|erotic|explicit)\b/i, "Sexual content isn't allowed."],
  [/\b(child|kid|minor|teen)\w*\b.*\b(sexy|sexual|nude)\b/i, "This request isn't allowed."],
  [/\b(gore|decapitat|dismember|corpse|blood\s*splatter)\w*/i, "Graphic violence isn't allowed."],
  [/\b(swastika|nazi|isis|kkk)\b/i, "Hate symbols aren't allowed."],
  [/\b(car|vehicle|truck)\s+bomb\b|\bvbied\b|\bmounted (machine ?gun|weapon)|\bweaponi[sz]ed\b/i, "Weaponised vehicle designs aren't allowed."],
];

export function screenPrompt(prompt: string): { ok: true } | { ok: false; reason: string } {
  for (const [re, reason] of BLOCKED) if (re.test(prompt)) return { ok: false, reason };
  return { ok: true };
}
