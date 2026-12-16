import "server-only";
import sharp from "sharp";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { StoredAsset } from "@/lib/designs";
import type { SourceCredit } from "@/lib/types";
import { ProviderError, type ImageProvider, type InputImage } from "./providers/types";

/** Fetches an image and shrinks it to fit the model's input limit (Workers AI: under 512×512). */
export async function loadInputImage(url: string, max = 511): Promise<InputImage | null> {
  try {
    const res = await fetch(url, { headers: { "user-agent": "VIRTURO/1.0 (https://virturo.vercel.app; non-commercial)" }, signal: AbortSignal.timeout(20_000) });
    if (!res.ok) return null;
    const data = await sharp(Buffer.from(await res.arrayBuffer())).rotate().resize(max, max, { fit: "inside", withoutEnlargement: true }).png().toBuffer();
    return { data, mime: "image/png" };
  } catch {
    return null;
  }
}

export interface RunResult {
  assets: StoredAsset[];
  provider: ImageProvider;
  /** Set when the first-choice provider was skipped (e.g. its daily allowance ran out). */
  fellBack: boolean;
  /** Edit was wanted but the provider used can't edit, so the image was made from text. */
  textOnly: boolean;
}

/**
 * Generates `count` images with the first provider in the chain that works, and stores them
 * as WebP in the user's private bucket. Runs inside the request — free providers are fast
 * enough that no queue is needed.
 */
export async function runGeneration(opts: {
  supabase: SupabaseClient;
  chain: ImageProvider[];
  ownerId: string;
  projectId: string;
  versionId: string;
  editPrompt: string;
  textPrompt: string;
  images: InputImage[];
  count: number;
  /** Credit to attach when an image was edited from a ShareAlike photo. */
  basedOn?: SourceCredit;
}): Promise<RunResult> {
  let lastError: ProviderError = new ProviderError("No AI image service is available right now.", "unavailable");
  for (const [idx, provider] of opts.chain.entries()) {
    const edit = provider.supportsEdit && opts.images.length > 0;
    const count = Math.min(opts.count, provider.maxVariations);
    const assets: StoredAsset[] = [];
    const baseSeed = Math.floor(Math.random() * 2_000_000_000);
    for (let i = 0; i < count; i++) {
      try {
        const out = await provider.generate({
          prompt: edit ? opts.editPrompt : opts.textPrompt,
          images: edit ? opts.images : [],
          width: 1024, height: 576, seed: baseSeed + i * 7919,
        });
        const webp = await sharp(out.data, { density: 144 }).resize(1024, 576, { fit: "cover" }).webp({ quality: 86 }).toBuffer();
        const path = `${opts.ownerId}/${opts.projectId}/${opts.versionId}/${i}.webp`;
        const { error } = await opts.supabase.storage.from("generations").upload(path, webp, { contentType: "image/webp", upsert: true });
        if (error) throw new ProviderError("The image was generated but could not be saved.", "unavailable");
        assets.push({ id: `${opts.versionId}-${i}`, path, width: 1024, height: 576, outputType: provider.id === "demo" ? "demo" : "ai-concept", ...(edit && opts.basedOn ? { basedOn: opts.basedOn } : {}) });
      } catch (e) {
        lastError = e instanceof ProviderError ? e : new ProviderError("The image could not be processed.", "unavailable");
        if (lastError.code === "blocked" || lastError.code === "invalid") throw lastError;
        break; // keep what we have; try the next provider only if we have nothing
      }
    }
    if (assets.length) return { assets, provider, fellBack: idx > 0, textOnly: opts.images.length > 0 && !edit };
  }
  throw lastError;
}
