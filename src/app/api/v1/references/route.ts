import { fail, ok, requireUser } from "@/lib/api/http";

const MAX_BYTES = 10 * 1024 * 1024;
const TYPES: Record<string, string> = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp" };

/** Magic-byte check so a renamed file can't pass as an image. */
function sniff(buf: Uint8Array): string | null {
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return "image/png";
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "image/jpeg";
  if (buf[0] === 0x52 && buf[1] === 0x49 && buf[2] === 0x46 && buf[3] === 0x46 && buf[8] === 0x57 && buf[9] === 0x45 && buf[10] === 0x42 && buf[11] === 0x50) return "image/webp";
  return null;
}

export async function GET(req: Request) {
  const r = await requireUser(req);
  if ("error" in r) return r.error;
  const { data } = await r.supabase.from("reference_images").select("*").eq("owner_id", r.user.id).order("created_at", { ascending: false }).limit(50);
  const { data: signed } = data?.length ? await r.supabase.storage.from("references").createSignedUrls(data.map((d) => d.storage_path), 3600) : { data: [] };
  return ok((data ?? []).map((d, i) => ({ id: d.id, name: d.name, createdAt: d.created_at, url: signed?.[i]?.signedUrl ?? null })));
}

export async function POST(req: Request) {
  const r = await requireUser(req);
  if ("error" in r) return r.error;
  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return fail(400, "no_file", "Attach an image file.");
  if (file.size > MAX_BYTES) return fail(413, "too_large", "Images must be 10 MB or smaller.");
  const buf = new Uint8Array(await file.arrayBuffer());
  const type = sniff(buf);
  if (!type || !TYPES[type]) return fail(415, "unsupported_type", "Use a PNG, JPEG or WebP image.");
  const id = crypto.randomUUID();
  const path = `${r.user.id}/${id}.${TYPES[type]}`;
  const { error: upErr } = await r.supabase.storage.from("references").upload(path, buf, { contentType: type });
  if (upErr) return fail(400, "upload_failed", upErr.message);
  const name = (file.name || "reference").slice(0, 120);
  const { data, error } = await r.supabase.from("reference_images").insert({ id, owner_id: r.user.id, storage_path: path, name }).select("*").single();
  if (error) return fail(400, "save_failed", error.message);
  const { data: signed } = await r.supabase.storage.from("references").createSignedUrl(path, 3600);
  return ok({ id: data.id, name, createdAt: data.created_at, url: signed?.signedUrl ?? null }, { status: 201 });
}
