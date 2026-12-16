/**
 * Shared domain types. These mirror the database schema in supabase/migrations and are the
 * contract for the /api/v1 endpoints that future iOS and Android apps will call.
 */

export type CategorySlug =
  | "cars"
  | "suvs"
  | "pickups"
  | "motorcycles"
  | "electric"
  | "classic"
  | "sports"
  | "luxury"
  | "trucks"
  | "buses"
  | "vans"
  | "rv";

export type BodyStyle =
  | "sedan"
  | "hatch"
  | "wagon"
  | "suv"
  | "pickup"
  | "coupe"
  | "supercar"
  | "van"
  | "bus"
  | "truck"
  | "motorcycle"
  | "classic"
  | "rv";

export type Powertrain = "petrol" | "diesel" | "hybrid" | "plug-in hybrid" | "electric";

export type Confidence = "verified" | "estimated" | "unknown";

/** Experience levels from the product spec. The UI reads this; it never guesses. */
export type CapabilityLevel = 1 | 2 | 3 | 4 | 5;

export type AssetKind = "photo" | "render" | "ai-concept" | "illustration" | "model-3d";

export type PermittedUse = "display" | "ai-reference" | "download";

export interface License {
  /** SPDX-style short name, e.g. "CC0-1.0", "CC-BY-4.0", "CC-BY-SA-4.0", "original", "proprietary" */
  code: string;
  label: string;
  url?: string;
  requiresAttribution: boolean;
  commercialUse: boolean;
  derivatives: boolean;
}

export interface VehicleAsset {
  id: string;
  kind: AssetKind;
  url: string;
  angle?: "front" | "rear" | "side" | "front-3q" | "rear-3q" | "top" | "interior" | "detail";
  width?: number;
  height?: number;
  author?: string;
  sourceName: string;
  sourceUrl?: string;
  license: License;
  permittedUses: PermittedUse[];
}

export interface Spec {
  label: string;
  value: string;
  confidence: Confidence;
  source?: string;
}

export interface Vehicle3DModel {
  url: string;
  format: "glb";
  sizeBytes: number;
  license: License;
  author: string;
  sourceUrl: string;
  /** Mesh/material names that can be repainted, mapped in admin. */
  paintableMaterials?: string[];
  cameraPresets?: { name: string; position: [number, number, number] }[];
}

export interface Manufacturer {
  slug: string;
  name: string;
  country: string;
  founded?: number;
  summary: string;
}

export interface Category {
  slug: CategorySlug;
  name: string;
  blurb: string;
}

export interface Vehicle {
  id: string;
  slug: string;
  manufacturerSlug: string;
  model: string;
  year: number;
  trim?: string;
  categories: CategorySlug[];
  bodyStyle: BodyStyle;
  powertrain: Powertrain;
  markets: string[];
  priceBand?: "$" | "$$" | "$$$" | "$$$$";
  summary: string;
  designHighlights: string[];
  specs: Spec[];
  /** Base paint used by the illustration and as the Studio's starting colour. */
  paintHex: string;
  capability: CapabilityLevel;
  model3d?: Vehicle3DModel;
  assets: VehicleAsset[];
  isSample: boolean;
  featured?: boolean;
  trending?: boolean;
  createdAt: string;
}

export interface VehicleWithMaker extends Vehicle {
  manufacturer: Manufacturer;
}

/* ---------- Studio / designs ---------- */

export type StudioMode = "transform" | "imagine";

export type BodyMode = "original" | "integrated" | "enclosed";

export type PaintFinish =
  | "gloss"
  | "matte"
  | "satin"
  | "metallic"
  | "pearl"
  | "chrome"
  | "brushed metal"
  | "carbon fiber"
  | "color shifting";

export type ViewAngle = "front-3q" | "side" | "rear-3q" | "front" | "rear" | "interior" | "top";

/** The structured interpretation of a user's request. Stored with every version. */
export interface TransformationPlan {
  mode: StudioMode;
  baseVehicle?: { slug: string; name: string; bodyStyle: BodyStyle; category: CategorySlug };
  targetCategory?: string;
  summary: string;
  body: { mode: BodyMode; changes: string[] };
  paint: { hex?: string; colorName?: string; finish?: PaintFinish; accents?: string; twoTone?: string } | null;
  interior: string[];
  accessories: string[];
  proportions: string[];
  style: string[];
  preserve: string[];
  view: ViewAngle;
  environment: string;
  originalPrompt: string;
}

export type JobStatus = "queued" | "running" | "completed" | "failed" | "canceled";

export type OutputType = "ai-concept" | "interactive-3d" | "editable-3d" | "ai-3d" | "demo";

/** Credit for a ShareAlike photo an AI concept was edited from; the concept inherits its licence. */
export interface SourceCredit {
  author?: string;
  license: string;
  licenseUrl?: string;
  sourceUrl?: string;
}

export interface DesignAsset {
  id: string;
  url: string;
  width?: number;
  height?: number;
  outputType: OutputType;
  basedOn?: SourceCredit;
}

export interface DesignVersion {
  id: string;
  projectId: string;
  parentVersionId: string | null;
  label: string;
  prompt: string;
  plan: TransformationPlan;
  provider: string;
  model: string;
  status: JobStatus;
  error?: string | null;
  assets: DesignAsset[];
  selectedAssetId?: string | null;
  costUsd?: number | null;
  createdAt: string;
}

export type Visibility = "private" | "link" | "public";

export interface DesignProject {
  id: string;
  ownerId: string;
  title: string;
  notes?: string | null;
  mode: StudioMode;
  baseVehicleSlug?: string | null;
  visibility: Visibility;
  isFavorite: boolean;
  coverUrl?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ReferenceImage {
  id: string;
  url: string;
  name: string;
  createdAt: string;
}
