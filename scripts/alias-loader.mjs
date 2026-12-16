// Resolves the "@/" path alias (and extensionless imports) when running TypeScript scripts with plain Node.
import { register } from "node:module";
register("data:text/javascript," + encodeURIComponent(`
import { existsSync } from "node:fs";
import { pathToFileURL, fileURLToPath } from "node:url";
const root = ${JSON.stringify(new URL("../src/", import.meta.url).href)};
export async function resolve(spec, ctx, next) {
  let s = spec;
  if (s.startsWith("@/")) s = root + s.slice(2);
  if ((s.startsWith(root) || s.startsWith(".")) && !/\\.[cm]?[jt]sx?$/.test(s)) {
    const base = s.startsWith(".") ? new URL(s, ctx.parentURL).href : s;
    for (const ext of [".ts", ".tsx", "/index.ts"]) {
      if (existsSync(fileURLToPath(base + ext))) return next(base + ext, ctx);
    }
  }
  return next(s, ctx);
}`));
