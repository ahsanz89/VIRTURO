import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { matchScore } from "@/lib/assets/sketchfab";

describe("Sketchfab title matching", () => {
  it("accepts real models of the vehicle", () => {
    expect(matchScore("2022 Toyota Hilux", "Toyota", "Hilux Revo Rocco", 2024)).not.toBeNull();
    expect(matchScore("Toyota Hilux Revo Prerunner 2021", "Toyota", "Hilux Revo Rocco", 2024)).not.toBeNull();
    expect(matchScore("Porsche 911 Carrera S (992)", "Porsche", "911", 2024)).not.toBeNull();
    expect(matchScore("BMW R1300GS", "BMW", "R 1300 GS", 2024)).not.toBeNull();
  });
  it("rejects unrelated, toy and generic matches", () => {
    expect(matchScore("ZOMBIE PICKUP TRUCK", "Toyota", "Hilux Revo Rocco", 2024)).toBeNull();
    expect(matchScore("Toy Hilux keychain", "Toyota", "Hilux", 2024)).toBeNull();
    expect(matchScore("Model 3D car", "Tesla", "Model Y", 2024)).toBeNull();
    expect(matchScore("Ford Mustang", "Toyota", "Hilux", 2024)).toBeNull();
  });
  it("prefers the right generation", () => {
    const now = matchScore("2023 Ford Mustang GT", "Ford", "Mustang", 2024)!;
    const old = matchScore("1967 Ford Mustang", "Ford", "Mustang", 2024)!;
    expect(now).toBeGreaterThan(old);
  });
});
