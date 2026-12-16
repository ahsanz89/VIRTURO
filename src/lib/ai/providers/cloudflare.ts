import "server-only";
import { ProviderError, type GenerateRequest, type ImageProvider } from "./types";

/**
 * Cloudflare Workers AI — FLUX.2 [klein] 4B (Apache-2.0).
 * Free plan: 10,000 neurons/day per account, no card, no overage billing.
 * Supports text-to-image and editing with up to 4 input images (each must be ≤ 512×512).
 * Docs: https://developers.cloudflare.com/workers-ai/models/flux-2-klein-4b/
 */
export function createCloudflareProvider(accountId: string, token: string, model = "@cf/black-forest-labs/flux-2-klein-4b"): ImageProvider {
  return {
    id: "cloudflare",
    model,
    label: "FLUX.2 [klein] 4B on Cloudflare Workers AI",
    supportsEdit: true,
    maxVariations: 4,
    async generate(req: GenerateRequest) {
      // Workers AI checks every output and refuses ("flagged", code 3030) images that look like
      // branded products. Concepts never carry real logos anyway, so on a flag we retry with a
      // new seed and a firmer de-branding instruction before giving up on this provider.
      let lastErr: ProviderError | null = null;
      for (let attempt = 0; attempt < 3; attempt++) {
        try {
          return await once({ ...req, seed: req.seed + attempt * 104729, prompt: attempt === 0 ? req.prompt : `${req.prompt}\n${DEBRAND[attempt - 1]}` });
        } catch (e) {
          if (!(e instanceof ProviderError) || e.code !== "blocked") throw e;
          lastErr = e;
        }
      }
      throw lastErr!;
    },
  };

  async function once(req: GenerateRequest) {
      const form = new FormData();
      form.append("prompt", req.prompt);
      form.append("width", String(req.width));
      form.append("height", String(req.height));
      form.append("seed", String(req.seed));
      req.images.slice(0, 4).forEach((img, i) => form.append(`input_image_${i}`, new Blob([new Uint8Array(img.data)], { type: img.mime }), `input_${i}.png`));

      let res: Response;
      try {
        res = await fetch(`https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/run/${model}`, {
          method: "POST",
          headers: { authorization: `Bearer ${token}` },
          body: form,
          signal: AbortSignal.timeout(90_000),
        });
      } catch {
        throw new ProviderError("Cloudflare Workers AI did not respond.", "unavailable");
      }
      const text = await res.text();
      if (!res.ok) {
        const detail = `${res.status} ${text.slice(0, 400)}`;
        console.warn("workers-ai error", detail);
        if (res.status === 429 || /neuron|quota|limit|exceeded/i.test(text)) throw new ProviderError("Today's free AI allowance is used up.", "quota", detail);
        if (res.status === 401 || res.status === 403) throw new ProviderError("The Cloudflare API token was rejected.", "config", detail);
        if (/nsfw|safety|flagged|moderat/i.test(text)) throw new ProviderError("The AI service's output filter rejected this image.", "blocked", detail);
        if (res.status === 400) throw new ProviderError("The AI model could not use this request.", "invalid", detail);
        throw new ProviderError("Cloudflare Workers AI returned an error.", "unavailable", detail);
      }
      let b64: string | undefined;
      try {
        b64 = (JSON.parse(text) as { result?: { image?: string } }).result?.image;
      } catch { /* not JSON */ }
      if (!b64) throw new ProviderError("The AI model returned no image.", "unavailable");
      return { data: Buffer.from(b64, "base64"), mime: "image/png" };
  }
}

const DEBRAND = [
  "Important: an original, unbranded design. Remove every manufacturer logo, emblem, badge, model lettering and licence plate; leave those surfaces clean and smooth.",
  "Important: fictional concept vehicle with no brand identity at all: smooth grille with no emblem, no badges, no lettering, no licence plates, no text anywhere.",
];

/**
 * Cloudflare Workers AI — FLUX.1 [schnell] (Apache-2.0). Text-to-image only, 1024×1024, and
 * cheaper per image. Used when FLUX.2 [klein] can't produce a result.
 */
export function createCloudflareSchnellProvider(accountId: string, token: string): ImageProvider {
  const model = "@cf/black-forest-labs/flux-1-schnell";
  return {
    id: "cloudflare-schnell",
    model,
    label: "FLUX.1 [schnell] on Cloudflare Workers AI",
    supportsEdit: false,
    maxVariations: 4,
    async generate(req: GenerateRequest) {
      let res: Response;
      try {
        res = await fetch(`https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/run/${model}`, {
          method: "POST",
          headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
          body: JSON.stringify({ prompt: `${req.prompt}\n${DEBRAND[0]}`.slice(0, 2048), steps: 6, seed: req.seed }),
          signal: AbortSignal.timeout(60_000),
        });
      } catch {
        throw new ProviderError("Cloudflare Workers AI did not respond.", "unavailable");
      }
      const text = await res.text();
      if (!res.ok) {
        const detail = `${res.status} ${text.slice(0, 400)}`;
        if (res.status === 429 || /neuron|quota|limit|exceeded/i.test(text)) throw new ProviderError("Today's free AI allowance is used up.", "quota", detail);
        if (/flagged|nsfw|safety/i.test(text)) throw new ProviderError("The AI service's output filter rejected this image.", "blocked", detail);
        throw new ProviderError("Cloudflare Workers AI returned an error.", "unavailable", detail);
      }
      let b64: string | undefined;
      try { b64 = (JSON.parse(text) as { result?: { image?: string } }).result?.image; } catch { /* not JSON */ }
      if (!b64) throw new ProviderError("The AI model returned no image.", "unavailable");
      return { data: Buffer.from(b64, "base64"), mime: "image/jpeg" };
    },
  };
}
