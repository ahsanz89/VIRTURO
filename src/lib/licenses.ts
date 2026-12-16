import type { License, PermittedUse } from "./types";

export const LICENSES = {
  CC0: {
    code: "CC0-1.0",
    label: "CC0 1.0 (public domain dedication)",
    url: "https://creativecommons.org/publicdomain/zero/1.0/",
    requiresAttribution: false,
    commercialUse: true,
    derivatives: true,
  },
  PD: {
    code: "PD",
    label: "Public domain",
    requiresAttribution: false,
    commercialUse: true,
    derivatives: true,
  },
  CC_BY_4: {
    code: "CC-BY-4.0",
    label: "CC BY 4.0",
    url: "https://creativecommons.org/licenses/by/4.0/",
    requiresAttribution: true,
    commercialUse: true,
    derivatives: true,
  },
  CC_BY_SA_4: {
    code: "CC-BY-SA-4.0",
    label: "CC BY-SA 4.0",
    url: "https://creativecommons.org/licenses/by-sa/4.0/",
    requiresAttribution: true,
    commercialUse: true,
    derivatives: true,
  },
  ORIGINAL: {
    code: "original",
    label: "VIRTURO original illustration",
    requiresAttribution: false,
    commercialUse: true,
    derivatives: true,
  },
  AI_GENERATED: {
    code: "ai-generated",
    label: "AI-generated concept (VIRTURO)",
    requiresAttribution: false,
    commercialUse: true,
    derivatives: true,
  },
} satisfies Record<string, License>;

/**
 * Map a free-text licence name (e.g. Wikimedia's LicenseShortName) to a known licence.
 * Returns null for anything that is not clearly commercial-use friendly, so it is never imported.
 */
export function normalizeLicense(shortName: string, url?: string): License | null {
  const s = shortName.trim().toLowerCase();
  if (s.includes("nc") || s.includes("noncommercial") || s.includes("nd") || s.includes("noderiv")) return null;
  if (s === "cc0" || s.startsWith("cc0") || s.includes("cc-zero")) return LICENSES.CC0;
  if (s.includes("public domain") || s === "pd" || s.startsWith("pd-")) return LICENSES.PD;
  const by = s.match(/cc[ -]by(-sa)?[ -]?(\d(\.\d)?)?/);
  if (by) {
    const sa = Boolean(by[1]);
    const ver = by[2] ?? "4.0";
    return {
      code: `CC-BY${sa ? "-SA" : ""}-${ver}`,
      label: `CC BY${sa ? "-SA" : ""} ${ver}`,
      url: url ?? `https://creativecommons.org/licenses/by${sa ? "-sa" : ""}/${ver}/`,
      requiresAttribution: true,
      commercialUse: true,
      derivatives: true,
    };
  }
  return null;
}

/** What VIRTURO may do with an asset under its licence. Enforced before AI use and downloads. */
export function permittedUsesFor(license: License): PermittedUse[] {
  const uses: PermittedUse[] = ["display"];
  // ShareAlike images are not general AI references. The Studio may still edit one, but then the
  // result carries the photo's credit and the same licence (see the generations route).
  if (license.commercialUse && license.derivatives && !license.code.includes("-SA")) uses.push("ai-reference");
  if (license.commercialUse && !license.requiresAttribution) uses.push("download");
  return uses;
}
