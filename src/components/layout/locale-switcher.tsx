"use client";
import { useTransition } from "react";
import { Globe } from "lucide-react";
import { setLocale } from "@/app/actions";
import { LOCALES, LOCALE_LABELS } from "@/lib/i18n/config";
import { useI18n } from "@/lib/i18n/client";

export function LocaleSwitcher({ compact }: { compact?: boolean }) {
  const { locale, m } = useI18n();
  const [pending, start] = useTransition();
  return (
    <label className="relative inline-flex items-center gap-2 text-sm text-titanium">
      <Globe className="size-4" aria-hidden />
      <span className="sr-only">{m.common.language}</span>
      <select
        value={locale}
        disabled={pending}
        onChange={(e) => start(() => setLocale(e.target.value))}
        className="cursor-pointer appearance-none bg-transparent pe-1 text-sm text-titanium outline-none hover:text-porcelain"
      >
        {LOCALES.map((l) => (
          <option key={l} value={l} className="bg-graphite">
            {LOCALE_LABELS[l].native}{!compact && LOCALE_LABELS[l].status === "preview" ? " (preview)" : ""}
          </option>
        ))}
      </select>
    </label>
  );
}
