import Link from "next/link";
import { getI18n } from "@/lib/i18n/server";
import { Container } from "@/components/ui/section";
import { Logo } from "./logo";
import { LocaleSwitcher } from "./locale-switcher";

export async function SiteFooter() {
  const { m } = await getI18n();
  const cols = [
    { title: "Discover", links: [["Explore vehicles", "/explore"], ["Manufacturers", "/explore#manufacturers"], ["3D showroom", "/vehicles/virturo-study-01-classic-2026"]] },
    { title: "Create", links: [["AI Studio", "/studio"], ["Transform a vehicle", "/studio/new?mode=transform"], ["Create from imagination", "/studio/new?mode=imagine"]] },
    { title: "VIRTURO", links: [["About", "/about"], ["Help", "/help"], ["Community", "/community"]] },
  ];
  return (
    <footer className="mt-24 border-t border-white/6 bg-[#0c0e12]">
      <Container className="grid gap-10 py-14 md:grid-cols-[1.4fr_repeat(3,1fr)]">
        <div>
          <Logo />
          <p className="mt-4 font-display text-lg text-titanium">{m.footer.tagline}</p>
          <div className="mt-6"><LocaleSwitcher /></div>
        </div>
        {cols.map((c) => (
          <div key={c.title}>
            <h3 className="text-xs font-semibold uppercase tracking-[0.18em] text-mist">{c.title}</h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              {c.links.map(([label, href]) => (
                <li key={href}><Link href={href} className="text-titanium hover:text-porcelain">{label}</Link></li>
              ))}
            </ul>
          </div>
        ))}
      </Container>
      <Container className="border-t border-white/6 py-6">
        <p className="max-w-4xl text-xs leading-relaxed text-mist">{m.footer.disclaimer}</p>
        <p className="mt-3 text-xs text-mist">© {new Date().getFullYear()} VIRTURO</p>
      </Container>
    </footer>
  );
}
