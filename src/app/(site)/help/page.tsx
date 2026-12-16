import type { Metadata } from "next";
import { Container } from "@/components/ui/section";

export const metadata: Metadata = { title: "Help" };

const FAQ: [string, string][] = [
  ["What’s the difference between Transform and Imagine?", "Transform starts from a vehicle in the library and keeps it as the design reference. Imagine starts from a blank canvas and creates an original concept from your description."],
  ["Does AI need a 3D model of the vehicle?", "No. AI image generation works for every vehicle. Interactive 3D appears only where a licensed 3D model exists, and it’s always labelled."],
  ["What are credits?", "Each generated image uses one credit. New accounts get 30. If a generation fails, its credits are refunded automatically."],
  ["How do I refine a result?", "Select the image you like, type the change (for example “make the roof black”) and press Refine this. A new version is saved; the old one stays in your history."],
  ["Can I undo?", "Yes. Undo and Redo move between the versions you’ve viewed, and Reset shows the original vehicle again. Versions are never overwritten."],
  ["Who can see my designs?", "Only you, unless you choose “Anyone with the link” or “Public” in the Share menu. Reference images you upload are always private."],
  ["Why do some images say ‘VIRTURO illustration’?", "We only show vehicle photos we have the right to use. Until a licensed photo is imported, a labelled illustration stands in."],
  ["Is a generated design road-legal or buildable?", "No. Concepts are creative visuals, not engineering designs."],
];

export default function HelpPage() {
  return (
    <Container className="max-w-3xl py-16">
      <h1 className="font-display text-5xl font-semibold tracking-tight">Help</h1>
      <div className="mt-10 divide-y divide-white/8 rounded-[var(--radius-card)] border border-white/8">
        {FAQ.map(([q, a]) => (
          <details key={q} className="group p-5">
            <summary className="cursor-pointer list-none font-medium marker:hidden">{q}</summary>
            <p className="mt-3 text-sm leading-relaxed text-titanium">{a}</p>
          </details>
        ))}
      </div>
    </Container>
  );
}
