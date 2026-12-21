"use client";

import Link from "next/link";
import { ArrowUpRight, CloudSun, Gauge, Siren, Wind } from "lucide-react";
import { DataStatusBadge } from "@/components/ui/badge";
import { getDemoTrafficCorridors, currentDhakaHour } from "@/data/demo/traffic";
import { useAirQuality } from "@/hooks/use-air-quality";
import { useIsHydrated } from "@/hooks/use-hydrated";
import { useLocalReports } from "@/hooks/use-local-data";
import { useWeather } from "@/hooks/use-weather";
import { useTranslation } from "@/i18n/useTranslation";
import { getAqiCategory } from "@/lib/air-quality";
import { formatNumber, formatTemperature, formatTime } from "@/lib/format";
import { averageIndex, readingFromCorridor } from "@/lib/traffic";
import { getWeatherConditionInfo } from "@/lib/weather";
import { useAppStore } from "@/store/app-store";

export function PulseStrip() {
  const { t, language } = useTranslation();
  const dataMode = useAppStore((state) => state.dataMode);
  const temperatureUnit = useAppStore((state) => state.temperatureUnit);
  const weather = useWeather();
  const air = useAirQuality();
  const reports = useLocalReports();
  const hydrated = useIsHydrated();

  const now = hydrated
    ? weather.data
      ? new Date(weather.data.retrievedAt)
      : new Date()
    : new Date(0);
  const corridors = getDemoTrafficCorridors(now);
  const hour = hydrated ? currentDhakaHour(now) : 6;
  const readings = corridors.map((corridor) => readingFromCorridor(corridor, hour, now));
  const cityIndex = averageIndex(readings);

  const currentWeather = weather.data?.current;
  const conditionInfo = currentWeather ? getWeatherConditionInfo(currentWeather.condition) : null;
  const aqi = air.data?.current.usAqi ?? null;
  const category = getAqiCategory(aqi);

  return (
    <section aria-label={t("dash.pulseTitle")} className="panel overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-5 py-3 sm:px-6">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="font-display text-sm font-semibold text-ink">{t("dash.pulseTitle")}</h2>
          <span className="text-[11px] text-muted">
            {t("dash.pulseAsOf", {
              time: hydrated
                ? formatTime(weather.data?.retrievedAt ?? new Date().toISOString(), language)
                : "—",
            })}
          </span>
        </div>
        <DataStatusBadge status={dataMode === "demo" ? "simulated" : "live"} compact />
      </div>
      <div className="grid grid-cols-2 divide-line lg:grid-cols-4 lg:divide-x">
        <Link
          href="/weather"
          className="group flex items-start gap-3 border-b border-line px-5 py-4 transition-colors hover:bg-surface-2/60 lg:border-b-0"
        >
          <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-info-soft text-info">
            <CloudSun aria-hidden="true" className="size-4" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="flex items-center justify-between gap-2 text-[11px] font-medium text-muted">
              {t("nav.weather")}
              <ArrowUpRight aria-hidden="true" className="size-3.5 text-faint transition-colors group-hover:text-accent" />
            </span>
            <span className="mt-1 block font-display text-2xl leading-none font-semibold text-ink tabular">
              {currentWeather
                ? formatTemperature(currentWeather.temperatureC, temperatureUnit, language)
                : "—"}
            </span>
            <span className="mt-1 block truncate text-[11px] text-muted">
              {conditionInfo
                ? language === "bn"
                  ? conditionInfo.labelBn
                  : conditionInfo.label
                : t("common.loading")}
            </span>
          </span>
        </Link>

        <Link
          href="/environment"
          className="group flex items-start gap-3 border-b border-line px-5 py-4 transition-colors hover:bg-surface-2/60 lg:border-b-0"
        >
          <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-danger-soft text-danger">
            <Wind aria-hidden="true" className="size-4" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="flex items-center justify-between gap-2 text-[11px] font-medium text-muted">
              {t("nav.environment")}
              <ArrowUpRight aria-hidden="true" className="size-3.5 text-faint transition-colors group-hover:text-accent" />
            </span>
            <span className="mt-1 flex items-baseline gap-2">
              <span className="font-display text-2xl leading-none font-semibold text-ink tabular">
                {aqi !== null ? formatNumber(aqi, language) : "—"}
              </span>
              <span className="text-[10px] text-faint">US AQI</span>
            </span>
            <span className="mt-1 block truncate text-[11px] text-muted">
              {air.data ? (language === "bn" ? category.labelBn : category.label) : t("common.loading")}
            </span>
          </span>
        </Link>

        <div className="flex items-start gap-3 px-5 py-4">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent">
            <Gauge aria-hidden="true" className="size-4" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="flex items-center justify-between gap-2 text-[11px] font-medium text-muted">
              {t("nav.traffic")}
              {dataMode === "demo" ? (
                <span className="rounded-full border border-accent/30 bg-accent-soft px-1.5 py-0.5 text-[9px] font-semibold text-accent uppercase">
                  {t("dash.demoTag")}
                </span>
              ) : null}
            </p>
            {dataMode === "demo" ? (
              <>
                <p className="mt-1 flex items-baseline gap-1.5">
                  <span className="font-display text-2xl leading-none font-semibold text-ink tabular">
                    {cityIndex}
                  </span>
                  <span className="text-[10px] text-faint">/ 100</span>
                </p>
                <p className="mt-1 truncate text-[11px] text-muted">{t("dash.pulseDemoTraffic")}</p>
              </>
            ) : (
              <>
                <p className="mt-1 font-display text-lg leading-tight font-semibold text-ink">
                  {t("dash.pulseNoFeed")}
                </p>
                <p className="mt-1 text-[11px] text-muted">
                  <Link href="/traffic" className="text-accent hover:underline">
                    {t("dash.pulseDemoLink")}
                  </Link>
                </p>
              </>
            )}
          </div>
        </div>

        <Link
          href="/alerts"
          className="group flex items-start gap-3 border-t border-line px-5 py-4 transition-colors hover:bg-surface-2/60 lg:border-t-0"
        >
          <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-warn-soft text-warn">
            <Siren aria-hidden="true" className="size-4" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="flex items-center justify-between gap-2 text-[11px] font-medium text-muted">
              {t("dash.pulseReports")}
              <ArrowUpRight aria-hidden="true" className="size-3.5 text-faint transition-colors group-hover:text-accent" />
            </span>
            <span className="mt-1 block font-display text-2xl leading-none font-semibold text-ink tabular">
              {formatNumber(reports.length, language)}
            </span>
            <span className="mt-1 block truncate text-[11px] text-muted">{t("dash.pulseReportsNote")}</span>
          </span>
        </Link>
      </div>
    </section>
  );
}
