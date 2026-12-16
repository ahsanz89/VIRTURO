import type { Locale } from "./config";
import en, { type Messages } from "./messages/en";
import ur from "./messages/ur";
import ar from "./messages/ar";
import type { DeepPartial } from "./types";

const partials: Record<Locale, DeepPartial<Messages>> = { en, ur, ar };

function merge<T>(base: T, over: DeepPartial<T> | undefined): T {
  if (!over) return base;
  const out: Record<string, unknown> = { ...(base as Record<string, unknown>) };
  for (const [k, v] of Object.entries(over)) {
    const b = (base as Record<string, unknown>)[k];
    out[k] = v && typeof v === "object" && b && typeof b === "object" ? merge(b, v as DeepPartial<typeof b>) : v;
  }
  return out as T;
}

export const getMessages = (locale: Locale): Messages => merge(en, partials[locale]);
export type { Messages };
