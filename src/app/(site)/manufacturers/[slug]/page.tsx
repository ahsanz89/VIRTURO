import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getManufacturer, listVehicles } from "@/lib/catalog";
import { Container } from "@/components/ui/section";
import { VehicleCard } from "@/components/vehicle/vehicle-card";

type Params = Promise<{ slug: string }>;
export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const m = await getManufacturer((await params).slug);
  return { title: m?.name ?? "Manufacturer" };
}

export default async function ManufacturerPage({ params }: { params: Params }) {
  const { slug } = await params;
  const maker = await getManufacturer(slug);
  if (!maker) notFound();
  const vehicles = await listVehicles({ manufacturer: slug, sort: "year-desc" });
  return (
    <Container className="py-12">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-champagne">Manufacturer</p>
      <h1 className="mt-3 font-display text-5xl font-semibold tracking-tight">{maker.name}</h1>
      <p className="mt-2 text-sm text-mist">{maker.country}{maker.founded ? ` · Founded ${maker.founded}` : ""}</p>
      <p className="mt-5 max-w-2xl leading-relaxed text-titanium">{maker.summary}</p>
      <h2 className="mb-5 mt-12 font-display text-2xl font-semibold">{vehicles.length} {vehicles.length === 1 ? "vehicle" : "vehicles"}</h2>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{vehicles.map((v) => <VehicleCard key={v.id} vehicle={v} />)}</div>
    </Container>
  );
}
