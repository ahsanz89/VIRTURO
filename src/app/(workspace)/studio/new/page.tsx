import type { Metadata } from "next";
import { StudioWorkspace } from "@/components/studio/workspace";
import { studioContext } from "@/lib/studio-data";

export const metadata: Metadata = { title: "AI Studio" };

type SP = Promise<Record<string, string | string[] | undefined>>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export default async function NewStudioPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const mode = one(sp.mode) === "imagine" ? "imagine" : "transform";
  const ctx = await studioContext();
  const vehicle = ctx.vehicles.find((v) => v.slug === one(sp.vehicle)) ?? null;
  return (
    <StudioWorkspace
      key={`${mode}-${vehicle?.slug ?? "none"}`}
      mode={mode}
      vehicle={vehicle}
      vehicles={ctx.vehicles}
      project={null}
      initialVersions={[]}
      signedIn={ctx.signedIn}
      credits={ctx.credits}
      liveAI={ctx.liveAI}
      initialPrompt={one(sp.prompt)?.slice(0, 2000)}
    />
  );
}
