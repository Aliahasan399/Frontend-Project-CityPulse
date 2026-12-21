"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  CloudRain,
  Database,
  Droplets,
  Eye,
  FlaskConical,
  Gauge,
  MapPin,
  Thermometer,
  Wind,
} from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { WeatherGlyph } from "@/components/shared/weather-glyph";
import { DataStatusBadge, Pill } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { Panel } from "@/components/ui/panel";
import { ErrorState, InlineNotice, LoadingBlock } from "@/components/ui/states";
import { useSavedPlaces } from "@/hooks/use-local-data";
import { useWeather } from "@/hooks/use-weather";
import { useTranslation } from "@/i18n/useTranslation";
import {
  formatDateTime,
  formatNumber,
  formatSpeed,
  formatTemperature,
  formatTime,
  formatWeekday,
  parseDhakaLocalTime,
} from "@/lib/format";
import {
  getTravelConsiderations,
  getWeatherConditionInfo,
  windDirectionLabel,
} from "@/lib/weather";
import { useAppStore } from "@/store/app-store";
import { cn } from "@/lib/utils";
import type { Coordinates } from "@/types/domain";

function toDate(value: string): Date {
  return /[zZ]|[+-]\d{2}:?\d{2}$/.test(value) ? new Date(value) : parseDhakaLocalTime(value);
}

function formatDayLabel(date: string, index: number, language: "en" | "bn"): string {
  if (index === 0) return language === "bn" ? "আজ" : "Today";
  if (index === 1) return language === "bn" ? "আগামীকাল" : "Tomorrow";
  return formatWeekday(`${date}T12:00:00+06:00`, language, "short");
}

function hourlyPrecip(probability: number): string {
  return probability > 0 ? `${Math.round(probability)}%` : "—";
}

export function WeatherExperience() {
  const { t, language } = useTranslation();
  const dataMode = useAppStore((state) => state.dataMode);
  const temperatureUnit = useAppStore((state) => state.temperatureUnit);
  const distanceUnit = useAppStore((state) => state.distanceUnit);
  const savedPlaces = useSavedPlaces();
  const [selectedPlace, setSelectedPlace] = useState<{
    id: string;
    name: string;
    coordinates: Coordinates;
  } | null>(null);

  const coordinates: Coordinates = selectedPlace?.coordinates ?? [90.3956, 23.7465];
  const locationName = selectedPlace?.name ?? "Dhaka";
  const { data, isLoading, isError, error, refetch } = useWeather(coordinates, locationName);

  const considerations = useMemo(() => (data ? getTravelConsiderations(data) : []), [data]);

  if (isLoading && !data) {
    return (
      <div className="grid gap-4 lg:grid-cols-12">
        <div className="panel p-6 lg:col-span-5">
          <LoadingBlock rows={4} />
        </div>
        <div className="panel p-6 lg:col-span-7">
          <LoadingBlock rows={3} />
        </div>
      </div>
    );
  }

  if (isError || !data) {
    return (
      <>
        <PageHeader
          kicker={t("nav.weather")}
          title={t("page.weather.title")}
          description={t("page.weather.description")}
        />
        <ErrorState
          title="Weather data could not be loaded"
          description={
            error instanceof Error
              ? error.message
              : "Open-Meteo did not respond. Check your connection and try again."
          }
          onRetry={() => void refetch()}
        />
      </>
    );
  }

  const condition = getWeatherConditionInfo(data.current.condition);
  const weekMin = Math.min(...data.daily.map((day) => day.minC));
  const weekMax = Math.max(...data.daily.map((day) => day.maxC));
  const weekSpan = Math.max(1, weekMax - weekMin);

  return (
    <>
      <PageHeader
        kicker={<><Wind aria-hidden="true" className="size-4" />{t("nav.weather")}</>}
        title={t("page.weather.title")}
        description={t("page.weather.description")}
        meta={
          <>
            <DataStatusBadge status={data.meta.status} />
            <Pill>
              <MapPin aria-hidden="true" className="size-3" />
              {dataMode === "demo"
                ? `${locationName} · ${t("status.demoData")}`
                : `${data.location.name} · ${data.location.coordinates[1].toFixed(3)}°N, ${data.location.coordinates[0].toFixed(3)}°E`}
            </Pill>
            <Pill>
              {t("status.observed")} {formatDateTime(data.current.observedAt, language)}
            </Pill>
          </>
        }
        actions={
          <Link href="/sources#open-meteo-weather" className={buttonClasses("outline", "sm")}>
            <Database aria-hidden="true" className="size-3.5" />
            {t("nav.sources")}
          </Link>
        }
      />

      <div className="space-y-4">
        {savedPlaces.length > 0 ? (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-muted">{t("weather.savedPlaces")}</span>
            <button
              type="button"
              onClick={() => setSelectedPlace(null)}
              aria-pressed={selectedPlace === null}
              className={cn(
                "inline-flex h-9 items-center gap-1.5 rounded-full border px-3 text-[12px] font-medium transition-colors",
                selectedPlace === null
                  ? "border-accent/50 bg-accent-soft text-ink"
                  : "border-line bg-surface-2 text-muted hover:text-ink",
              )}
            >
              <MapPin aria-hidden="true" className="size-3.5" />
              Dhaka
            </button>
            {savedPlaces.slice(0, 8).map((place) => {
              const active = selectedPlace?.id === place.id;
              return (
                <button
                  key={place.id}
                  type="button"
                  onClick={() =>
                    setSelectedPlace({
                      id: place.id,
                      name: place.name,
                      coordinates: place.coordinates,
                    })
                  }
                  aria-pressed={active}
                  className={cn(
                    "inline-flex h-9 items-center gap-1.5 rounded-full border px-3 text-[12px] font-medium transition-colors",
                    active
                      ? "border-accent/50 bg-accent-soft text-ink"
                      : "border-line bg-surface-2 text-muted hover:text-ink",
                  )}
                >
                  {place.name}
                </button>
              );
            })}
          </div>
        ) : null}

        <div className="grid gap-4 lg:grid-cols-12">
          <Panel className="overflow-hidden lg:col-span-5" ariaLabel={t("weather.now")}>
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[12px] font-medium text-muted">
                  {t("weather.now")} · {locationName}
                </p>
                <div className="mt-2 flex items-end gap-3">
                  <span className="font-display text-[64px] leading-none font-semibold tracking-[-0.045em] text-ink tabular">
                    {formatTemperature(data.current.temperatureC, temperatureUnit, language)}
                  </span>
                  <div className="pb-1.5">
                    <p className="text-sm font-semibold text-ink">
                      {language === "bn" ? condition.labelBn : condition.label}
                    </p>
                    <p className="text-[12px] text-muted">
                      {t("weather.feelsLike")}{" "}
                      {formatTemperature(data.current.feelsLikeC, temperatureUnit, language)}
                    </p>
                  </div>
                </div>
              </div>
              <div className="flex size-20 shrink-0 items-center justify-center rounded-[24px] bg-accent-soft text-accent">
                <WeatherGlyph condition={data.current.condition} className="size-10" strokeWidth={1.6} />
              </div>
            </div>

            <dl className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3">
              {[
                {
                  label: t("weather.humidity"),
                  value: `${formatNumber(data.current.humidityPct, language)}%`,
                  icon: Droplets,
                },
                {
                  label: t("weather.wind"),
                  value: `${formatSpeed(data.current.windSpeedKph, distanceUnit, language)} · ${windDirectionLabel(data.current.windDirectionDeg)}`,
                  icon: Wind,
                },
                {
                  label: t("weather.precipitation"),
                  value: `${formatNumber(data.current.precipitationMm, language, { maximumFractionDigits: 1 })} mm`,
                  icon: CloudRain,
                },
                {
                  label: t("weather.visibility"),
                  value:
                    data.current.visibilityM !== null
                      ? data.current.visibilityM >= 1000
                        ? `${formatNumber(data.current.visibilityM / 1000, language, { maximumFractionDigits: 1 })} km`
                        : `${formatNumber(data.current.visibilityM, language)} m`
                      : "—",
                  icon: Eye,
                },
                {
                  label: t("weather.feelsLike"),
                  value: formatTemperature(data.current.feelsLikeC, temperatureUnit, language),
                  icon: Thermometer,
                },
                {
                  label: t("weather.observed"),
                  value: formatTime(data.current.observedAt, language),
                  icon: Gauge,
                },
              ].map((item) => (
                <div key={item.label} className="rounded-2xl border border-line bg-surface-2/60 p-3">
                  <dt className="flex items-center gap-1.5 text-[11px] text-muted">
                    <item.icon aria-hidden="true" className="size-3.5" />
                    {item.label}
                  </dt>
                  <dd className="mt-1 text-sm font-semibold text-ink tabular">{item.value}</dd>
                </div>
              ))}
            </dl>

            <InlineNotice
              tone={dataMode === "demo" ? "warn" : "info"}
              className="mt-4"
              icon={<FlaskConical aria-hidden="true" className="size-4" />}
            >
              {dataMode === "demo" ? t("weather.demoNote") : t("weather.liveNote")}
            </InlineNotice>
          </Panel>

          <Panel
            className="lg:col-span-7"
            title={t("weather.hourlyTitle")}
            description={t("weather.hourlyDesc")}
          >
            <div
              role="region"
              aria-label={t("weather.hourlyTitle")}
              tabIndex={0}
              className="-mx-1 flex gap-2 overflow-x-auto rounded-xl px-1 pb-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              {data.hourly.map((point, index) => {
                const pointCondition = getWeatherConditionInfo(point.condition);
                const date = toDate(point.time);
                return (
                  <div
                    key={`${point.time}-${index}`}
                    className={cn(
                      "flex min-w-[78px] shrink-0 flex-col items-center gap-2 rounded-2xl border px-2.5 py-3 text-center",
                      index === 0
                        ? "border-accent/45 bg-accent-soft"
                        : "border-line bg-surface-2/50",
                    )}
                  >
                    <span className="text-[11px] font-medium text-muted">
                      {index === 0 ? t("common.now") : formatTime(date, language)}
                    </span>
                    <WeatherGlyph
                      condition={point.condition}
                      className={cn("size-5", index === 0 ? "text-accent" : "text-muted")}
                      strokeWidth={1.8}
                    />
                    <span className="text-sm font-semibold text-ink tabular">
                      {formatTemperature(point.temperatureC, temperatureUnit, language)}
                    </span>
                    <span
                      className="flex items-center gap-1 text-[10px] text-muted"
                      title={`${pointCondition.label} · ${hourlyPrecip(point.precipitationProbabilityPct)}`}
                    >
                      <CloudRain aria-hidden="true" className="size-3" />
                      {hourlyPrecip(point.precipitationProbabilityPct)}
                    </span>
                  </div>
                );
              })}
            </div>
            <p className="mt-3 text-[11px] leading-relaxed text-faint">
              {t("weather.hourlyNote", { time: formatTime(toDate(data.hourly[0]?.time ?? data.current.observedAt), language) })}
            </p>
          </Panel>

          <Panel
            className="lg:col-span-5"
            title={t("weather.dailyTitle")}
            description={t("weather.dailyDesc")}
          >
            <ul className="space-y-2">
              {data.daily.map((day, index) => {
                const dayCondition = getWeatherConditionInfo(day.condition);
                const left = ((day.minC - weekMin) / weekSpan) * 100;
                const width = Math.max(4, ((day.maxC - day.minC) / weekSpan) * 100);
                return (
                  <li
                    key={day.date}
                    className="grid grid-cols-[86px_minmax(0,1fr)_auto] items-center gap-3 rounded-2xl border border-line bg-surface-2/40 px-3 py-2.5"
                  >
                    <div>
                      <p className="text-[13px] font-semibold text-ink">
                        {formatDayLabel(day.date, index, language)}
                      </p>
                      <p className="text-[11px] text-muted">
                        {formatDateTime(`${day.date}T12:00:00+06:00`, language, { day: "numeric", month: "short" })}
                      </p>
                    </div>
                    <div className="min-w-0">
                      <p className="flex items-center gap-1.5 text-[12px] font-medium text-ink">
                        <WeatherGlyph condition={day.condition} className="size-4 text-muted" />
                        <span className="truncate">
                          {language === "bn" ? dayCondition.labelBn : dayCondition.label}
                        </span>
                      </p>
                      <div className="mt-2 flex items-center gap-2">
                        <span className="w-12 shrink-0 text-[10px] text-muted tabular">
                          {day.precipitationProbabilityPct}% rain
                        </span>
                        <div className="relative h-1.5 flex-1 rounded-full bg-surface-3" aria-hidden="true">
                          <span
                            className="absolute inset-y-0 rounded-full bg-accent"
                            style={{ left: `${left}%`, width: `${width}%` }}
                          />
                        </div>
                      </div>
                    </div>
                    <div className="text-right text-[13px] font-semibold text-ink tabular">
                      {formatTemperature(day.maxC, temperatureUnit, language)}
                      <span className="block text-[11px] font-normal text-muted">
                        {formatTemperature(day.minC, temperatureUnit, language)}
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>
            {data.daily[0]?.sunrise && data.daily[0]?.sunset ? (
              <p className="mt-4 text-[11px] text-muted">
                {t("weather.sun")}: {data.daily[0].sunrise.slice(11, 16)} · {t("weather.sunset")}:{" "}
                {data.daily[0].sunset.slice(11, 16)} · {formatDayLabel(data.daily[0].date, 0, language)}
              </p>
            ) : null}
          </Panel>

          <Panel
            className="lg:col-span-7"
            title={t("weather.travelTitle")}
            description={t("weather.travelDesc")}
          >
            <ul className="space-y-2.5">
              {considerations.map((note) => (
                <li
                  key={note.id}
                  className={cn(
                    "flex items-start gap-3 rounded-2xl border px-4 py-3",
                    note.tone === "warn" && "border-warn/30 bg-warn-soft/60",
                    note.tone === "info" && "border-info/25 bg-info-soft/50",
                    note.tone === "good" && "border-good/25 bg-good-soft/60",
                  )}
                >
                  <CloudRain
                    aria-hidden="true"
                    className={cn(
                      "mt-0.5 size-4 shrink-0",
                      note.tone === "warn" && "text-warn",
                      note.tone === "info" && "text-info",
                      note.tone === "good" && "text-good",
                    )}
                  />
                  <div>
                    <p className="text-sm font-semibold text-ink">
                      {language === "bn" ? note.titleBn : note.title}
                    </p>
                    <p className="mt-0.5 text-[13px] leading-relaxed text-muted">
                      {language === "bn" ? note.detailBn : note.detail}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
            <p className="mt-4 border-t border-line pt-3 text-[11px] leading-relaxed text-faint">
              {t("weather.noAlerts")}
            </p>
          </Panel>

          <Panel
            className="lg:col-span-5"
            title={t("weather.aboutTitle")}
            description={t("weather.aboutDesc")}
          >
            <dl className="space-y-0 text-[13px]">
              {[
                [t("weather.providerLabel"), data.meta.provider],
                [t("weather.datasetLabel"), data.meta.dataset],
                [t("weather.observedLabel"), formatDateTime(data.current.observedAt, language)],
                [t("weather.retrievedLabel"), formatDateTime(data.retrievedAt, language)],
                [t("weather.coverageLabel"), data.meta.geographicCoverage],
                [t("weather.attributionLabel"), data.meta.attribution],
              ].map(([label, value]) => (
                <div key={label} className="flex items-start justify-between gap-4 border-b border-line py-2.5 last:border-b-0">
                  <dt className="shrink-0 text-xs text-muted">{label}</dt>
                  <dd className="text-right font-medium text-ink">{value}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-3 text-[11px] leading-relaxed text-faint">{t("weather.modelNote")}</p>
          </Panel>
        </div>
      </div>
    </>
  );
}
