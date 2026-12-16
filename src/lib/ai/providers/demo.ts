import "server-only";
import { vehicleSvg } from "@/lib/art/vehicle-svg";
import type { GenerateRequest, ImageProvider } from "./types";

/**
 * Offline provider for local development and tests (AI_PROVIDER=demo). Returns a labelled
 * VIRTURO illustration — never presented as AI output.
 */
export function createDemoProvider(body = "sedan", paint = "#8a94a3"): ImageProvider {
  return {
    id: "demo",
    model: "virturo-illustration (demo)",
    label: "Demo illustration (not AI)",
    supportsEdit: false,
    maxVariations: 4,
    async generate(req: GenerateRequest) {
      const svg = vehicleSvg({ bodyStyle: body, paint, variant: req.seed % 7, label: "DEMO OUTPUT — NOT AI-GENERATED" });
      return { data: Buffer.from(svg), mime: "image/svg+xml" };
    },
  };
}
