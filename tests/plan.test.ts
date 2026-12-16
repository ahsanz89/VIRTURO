import { describe, expect, it } from "vitest";
import { interpret } from "@/lib/ai/plan";
import { compilePrompt } from "@/lib/ai/prompt";

const hilux = { slug: "toyota-hilux-revo-rocco-2024", name: "Toyota Hilux Revo Rocco", bodyStyle: "pickup" as const, category: "pickups" as const };

describe("interpret", () => {
  it("understands the Hilux structural brief from the spec", () => {
    const p = interpret(
      "Take this Toyota Hilux Revo Rocco and transform it into a luxury SUV-inspired pickup. Extend the rear passenger cabin, shorten the cargo bed, integrate the cabin and cargo section into one continuous body, add a panoramic roof, and give it a premium metallic dark green finish.",
      "transform", hilux,
    );
    expect(p.body.mode).toBe("integrated");
    expect(p.body.changes).toEqual(expect.arrayContaining(["Extend the rear passenger cabin", "Shorten the cargo bed", "Add a panoramic glass roof"]));
    expect(p.paint?.finish).toBe("metallic");
    expect(p.paint?.hex).toBe("#1f3d2b");
    expect(p.targetCategory).toBe("SUV-inspired luxury pickup");
    expect(p.preserve[0]).toContain("Toyota Hilux Revo Rocco");
    expect(p.style).toContain("luxury");
  });

  it("reads HEX and RGB colours and panel overrides", () => {
    expect(interpret("paint it #FF8800", "imagine", undefined).paint?.hex).toBe("#ff8800");
    expect(interpret("paint it rgb(10, 20, 30)", "imagine", undefined).paint?.hex).toBe("#0a141e");
    const p = interpret("make it fast", "imagine", undefined, { paintHex: "#112233", paintFinish: "matte", bodyMode: "enclosed" });
    expect(p.paint).toMatchObject({ hex: "#112233", finish: "matte" });
    expect(p.body.mode).toBe("enclosed");
  });

  it("detects interior views and imagine-mode categories", () => {
    const p = interpret("Create a futuristic cockpit with a minimal dashboard and ambient lighting inside the interior", "imagine", undefined);
    expect(p.view).toBe("interior");
    expect(p.interior).toEqual(expect.arrayContaining(["Minimal dashboard", "Ambient lighting"]));
    expect(interpret("A futuristic electric SUV with oversized wheels", "imagine", undefined).targetCategory).toBe("SUV");
  });
});

describe("compilePrompt", () => {
  it("keeps the user's words and forbids logos", () => {
    const plan = interpret("Turn it into an off-road concept with a roof rack", "transform", hilux);
    const text = compilePrompt(plan, { edit: false, refinement: false });
    expect(text).toContain("Turn it into an off-road concept with a roof rack");
    expect(text).toContain("no manufacturer logos");
    expect(text).toContain("Toyota Hilux Revo Rocco");
  });
  it("asks original concepts not to copy existing brands", () => {
    const text = compilePrompt(interpret("a new supercar", "imagine", undefined), { edit: false, refinement: false });
    expect(text).toContain("does not resemble any existing production model");
  });
});
