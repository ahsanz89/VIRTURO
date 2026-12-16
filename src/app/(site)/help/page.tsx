import type { Metadata } from "next";
import { Container } from "@/components/ui/section";

export const metadata: Metadata = { title: "Help" };

const FAQ: [string, string][] = [
  ["What’s the difference between Transform and Imagine?", "Transform starts from a vehicle in the library and keeps it as the design reference. Imagine starts from a blank canvas and creates an original concept from your description."],
  ["Does AI need a 3D model of the vehicle?", "No. AI image generation works for every vehicle. A 360° view appears where a free 3D model of the vehicle exists, and it’s always labelled with its creator and licence."],
  ["Is VIRTURO free?", "Yes, completely. There are no plans, credits or payments. To keep the shared free AI service available for everyone, each account can generate up to 12 images a day; the limit resets at midnight UTC and failed generations don’t count."],
  ["Which AI makes the images?", "FLUX.2 [klein] 4B, an open model (Apache 2.0) running on Cloudflare’s free Workers AI plan. When that day’s shared free allowance is used up, VIRTURO switches to a free fallback service and tells you on the result. The fallback creates images from your description and can’t edit a photo, so results may look less like the original vehicle."],
  ["How long does a generation take?", "Usually 5–30 seconds. On busy days the free fallback service can take longer or ask you to try again in a minute."],
  ["Where does the 360° view come from?", "From free community 3D models on Sketchfab, shown in Sketchfab’s own viewer with the creator’s name and licence. They’re made by independent artists, so small details can differ from the real vehicle. Vehicle photos come from Wikimedia Commons."],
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
