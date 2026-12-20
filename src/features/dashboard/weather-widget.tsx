"use client";

import Link from "next/link";
import { ArrowUpRight, Droplets, Wind } from "lucide-react";
import { WeatherGlyph } from "@/components/shared/weather-glyph";
import { DataStatusBadge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { Panel } from "@/components/ui/panel";
import { ErrorState, LoadingBlock } from "@/components/ui/states";
import { useWeather } from "@/hooks/use-weather";
import { useTranslation } from "@/i18n/useTranslation";
import {
  formatNumber,
  formatSpeed,
  formatTemperature,
  formatTime,
} from "@/lib/format";
import { getWeatherConditionInfo, maxPrecipProbability, windDirectionLabel } from "@/lib/weather";
import { useAppStore } from "@/store/app-store";

export function WeatherWidget() {
  const { t, language } = useTranslation();
  const temperatureUnit = useAppStore((state) => state.temperatureUnit);
  const distanceUnit = useAppStore((state) => state.distanceUnit);
  const { data, isLoading, isError, error, refetch } = useWeather();

  return (
    <Panel
      className="h-full"
      title={t("dash.weatherTitle")}
      description={data ? `${data.location.name} · ${t("dash.weatherDesc")}` : t("dash.weatherDesc")}
      action={data ? <DataStatusBadge status={data.meta.status} compact /> : null}
    >
      {isLoading && !data ? (
        <LoadingBlock rows={2} />
      ) : isError || !data ? (
        <ErrorState
          compact
          title={t("dash.weatherError")}
          description={error instanceof Error ? error.message : undefined}
          onRetry={() => void refetch()}
        />
      ) : (
        <>
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="flex items-end gap-3">
                <span className="font-display text-[52px] leading-none font-semibold tracking-[-0.04em] text-ink tabular">
                  {formatTemperature(data.current.temperatureC, temperatureUnit, language)}
                </span>
                <div className="pb-1">
                  <p className="text-sm font-semibold text-ink">
                    {language === "bn"
                      ? getWeatherConditionInfo(data.current.condition).labelBn
                      : getWeatherConditionInfo(data.current.condition).label}
                  </p>
                  <p className="text-[11px] text-muted">
                    {t("weather.feelsLike")}{" "}
                    {formatTemperature(data.current.feelsLikeC, temperatureUnit, language)}
                  </p>
                </div>
              </div>
            </div>
            <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-info-soft text-info">
              <WeatherGlyph condition={data.current.condition} className="size-6" strokeWidth={1.7} />
            </span>
          </div>

          <dl className="mt-5 grid grid-cols-3 gap-2.5">
            <div className="rounded-2xl border border-line bg-surface-2/50 px-3 py-2.5">
              <dt className="flex items-center gap-1 text-[10px] text-muted">
                <Droplets aria-hidden="true" className="size-3" />
                {t("weather.humidity")}
              </dt>
              <dd className="mt-1 text-[13px] font-semibold text-ink tabular">
                {formatNumber(data.current.humidityPct, language)}%
              </dd>
            </div>
            <div className="rounded-2xl border border-line bg-surface-2/50 px-3 py-2.5">
              <dt className="flex items-center gap-1 text-[10px] text-muted">
                <Wind aria-hidden="true" className="size-3" />
                {t("weather.wind")}
              </dt>
              <dd className="mt-1 text-[13px] font-semibold text-ink tabular">
                {formatSpeed(data.current.windSpeedKph, distanceUnit, language)}
              </dd>
              <dd className="text-[10px] text-faint">{windDirectionLabel(data.current.windDirectionDeg)}</dd>
            </div>
            <div className="rounded-2xl border border-line bg-surface-2/50 px-3 py-2.5">
              <dt className="text-[10px] text-muted">{t("dash.weatherRain")}</dt>
              <dd className="mt-1 text-[13px] font-semibold text-ink tabular">
                {Math.round(maxPrecipProbability(data.hourly.slice(0, 12)))}%
              </dd>
              <dd className="text-[10px] text-faint">{t("dash.weatherNext12")}</dd>
            </div>
          </dl>

          <div className="mt-4 flex items-center justify-between gap-2 border-t border-line pt-3">
            <span className="text-[11px] text-faint">
              {data.daily[0]
                ? `${t("common.today")} ${formatTemperature(data.daily[0].minC, temperatureUnit, language)} – ${formatTemperature(data.daily[0].maxC, temperatureUnit, language)} · ${formatTime(data.current.observedAt, language)}`
                : formatTime(data.current.observedAt, language)}
            </span>
            <Link href="/weather" className={buttonClasses("ghost", "sm")}>
              {t("dash.openWeather")}
              <ArrowUpRight aria-hidden="true" className="size-3.5" />
            </Link>
          </div>
        </>
      )}
    </Panel>
  );
}
