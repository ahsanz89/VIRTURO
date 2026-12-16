import "server-only";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";
import type { DesignAsset, DesignVersion, SourceCredit, StudioMode, TransformationPlan, Visibility } from "@/lib/types";

/* eslint-disable @typescript-eslint/no-explicit-any */
type Supa = Awaited<ReturnType<typeof createClient>>;

export interface StoredAsset {
  id: string;
  path?: string; // object in the private "generations" bucket
  url?: string; // absolute URL (demo outputs only)
  width?: number;
  height?: number;
  outputType: DesignAsset["outputType"];
  basedOn?: SourceCredit;
}

export interface DesignListItem {
  id: string;
  title: string;
  mode: StudioMode;
  baseVehicleSlug: string | null;
  visibility: Visibility;
  isFavorite: boolean;
  coverUrl: string | null;
  coverType: DesignAsset["outputType"] | null;
  updatedAt: string;
  ownerName?: string | null;
  versionCount?: number;
}

const isUrl = (s: string) => /^(https?:)?\//.test(s);

/** Turns stored paths into short-lived signed URLs (1 hour). */
export async function signPaths(supabase: Supa, paths: string[]): Promise<Map<string, string>> {
  const unique = [...new Set(paths.filter((p) => p && !isUrl(p)))];
  const map = new Map<string, string>();
  if (!unique.length) return map;
  const { data } = await supabase.storage.from("generations").createSignedUrls(unique, 3600);
  data?.forEach((d) => d.signedUrl && d.path && map.set(d.path, d.signedUrl));
  return map;
}

export async function resolveAssets(supabase: Supa, assets: StoredAsset[]): Promise<DesignAsset[]> {
  const signed = await signPaths(supabase, assets.map((a) => a.path ?? ""));
  return assets
    .map((a) => ({ id: a.id, url: a.url ?? (a.path ? signed.get(a.path) ?? "" : ""), width: a.width, height: a.height, outputType: a.outputType, ...(a.basedOn ? { basedOn: a.basedOn } : {}) }))
    .filter((a) => a.url);
}

async function toListItems(supabase: Supa, rows: any[]): Promise<DesignListItem[]> {
  const signed = await signPaths(supabase, rows.map((r) => r.cover_path ?? ""));
  return rows.map((r) => ({
    id: r.id,
    title: r.title,
    mode: r.mode,
    baseVehicleSlug: r.base_vehicle_slug,
    visibility: r.visibility,
    isFavorite: r.is_favorite,
    coverUrl: r.cover_path ? (isUrl(r.cover_path) ? r.cover_path : signed.get(r.cover_path) ?? null) : null,
    coverType: r.cover_path ? (isUrl(r.cover_path) ? "demo" : "ai-concept") : null,
    updatedAt: r.updated_at,
    ownerName: r.profiles?.display_name ?? null,
    versionCount: r.design_versions?.[0]?.count,
  }));
}

export async function listPublicDesigns(limit = 24): Promise<DesignListItem[]> {
  if (!isSupabaseConfigured()) return [];
  const supabase = await createClient();
  const { data: rows } = await supabase
    .from("design_projects")
    .select("*")
    .eq("visibility", "public")
    .not("cover_path", "is", null)
    .order("updated_at", { ascending: false })
    .limit(limit);
  if (!rows?.length) return [];
  const { data: owners } = await supabase.from("profiles").select("id, display_name").in("id", [...new Set(rows.map((r) => r.owner_id))]);
  const withOwner = rows.map((r) => ({ ...r, profiles: owners?.find((o) => o.id === r.owner_id) }));
  return toListItems(supabase, withOwner);
}

export async function listMyDesigns(): Promise<DesignListItem[]> {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return [];
  const { data } = await supabase
    .from("design_projects")
    .select("*, design_versions(count)")
    .eq("owner_id", auth.user.id)
    .order("updated_at", { ascending: false })
    .limit(200);
  return toListItems(supabase, data ?? []);
}

export function mapVersion(r: any, assets: DesignAsset[]): DesignVersion {
  return {
    id: r.id,
    projectId: r.project_id,
    parentVersionId: r.parent_version_id,
    label: r.label,
    prompt: r.prompt,
    plan: r.plan as TransformationPlan,
    provider: r.provider,
    model: r.model,
    status: r.status,
    error: r.error,
    assets,
    selectedAssetId: r.selected_asset_id,
    costUsd: r.cost_usd,
    createdAt: r.created_at,
  };
}

export async function getProjectWithVersions(projectId: string) {
  const supabase = await createClient();
  const { data: project } = await supabase.from("design_projects").select("*").eq("id", projectId).maybeSingle();
  if (!project) return null;
  const { data: versions } = await supabase.from("design_versions").select("*").eq("project_id", projectId).order("created_at", { ascending: true });
  const allAssets = (versions ?? []).flatMap((v) => (v.assets as StoredAsset[]) ?? []);
  const signed = await signPaths(supabase, allAssets.map((a) => a.path ?? ""));
  const mapped = (versions ?? []).map((v) =>
    mapVersion(
      v,
      ((v.assets as StoredAsset[]) ?? [])
        .map((a) => ({ id: a.id, url: a.url ?? (a.path ? signed.get(a.path) ?? "" : ""), width: a.width, height: a.height, outputType: a.outputType, ...(a.basedOn ? { basedOn: a.basedOn } : {}) }))
        .filter((a) => a.url),
    ),
  );
  const { data: auth } = await supabase.auth.getUser();
  return {
    project: {
      id: project.id as string,
      title: project.title as string,
      notes: project.notes as string | null,
      mode: project.mode as StudioMode,
      baseVehicleSlug: project.base_vehicle_slug as string | null,
      visibility: project.visibility as Visibility,
      allowRemix: project.allow_remix as boolean,
      isFavorite: project.is_favorite as boolean,
      ownerId: project.owner_id as string,
      createdAt: project.created_at as string,
      updatedAt: project.updated_at as string,
    },
    versions: mapped,
    isOwner: auth.user?.id === project.owner_id,
  };
}
