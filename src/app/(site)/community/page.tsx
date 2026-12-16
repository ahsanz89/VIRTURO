import type { Metadata } from "next";
import { Users } from "lucide-react";
import { listPublicDesigns } from "@/lib/designs";
import { Container, EmptyState } from "@/components/ui/section";
import { ButtonLink } from "@/components/ui/button";
import { DesignCard } from "@/components/garage/design-card";

export const metadata: Metadata = { title: "Community" };

export default async function CommunityPage() {
  const designs = await listPublicDesigns(60);
  return (
    <Container className="py-12">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-champagne">Community</p>
      <h1 className="mt-3 font-display text-4xl font-semibold tracking-tight">Public creations</h1>
      <p className="mt-3 max-w-2xl text-titanium">Concepts creators have chosen to share. Set any design to Public from the Share menu in the Studio.</p>
      <div className="mt-6 rounded-2xl border border-white/8 bg-graphite/40 p-4 text-sm text-titanium">
        Coming next: likes, comments, following creators and remixing (with creator permission). Reporting is already available on every shared design.
      </div>
      <div className="mt-10">
        {designs.length ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{designs.map((d) => <DesignCard key={d.id} design={d} href={`/d/${d.id}`} />)}</div>
        ) : (
          <EmptyState icon={<Users className="size-8" />} title="No public designs yet" body="Be the first: create a concept and set it to Public." action={<ButtonLink href="/studio">Open the Studio</ButtonLink>} />
        )}
      </div>
    </Container>
  );
}
