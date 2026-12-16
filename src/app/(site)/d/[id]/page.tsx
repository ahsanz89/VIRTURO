import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Sparkles, Wand2 } from "lucide-react";
import { getProjectWithVersions } from "@/lib/designs";
import { getVehicle } from "@/lib/catalog";
import { createClient } from "@/lib/supabase/server";
import { Container } from "@/components/ui/section";
import { OutputTypeBadge, Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { ReportButton } from "@/components/garage/report-button";
import { relativeTime } from "@/lib/utils";

type Params = Promise<{ id: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return { title: "Design" };
  const data = await getProjectWithVersions(id).catch(() => null);
  return { title: data?.project.title ?? "Design", robots: data?.project.visibility === "public" ? undefined : { index: false } };
}

export default async function SharedDesignPage({ params }: { params: Params }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const data = await getProjectWithVersions(id);
  if (!data) notFound();
  const { project, versions, isOwner } = data;
  const done = versions.filter((v) => v.status === "completed" && v.assets.length);
  const latest = done[done.length - 1];
  const hero = latest?.assets.find((a) => a.id === latest.selectedAssetId) ?? latest?.assets[0];
  const vehicle = project.baseVehicleSlug ? await getVehicle(project.baseVehicleSlug) : null;
  const supabase = await createClient();
  const { data: owner } = await supabase.from("profiles").select("display_name").eq("id", project.ownerId).maybeSingle();
  const { data: auth } = await supabase.auth.getUser();

  return (
    <Container className="py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex flex-wrap gap-2">
            <Badge tone="champagne">{project.mode === "transform" ? <><Wand2 className="size-3" />Transformation</> : <><Sparkles className="size-3" />Original AI concept</>}</Badge>
            {project.visibility === "link" && <Badge>Shared by link</Badge>}
          </div>
          <h1 className="mt-3 font-display text-4xl font-semibold tracking-tight">{project.title}</h1>
          <p className="mt-2 text-sm text-mist">by {owner?.display_name ?? "a VIRTURO creator"} · updated {relativeTime(project.updatedAt)}</p>
        </div>
        <div className="flex gap-2">
          {isOwner ? <ButtonLink href={`/studio/${project.id}`}>Open in Studio</ButtonLink> : (
            <ButtonLink href={vehicle ? `/studio/new?mode=transform&vehicle=${vehicle.slug}` : "/studio/new?mode=imagine"}>Create your own</ButtonLink>
          )}
          {!isOwner && auth.user && <ReportButton projectId={project.id} />}
        </div>
      </div>

      {hero ? (
        <div className="relative mt-8 overflow-hidden rounded-[28px] border border-white/10 bg-graphite">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={hero.url} alt={project.title} className="aspect-[16/9] w-full object-contain" />
          <OutputTypeBadge type={hero.outputType} className="absolute start-4 top-4" />
        </div>
      ) : <p className="mt-8 text-titanium">This design has no images yet.</p>}
      {hero?.basedOn && (
        <p className="mt-2 text-xs text-mist">
          AI concept edited from a photo{hero.basedOn.author ? ` by ${hero.basedOn.author}` : ""} ({hero.basedOn.sourceUrl ? <a href={hero.basedOn.sourceUrl} target="_blank" rel="noreferrer" className="underline-offset-2 hover:underline">source</a> : "Wikimedia Commons"}). Shared under {hero.basedOn.licenseUrl ? <a href={hero.basedOn.licenseUrl} target="_blank" rel="noreferrer" className="underline-offset-2 hover:underline">{hero.basedOn.license}</a> : hero.basedOn.license}.
        </p>
      )}

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_320px]">
        <div>
          {latest && project.mode && <p className="text-titanium">{latest.plan?.summary}</p>}
          {done.length > 1 && (
            <>
              <h2 className="mb-4 mt-10 font-display text-xl font-semibold">Versions</h2>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {done.map((v) => {
                  const a = v.assets.find((x) => x.id === v.selectedAssetId) ?? v.assets[0];
                  return (
                    <figure key={v.id} className="overflow-hidden rounded-2xl border border-white/8">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={a.url} alt={v.label} className="aspect-[16/9] w-full object-cover" />
                      <figcaption className="p-3 text-xs text-mist">{v.label}</figcaption>
                    </figure>
                  );
                })}
              </div>
            </>
          )}
        </div>
        <aside className="space-y-4 text-sm">
          {vehicle && (
            <div className="rounded-2xl border border-white/8 p-4">
              <p className="text-xs uppercase tracking-[0.14em] text-mist">Original vehicle</p>
              <Link href={`/vehicles/${vehicle.slug}`} className="mt-1 block font-display text-lg hover:text-champagne-soft">{vehicle.manufacturer.name} {vehicle.model}</Link>
            </div>
          )}
          <p className="text-xs leading-relaxed text-mist">AI-generated visual concept. Not an engineering design and not endorsed by any manufacturer.</p>
        </aside>
      </div>
    </Container>
  );
}
