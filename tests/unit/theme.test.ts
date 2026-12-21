import { describe, expect, it } from "vitest";
import { applyDocumentPreferences, resolveTheme, THEME_BOOTSTRAP_SCRIPT } from "@/lib/theme";

describe("theme helpers", () => {
  it("resolves explicit and system theme preferences", () => {
    expect(resolveTheme("dark", false)).toBe("dark");
    expect(resolveTheme("light", true)).toBe("light");
    expect(resolveTheme("system", true)).toBe("dark");
    expect(resolveTheme("system", false)).toBe("light");
  });

  it("applies theme, language, and reduced-motion attributes to a root element", () => {
    const root = document.createElement("html");
    applyDocumentPreferences({ theme: "light", language: "bn", reducedMotion: true, root });
    expect(root.dataset.theme).toBe("light");
    expect(root.lang).toBe("bn");
    expect(root.dataset.reducedMotion).toBe("true");
    expect(root.style.colorScheme).toBe("light");

    applyDocumentPreferences({ theme: "dark", language: "en", reducedMotion: false, root });
    expect(root.dataset.theme).toBe("dark");
    expect(root.lang).toBe("en");
    expect(root.dataset.reducedMotion).toBeUndefined();
  });

  it("ships a bootstrap script that reads the persisted preferences key", () => {
    expect(THEME_BOOTSTRAP_SCRIPT).toContain("citypulse-preferences");
    expect(THEME_BOOTSTRAP_SCRIPT).toContain("prefers-color-scheme: dark");
    expect(THEME_BOOTSTRAP_SCRIPT).toContain("dataset.theme");
  });
});
