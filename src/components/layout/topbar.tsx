"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Languages, Menu, Moon, Search, Sun } from "lucide-react";
import { CitySelector } from "@/components/layout/city-selector";
import { NotificationCenter } from "@/components/layout/notification-center";
import { BrandMark } from "@/components/shared/brand-mark";
import { DataModeSwitch } from "@/components/shared/data-mode";
import { Tip } from "@/components/ui/tooltip";
import { ALL_NAV, isNavActive } from "@/lib/navigation";
import { useSystemPrefersDark } from "@/hooks/use-system-theme";
import { useTranslation } from "@/i18n/useTranslation";
import { useAppStore } from "@/store/app-store";

export function Topbar({
  onOpenSearch,
  onOpenMenu,
}: {
  onOpenSearch: () => void;
  onOpenMenu: () => void;
}) {
  const { t, language } = useTranslation();
  const pathname = usePathname();
  const theme = useAppStore((state) => state.theme);
  const setTheme = useAppStore((state) => state.setTheme);
  const setLanguage = useAppStore((state) => state.setLanguage);
  const systemDark = useSystemPrefersDark();
  const shortcut = "Ctrl K";

  const resolvedTheme = theme === "system" ? (systemDark ? "dark" : "light") : theme;
  const activeItem = ALL_NAV.find((item) => isNavActive(pathname, item.href));

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-2 border-b border-line bg-canvas/88 px-3 backdrop-blur-xl sm:gap-3 sm:px-5 lg:px-8">
      <Link href="/" className="flex items-center gap-2 rounded-xl lg:hidden">
        <BrandMark size={30} />
        <span className="font-display text-[18px] leading-none font-bold tracking-[-0.03em] text-ink">
          CityPulse
        </span>
      </Link>

      <div className="hidden min-w-0 items-center gap-2.5 lg:flex">
        <CitySelector />
        {activeItem ? (
          <>
            <span className="text-faint" aria-hidden="true">
              /
            </span>
            <span className="truncate text-[13px] font-medium text-muted">{t(activeItem.labelKey)}</span>
          </>
        ) : null}
      </div>

      <div className="ml-auto flex items-center gap-1 sm:gap-1.5">
        <button
          type="button"
          onClick={onOpenSearch}
          data-testid="global-search-trigger"
          className="hidden h-10 w-44 items-center gap-2 rounded-xl border border-line bg-surface-2 px-3 text-left text-[13px] text-muted transition-colors hover:border-line-strong hover:bg-surface-3 md:flex xl:w-64"
        >
          <span className="sr-only">{t("shell.searchLabel")}: </span>
          <Search aria-hidden="true" className="size-4 shrink-0" />
          <span className="min-w-0 flex-1 truncate">{t("shell.searchPlaceholder")}</span>
          <kbd className="rounded-md border border-line bg-surface px-1.5 py-0.5 font-sans text-[10px] text-faint">
            {shortcut}
          </kbd>
        </button>
        <button
          type="button"
          onClick={onOpenSearch}
          aria-label={t("shell.searchLabel")}
          className="flex size-11 items-center justify-center rounded-xl text-muted transition-colors hover:bg-surface-2 hover:text-ink md:hidden"
        >
          <Search aria-hidden="true" className="size-[19px]" />
        </button>

        <div className="hidden xl:block">
          <DataModeSwitch />
        </div>

        <NotificationCenter />

        <Tip content={t("shell.language")}>
          <button
            type="button"
            onClick={() => setLanguage(language === "en" ? "bn" : "en")}
            aria-label={t("shell.language")}
            data-testid="language-toggle"
            className="hidden size-11 items-center justify-center rounded-xl text-muted transition-colors hover:bg-surface-2 hover:text-ink sm:flex"
          >
            <Languages aria-hidden="true" className="size-[18px]" />
          </button>
        </Tip>

        <Tip content={t("shell.theme")}>
          <button
            type="button"
            onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
            aria-label={t("shell.theme")}
            data-testid="theme-toggle"
            className="hidden size-11 items-center justify-center rounded-xl text-muted transition-colors hover:bg-surface-2 hover:text-ink sm:flex"
          >
            {resolvedTheme === "dark" ? (
              <Sun aria-hidden="true" className="size-[18px]" />
            ) : (
              <Moon aria-hidden="true" className="size-[18px]" />
            )}
          </button>
        </Tip>

        <button
          type="button"
          onClick={onOpenMenu}
          aria-label={t("nav.more")}
          className="flex size-11 items-center justify-center rounded-xl text-muted transition-colors hover:bg-surface-2 hover:text-ink lg:hidden"
        >
          <Menu aria-hidden="true" className="size-5" />
        </button>
      </div>
    </header>
  );
}
