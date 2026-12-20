"use client";

import { useCallback } from "react";
import { dictionaries, type Language, type TranslationKey } from "@/i18n/dictionaries";
import { useAppStore } from "@/store/app-store";

export function translate(
  language: Language,
  key: TranslationKey,
  vars?: Record<string, string | number>,
): string {
  const template = dictionaries[language][key] ?? dictionaries.en[key] ?? key;
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in vars ? String(vars[name]) : match,
  );
}

export function useTranslation() {
  const language = useAppStore((state) => state.language);
  const t = useCallback(
    (key: TranslationKey, vars?: Record<string, string | number>) =>
      translate(language, key, vars),
    [language],
  );
  return { t, language };
}
