/**
 * Provider contract. Every image provider (Cloudflare Workers AI, Pollinations, a future
 * self-hosted ComfyUI/diffusers server, or any paid API if ever wanted) implements this one
 * interface, so the Studio never depends on a specific vendor.
 */
export interface InputImage {
  data: Buffer;
  mime: string;
}

export interface GenerateRequest {
  prompt: string;
  /** Reference / base images. Empty = text-to-image. */
  images: InputImage[];
  width: number;
  height: number;
  seed: number;
}

export interface GeneratedImage {
  data: Buffer;
  mime: string;
}

export class ProviderError extends Error {
  constructor(message: string, readonly code: "quota" | "unavailable" | "blocked" | "invalid" | "config", readonly detail?: string) {
    super(message);
  }
}

export interface ImageProvider {
  id: string;
  model: string;
  /** Human-facing name shown next to results. */
  label: string;
  supportsEdit: boolean;
  maxVariations: number;
  /** Generates one image. Throws ProviderError. */
  generate(req: GenerateRequest): Promise<GeneratedImage>;
}
