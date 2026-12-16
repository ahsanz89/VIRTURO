/**
 * IMAGIN.studio car-image CDN: renders of real production models from any angle, used for the
 * 360° spinner. Images must be requested live from their CDN (their terms forbid caching,
 * redistributing or modifying them), so they are never stored or sent to AI models.
 * Docs: https://docs.imagin.studio
 */
export const imaginKey = () => process.env.NEXT_PUBLIC_IMAGIN_CUSTOMER_KEY ?? "";
export const imaginPremiumSpin = () => process.env.NEXT_PUBLIC_IMAGIN_SPIN === "premium";

/** Standard angles in clockwise order around the car (available on all plans). */
export const STANDARD_ANGLES = ["01", "05", "09", "13", "17", "21", "23", "25", "27", "29"];
/** Premium 360° spin: 32 frames, angle 200–231. */
export const PREMIUM_ANGLES = Array.from({ length: 32 }, (_, i) => String(200 + i));

const MODEL_OVERRIDES: Record<string, string> = {
  "Hilux Revo Rocco": "hilux", "Land Cruiser": "land-cruiser", "G-Class": "g-class", "300 SL Gullwing": "300-sl",
  "Ranger Raptor": "ranger", "Model Y": "model-y", "Civic Type R": "civic", "Ioniq 5": "ioniq-5", "FH Electric": "fh",
  "ID. Buzz": "id-buzz", "Golf GTI": "golf", "Panigale V4": "panigale", "R 1300 GS": "r-1300-gs", "Super R": "super",
};

export function imaginParams(maker: string, model: string, year: number) {
  const make = maker.toLowerCase().replace(/\s+/g, "-");
  const modelFamily = MODEL_OVERRIDES[model] ?? model.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return { make, modelFamily, modelYear: String(year) };
}

export function imaginUrl(p: { make: string; modelFamily: string; modelYear: string }, angle: string, extra: Record<string, string> = {}) {
  const q = new URLSearchParams({ customer: imaginKey(), ...p, angle, zoomType: "fullscreen", width: "1600", ...extra });
  return `https://cdn.imagin.studio/getImage?${q}`;
}
