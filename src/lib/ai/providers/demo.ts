import "server-only";
import { env } from "@/lib/env";
import type { GenerateRequest, ImageProvider } from "./types";

/**
 * Demo provider, used only when no AI key is configured. It does NOT generate AI images:
 * it returns VIRTURO illustrations recoloured from the interpreted plan, and every result is
 * stored with outputType "demo" and shown with a "Demo output — not AI-generated" badge.
 */
export function createDemoProvider(): ImageProvider {
  return {
    id: "demo",
    modelFor: () => "virturo-illustration (demo)",
    capabilities: () => ({ maxReferences: 4, maxVariations: 4, supportsEdit: false, live: false }),
    estimateCostUsd: () => 0,
    async submit(req: GenerateRequest) {
      const d = req.demo!;
      const payload = Buffer.from(JSON.stringify({ ...d, count: req.count, t: Date.now() })).toString("base64url");
      return { requestId: `demo_${payload}`, model: "virturo-illustration (demo)" };
    },
    async status(requestId: string) {
      const raw = JSON.parse(Buffer.from(requestId.slice(5), "base64url").toString()) as {
        bodyStyle: string; paintHex: string; title: string; versionId: string; count: number; t: number;
      };
      // Simulate a short queue so the progress UI can be exercised honestly.
      if (Date.now() - raw.t < 2500) return { state: "running" as const };
      const images = Array.from({ length: raw.count }, (_, i) => ({
        url: `${env.siteUrl.replace(/\/$/, "")}/api/v1/demo-render?body=${encodeURIComponent(raw.bodyStyle)}&paint=${encodeURIComponent(raw.paintHex)}&v=${i}&id=${raw.versionId}`,
        width: 1600,
        height: 900,
      }));
      return { state: "completed" as const, images, costUsd: 0 };
    },
  };
}
