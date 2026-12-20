"use client";

import { useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Languages, Settings } from "lucide-react";
import { Sheet } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { CitySelector } from "@/components/layout/city-selector";
import { NavIcon } from "@/components/layout/nav-icon";
import { DataModeSwitch } from "@/components/shared/data-mode";
import { CITY_NAV, WORKSPACE_NAV, isNavActive } from "@/lib/navigation";
import { useTranslation } from "@/i18n/useTranslation";
import { useAppStore } from "@/store/app-store";
import { cn } from "@/lib/utils";

export function MobileMenu({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { t, language } = useTranslation();
  const pathname = usePathname();
  const setLanguage = useAppStore((state) => state.setLanguage);
  const dataMode = useAppStore((state) => state.dataMode);

  useEffect(() => {
    onOpenChange(false);
  }, [pathname, onOpenChange]);

  const renderLinks = (items: typeof CITY_NAV) => (
    <ul className="space-y-0.5">
      {items.map((item) => {
        const active = isNavActive(pathname, item.href);
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              onClick={() => onOpenChange(false)}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors",
                active ? "bg-accent-soft font-semibold text-ink" : "text-muted hover:bg-surface-2 hover:text-ink",
              )}
            >
              <NavIcon name={item.icon} className={cn("size-[18px]", active ? "text-accent" : "text-faint")} />
              <span className="min-w-0 flex-1">
                <span className="block">{t(item.labelKey)}</span>
                <span className="block text-[11px] font-normal text-faint">{t(item.descriptionKey)}</span>
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );

  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      title={t("nav.moreTitle")}
      side="left"
      closeLabel={t("nav.closeMenu")}
    >
      <div className="space-y-5 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CitySelector compact />
          <div className="flex items-center gap-1.5">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setLanguage(language === "en" ? "bn" : "en")}
              icon={<Languages aria-hidden="true" className="size-4" />}
            >
              {language === "en" ? t("shell.switchToBn") : t("shell.switchToEn")}
            </Button>
            <Link
              href="/settings"
              onClick={() => onOpenChange(false)}
              aria-label={t("nav.settings")}
              className="flex size-9 items-center justify-center rounded-lg border border-line bg-surface-2 text-muted hover:text-ink"
            >
              <Settings aria-hidden="true" className="size-4" />
            </Link>
          </div>
        </div>

        <div className="rounded-2xl border border-line bg-surface-2/60 p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[13px] font-medium text-ink">{t("mode.label")}</span>
            <DataModeSwitch />
          </div>
          <p className="mt-2 text-xs leading-relaxed text-muted">
            {dataMode === "demo" ? t("mode.demoBanner") : t("mode.liveBanner")}
          </p>
        </div>

        <div>
          <p className="px-3 pb-1.5 text-[10.5px] font-semibold tracking-[0.12em] text-faint uppercase">
            {t("nav.city")}
          </p>
          {renderLinks(CITY_NAV)}
        </div>
        <div>
          <p className="px-3 pb-1.5 text-[10.5px] font-semibold tracking-[0.12em] text-faint uppercase">
            {t("nav.workspace")}
          </p>
          {renderLinks(WORKSPACE_NAV)}
        </div>
      </div>
    </Sheet>
  );
}
