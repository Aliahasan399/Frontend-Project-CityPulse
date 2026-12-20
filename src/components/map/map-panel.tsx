"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { MapPinned, Settings2 } from "lucide-react";
import { buttonClasses } from "@/components/ui/button";
import { useTranslation } from "@/i18n/useTranslation";
import { useAppStore } from "@/store/app-store";
import { cn } from "@/lib/utils";
import type { CityMapProps } from "@/components/map/map-types";

const CityMap = dynamic(
  () => import("@/components/map/city-map").then((module) => module.CityMap),
  {
    ssr: false,
    loading: () => <MapLoading />,
  },
);

function MapLoading() {
  return (
    <div className="map-surface flex h-full min-h-64 w-full items-center justify-center rounded-[inherit]">
      <div className="flex items-center gap-2 rounded-full border border-line bg-surface/90 px-3.5 py-2 text-xs font-medium text-muted shadow-[var(--shadow-1)]">
        <span className="size-2 animate-pulse rounded-full bg-accent" aria-hidden="true" />
        Loading map…
      </div>
    </div>
  );
}

export function MapPanel({
  className,
  cooperativeGestures = true,
  ...props
}: CityMapProps & { cooperativeGestures?: boolean }) {
  const { t } = useTranslation();
  const lowData = useAppStore((state) => state.lowData);

  if (lowData) {
    return (
      <div
        className={cn(
          "map-surface flex h-full min-h-64 w-full flex-col items-center justify-center gap-3 rounded-[inherit] p-6 text-center",
          className,
        )}
      >
        <span className="flex size-12 items-center justify-center rounded-2xl bg-surface-2 text-muted">
          <MapPinned aria-hidden="true" className="size-5" />
        </span>
        <div>
          <p className="font-display text-base font-semibold text-ink">{t("map.pausedTitle")}</p>
          <p className="mx-auto mt-1 max-w-sm text-[13px] leading-relaxed text-muted">
            {t("map.pausedBody")}
          </p>
        </div>
        <Link href="/settings" className={buttonClasses("outline", "sm")}>
          <Settings2 aria-hidden="true" className="size-3.5" />
          {t("map.openSettings")}
        </Link>
      </div>
    );
  }

  return <CityMap {...props} cooperativeGestures={cooperativeGestures} className={className} />;
}
