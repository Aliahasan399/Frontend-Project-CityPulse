"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Bus, TrainFront } from "lucide-react";
import { Pill } from "@/components/ui/badge";
import { Button, buttonClasses } from "@/components/ui/button";
import { Panel } from "@/components/ui/panel";
import { getDemoTransitRoutes, getStopsForRoute } from "@/data/demo/transit";
import { useTranslation } from "@/i18n/useTranslation";
import { useAppStore } from "@/store/app-store";

export function TransitWidget({ compact }: { compact: boolean }) {
  const { t, language } = useTranslation();
  const dataMode = useAppStore((state) => state.dataMode);
  const setDataMode = useAppStore((state) => state.setDataMode);
  const [now] = useState(() => new Date());
  const routes = useMemo(() => getDemoTransitRoutes(now).slice(0, compact ? 3 : 4), [compact, now]);

  return (
    <Panel
      className="h-full"
      title={t("dash.transitTitle")}
      description={t("dash.transitDesc")}
      action={
        <Link href="/transit" className={buttonClasses("ghost", "sm")}>
          {t("common.viewAll")}
          <ArrowUpRight aria-hidden="true" className="size-3.5" />
        </Link>
      }
    >
      {dataMode === "live" ? (
        <div className="flex h-full min-h-44 flex-col items-center justify-center rounded-2xl border border-dashed border-line-strong bg-surface-2/40 px-5 py-6 text-center">
          <span className="mb-3 flex size-10 items-center justify-center rounded-2xl bg-surface-3 text-muted">
            <TrainFront aria-hidden="true" className="size-4" />
          </span>
          <p className="text-sm font-semibold text-ink">{t("dash.transitLiveTitle")}</p>
          <p className="mt-1 max-w-[38ch] text-[12px] leading-relaxed text-muted">{t("dash.transitLiveBody")}</p>
          <Button size="sm" className="mt-4" onClick={() => setDataMode("demo")}>
            {t("mode.useDemo")}
          </Button>
        </div>
      ) : (
        <>
          <div className="mb-2 flex flex-wrap items-center gap-1.5">
            <Pill tone="accent">{t("status.demoData")}</Pill>
            <Pill>{t("dash.transitNoLive")}</Pill>
          </div>
          <ul className="space-y-1">
            {routes.map((route) => {
              const stops = getStopsForRoute(route);
              return (
                <li key={route.id}>
                  <Link
                    href={`/transit/${route.id}`}
                    className="flex items-center gap-3 rounded-xl px-2 py-2.5 transition-colors hover:bg-surface-2"
                  >
                    <span
                      className="flex h-8 min-w-10 shrink-0 items-center justify-center rounded-lg px-2 font-display text-[11px] font-bold text-[#071213]"
                      style={{ backgroundColor: route.color }}
                    >
                      {route.code}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] font-medium text-ink">
                        {language === "bn" && route.nameBn ? route.nameBn : route.name}
                      </span>
                      <span className="mt-0.5 flex items-center gap-1.5 text-[11px] text-muted">
                        {route.mode === "metro" ? (
                          <TrainFront aria-hidden="true" className="size-3" />
                        ) : (
                          <Bus aria-hidden="true" className="size-3" />
                        )}
                        {t("dash.transitMeta", { stops: stops.length, headway: route.headwayMinutes })}
                      </span>
                    </span>
                    <ArrowUpRight aria-hidden="true" className="size-3.5 shrink-0 text-faint" />
                  </Link>
                </li>
              );
            })}
          </ul>
          <p className="mt-3 border-t border-line pt-3 text-[11px] leading-relaxed text-faint">
            {t("dash.transitNote")}
          </p>
        </>
      )}
    </Panel>
  );
}
