import { describe, expect, it } from "vitest";
import { normalizeLicense, permittedUsesFor } from "@/lib/licenses";
import { screenPrompt } from "@/lib/ai/moderation";

describe("licences", () => {
  it("accepts commercial-friendly licences and rejects NC/ND", () => {
    expect(normalizeLicense("CC BY-SA 4.0")?.code).toBe("CC-BY-SA-4.0");
    expect(normalizeLicense("CC0")?.code).toBe("CC0-1.0");
    expect(normalizeLicense("Public domain")?.code).toBe("PD");
    expect(normalizeLicense("CC BY-NC 2.0")).toBeNull();
    expect(normalizeLicense("CC BY-ND 4.0")).toBeNull();
    expect(normalizeLicense("All rights reserved")).toBeNull();
  });
  it("keeps ShareAlike images out of AI inputs", () => {
    expect(permittedUsesFor(normalizeLicense("CC BY-SA 4.0")!)).not.toContain("ai-reference");
    expect(permittedUsesFor(normalizeLicense("CC BY 4.0")!)).toContain("ai-reference");
    expect(permittedUsesFor(normalizeLicense("CC0")!)).toContain("download");
  });
});

describe("moderation", () => {
  it("blocks weaponised and sexual requests, allows normal design briefs", () => {
    expect(screenPrompt("a car bomb concept").ok).toBe(false);
    expect(screenPrompt("nude model on the hood").ok).toBe(false);
    expect(screenPrompt("aggressive off-road pickup with a winch").ok).toBe(true);
  });
});
