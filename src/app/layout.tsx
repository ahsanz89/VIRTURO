import type { Metadata, Viewport } from "next";
import "./globals.css";
import { getI18n } from "@/lib/i18n/server";
import { dirFor } from "@/lib/i18n/config";
import { I18nProvider } from "@/lib/i18n/client";
import { env } from "@/lib/env";

export const metadata: Metadata = {
  metadataBase: new URL(env.siteUrl),
  title: { default: "VIRTURO — Imagine Beyond the Original", template: "%s · VIRTURO" },
  description: "Discover vehicles from around the world. Transform existing designs or create entirely new vehicle concepts using AI.",
  openGraph: { title: "VIRTURO", description: "The AI-powered world of vehicle imagination.", type: "website" },
};

export const viewport: Viewport = { themeColor: "#101318", width: "device-width", initialScale: 1 };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { locale, m } = await getI18n();
  return (
    <html lang={locale} dir={dirFor(locale)} className="h-full">
      <body className="flex min-h-full flex-col">
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-champagne focus:px-4 focus:py-2 focus:text-midnight">Skip to content</a>
        <I18nProvider locale={locale} m={m}>{children}</I18nProvider>
      </body>
    </html>
  );
}
