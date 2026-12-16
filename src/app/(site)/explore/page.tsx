import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Search } from "lucide-react";
import { listCategories, listManufacturers, listVehicles } from "@/lib/catalog";
import { Container, EmptyState } from "@/components/ui/section";
import { ButtonLink } from "@/components/ui/button";
import { VehicleCard } from "@/components/vehicle/vehicle-card";
import { ExploreFilters } from "@/components/vehicle/explore-filters";

export const metadata: Metadata = { title: "Explore vehicles" };

type SP = Promise<Record<string, string | string[] | undefined>>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export default async function ExplorePage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const [from, to] = (one(sp.era) ?? "").split("-").map(Number);
  const query = {
    q: one(sp.q),
    category: one(sp.category),
    manufacturer: one(sp.manufacturer),
    powertrain: one(sp.powertrain),
    yearFrom: from || undefined,
    yearTo: to || undefined,
    sort: one(sp.sort) as "featured" | "newest" | "year-desc" | "year-asc" | "name" | undefined,
    limit: 120,
  };
  const [vehicles, categories, makers, trending] = await Promise.all([
    listVehicles(query),
    listCategories(),
    listManufacturers(),
    listVehicles({ sort: "featured", limit: 200 }).then((l) => l.filter((v) => v.trending).slice(0, 4)),
  ]);
  const filtered = Boolean(query.q || query.category || query.manufacturer || query.powertrain || query.yearFrom);
  const catName = categories.find((c) => c.slug === query.category)?.name;

  return (
    <Container className="py-12">
      <header className="mb-10 max-w-3xl">
        <p className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-champagne">Global vehicle explorer</p>
        <h1 className="font-display text-4xl font-semibold tracking-tight sm:text-5xl">{catName ?? "Explore vehicles"}</h1>
        <p className="mt-4 text-titanium">Browse by manufacturer, category, year and powertrain. Open any vehicle to see its details — or send it straight to the AI Studio.</p>
      </header>

      <Suspense>
        <ExploreFilters
          total={vehicles.length}
          categories={categories.map((c) => ({ value: c.slug, label: c.name }))}
          manufacturers={makers.filter((m) => m.count > 0).map((m) => ({ value: m.slug, label: m.name }))}
        />
      </Suspense>

      {!filtered && trending.length > 0 && (
        <section className="mt-10">
          <h2 className="mb-4 font-display text-xl font-semibold">Trending to transform</h2>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{trending.map((v) => <VehicleCard key={v.id} vehicle={v} />)}</div>
        </section>
      )}

      <section className="mt-10">
        {!filtered && <h2 className="mb-4 font-display text-xl font-semibold">All vehicles</h2>}
        {vehicles.length ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{vehicles.map((v) => <VehicleCard key={v.id} vehicle={v} />)}</div>
        ) : (
          <EmptyState icon={<Search className="size-8" />} title="No vehicles match these filters" body="Try a broader search, or describe the vehicle you have in mind and let AI create it."
            action={<ButtonLink href={`/studio/new?mode=imagine${query.q ? `&prompt=${encodeURIComponent(query.q)}` : ""}`}>Create it from imagination</ButtonLink>} />
        )}
      </section>

      {!filtered && (
        <section id="manufacturers" className="mt-16 scroll-mt-24">
          <h2 className="mb-4 font-display text-xl font-semibold">Manufacturers</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {makers.filter((m) => m.count > 0).map((m) => (
              <Link key={m.slug} href={`/manufacturers/${m.slug}`} className="rounded-2xl border border-white/8 bg-graphite/40 p-4 transition hover:border-white/25">
                <p className="font-display font-semibold">{m.name}</p>
                <p className="mt-1 text-xs text-mist">{m.country} · {m.count} {m.count === 1 ? "model" : "models"}</p>
              </Link>
            ))}
          </div>
        </section>
      )}
    </Container>
  );
}
