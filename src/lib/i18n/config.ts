export const LOCALES = ["en", "ur", "ar"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "en";
export const RTL_LOCALES: Locale[] = ["ur", "ar"];
export const LOCALE_COOKIE = "virturo_locale";
export const LOCALE_LABELS: Record<Locale, { native: string; english: string; status: "complete" | "preview" }> = {
  en: { native: "English", english: "English", status: "complete" },
  ur: { native: "اردو", english: "Urdu", status: "preview" },
  ar: { native: "العربية", english: "Arabic", status: "preview" },
};
export const isLocale = (v: unknown): v is Locale => LOCALES.includes(v as Locale);
export const dirFor = (l: Locale) => (RTL_LOCALES.includes(l) ? "rtl" : "ltr");
