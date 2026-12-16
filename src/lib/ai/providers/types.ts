/**
 * Provider contract. Every image provider (fal, a direct OpenAI/BFL/Google adapter, or the demo
 * provider) implements this, so the Studio never depends on one vendor.
 */
export interface GenerateRequest {
  prompt: string;
  /** Images to edit from / be guided by. Empty = text-to-image. Must be URLs the provider can fetch. */
  imageUrls: string[];
  count: number;
  aspectRatio: "16:9" | "4:3" | "1:1" | "3:2";
  seed?: number;
  /** Used by the demo provider to draw a labelled preview. */
  demo?: { bodyStyle: string; paintHex: string; title: string; versionId: string };
}

export interface ProviderImage {
  url: string;
  width?: number;
  height?: number;
}

export type ProviderStatus =
  | { state: "queued" | "running"; position?: number }
  | { state: "completed"; images: ProviderImage[]; costUsd?: number }
  | { state: "failed"; error: string };

export interface ImageProvider {
  id: string;
  /** Human-readable model name stored with each version. */
  modelFor(req: Pick<GenerateRequest, "imageUrls">): string;
  capabilities(): { maxReferences: number; maxVariations: number; supportsEdit: boolean; live: boolean };
  /** Starts a job and returns the provider's request id. Must not block until completion. */
  submit(req: GenerateRequest): Promise<{ requestId: string; model: string }>;
  status(requestId: string, model: string): Promise<ProviderStatus>;
  estimateCostUsd(req: Pick<GenerateRequest, "count" | "imageUrls">): number;
}
