import type { Language } from "@/i18n/dictionaries";
import type { ThemePreference } from "@/store/app-store";

export type ResolvedTheme = "dark" | "light";

export function resolveTheme(
  theme: ThemePreference,
  systemPrefersDark: boolean,
): ResolvedTheme {
  if (theme === "system") return systemPrefersDark ? "dark" : "light";
  return theme;
}

export function applyDocumentPreferences({
  theme,
  language,
  reducedMotion,
  root = document.documentElement,
}: {
  theme: ResolvedTheme;
  language: Language;
  reducedMotion: boolean;
  root?: HTMLElement;
}): void {
  root.dataset.theme = theme;
  root.lang = language;
  root.style.colorScheme = theme;
  if (reducedMotion) {
    root.dataset.reducedMotion = "true";
  } else {
    delete root.dataset.reducedMotion;
  }
}

export const THEME_BOOTSTRAP_SCRIPT = `(function(){try{var raw=localStorage.getItem('citypulse-preferences');var parsed=raw?JSON.parse(raw):null;var s=parsed&&parsed.state?parsed.state:{};var pref=s.theme||'dark';var dark=pref==='dark'||(pref==='system'&&window.matchMedia('(prefers-color-scheme: dark)').matches);var root=document.documentElement;root.dataset.theme=dark?'dark':'light';root.style.colorScheme=dark?'dark':'light';if(s.language)root.lang=s.language;if(s.reducedMotion)root.dataset.reducedMotion='true';}catch(e){document.documentElement.dataset.theme='dark';}})();`;
