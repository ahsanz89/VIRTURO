import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { StudioWorkspace } from "@/components/studio/workspace";
import { studioContext } from "@/lib/studio-data";
import { getProjectWithVersions } from "@/lib/designs";

export const metadata: Metadata = { title: "AI Studio" };

export default async function ProjectStudioPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const ctx = await studioContext();
  if (!ctx.signedIn) redirect(`/login?next=/studio/${id}`);
  const data = await getProjectWithVersions(id);
  if (!data) notFound();
  if (!data.isOwner) redirect(`/d/${id}`);
  const vehicle = ctx.vehicles.find((v) => v.slug === data.project.baseVehicleSlug) ?? null;
  return (
    <StudioWorkspace
      key={id}
      mode={data.project.mode}
      vehicle={vehicle}
      vehicles={ctx.vehicles}
      project={{ id, title: data.project.title, visibility: data.project.visibility, isFavorite: data.project.isFavorite }}
      initialVersions={data.versions}
      signedIn
      credits={ctx.credits}
      liveAI={ctx.liveAI}
    />
  );
}
