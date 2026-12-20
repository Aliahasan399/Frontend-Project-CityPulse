"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { MapPin } from "lucide-react";
import { BrandMark } from "@/components/shared/brand-mark";
import { DataModeSwitch } from "@/components/shared/data-mode";
import { NavIcon } from "@/components/layout/nav-icon";
import { CITY_NAV, WORKSPACE_NAV, isNavActive } from "@/lib/navigation";
import { useTranslation } from "@/i18n/useTranslation";
import { useAppStore } from "@/store/app-store";
import { cn } from "@/lib/utils";

export function Sidebar() {
  const { t, language } = useTranslation();
  const pathname = usePathname();
  const dataMode = useAppStore((state) => state.dataMode);

  const renderGroup = (label: string, items: typeof CITY_NAV) => (
    <div>
      <p className="px-3 pb-1.5 text-[10.5px] font-semibold tracking-[0.12em] text-sidebar-muted/70 uppercase">
        {label}
      </p>
      <ul className="space-y-0.5">
        {items.map((item) => {
          const active = isNavActive(pathname, item.href);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative flex h-9 items-center gap-2.5 rounded-xl px-3 text-[13px] font-medium transition-colors duration-150",
                  active
                    ? "bg-sidebar-active text-sidebar-ink"
                    : "text-sidebar-muted hover:bg-white/[0.05] hover:text-sidebar-ink",
                )}
              >
                {active ? (
                  <span
                    aria-hidden="true"
                    className="absolute top-1/2 left-0 h-4 w-[3px] -translate-y-1/2 rounded-r-full bg-accent"
                  />
                ) : null}
                <NavIcon
                  name={item.icon}
                  className={cn("size-[17px] shrink-0", active ? "text-accent" : "text-sidebar-muted")}
                />
                <span className="truncate">{t(item.labelKey)}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );

  return (
    <aside className="sticky top-0 hidden h-dvh flex-col overflow-y-auto border-r border-sidebar-line bg-sidebar px-4 py-5 text-sidebar-ink lg:flex">
      <Link href="/" className="flex items-center gap-2.5 rounded-xl px-2 py-1">
        <BrandMark size={34} />
        <span className="min-w-0">
          <span className="block font-display text-[20px] leading-none font-bold tracking-[-0.03em] text-sidebar-ink">
            CityPulse
          </span>
          <span className="mt-1 block text-[10.5px] font-medium tracking-[0.02em] text-sidebar-muted">
            {t("shell.sidebarTagline")}
          </span>
        </span>
      </Link>

      <div className="mt-5 flex items-center gap-2.5 rounded-2xl border border-sidebar-line bg-white/[0.035] px-3 py-2.5">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent">
          <MapPin aria-hidden="true" className="size-4" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[13px] font-semibold text-sidebar-ink">
            {language === "bn" ? "ঢাকা, বাংলাদেশ" : "Dhaka, Bangladesh"}
          </span>
          <span className="block text-[11px] text-sidebar-muted">UTC+6 · 23.75°N, 90.40°E</span>
        </span>
      </div>

      <nav aria-label={t("shell.navLabel")} className="mt-5 flex-1 space-y-5">
        {renderGroup(t("nav.city"), CITY_NAV)}
        {renderGroup(t("nav.workspace"), WORKSPACE_NAV)}
      </nav>

      <div className="mt-5 space-y-3 border-t border-sidebar-line pt-4">
        <div className="rounded-2xl border border-sidebar-line bg-white/[0.035] p-3.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12px] font-semibold text-sidebar-ink">{t("mode.label")}</span>
            <span className="text-[10px] text-sidebar-muted">
              {dataMode === "demo" ? t("mode.demoShort") : t("mode.liveShort")}
            </span>
          </div>
          <DataModeSwitch className="mt-2 flex w-full" />
          <p className="mt-2 text-[11px] leading-relaxed text-sidebar-muted">
            {dataMode === "demo" ? t("status.simulated") : t("status.liveData")} ·{" "}
            {t("shell.footerNote")}
          </p>
        </div>
        <p className="px-1 text-[10.5px] leading-relaxed text-sidebar-muted/75">
          CityPulse · Dhaka city desk
        </p>
      </div>
    </aside>
  );
}
