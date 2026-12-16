import type { Metadata } from "next";
import { Container } from "@/components/ui/section";
import { ButtonLink } from "@/components/ui/button";

export const metadata: Metadata = { title: "About" };

export default function AboutPage() {
  return (
    <Container className="max-w-3xl py-16">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-champagne">About VIRTURO</p>
      <h1 className="mt-3 font-display text-5xl font-semibold tracking-tight">The AI-powered world of vehicle imagination.</h1>
      <div className="mt-8 space-y-5 leading-relaxed text-titanium">
        <p>VIRTURO lets anyone discover vehicles from around the world, transform existing designs with AI, and create vehicles that have never existed — from a pickup with a fully integrated luxury body to an electric supercar that lives only in your head.</p>
        <p>Everything here is a digital design and visualisation experience. AI concepts are creative images, not engineering-approved designs, and they never imply roadworthiness, regulatory approval or endorsement by a manufacturer. Brand and model names are used only to identify vehicles.</p>
        <p>We label every output honestly: AI-generated visual concept, interactive 3D model, VIRTURO illustration, or demo output. We track the source and licence of every vehicle image and 3D model, and your uploaded reference images stay private.</p>
      </div>
      <ButtonLink href="/studio" className="mt-10">Open the Studio</ButtonLink>
    </Container>
  );
}
