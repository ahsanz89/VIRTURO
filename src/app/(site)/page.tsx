import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Box, Images, Layers, MessageSquareText, Palette, Sparkles, Wand2 } from "lucide-react";
import { getI18n } from "@/lib/i18n/server";
import { getVehicle, listCategories, listVehicles } from "@/lib/catalog";
import { listPublicDesigns } from "@/lib/designs";
import { ButtonLink } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Container, SectionHeading } from "@/components/ui/section";
import { CompareSlider } from "@/components/ui/compare-slider";
import { VehicleArt } from "@/components/vehicle/vehicle-art";
import { VehicleCard } from "@/components/vehicle/vehicle-card";
import { DesignCard } from "@/components/garage/design-card";
import { CATEGORY_ICONS } from "@/components/vehicle/category-icons";

export default async function HomePage() {
  const { m } = await getI18n();
  const [featured, categories, community, all, hilux] = await Promise.all([
    listVehicles({ sort: "featured", limit: 8 }),
    listCategories(),
    listPublicDesigns(6).catch(() => []),
    listVehicles({ limit: 200 }),
    getVehicle("toyota-hilux-revo-rocco-2024"),
  ]);
  const photo = (v: { assets: { kind: string; url: string; author?: string; license: { label: string }; angle?: string }[] } | null | undefined) =>
    v?.assets.find((a) => a.kind === "photo" && a.angle !== "interior") ?? null;
  const heroPhoto = photo(hilux);
  const withPhotos = all.filter((v) => photo(v));

  return (
    <>
      {/* HERO */}
      <section className="grain relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_50%_at_70%_30%,rgba(197,164,109,0.16),transparent_70%),radial-gradient(50%_40%_at_10%_80%,rgba(111,178,255,0.08),transparent_70%)]" />
        <Container className="relative grid items-center gap-12 py-16 lg:grid-cols-[1fr_1.15fr] lg:py-24">
          <div className="animate-rise">
            <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-champagne/25 bg-champagne/8 px-3 py-1 text-xs font-medium tracking-wide text-champagne-soft">
              <Sparkles className="size-3.5" /> {m.hero.eyebrow}
            </p>
            <h1 className="font-display text-5xl font-semibold leading-[1.02] tracking-tight text-balance sm:text-6xl xl:text-7xl">{m.hero.title}</h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-titanium">{m.hero.body}</p>
            <div className="mt-9 flex flex-wrap gap-3">
              <ButtonLink href="/studio/new?mode=transform" size="lg"><Wand2 className="size-5" />{m.hero.transform}</ButtonLink>
              <ButtonLink href="/studio/new?mode=imagine" size="lg" variant="outline"><Sparkles className="size-5" />{m.hero.imagine}</ButtonLink>
            </div>
            <dl className="mt-12 grid max-w-md grid-cols-3 gap-6 border-t border-white/8 pt-6 text-sm">
              <div><dt className="text-mist">Vehicle types</dt><dd className="mt-1 font-display text-2xl">12</dd></div>
              <div><dt className="text-mist">Creation modes</dt><dd className="mt-1 font-display text-2xl">2</dd></div>
              <div><dt className="text-mist">Variations / run</dt><dd className="mt-1 font-display text-2xl">4</dd></div>
            </dl>
          </div>

          <div className="relative animate-rise [animation-delay:120ms]">
            {heroPhoto && hilux ? (
              <div className="overflow-hidden rounded-[28px] border border-white/10 bg-graphite shadow-[var(--shadow-lift)]">
                <Link href={`/studio/new?mode=transform&vehicle=${hilux.slug}`} className="group relative block aspect-[16/10]">
                  <Image src={heroPhoto.url} alt={`${hilux.manufacturer.name} ${hilux.model}`} fill priority sizes="(max-width: 1024px) 100vw, 55vw" className="object-cover transition duration-700 group-hover:scale-[1.03]" />
                  <div className="absolute inset-0 bg-gradient-to-t from-midnight via-midnight/10 to-transparent" />
                  <div className="absolute inset-x-5 bottom-5">
                    <p className="text-xs uppercase tracking-[0.16em] text-titanium">{hilux.manufacturer.name} · {hilux.year}</p>
                    <p className="font-display text-2xl font-semibold">{hilux.model}</p>
                  </div>
                </Link>
                <div className="flex flex-col gap-3 border-t border-white/8 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-sm text-porcelain">“Extend the rear cabin, shorten the bed, merge it into one body, metallic dark green.”</p>
                  <ButtonLink href={`/studio/new?mode=transform&vehicle=${hilux.slug}&prompt=${encodeURIComponent("Extend the rear passenger cabin, shorten the cargo bed, merge them into one continuous body with a panoramic roof and a premium metallic dark green finish.")}`} size="sm"><Wand2 className="size-4" />Transform this</ButtonLink>
                </div>
                <p className="px-4 pb-3 text-[11px] text-mist">Photo: {heroPhoto.author ?? "Wikimedia Commons"} · {heroPhoto.license.label}</p>
              </div>
            ) : (
            <div className="overflow-hidden rounded-[28px] border border-white/10 bg-graphite shadow-[var(--shadow-lift)]">
              <CompareSlider
                className="aspect-[16/10]"
                initial={46}
                beforeLabel="Pickup · original"
                afterLabel="Integrated luxury body"
                before={<VehicleArt bodyStyle="pickup" paint="#2b2f36" className="h-full w-full" idPrefix="hero-a" />}
                after={<VehicleArt bodyStyle="suv" paint="#1f3d2b" className="h-full w-full" idPrefix="hero-b" />}
              />
              <div className="flex flex-col gap-3 border-t border-white/8 p-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-sm text-titanium">
                  <span className="text-porcelain">“Extend the rear cabin, shorten the bed, merge it into one body, metallic dark green.”</span>
                </p>
                <Badge>Illustrated example</Badge>
              </div>
            </div>
            )}
          </div>
        </Container>
      </section>

      {/* TWO MODES */}
      <section className="py-16">
        <Container>
          <SectionHeading eyebrow="Two ways to create" title="Start from a real vehicle — or from nothing at all." />
          <div className="grid gap-5 md:grid-cols-2">
            <ModeCard
              href="/studio/new?mode=transform"
              icon={<Wand2 className="size-6" />}
              title="Transform an existing vehicle"
              body="Pick any vehicle in the library and describe what should change: body structure, proportions, paint, interior, wheels. The original stays the reference."
              example="“Turn this Hilux into a luxury SUV-inspired pickup with a panoramic roof.”"
              art={withPhotos[1] ? <Image src={photo(withPhotos[1])!.url} alt="" fill sizes="25vw" className="object-cover" /> : <VehicleArt bodyStyle="pickup" paint="#5c6a4e" className="h-full w-full" idPrefix="m1" />}
            />
            <ModeCard
              href="/studio/new?mode=imagine"
              icon={<Sparkles className="size-6" />}
              title="Create from imagination"
              body="Describe a vehicle that has never existed. Choose its category and direction, generate several interpretations, refine your favourite and save it as an original concept."
              example="“A futuristic electric SUV with a muscular off-road body and oversized wheels.”"
              art={withPhotos[2] ? <Image src={photo(withPhotos[2])!.url} alt="" fill sizes="25vw" className="object-cover" /> : <VehicleArt bodyStyle="supercar" paint="#c5a46d" className="h-full w-full" idPrefix="m2" />}
            />
          </div>
        </Container>
      </section>

      {/* CATEGORIES */}
      <section className="py-16">
        <Container>
          <SectionHeading eyebrow="Discover" title="Every kind of vehicle" body="From city hatchbacks to heavy trucks, motorcycles and motorhomes." action={<ButtonLink href="/explore" variant="outline" size="sm">Explore all <ArrowRight className="size-4 rtl:-scale-x-100" /></ButtonLink>} />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {categories.map((c) => {
              const Icon = CATEGORY_ICONS[c.slug];
              return (
                <Link key={c.slug} href={`/explore?category=${c.slug}`} className="group rounded-2xl border border-white/8 bg-graphite/50 p-4 transition hover:border-champagne/40 hover:bg-graphite">
                  <Icon className="size-6 text-mist transition group-hover:text-champagne" />
                  <p className="mt-6 text-sm font-medium">{c.name}</p>
                  <p className="text-xs text-mist">{c.count} {c.count === 1 ? "vehicle" : "vehicles"}</p>
                </Link>
              );
            })}
          </div>
        </Container>
      </section>

      {/* FEATURED */}
      <section className="py-16">
        <Container>
          <SectionHeading eyebrow="Featured" title="Vehicles ready to reimagine" action={<ButtonLink href="/explore" variant="outline" size="sm">{m.common.viewAll}</ButtonLink>} />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {featured.map((v) => <VehicleCard key={v.id} vehicle={v} />)}
          </div>
          <p className="mt-4 text-xs text-mist">Photos are licensed from Wikimedia Commons with credit on each vehicle page. Specifications are sample data until verified.</p>
        </Container>
      </section>

      {/* HOW IT WORKS */}
      <section className="py-16">
        <Container>
          <SectionHeading eyebrow="How VIRTURO works" title="From idea to saved concept in four steps" />
          <ol className="grid gap-4 md:grid-cols-4">
            {[
              { icon: Layers, t: "Choose a starting point", b: "A vehicle from the library, or a blank canvas for an original concept." },
              { icon: MessageSquareText, t: "Describe it in plain words", b: "Body, proportions, paint, interior, wheels — or use the guided panels." },
              { icon: Images, t: "Generate variations", b: "Up to four interpretations per run. Compare them with the original." },
              { icon: Palette, t: "Refine and save", b: "Follow-up instructions build a version history you can restore any time." },
            ].map((s, i) => (
              <li key={s.t} className="relative rounded-[var(--radius-card)] border border-white/8 bg-graphite/40 p-6">
                <span className="font-display text-sm text-champagne">0{i + 1}</span>
                <s.icon className="mt-4 size-6 text-porcelain" />
                <h3 className="mt-4 font-display text-lg font-semibold">{s.t}</h3>
                <p className="mt-2 text-sm leading-relaxed text-titanium">{s.b}</p>
              </li>
            ))}
          </ol>
        </Container>
      </section>

      {/* STUDIO INTRO */}
      <section className="py-16">
        <Container>
          <div className="relative overflow-hidden rounded-[32px] border border-white/8 bg-gradient-to-br from-graphite to-midnight">
            <div className="grid items-center gap-8 p-8 md:p-12 lg:grid-cols-2">
              <div>
                <p className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-champagne">AI Vehicle Transformation Studio</p>
                <h2 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">Structural redesign, not just stickers.</h2>
                <p className="mt-4 leading-relaxed text-titanium">
                  Extend a cabin, shorten a bed, integrate or fully enclose the rear section, rework the roofline — then change paint,
                  interior and wheels. VIRTURO turns your words into a structured design plan, generates the concept, and keeps every version.
                </p>
                <ul className="mt-6 grid gap-2 text-sm text-titanium sm:grid-cols-2">
                  {["Body & structure", "Paint & materials", "Interior", "Wheels & accessories", "Reference images", "Before / after compare"].map((x) => (
                    <li key={x} className="flex items-center gap-2"><span className="size-1.5 rounded-full bg-champagne" />{x}</li>
                  ))}
                </ul>
                <div className="mt-8 flex flex-wrap gap-3">
                  <ButtonLink href="/studio">Open the Studio <ArrowRight className="size-4 rtl:-scale-x-100" /></ButtonLink>
                  <ButtonLink href="/vehicles/virturo-study-01-classic-2026" variant="outline"><Box className="size-4" />Try the 3D viewer</ButtonLink>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                {withPhotos.length >= 4 ? (
                  <>
                    {withPhotos.slice(3, 7).map((v) => (
                      <Link key={v.id} href={`/vehicles/${v.slug}`} className="relative aspect-[16/10] overflow-hidden rounded-2xl border border-white/8">
                        <Image src={photo(v)!.url} alt={`${v.manufacturer.name} ${v.model}`} fill sizes="20vw" className="object-cover" />
                        <span className="absolute bottom-2 start-2 rounded-full bg-black/60 px-2 py-0.5 text-[11px]">{v.manufacturer.name} {v.model}</span>
                      </Link>
                    ))}
                    <p className="col-span-2 text-xs text-mist">Real vehicles from the library — pick any one to transform.</p>
                  </>
                ) : (
                  [["coupe", "#1d4e89"], ["coupe", "#c4161c"], ["coupe", "#c5a46d"], ["coupe", "#e8e8e6"]].map(([b, p], i) => (
                    <div key={i} className="overflow-hidden rounded-2xl border border-white/8">
                      <VehicleArt bodyStyle={b} paint={p} variant={i} className="aspect-[16/10]" idPrefix={`si-${i}`} />
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </Container>
      </section>

      {/* COMMUNITY */}
      <section className="py-16">
        <Container>
          <SectionHeading eyebrow="Community" title="Latest public creations" action={<ButtonLink href="/community" variant="outline" size="sm">{m.common.viewAll}</ButtonLink>} />
          {community.length ? (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{community.map((d) => <DesignCard key={d.id} design={d} href={`/d/${d.id}`} />)}</div>
          ) : (
            <div className="rounded-[var(--radius-card)] border border-dashed border-white/12 p-10 text-center">
              <p className="font-display text-xl">No public designs yet.</p>
              <p className="mt-2 text-sm text-titanium">Create a concept in the Studio and set it to Public to feature it here.</p>
              <ButtonLink href="/studio" className="mt-6">Create the first one</ButtonLink>
            </div>
          )}
        </Container>
      </section>

      {/* FINAL CTA */}
      <section className="py-20">
        <Container className="text-center">
          <h2 className="mx-auto max-w-3xl font-display text-4xl font-semibold tracking-tight text-balance sm:text-5xl">Create something that has never existed before.</h2>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <ButtonLink href="/studio/new?mode=transform" size="lg"><Wand2 className="size-5" />{m.hero.transform}</ButtonLink>
            <ButtonLink href="/studio/new?mode=imagine" size="lg" variant="outline"><Sparkles className="size-5" />{m.hero.imagine}</ButtonLink>
          </div>
        </Container>
      </section>
    </>
  );
}

function ModeCard({ href, icon, title, body, example, art }: { href: string; icon: React.ReactNode; title: string; body: string; example: string; art: React.ReactNode }) {
  return (
    <Link href={href} className="group grid overflow-hidden rounded-[28px] border border-white/8 bg-graphite/50 transition hover:border-champagne/40 sm:grid-cols-[1.1fr_1fr]">
      <div className="flex flex-col p-7">
        <span className="grid size-12 place-items-center rounded-2xl bg-champagne/12 text-champagne">{icon}</span>
        <h3 className="mt-6 font-display text-2xl font-semibold">{title}</h3>
        <p className="mt-3 text-sm leading-relaxed text-titanium">{body}</p>
        <p className="mt-4 text-sm italic text-mist">{example}</p>
        <span className="mt-auto inline-flex items-center gap-1.5 pt-6 text-sm font-medium text-champagne-soft">Start <ArrowRight className="size-4 transition group-hover:translate-x-1 rtl:-scale-x-100 rtl:group-hover:-translate-x-1" /></span>
      </div>
      <div className="relative min-h-48">{art}</div>
    </Link>
  );
}
