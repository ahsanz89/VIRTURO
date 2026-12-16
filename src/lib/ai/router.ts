import "server-only";
import { serverEnv } from "@/lib/env";
import { createCloudflareProvider, createCloudflareSchnellProvider } from "./providers/cloudflare";
import { createPollinationsProvider } from "./providers/pollinations";
import { createDemoProvider } from "./providers/demo";
import type { ImageProvider } from "./providers/types";

/**
 * Ordered list of providers to try. Nothing else in the app names a vendor.
 * Cloudflare (free plan) first when configured; Pollinations (no key) as fallback.
 */
export function providerChain(opts: { demoBody?: string; demoPaint?: string } = {}): ImageProvider[] {
  const e = serverEnv();
  if (e.aiProvider === "demo") return [createDemoProvider(opts.demoBody, opts.demoPaint)];
  const chain: ImageProvider[] = [];
  if (e.cfAccountId && e.cfApiToken) {
    chain.push(createCloudflareProvider(e.cfAccountId, e.cfApiToken, e.cfModel));
    chain.push(createCloudflareSchnellProvider(e.cfAccountId, e.cfApiToken));
  }
  if (e.aiProvider !== "cloudflare-only") chain.push(createPollinationsProvider());
  return chain;
}

export function aiStatus() {
  const e = serverEnv();
  return {
    primary: e.cfAccountId && e.cfApiToken ? "cloudflare" : "pollinations",
    editing: Boolean(e.cfAccountId && e.cfApiToken),
    demo: e.aiProvider === "demo",
  };
}
