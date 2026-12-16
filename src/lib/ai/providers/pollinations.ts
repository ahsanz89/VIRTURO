import "server-only";
import { ProviderError, type GenerateRequest, type ImageProvider } from "./types";

/**
 * Pollinations.ai public image endpoint (FLUX). No account or key.
 * Best-effort fallback: text-to-image only, ~1 request per 15 s, may add a small watermark,
 * no uptime guarantee. Used when Cloudflare isn't configured or its daily allowance is spent.
 */
export function createPollinationsProvider(): ImageProvider {
  return {
    id: "pollinations",
    model: "flux (pollinations.ai)",
    label: "FLUX via Pollinations (free fallback)",
    supportsEdit: false,
    maxVariations: 2,
    async generate(req: GenerateRequest) {
      const prompt = req.prompt.replace(/\s+/g, " ").slice(0, 1500);
      const url = `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}?width=${req.width}&height=${req.height}&seed=${req.seed}&model=flux&nologo=true&private=true`;
      for (let attempt = 0; attempt < 3; attempt++) {
        let res: Response;
        try {
          res = await fetch(url, { headers: { "user-agent": "VIRTURO/1.0 (non-commercial vehicle concept studio)" }, signal: AbortSignal.timeout(75_000) });
        } catch {
          throw new ProviderError("The free fallback image service did not respond.", "unavailable");
        }
        if (res.status === 429) { await new Promise((r) => setTimeout(r, 16_000)); continue; }
        if (!res.ok) throw new ProviderError("The free fallback image service is unavailable right now.", "unavailable");
        const mime = res.headers.get("content-type") ?? "";
        if (!mime.startsWith("image/")) throw new ProviderError("The free fallback image service returned no image.", "unavailable");
        return { data: Buffer.from(await res.arrayBuffer()), mime };
      }
      throw new ProviderError("The free fallback image service is busy. Please try again in a minute.", "quota");
    },
  };
}
