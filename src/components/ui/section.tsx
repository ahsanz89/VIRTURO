import { cn } from "@/lib/utils";

export function Container({ className, children }: { className?: string; children: React.ReactNode }) {
  return <div className={cn("mx-auto w-full max-w-[1400px] px-5 sm:px-8", className)}>{children}</div>;
}

export function SectionHeading({ eyebrow, title, body, action, className }: { eyebrow?: string; title: string; body?: string; action?: React.ReactNode; className?: string }) {
  return (
    <div className={cn("mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between", className)}>
      <div className="max-w-2xl">
        {eyebrow && <p className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-champagne">{eyebrow}</p>}
        <h2 className="font-display text-3xl font-semibold tracking-tight text-porcelain sm:text-4xl">{title}</h2>
        {body && <p className="mt-3 text-base leading-relaxed text-titanium">{body}</p>}
      </div>
      {action}
    </div>
  );
}

export function EmptyState({ title, body, action, icon }: { title: string; body: string; action?: React.ReactNode; icon?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center rounded-[var(--radius-card)] border border-dashed border-white/12 bg-graphite/30 px-6 py-16 text-center">
      {icon && <div className="mb-4 text-champagne">{icon}</div>}
      <h3 className="font-display text-xl font-semibold">{title}</h3>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-titanium">{body}</p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
