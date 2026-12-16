import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { listVehicles } from "@/lib/catalog";
import { aiStatus } from "@/lib/ai/router";
import { serverEnv } from "@/lib/env";
import { Container } from "@/components/ui/section";
import { Badge } from "@/components/ui/badge";
import { AssetReview, ImportAllButton, ImportImagesButton, ReportActions, UserRow } from "@/components/admin/admin-actions";
import { relativeTime } from "@/lib/utils";

export const metadata: Metadata = { title: "Admin" };

export default async function AdminPage() {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect("/login?next=/admin");
  const { data: me } = await supabase.from("profiles").select("role").eq("id", auth.user.id).maybeSingle();
  if (me?.role !== "admin") {
    return <Container className="py-20 text-center"><h1 className="font-display text-3xl">Admins only</h1><p className="mt-3 text-titanium">Your account doesn’t have access to this area.</p></Container>;
  }
  const since = daysAgoIso(7);
  const [vehicles, { data: jobs }, { count: users }, { data: profiles }, { data: reports }, { data: audit }, { data: weekJobs }] = await Promise.all([
    listVehicles({ limit: 200, sort: "name" }),
    supabase.from("design_versions").select("id, status, provider, model, created_at, error, cost_usd, owner_id, project_id, variation_count").order("created_at", { ascending: false }).limit(25),
    supabase.from("profiles").select("id", { count: "exact", head: true }),
    supabase.from("profiles").select("id, display_name, role, created_at").order("created_at", { ascending: false }).limit(50),
    supabase.from("content_reports").select("*").eq("status", "open").order("created_at", { ascending: false }),
    supabase.from("audit_logs").select("*").order("created_at", { ascending: false }).limit(15),
    supabase.from("design_versions").select("status, cost_usd").gte("created_at", since),
  ]);
  const failed = (weekJobs ?? []).filter((j) => j.status === "failed").length;
  const withoutImages = vehicles.filter((v) => !v.assets.length && v.manufacturerSlug !== "virturo-studio").map((v) => v.slug);
  const cfg = serverEnv();
  const ai = aiStatus();

  return (
    <Container className="py-12">
      <h1 className="font-display text-4xl font-semibold tracking-tight">Admin</h1>
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <Stat label="Vehicles" value={vehicles.length} />
        <Stat label="Users" value={users ?? 0} />
        <Stat label="Generations (7 days)" value={weekJobs?.length ?? 0} sub={`${failed} failed`} />
        <Stat label="Running cost" value="$0" sub="free plans only" />
        <Stat label="Open reports" value={reports?.length ?? 0} />
      </div>

      <Section title="AI configuration">
        <div className="flex flex-wrap items-center gap-3 text-sm">
          {ai.primary === "cloudflare" ? <Badge tone="success">Primary: FLUX.2 [klein] 4B on Cloudflare Workers AI (free)</Badge> : <Badge tone="warning">Cloudflare not configured — using the Pollinations fallback (text-to-image only)</Badge>}
          <span className="text-titanium">Fallback: Pollinations (free, no key)</span>
          <span className="text-titanium">Fair use: {cfg.dailyGenerationsPerUser} images/day per user · {cfg.generationsPerMinute} runs/min</span>
        </div>
        <p className="mt-2 text-xs text-mist">To enable photo editing, add CF_ACCOUNT_ID and CF_API_TOKEN (a free Cloudflare account, Workers AI permission) in Vercel environment variables. Keys are never shown here. Cloudflare&apos;s free allowance is 10,000 neurons/day (about 80–100 images) shared by all users.</p>
      </Section>

      <Section title="Recent generations">
        <Table head={["When", "Status", "Provider / model", "Images", "Cost", "Error"]}>
          {(jobs ?? []).map((j) => (
            <tr key={j.id} className="border-t border-white/6">
              <td className="py-2 pe-4 text-mist">{relativeTime(j.created_at)}</td>
              <td className="pe-4"><Badge tone={j.status === "completed" ? "success" : j.status === "failed" ? "danger" : "signal"}>{j.status}</Badge></td>
              <td className="pe-4 text-titanium">{j.provider} · {j.model}</td>
              <td className="pe-4">{j.variation_count}</td>
              <td className="pe-4">{j.cost_usd ? `$${Number(j.cost_usd).toFixed(2)}` : "—"}</td>
              <td className="max-w-xs truncate text-xs text-danger">{j.error ?? ""}</td>
            </tr>
          ))}
        </Table>
      </Section>

      <Section title="Vehicles & licensed imagery" action={withoutImages.length ? <ImportAllButton slugs={withoutImages} /> : null}>
        <p className="mb-4 text-xs text-mist">Photos are imported from Wikimedia Commons only when their licence allows commercial use (CC0, public domain, CC BY, CC BY-SA). Author, licence and source are stored per image and shown on the vehicle page. ShareAlike images are display-only (not used as AI input).</p>
        <Table head={["Vehicle", "Capability", "Images", "Actions"]}>
          {vehicles.map((v) => (
            <tr key={v.id} className="border-t border-white/6 align-top">
              <td className="py-2.5 pe-4"><Link href={`/vehicles/${v.slug}`} className="hover:text-champagne-soft">{v.manufacturer.name} {v.model} {v.year}</Link>{v.isSample && <span className="ms-2 text-[11px] text-warning">sample</span>}</td>
              <td className="pe-4 text-titanium">L{v.capability}</td>
              <td className="pe-4">
                {v.assets.length ? v.assets.map((a) => (
                  <div key={a.id} className="flex items-center gap-2 text-xs"><a href={a.sourceUrl} target="_blank" rel="noreferrer" className="max-w-48 truncate underline">{a.license.label}</a><AssetReview id={a.id} status="unreviewed" /></div>
                )) : <span className="text-xs text-mist">Illustration only</span>}
              </td>
              <td>{v.manufacturerSlug !== "virturo-studio" && <ImportImagesButton slug={v.slug} />}</td>
            </tr>
          ))}
        </Table>
      </Section>

      <Section title="Community moderation">
        {reports?.length ? (
          <Table head={["Reported", "Design", "Reason", ""]}>
            {reports.map((r) => (
              <tr key={r.id} className="border-t border-white/6">
                <td className="py-2 pe-4 text-mist">{relativeTime(r.created_at)}</td>
                <td className="pe-4"><Link href={`/d/${r.project_id}`} className="underline">Open</Link></td>
                <td className="pe-4 text-titanium">{r.reason}</td>
                <td><ReportActions id={r.id} /></td>
              </tr>
            ))}
          </Table>
        ) : <p className="text-sm text-titanium">No open reports.</p>}
      </Section>

      <Section title="Users">
        <Table head={["Name", "Joined", "Role"]}>
          {(profiles ?? []).map((p) => (
            <tr key={p.id} className="border-t border-white/6">
              <td className="py-2 pe-4">{p.display_name ?? "—"}</td>
              <td className="pe-4 text-mist">{relativeTime(p.created_at)}</td>
              <td><UserRow id={p.id} role={p.role} isSelf={p.id === auth.user!.id} /></td>
            </tr>
          ))}
        </Table>
      </Section>

      <Section title="Audit log">
        <ul className="space-y-1.5 text-xs text-titanium">
          {(audit ?? []).map((a) => <li key={a.id}><span className="text-mist">{relativeTime(a.created_at)}</span> · {a.action} · {a.entity} {a.entity_id}</li>)}
          {!audit?.length && <li className="text-mist">No admin actions yet.</li>}
        </ul>
      </Section>
    </Container>
  );
}

function daysAgoIso(days: number) {
  return new Date(Date.now() - days * 864e5).toISOString();
}

function Stat({ label, value, sub }: { label: string; value: string | number; sub?: string }) {
  return <div className="rounded-2xl border border-white/8 bg-graphite/40 p-5"><p className="text-xs uppercase tracking-[0.14em] text-mist">{label}</p><p className="mt-2 font-display text-3xl">{value}</p>{sub && <p className="text-xs text-mist">{sub}</p>}</div>;
}
function Section({ title, action, children }: { title: string; action?: React.ReactNode; children: React.ReactNode }) {
  return <section className="mt-10"><div className="mb-4 flex flex-wrap items-center justify-between gap-3"><h2 className="font-display text-xl font-semibold">{title}</h2>{action}</div><div className="overflow-x-auto rounded-2xl border border-white/8 bg-graphite/30 p-4">{children}</div></section>;
}
function Table({ head, children }: { head: string[]; children: React.ReactNode }) {
  return <table className="w-full text-start text-sm"><thead><tr>{head.map((h) => <th key={h} className="pb-2 pe-4 text-start text-xs font-medium uppercase tracking-[0.12em] text-mist">{h}</th>)}</tr></thead><tbody>{children}</tbody></table>;
}
