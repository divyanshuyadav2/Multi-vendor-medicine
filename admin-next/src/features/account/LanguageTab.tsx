"use client";

import { Check } from "lucide-react";
import { LANGUAGES, useLanguage, useT } from "@/core/i18n";
import {
  isSkipped,
  saveSkipPrefs,
  setAllSkipped,
  SKIP_PAGES,
  useSkipPrefs,
} from "@/shared/list/skipTranslate";
import { Checkbox } from "@/shared/ui/Checkbox";
import { cn } from "@/shared/utils/cn";

/** Language Settings: the language of the admin's own text. It changes at once, with no reload. */
export function LanguageTab() {
  const t = useT();
  const { lang, setLanguage } = useLanguage();
  const prefs = useSkipPrefs();
  const all = SKIP_PAGES.every((p) => isSkipped(prefs, p.key));
  return (
    <div className="space-y-8">
      <section>
        <h3 className="text-base font-semibold">{t("Language Settings")}</h3>
        <p className="mb-4 text-sm text-muted">{t("Select your preferred language")}</p>
        <div className="grid max-w-md gap-3">
          {LANGUAGES.map((l) => (
            <button
              key={l.code}
              type="button"
              aria-pressed={lang === l.code}
              onClick={() => setLanguage(l.code)}
              className={cn(
                "flex items-center gap-3 rounded-md border p-3 text-left",
                lang === l.code
                  ? "border-primary bg-primary/10"
                  : "border-border hover:bg-surface-muted",
              )}
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- a small fixed flag */}
              <img
                src={l.flag}
                alt=""
                width={45}
                height={30}
                className="h-[30px] w-[45px] object-cover"
              />
              <span className="flex-1">{l.name}</span>
              {lang === l.code && <Check className="size-4 text-primary" aria-hidden />}
            </button>
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <div>
          <h3 className="text-base font-semibold">{t("Skip Translation for List Values")}</h3>
          <p className="text-sm text-muted">
            {t(
              "Checked pages keep list field values (names, etc.) in original language. Page labels still translate.",
            )}
          </p>
          <p className="text-xs text-muted">
            {t("If language is already switched, reload the page after changing these options.")}
          </p>
        </div>
        <Checkbox
          label={t("Select All Lists")}
          checked={all}
          onChange={(e) => setAllSkipped(e.target.checked)}
        />
        <div className="grid gap-2 rounded-md bg-surface-muted p-4 sm:grid-cols-2 lg:grid-cols-3">
          {SKIP_PAGES.map((p) => (
            <Checkbox
              key={p.key}
              label={t(p.label)}
              checked={isSkipped(prefs, p.key)}
              onChange={(e) => saveSkipPrefs({ ...prefs, [p.key]: e.target.checked })}
            />
          ))}
        </div>
      </section>
    </div>
  );
}
