"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { Sidebar } from "@/components/layout/sidebar";
import { Topbar } from "@/components/layout/topbar";
import { MobileNav } from "@/components/layout/mobile-nav";
import { MobileMenu } from "@/components/layout/mobile-menu";
import { GlobalSearch } from "@/components/layout/global-search";
import { DataModeBanner } from "@/components/shared/data-mode";
import { OfflineBanner } from "@/components/ui/states";
import { useOnlineStatus } from "@/hooks/use-online-status";
import { useTranslation } from "@/i18n/useTranslation";
import { useAppStore } from "@/store/app-store";

export function AppShell({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const pathname = usePathname();
  const online = useOnlineStatus();
  const dataMode = useAppStore((state) => state.dataMode);
  const [searchOpen, setSearchOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const closeMenu = useCallback(() => setMenuOpen(false), []);
  const openMenu = useCallback(() => setMenuOpen(true), []);
  const openSearch = useCallback(() => setSearchOpen(true), []);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen((current) => !current);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <div className="min-h-dvh bg-canvas lg:grid lg:grid-cols-[248px_minmax(0,1fr)]">
      <a
        href="#main-content"
        className="sr-only-focusable fixed top-3 left-3 z-[100] rounded-xl bg-accent px-4 py-2 text-sm font-semibold text-accent-ink shadow-lg"
      >
        {t("a11y.skipToContent")}
      </a>

      <Sidebar />

      <div className="flex min-h-dvh min-w-0 flex-col lg:col-start-2">
        <Topbar onOpenSearch={openSearch} onOpenMenu={openMenu} />
        {!online ? <OfflineBanner /> : null}
        <DataModeBanner />

        <main
          id="main-content"
          tabIndex={-1}
          className="flex-1 px-4 pt-5 pb-28 focus:outline-none sm:px-6 lg:px-8 lg:pt-7 lg:pb-10"
        >
          <div key={pathname} className="page-enter mx-auto w-full max-w-[1480px]">
            {children}
          </div>
        </main>

        <footer className="mx-auto flex w-full max-w-[1480px] flex-col gap-1.5 border-t border-line px-4 pt-5 pb-28 text-[11px] text-faint sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8 lg:pb-6">
          <p>
            CityPulse · {t("app.tagline")} · {dataMode === "demo" ? t("status.simulated") : t("status.liveData")}
          </p>
          <p>Open-Meteo · © OpenStreetMap contributors · OpenFreeMap · CARTO</p>
        </footer>
      </div>

      <MobileNav onOpenMenu={openMenu} />
      <MobileMenu open={menuOpen} onOpenChange={closeMenu} />
      <GlobalSearch open={searchOpen} onOpenChange={setSearchOpen} />
    </div>
  );
}
