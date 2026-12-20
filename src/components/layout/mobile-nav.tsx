"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { MoreHorizontal } from "lucide-react";
import { NavIcon } from "@/components/layout/nav-icon";
import { MOBILE_PRIMARY_NAV, isNavActive } from "@/lib/navigation";
import { useTranslation } from "@/i18n/useTranslation";
import { cn } from "@/lib/utils";
import { useAppStore } from "@/store/app-store";

export function MobileNav({ onOpenMenu }: { onOpenMenu: () => void }) {
  const { t } = useTranslation();
  const pathname = usePathname();
  const dataMode = useAppStore((state) => state.dataMode);

  return (
    <nav
      aria-label={t("shell.navLabel")}
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_30px_rgba(0,0,0,0.12)] backdrop-blur-xl lg:hidden"
    >
      <ul className="grid grid-cols-5">
        {MOBILE_PRIMARY_NAV.map((item) => {
          const active = isNavActive(pathname, item.href);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex h-[58px] flex-col items-center justify-center gap-1 text-[10.5px] font-medium transition-colors",
                  active ? "text-ink" : "text-muted",
                )}
              >
                <span
                  className={cn(
                    "flex h-7 w-11 items-center justify-center rounded-full transition-colors",
                    active ? "bg-accent-soft text-accent" : "text-muted",
                  )}
                >
                  <NavIcon name={item.icon} className="size-[19px]" />
                </span>
                <span className="leading-none">{t(item.labelKey)}</span>
              </Link>
            </li>
          );
        })}
        <li>
          <button
            type="button"
            onClick={onOpenMenu}
            className="relative flex h-[58px] w-full flex-col items-center justify-center gap-1 text-[10.5px] font-medium text-muted"
          >
            <span className="relative flex h-7 w-11 items-center justify-center rounded-full">
              <MoreHorizontal aria-hidden="true" className="size-[19px]" />
              {dataMode === "live" ? null : (
                <span
                  aria-hidden="true"
                  className="absolute top-0.5 right-2.5 size-1.5 rounded-full bg-accent"
                />
              )}
            </span>
            <span className="leading-none">{t("nav.more")}</span>
          </button>
        </li>
      </ul>
    </nav>
  );
}
