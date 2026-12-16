import "server-only";
import { createFalClient } from "@fal-ai/client";
import { serverEnv } from "@/lib/env";
import type { GenerateRequest, ImageProvider, ProviderStatus } from "./types";

/**
 * fal.ai adapter. Uses fal's queue (submit → status → result) so a Vercel function never waits
 * for a generation to finish. Default models: Google Nano Banana 2 (text-to-image and edit);
 * override with FAL_MODEL_GENERATE / FAL_MODEL_EDIT to switch to FLUX.2, GPT Image or others.
 */
export function createFalProvider(): ImageProvider {
  const cfg = serverEnv();
  const client = createFalClient({ credentials: cfg.falKey });
  const PER_IMAGE_USD = 0.08; // Nano Banana 2 list price on fal at 1K (checked Dec 2026); recorded per job.

  return {
    id: "fal",
    modelFor: (req) => (req.imageUrls.length ? cfg.falModelEdit : cfg.falModelGenerate),
    capabilities: () => ({ maxReferences: 4, maxVariations: 4, supportsEdit: true, live: true }),
    estimateCostUsd: (req) => +(PER_IMAGE_USD * req.count).toFixed(4),

    async submit(req: GenerateRequest) {
      const model = req.imageUrls.length ? cfg.falModelEdit : cfg.falModelGenerate;
      const input: Record<string, unknown> = {
        prompt: req.prompt,
        num_images: req.count,
        aspect_ratio: req.aspectRatio,
        output_format: "png",
        resolution: "1K",
        safety_tolerance: "2",
        ...(req.seed != null ? { seed: req.seed } : {}),
        ...(req.imageUrls.length ? { image_urls: req.imageUrls } : {}),
      };
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const res = await client.queue.submit(model as any, { input } as any);
      return { requestId: res.request_id, model };
    },

    async status(requestId: string, model: string): Promise<ProviderStatus> {
      try {
        const s = await client.queue.status(model, { requestId, logs: false });
        if (s.status === "IN_QUEUE") return { state: "queued", position: (s as { queue_position?: number }).queue_position };
        if (s.status === "IN_PROGRESS") return { state: "running" };
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const result = await client.queue.result(model as any, { requestId });
        const data = result.data as { images?: { url: string; width?: number; height?: number }[] };
        const images = (data.images ?? []).map((i) => ({ url: i.url, width: i.width ?? undefined, height: i.height ?? undefined }));
        if (!images.length) return { state: "failed", error: "The model returned no image. This can happen when a request is blocked by safety filters." };
        return { state: "completed", images, costUsd: +(PER_IMAGE_USD * images.length).toFixed(4) };
      } catch (e) {
        const msg = e instanceof Error ? e.message : String(e);
        return { state: "failed", error: humanizeFalError(msg) };
      }
    },
  };
}

function humanizeFalError(msg: string) {
  if (/401|unauthor/i.test(msg)) return "The AI provider rejected the API key. An admin needs to check FAL_KEY.";
  if (/402|balance|credit|payment/i.test(msg)) return "The AI provider account is out of credit. An admin needs to top it up.";
  if (/422|validation/i.test(msg)) return "The AI provider could not use this request (an image may be unreachable or unsupported).";
  if (/content|safety|nsfw|moderat/i.test(msg)) return "This request was blocked by the AI provider's content safety filter.";
  return "The AI provider returned an error. Please try again.";
}
