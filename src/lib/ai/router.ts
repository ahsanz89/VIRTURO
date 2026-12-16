import "server-only";
import { serverEnv } from "@/lib/env";
import { createDemoProvider } from "./providers/demo";
import { createFalProvider } from "./providers/fal";
import type { ImageProvider } from "./providers/types";

/** Picks the active provider. Add adapters here; nothing else in the app names a vendor. */
export function getProvider(id?: string): ImageProvider {
  if (id === "demo") return createDemoProvider();
  if (id === "fal" || !id) {
    if (serverEnv().falKey) return createFalProvider();
    return createDemoProvider();
  }
  throw new Error(`Unknown provider: ${id}`);
}

export const isLiveAI = () => Boolean(serverEnv().falKey);
