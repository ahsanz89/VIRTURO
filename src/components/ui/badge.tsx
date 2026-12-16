import { cn } from "@/lib/utils";

type Tone = "neutral" | "champagne" | "signal" | "success" | "warning" | "danger";
const tones: Record<Tone, string> = {
  neutral: "bg-white/8 text-titanium border-white/10",
  champagne: "bg-champagne/12 text-champagne-soft border-champagne/30",
  signal: "bg-signal/12 text-signal border-signal/30",
  success: "bg-success/12 text-success border-success/30",
  warning: "bg-warning/12 text-warning border-warning/30",
  danger: "bg-danger/12 text-danger border-danger/30",
};

export function Badge({ tone = "neutral", className, children, title }: { tone?: Tone; className?: string; children: React.ReactNode; title?: string }) {
  return (
    <span title={title} className={cn("inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium tracking-wide backdrop-blur-sm", tones[tone], className)}>
      {children}
    </span>
  );
}

/** One place that decides how an output type is labelled, so it is never misrepresented. */
export function OutputTypeBadge({ type, className }: { type: "ai-concept" | "interactive-3d" | "editable-3d" | "ai-3d" | "demo" | "illustration" | "photo"; className?: string }) {
  const map = {
    "ai-concept": { tone: "champagne" as Tone, text: "AI-generated visual concept" },
    "interactive-3d": { tone: "signal" as Tone, text: "Interactive 3D model" },
    "editable-3d": { tone: "signal" as Tone, text: "Editable 3D" },
    "ai-3d": { tone: "signal" as Tone, text: "AI-assisted 3D concept" },
    demo: { tone: "warning" as Tone, text: "Demo output — not AI-generated" },
    illustration: { tone: "neutral" as Tone, text: "VIRTURO illustration" },
    photo: { tone: "neutral" as Tone, text: "Photo" },
  }[type];
  return <Badge tone={map.tone} className={className}>{map.text}</Badge>;
}
