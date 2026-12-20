"use client";

import { useMemo } from "react";
import Link from "next/link";
import { ArrowUpRight, MapPin } from "lucide-react";
import { DataStatusBadge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { Panel } from "@/components/ui/panel";
import { getDemoPlaces } from "@/data/demo/nearby";
import { useTranslation } from "@/i18n/useTranslation";
import { formatDistance } from "@/lib/format";
import { haversineKm } from "@/lib/geo";
import { getPlaceCategoryMeta } from "@/lib/places";
import { useAppStore } from "@/store/app-store";

const SHAHBAGH: [number, number] = [90.3956, 23.7389];

export function NearbyWidget({ compact }: { compact: boolean }) {
  const { t, language } = useTranslation();
  const dataMode = useAppStore((state) => state.dataMode);
  const distanceUnit = useAppStore((state) => state.distanceUnit);

  const places = useMemo(
    () =>
      getDemoPlaces()
        .map((place) => ({ place, distanceKm: haversineKm(SHAHBAGH, place.coordinates) }))
        .sort((a, b) => a.distanceKm - b.distanceKm)
        .slice(0, compact ? 3 : 4),
    [compact],
  );

  return (
    <Panel
      className="h-full"
      title={t("dash.nearbyTitle")}
      description={dataMode === "demo" ? t("dash.nearbyDescDemo") : t("dash.nearbyDescLive")}
      action={
        <Link href="/nearby" className={buttonClasses("ghost", "sm")}>
          {t("common.viewAll")}
          <ArrowUpRight aria-hidden="true" className="size-3.5" />
        </Link>
      }
    >
      {dataMode === "live" ? (
        <div className="flex h-full min-h-40 flex-col justify-between gap-3">
          <div className="rounded-2xl border border-dashed border-line-strong bg-surface-2/40 px-4 py-4">
            <span className="mb-2.5 flex size-9 items-center justify-center rounded-xl bg-teal-soft text-teal">
              <MapPin aria-hidden="true" className="size-4" />
            </span>
            <p className="text-[13px] font-semibold text-ink">{t("dash.nearbyLiveTitle")}</p>
            <p className="mt-1 text-[12px] leading-relaxed text-muted">{t("dash.nearbyLiveBody")}</p>
          </div>
          <Link href="/nearby" className={buttonClasses("primary", "sm", "w-full")}>
            {t("nearby.findButton")}
            <ArrowUpRight aria-hidden="true" className="size-3.5" />
          </Link>
        </div>
      ) : (
        <>
          <div className="mb-2 flex items-center justify-between gap-2">
            <span className="text-[11px] text-muted">{t("dash.nearbyAround")}</span>
            <DataStatusBadge status="simulated" compact />
          </div>
          <ul className="space-y-0.5">
            {places.map(({ place, distanceKm }) => {
              const meta = getPlaceCategoryMeta(place.category);
              return (
                <li key={place.id}>
                  <Link
                    href={`/nearby?category=${place.category}`}
                    className="flex items-center gap-2.5 rounded-xl px-1.5 py-2.5 transition-colors hover:bg-surface-2"
                  >
                    <span
                      aria-hidden="true"
                      className="size-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: meta.color }}
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] font-medium text-ink">{place.name}</span>
                      <span className="block truncate text-[11px] text-muted">
                        {language === "bn" ? meta.labelBn : meta.label} · {place.area}
                      </span>
                    </span>
                    <span className="shrink-0 text-[11px] font-medium text-muted tabular">
                      {formatDistance(distanceKm, distanceUnit, language)}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
          <p className="mt-3 border-t border-line pt-3 text-[11px] leading-relaxed text-faint">
            {t("dash.nearbyNote")}
          </p>
        </>
      )}
    </Panel>
  );
}
