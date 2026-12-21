"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowUpRight, Database, ExternalLink, FlaskConical, MapPin, Wind } from "lucide-react";
import { MapPanel } from "@/components/map/map-panel";
import type { MapPoint } from "@/components/map/map-types";
import { LazyTimeSeriesChart } from "@/components/charts/lazy-chart";
import { PageHeader } from "@/components/shared/page-header";
import { DataStatusBadge, Pill } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { Panel } from "@/components/ui/panel";
import { SegmentedControl } from "@/components/ui/segmented";
import { ErrorState, InlineNotice, LoadingBlock } from "@/components/ui/states";
import { useAirQuality } from "@/hooks/use-air-quality";
import { useTranslation } from "@/i18n/useTranslation";
import {
  getAqiCategory,
  aqiGaugeFraction,
  aqiToneClasses,
  availablePollutants,
  maxPollutantValue,
  POLLUTANTS,
  type AqiCategory,
} from "@/lib/air-quality";
import { getDemoAirQualitySnapshot } from "@/data/demo/air-quality";
import {
  formatDateTime,
  formatDateShort,
  formatNumber,
  formatTime,
} from "@/lib/format";
import { useAppStore } from "@/store/app-store";
import type { AirQualitySnapshot, AirQualityStation } from "@/types/domain";

const AQI_TONES: Record<AqiCategory["tone"], string> = {
  good: "#3FB68B",
  moderate: "#F5B544",
  sensitive: "#F08A4B",
  unhealthy: "#EF6A6A",
  "very-unhealthy": "#E05858",
  hazardous: "#D94856",
};

function AqiGauge({ aqi, tone }: { aqi: number | null; tone: AqiCategory["tone"] }) {
  const value = aqi ?? 0;
  const fraction = aqiGaugeFraction(value);
  const color = AQI_TONES[tone];
  return (
    <svg viewBox="0 0 200 116" className="h-auto w-full max-w-[260px]" aria-hidden="true">
      <path
        d="M 20 102 A 80 80 0 0 1 180 102"
        fill="none"
        stroke="var(--surface-3)"
        strokeWidth="14"
        strokeLinecap="round"
      />
      <path
        d="M 20 102 A 80 80 0 0 1 180 102"
        fill="none"
        stroke={color}
        strokeWidth="14"
        strokeLinecap="round"
        pathLength={100}
        strokeDasharray={`${Math.max(1, fraction * 100)} 100`}
      />
      <circle cx="20" cy="102" r="3.5" fill="var(--muted)" />
      <circle cx="100" cy="22" r="3.5" fill="var(--muted)" />
      <circle cx="180" cy="102" r="3.5" fill="var(--muted)" />
      <text x="20" y="114" textAnchor="middle" fontSize="8" fill="var(--muted)">0</text>
      <text x="100" y="13" textAnchor="middle" fontSize="8" fill="var(--muted)">150</text>
      <text x="180" y="114" textAnchor="middle" fontSize="8" fill="var(--muted)">300+</text>
    </svg>
  );
}

function buildDemoStationMarkers(stations: AirQualityStation[], snapshots: Record<string, AirQualitySnapshot>): MapPoint[] {
  return stations.map((station) => {
    const snapshot = snapshots[station.id];
    const aqi = snapshot?.current.usAqi ?? null;
    const category = getAqiCategory(aqi);
    return {
      id: `station-${station.id}`,
      layer: "airStations",
      coordinates: station.coordinates,
      title: station.name,
      subtitle: `${station.area} · US AQI ${aqi ?? "—"} · ${category.label}`,
      color: AQI_TONES[category.tone],
      radius: 8.5,
      category: "air",
    };
  });
}

export function EnvironmentExperience({ initialStationId }: { initialStationId?: string }) {
  const { t, language } = useTranslation();
  const router = useRouter();
  const dataMode = useAppStore((state) => state.dataMode);
  const mapStyle = useAppStore((state) => state.mapStyle);
  const [stationId, setStationId] = useState(initialStationId);
  const [metric, setMetric] = useState<"aqi" | "pm25">("aqi");
  const { data, isLoading, isError, error, refetch, stations, activeStationId } = useAirQuality({
    stationId,
  });

  const demoSnapshots = useMemo(() => {
    if (dataMode !== "demo") return {};
    const map: Record<string, AirQualitySnapshot> = {};
    // Station list values come from the same deterministic demo generator.
    for (const station of stations) {
      map[station.id] = getDemoAirQualitySnapshot(station.id);
    }
    return map;
  }, [dataMode, stations]);

  const mapPoints = useMemo<MapPoint[]>(() => {
    if (dataMode === "demo") return buildDemoStationMarkers(stations, demoSnapshots);
    if (data?.station) {
      return [
        {
          id: `station-${data.station.id}`,
          layer: "airStations",
          coordinates: data.station.coordinates,
          title: data.station.name,
          subtitle: `${data.station.area} · US AQI ${data.current.usAqi ?? "—"}`,
          color: AQI_TONES[getAqiCategory(data.current.usAqi).tone],
          radius: 9,
          category: "air",
        },
      ];
    }
    return [];
  }, [data, dataMode, demoSnapshots, stations]);

  function handleStationChange(nextId: string) {
    setStationId(nextId);
    if (dataMode === "demo") {
      router.replace(`/environment?station=${encodeURIComponent(nextId)}`, { scroll: false });
    }
  }

  if (isLoading && !data) {
    return (
      <div className="space-y-5">
        <div className="h-10" />
        <div className="grid gap-4 lg:grid-cols-12">
          <div className="panel p-6 lg:col-span-7">
            <LoadingBlock rows={4} />
          </div>
          <div className="panel p-6 lg:col-span-5">
            <LoadingBlock rows={3} />
          </div>
        </div>
      </div>
    );
  }

  if (isError || !data) {
    return (
      <>
        <PageHeader
          kicker={t("nav.environment")}
          title={t("page.environment.title")}
          description={t("page.environment.description")}
        />
        <ErrorState
          title="Air-quality data could not be loaded"
          description={
            error instanceof Error
              ? error.message
              : "The air-quality provider did not respond. Check your connection and try again."
          }
          onRetry={() => void refetch()}
        />
      </>
    );
  }

  const category = getAqiCategory(data.current.usAqi);
  const tone = aqiToneClasses(category.tone);
  const station = data.station;
  const stationName = language === "bn" && station.nameBn ? station.nameBn : station.name;
  const pollutantList = availablePollutants(data.current);
  const maxValue = maxPollutantValue(data.current);
  const selectedSummary = dataMode === "demo" ? demoSnapshots[activeStationId] : undefined;

  const chartSource = metric === "aqi" ? data.hourlyAqi : data.hourlyPm25;
  const chartData = chartSource.map((point) => ({ label: point.time, value: point.value }));
  const latestValue = chartData[chartData.length - 1]?.value ?? null;
  const averageValue =
    chartData.length > 0
      ? chartData.reduce((sum, point) => sum + point.value, 0) / chartData.length
      : null;
  const peakValue = chartData.length > 0 ? Math.max(...chartData.map((point) => point.value)) : null;

  return (
    <>
      <PageHeader
        kicker={
          <>
            <Wind aria-hidden="true" className="size-4" />
            {t("nav.environment")}
          </>
        }
        title={t("page.environment.title")}
        description={t("page.environment.description")}
        meta={
          <>
            <DataStatusBadge status={data.meta.status} />
            <Pill>{dataMode === "demo" ? t("env.demoStationNote") : t("env.liveGridNote")}</Pill>
            <Pill>
              {t("status.observed")} {formatTime(data.observedAt ?? data.retrievedAt, language)}
            </Pill>
          </>
        }
        actions={
          <Link href="/sources#open-meteo-air-quality" className={buttonClasses("outline", "sm")}>
            <Database aria-hidden="true" className="size-3.5" />
            {t("nav.sources")}
          </Link>
        }
      />

      <div className="grid gap-4 lg:grid-cols-12">
        <Panel className="lg:col-span-7" ariaLabel={t("env.currentTitle")}>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-[12px] font-medium text-muted">{t("env.currentTitle")}</p>
              <h2 className="mt-1 font-display text-[26px] leading-tight font-semibold tracking-[-0.02em] text-ink">
                {stationName}
              </h2>
              <p className="mt-1 flex items-center gap-1.5 text-[13px] text-muted">
                <MapPin aria-hidden="true" className="size-3.5" />
                {station.area} · {station.coordinates[1].toFixed(3)}°N, {station.coordinates[0].toFixed(3)}°E
              </p>
            </div>
            <label className="min-w-[180px]">
              <span className="mb-1.5 block text-xs font-medium text-muted">{t("env.stationSelect")}</span>
              <select
                value={activeStationId}
                onChange={(event) => handleStationChange(event.target.value)}
                className="h-10 w-full rounded-xl border border-line bg-surface-2 px-3 text-[13px] font-medium text-ink focus:border-accent focus:outline-none"
              >
                {stations.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="mt-5 grid items-center gap-5 sm:grid-cols-[240px_minmax(0,1fr)]">
            <div className="relative mx-auto w-full max-w-[260px]">
              <AqiGauge aqi={data.current.usAqi} tone={category.tone} />
              <div className="absolute inset-x-0 top-[46%] text-center">
                <p className="font-display text-[54px] leading-none font-bold tracking-[-0.04em] text-ink tabular">
                  {data.current.usAqi !== null ? formatNumber(data.current.usAqi, language) : "—"}
                </p>
                <p className="mt-1 text-[11px] font-medium text-muted">US AQI</p>
              </div>
            </div>
            <div className="min-w-0">
              <span
                className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-[13px] font-semibold ${tone.chip}`}
              >
                <span className={`size-2 rounded-full ${tone.bar}`} aria-hidden="true" />
                {language === "bn" ? category.labelBn : category.label}
              </span>
              <p className="mt-3 text-sm leading-relaxed text-muted">
                {language === "bn" ? category.guidanceBn : category.guidance}
              </p>
              <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 text-[13px]">
                <div>
                  <dt className="text-[11px] text-faint">{t("status.observed")}</dt>
                  <dd className="mt-0.5 font-medium text-ink">
                    {formatDateTime(data.observedAt ?? data.retrievedAt, language)}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] text-faint">{t("status.retrieved")}</dt>
                  <dd className="mt-0.5 font-medium text-ink">
                    {formatTime(data.retrievedAt, language)}
                  </dd>
                </div>
              </dl>
            </div>
          </div>

          <InlineNotice
            tone={dataMode === "demo" ? "warn" : "info"}
            className="mt-5"
            icon={
              dataMode === "demo" ? (
                <FlaskConical aria-hidden="true" className="size-4" />
              ) : (
                <Wind aria-hidden="true" className="size-4" />
              )
            }
          >
            {dataMode === "demo" ? t("env.demoDetailNote") : t("env.liveDetailNote")}
          </InlineNotice>
        </Panel>

        <Panel
          className="lg:col-span-5"
          title={t("env.stationMap")}
          description={t("env.stationMapDesc")}
        >
          <div className="h-[230px] overflow-hidden rounded-2xl border border-line">
            <MapPanel
              points={mapPoints}
              activeLayers={["airStations"]}
              selectedId={`station-${activeStationId}`}
              onSelect={(id) => {
                if (id.startsWith("station-")) handleStationChange(id.replace("station-", ""));
              }}
              mapStyle={mapStyle}
              zoom={11.6}
              center={[90.3956, 23.7465]}
              ariaLabel={t("env.stationMap")}
              fitOnDataChange
              focusSelected={false}
              cooperativeGestures
            />
          </div>
          <ul className="mt-3 space-y-1">
            {stations.map((item) => {
              const snapshot = dataMode === "demo" ? demoSnapshots[item.id] : data;
              const stationCategory = getAqiCategory(snapshot?.current.usAqi);
              const selected = item.id === activeStationId;
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => handleStationChange(item.id)}
                    aria-pressed={selected}
                    className={`flex w-full items-center gap-3 rounded-xl border px-3 py-2 text-left transition-colors ${
                      selected
                        ? "border-line-strong bg-surface-2"
                        : "border-transparent hover:bg-surface-2/70"
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className="size-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: AQI_TONES[stationCategory.tone] }}
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block text-[13px] font-medium text-ink">{item.name}</span>
                      <span className="block text-[11px] text-muted">
                        {item.area === item.name ? t("env.demoStationShort") : item.area}
                      </span>
                    </span>
                    <span className="text-right">
                      <span className="block text-sm font-semibold text-ink tabular">
                        {snapshot?.current.usAqi ?? "—"}
                      </span>
                      <span className="block text-[10px] text-muted">{stationCategory.label}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
          {selectedSummary && dataMode === "demo" ? (
            <p className="mt-2 text-[11px] leading-relaxed text-faint">
              {t("env.stationMapFootnote")}
            </p>
          ) : null}
        </Panel>

        <Panel
          className="lg:col-span-8"
          title={t("env.trendTitle")}
          description={t("env.trendDesc")}
          action={
            <SegmentedControl<"aqi" | "pm25">
              name="env-metric"
              ariaLabel={t("env.metricLabel")}
              value={metric}
              onChange={setMetric}
              size="sm"
              options={[
                { value: "aqi", label: t("env.metricAqi") },
                { value: "pm25", label: t("env.metricPm25") },
              ]}
            />
          }
        >
          {chartData.length > 0 ? (
            <LazyTimeSeriesChart
              data={chartData}
              series={[
                {
                  key: "value",
                  label: metric === "aqi" ? "US AQI" : "PM2.5",
                  color: metric === "aqi" ? AQI_TONES[category.tone] : "#4CC9B5",
                  unit: metric === "aqi" ? "US AQI" : "µg/m³",
                },
              ]}
              kind="area"
              height={280}
              yDomain={[0, "auto"]}
              ariaLabel={`${metric === "aqi" ? "US AQI" : "PM2.5"} hourly history for ${station.name}, last seven days`}
              formatXLabel={(iso) => formatDateShort(iso, language)}
              formatTooltipLabel={(iso) =>
                formatDateTime(iso, language, {
                  weekday: "short",
                  day: "numeric",
                  month: "short",
                  hour: "2-digit",
                  minute: "2-digit",
                })
              }
              formatValue={(value, key) =>
                key === "value" && metric === "aqi"
                  ? `${Math.round(value)} US AQI`
                  : `${value.toFixed(1)} µg/m³`
              }
            />
          ) : (
            <div className="rounded-2xl border border-dashed border-line px-4 py-10 text-center text-sm text-muted">
              {t("env.noHistory")}
            </div>
          )}
          <dl className="mt-4 grid grid-cols-3 gap-3 border-t border-line pt-4">
            <div>
              <dt className="text-[11px] text-faint">{t("env.latest")}</dt>
              <dd className="mt-0.5 text-sm font-semibold text-ink tabular">
                {latestValue !== null
                  ? metric === "aqi"
                    ? Math.round(latestValue)
                    : `${latestValue.toFixed(1)} µg/m³`
                  : "—"}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] text-faint">{t("env.average")}</dt>
              <dd className="mt-0.5 text-sm font-semibold text-ink tabular">
                {averageValue !== null
                  ? metric === "aqi"
                    ? Math.round(averageValue)
                    : `${averageValue.toFixed(1)} µg/m³`
                  : "—"}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] text-faint">{t("env.peak")}</dt>
              <dd className="mt-0.5 text-sm font-semibold text-ink tabular">
                {peakValue !== null
                  ? metric === "aqi"
                    ? Math.round(peakValue)
                    : `${peakValue.toFixed(1)} µg/m³`
                  : "—"}
              </dd>
            </div>
          </dl>
          <p className="mt-3 text-[11px] leading-relaxed text-faint">
            {t("env.historyNote", { count: chartData.length })}
          </p>
        </Panel>

        <Panel
          className="lg:col-span-4"
          title={t("env.pollutantsTitle")}
          description={t("env.pollutantsDesc")}
        >
          {pollutantList.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-line px-4 py-6 text-center text-sm text-muted">
              {t("env.noPollutants")}
            </p>
          ) : (
            <ul className="space-y-3.5">
              {POLLUTANTS.map((pollutant) => {
                const value = data.current[pollutant.key];
                const supplied = value !== null && value !== undefined;
                if (!supplied) return null;
                const width = Math.max(4, Math.round((value / maxValue) * 100));
                return (
                  <li key={pollutant.key}>
                    <div className="mb-1.5 flex items-baseline justify-between gap-2">
                      <span className="text-[13px] font-medium text-ink">
                        {language === "bn" ? pollutant.labelBn : pollutant.label}
                      </span>
                      <span className="text-[13px] font-semibold text-ink tabular">
                        {formatNumber(value, language, { maximumFractionDigits: 1 })} {pollutant.unit}
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-surface-3" aria-hidden="true">
                      <div
                        className="h-full rounded-full bg-accent"
                        style={{ width: `${width}%` }}
                      />
                    </div>
                    <p className="mt-1 text-[11px] leading-relaxed text-faint">{pollutant.description}</p>
                  </li>
                );
              })}
            </ul>
          )}
          <p className="mt-4 border-t border-line pt-3 text-[11px] leading-relaxed text-faint">
            {t("env.pollutantsFootnote")}
          </p>
        </Panel>

        <Panel
          className="lg:col-span-12"
          title={t("env.scaleTitle")}
          description={t("env.scaleDesc")}
        >
          <ol className="grid gap-2 sm:grid-cols-2 lg:grid-cols-6">
            {(
              [
                { key: "good", range: "0–50", label: "Good", color: "#3FB68B" },
                { key: "moderate", range: "51–100", label: "Moderate", color: "#F5B544" },
                { key: "usg", range: "101–150", label: "Sensitive groups", color: "#F08A4B" },
                { key: "unhealthy", range: "151–200", label: "Unhealthy", color: "#EF6A6A" },
                { key: "very-unhealthy", range: "201–300", label: "Very unhealthy", color: "#E05858" },
                { key: "hazardous", range: "301+", label: "Hazardous", color: "#D94856" },
              ] as const
            ).map((item) => {
              const active = category.key === item.key;
              return (
                <li
                  key={item.key}
                  aria-current={active ? "true" : undefined}
                  className={`rounded-2xl border px-3.5 py-3 ${
                    active ? "border-accent/50 bg-accent-soft" : "border-line bg-surface-2/50"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="h-1.5 flex-1 rounded-full" style={{ backgroundColor: item.color }} />
                    {active ? <span className="text-[10px] font-semibold text-accent">{t("env.current")}</span> : null}
                  </div>
                  <p className="mt-2 text-[13px] font-semibold text-ink">{item.label}</p>
                  <p className="text-[11px] text-muted tabular">{item.range} US AQI</p>
                </li>
              );
            })}
          </ol>
          <div className="mt-4 flex flex-col gap-3 border-t border-line pt-4 text-[12px] leading-relaxed text-muted lg:flex-row lg:items-center lg:justify-between">
            <p className="max-w-[88ch]">{t("env.disclaimer")}</p>
            <div className="flex shrink-0 flex-wrap gap-2">
              <a
                href={
                  dataMode === "demo"
                    ? "https://github.com/Aliahasan399/Frontend-Project-CityPulse"
                    : "https://open-meteo.com/en/docs/air-quality-api"
                }
                target="_blank"
                rel="noopener noreferrer"
                className={buttonClasses("ghost", "sm")}
              >
                <ExternalLink aria-hidden="true" className="size-3.5" />
                {dataMode === "demo" ? "Demo dataset" : "Open-Meteo docs"}
              </a>
              <Link href="/analytics?metric=aqi" className={buttonClasses("outline", "sm")}>
                {t("env.openAnalytics")}
                <ArrowUpRight aria-hidden="true" className="size-3.5" />
              </Link>
            </div>
          </div>
        </Panel>
      </div>
    </>
  );
}
