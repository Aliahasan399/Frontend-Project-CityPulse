"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BarChart3,
  Database,
  Download,
  FileJson,
  FileSpreadsheet,
  FileText,
  FlaskConical,
  LineChart,
  Share2,
  Table2,
  TrendingUp,
} from "lucide-react";
import { LazyTimeSeriesChart } from "@/components/charts/lazy-chart";
import { PageHeader } from "@/components/shared/page-header";
import { DataStatusBadge, Pill } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, Select } from "@/components/ui/inputs";
import { Panel } from "@/components/ui/panel";
import { SegmentedControl } from "@/components/ui/segmented";
import { EmptyState, ErrorState, InlineNotice, LoadingBlock } from "@/components/ui/states";
import { useToast } from "@/components/ui/toast";
import { SOURCES } from "@/data/sources";
import { getDemoTrafficCorridors } from "@/data/demo/traffic";
import { useAirQuality } from "@/hooks/use-air-quality";
import { useWeather } from "@/hooks/use-weather";
import { useTranslation } from "@/i18n/useTranslation";
import {
  convertTemperature,
  formatDateShort,
  formatDateTime,
  formatNumber,
  formatTemperature,
  formatTime,
  formatWeekday,
} from "@/lib/format";
import {
  buildAnalyticsCsv,
  buildAnalyticsJson,
  buildAnalyticsSummaryMarkdown,
  downloadTextFile,
  slugifyFilePart,
  summarizeRows,
  type AnalyticsExportPayload,
  type AnalyticsRow,
} from "@/lib/export";
import { citywideHourlyProfile, formatHourLabel } from "@/lib/traffic";
import { useAppStore } from "@/store/app-store";
import type { SourceMeta } from "@/types/domain";

export type AnalyticsMetric = "traffic-index" | "aqi" | "pm25" | "temperature";
export type AnalyticsRange = "24h" | "7d";
export type AnalyticsChartKind = "area" | "line" | "bar";

export interface AnalyticsInitial {
  metric: AnalyticsMetric;
  area: string;
  range: AnalyticsRange;
  chart: AnalyticsChartKind;
}

const METRIC_META: Record<
  AnalyticsMetric,
  { labelKey: "an.metricTraffic" | "an.metricAqi" | "an.metricPm25" | "an.metricTemperature"; color: string; demoOnly: boolean }
> = {
  "traffic-index": { labelKey: "an.metricTraffic", color: "#F5B544", demoOnly: true },
  aqi: { labelKey: "an.metricAqi", color: "#EF6A6A", demoOnly: false },
  pm25: { labelKey: "an.metricPm25", color: "#4CC9B5", demoOnly: false },
  temperature: { labelKey: "an.metricTemperature", color: "#77B9FF", demoOnly: false },
};

const WEEKDAY_FACTORS = [
  { day: 5, factor: 0.78 },
  { day: 6, factor: 0.84 },
  { day: 0, factor: 0.92 },
  { day: 1, factor: 1.0 },
  { day: 2, factor: 0.98 },
  { day: 3, factor: 0.97 },
  { day: 4, factor: 1.03 },
];

function dhakaWeekdayIndex(now: Date): number {
  const short = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Dhaka",
    weekday: "short",
  }).format(now);
  return ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(short);
}

export function AnalyticsExperience({ initial }: { initial: AnalyticsInitial }) {
  const { t, language } = useTranslation();
  const router = useRouter();
  const { toast } = useToast();
  const dataMode = useAppStore((state) => state.dataMode);
  const temperatureUnit = useAppStore((state) => state.temperatureUnit);
  const [now] = useState(() => new Date());

  const [metricState, setMetricState] = useState<AnalyticsMetric>(initial.metric);
  const [areaState, setAreaState] = useState(initial.area);
  const [rangeState, setRangeState] = useState<AnalyticsRange>(initial.range);
  const [chartKind, setChartKind] = useState<AnalyticsChartKind>(initial.chart);
  const [tableView, setTableView] = useState<"chart" | "table">("chart");

  const corridors = useMemo(() => getDemoTrafficCorridors(now), [now]);
  const air = useAirQuality({ stationId: areaState });
  const weather = useWeather();

  const effectiveMetric: AnalyticsMetric =
    dataMode === "live" && metricState === "traffic-index" ? "aqi" : metricState;

  const areaOptions = useMemo(() => {
    if (effectiveMetric === "traffic-index") {
      return [
        { id: "citywide", label: t("an.areaCitywide") },
        ...corridors.map((corridor) => ({ id: corridor.id, label: corridor.name })),
      ];
    }
    if (effectiveMetric === "aqi" || effectiveMetric === "pm25") {
      const stations = dataMode === "demo" ? air.stations : air.data?.station ? [air.data.station] : [];
      return stations.map((station) => ({
        id: station.id,
        label: dataMode === "demo" ? station.name : `${station.name} (model grid point)`,
      }));
    }
    return [{ id: "dhaka", label: "Dhaka" }];
  }, [air.data, air.stations, corridors, dataMode, effectiveMetric, t]);

  const effectiveArea = areaOptions.some((option) => option.id === areaState)
    ? areaState
    : (areaOptions[0]?.id ?? "");

  const supportedRanges: AnalyticsRange[] =
    effectiveMetric === "temperature" ? ["24h"] : effectiveMetric === "traffic-index" ? ["24h", "7d"] : ["24h", "7d"];
  const effectiveRange: AnalyticsRange = supportedRanges.includes(rangeState) ? rangeState : "24h";

  const relevantQuery = effectiveMetric === "temperature" ? weather : air;
  const loading = relevantQuery.isLoading && !relevantQuery.data;
  const errored = relevantQuery.isError && !relevantQuery.data;

  let rows: AnalyticsRow[] = [];
  let unit = "";
  let sourceMeta: SourceMeta = SOURCES.demoTraffic;
  let notes: string[] = [];
  let datasetLabel = "";

  if (effectiveMetric === "traffic-index") {
    sourceMeta = corridors[0]?.meta ?? SOURCES.demoTraffic;
    unit = "index / 100";
    datasetLabel = "Demonstration traffic corridor profiles";
    const corridor = corridors.find((item) => item.id === effectiveArea) ?? null;
    const series = corridor ? corridor.hourlyIndex : citywideHourlyProfile(corridors);
    if (effectiveRange === "7d") {
      const peak = Math.max(...series);
      const currentDay = dhakaWeekdayIndex(now);
      rows = WEEKDAY_FACTORS.map(({ day, factor }) => {
        const diff = (day - currentDay + 7) % 7;
        const date = new Date(now.getTime() + diff * 86_400_000);
        return {
          label: formatWeekday(date, language, "short"),
          value: Math.round(peak * factor * 0.74),
        };
      });
      notes = [
        "Seven-day values are an illustrative weekday pattern generated from the selected demo corridor peak — not measured history.",
        "Index 0–100; higher means slower traffic. Not official or live traffic data.",
      ];
    } else {
      rows = series.map((value, hour) => ({ label: formatHourLabel(hour), value }));
      notes = [
        "Hourly profile for an illustrative weekday in the demonstration traffic model.",
        "Index 0–100; higher means slower traffic. Not official or live traffic data.",
      ];
    }
  } else if (effectiveMetric === "aqi" || effectiveMetric === "pm25") {
    if (air.data) {
      sourceMeta = air.data.meta;
      unit = effectiveMetric === "aqi" ? "US AQI" : "µg/m³";
      datasetLabel = `${sourceMeta.dataset} · ${effectiveMetric === "aqi" ? "US AQI" : "PM2.5"}`;
      const source = effectiveMetric === "aqi" ? air.data.hourlyAqi : air.data.hourlyPm25;
      const series = effectiveRange === "24h" ? source.slice(-24) : source;
      rows = series.map((point) => ({ label: point.time, value: point.value }));
      notes =
        dataMode === "demo"
          ? [
              "Demonstration station history generated from a deterministic hourly model — not official Department of Environment records.",
              "Values are hourly US AQI or PM2.5 for the selected demo station.",
            ]
          : [
              "Open-Meteo air-quality data interpolated from the CAMS atmospheric model to a Dhaka grid point, not a physical station.",
              "Hourly UTC timestamps; charts convert them to Dhaka time. Model output can differ from street-level monitors.",
            ];
    }
  } else if (weather.data) {
    sourceMeta = weather.data.meta;
    unit = temperatureUnit === "f" ? "°F" : "°C";
    datasetLabel = `${sourceMeta.dataset} · Hourly temperature`;
    rows = weather.data.hourly.map((point) => ({
      label: point.time,
      value: Math.round(convertTemperature(point.temperatureC, temperatureUnit) * 10) / 10,
    }));
    notes =
      dataMode === "demo"
        ? ["Demonstration weather scenario for the next 24 hours — simulated, not a real forecast."]
        : ["Live Open-Meteo hourly forecast model output for central Dhaka, not a physical station observation."];
  }

  const summary = summarizeRows(rows);
  const color = METRIC_META[effectiveMetric].color;
  const metricLabel = t(METRIC_META[effectiveMetric].labelKey);
  const areaLabel = areaOptions.find((option) => option.id === effectiveArea)?.label ?? effectiveArea;
  const rangeLabel =
    effectiveMetric === "traffic-index"
      ? effectiveRange === "7d"
        ? t("an.rangeTraffic7d")
        : t("an.rangeHourlyProfile")
      : effectiveMetric === "temperature"
        ? t("an.rangeNext24h")
        : effectiveRange === "7d"
          ? t("an.rangeLast7d")
          : t("an.rangeLast24h");

  function buildUrl(
    metric: AnalyticsMetric,
    area: string,
    range: AnalyticsRange,
    chart: AnalyticsChartKind,
  ): string {
    const params = new URLSearchParams({ metric, area, range, chart });
    return `/analytics?${params.toString()}`;
  }

  function commit(next: {
    metric?: AnalyticsMetric;
    area?: string;
    range?: AnalyticsRange;
    chart?: AnalyticsChartKind;
  }) {
    const nextMetric = next.metric ?? effectiveMetric;
    const nextChart = next.chart ?? chartKind;
    const nextRangeRaw = next.range ?? effectiveRange;
    let nextArea = next.area ?? effectiveArea;
    if (next.metric) {
      // Reset area when the metric family changes and pick a supported range.
      const familyChanged =
        (next.metric === "traffic-index") !== (effectiveMetric === "traffic-index") ||
        (next.metric === "temperature") !== (effectiveMetric === "temperature") ||
        (next.metric === "aqi" && effectiveMetric === "pm25") ||
        (next.metric === "pm25" && effectiveMetric === "aqi");
      if (familyChanged) {
        if (next.metric === "traffic-index") nextArea = "citywide";
        else if (next.metric === "aqi" || next.metric === "pm25") {
          const firstStation = dataMode === "demo" ? air.stations[0]?.id : "open-meteo-dhaka-grid";
          nextArea = firstStation ?? "";
        } else nextArea = "dhaka";
      }
    }
    const nextRange: AnalyticsRange =
      nextMetric === "temperature" && nextRangeRaw === "7d" ? "24h" : nextRangeRaw;
    setMetricState(nextMetric);
    setAreaState(nextArea);
    setRangeState(nextRange);
    setChartKind(nextChart);
    router.replace(buildUrl(nextMetric, nextArea, nextRange, nextChart), { scroll: false });
  }

  function buildPayload(): AnalyticsExportPayload {
    return {
      exportedAt: new Date().toISOString(),
      dataset: datasetLabel,
      metricLabel,
      areaLabel,
      rangeLabel,
      unit,
      status: sourceMeta.status,
      provider: sourceMeta.provider,
      attribution: sourceMeta.attribution,
      licence: sourceMeta.license,
      dataMode,
      notes,
      rows,
      summary,
    };
  }

  function runExport(kind: "csv" | "json" | "md") {
    try {
      const payload = buildPayload();
      const base = `citypulse-${slugifyFilePart(metricLabel)}-${slugifyFilePart(areaLabel)}-${effectiveRange}`;
      if (kind === "csv") {
        downloadTextFile({
          filename: `${base}.csv`,
          content: buildAnalyticsCsv(payload),
          mimeType: "text/csv",
        });
      } else if (kind === "json") {
        downloadTextFile({
          filename: `${base}.json`,
          content: buildAnalyticsJson(payload),
          mimeType: "application/json",
        });
      } else {
        downloadTextFile({
          filename: `${base}-summary.md`,
          content: buildAnalyticsSummaryMarkdown(payload),
          mimeType: "text/markdown",
        });
      }
      toast(t("an.exportDone"), "success");
    } catch {
      toast(t("an.exportFailed"), "error");
    }
  }

  async function handleShare() {
    try {
      await navigator.clipboard.writeText(
        `${window.location.origin}${buildUrl(effectiveMetric, effectiveArea, effectiveRange, chartKind)}`,
      );
      toast(t("an.linkCopied"), "success");
    } catch {
      toast(t("an.linkCopyFailed"), "error");
    }
  }

  const chartData = rows.map((row) => ({ label: row.label, value: row.value }));

  function formatRowTime(label: string): string {
    if (effectiveMetric === "traffic-index") return label;
    const date = new Date(label);
    if (Number.isNaN(date.getTime())) return label;
    return effectiveRange === "24h"
      ? formatDateTime(date, language, {
          weekday: "short",
          hour: "2-digit",
          minute: "2-digit",
        })
      : formatDateTime(date, language, {
          weekday: "short",
          day: "numeric",
          month: "short",
          hour: "2-digit",
          minute: "2-digit",
        });
  }

  function formatSummaryValue(value: number): string {
    if (effectiveMetric === "temperature") {
      return formatTemperature(
        temperatureUnit === "f" ? ((value - 32) * 5) / 9 : value,
        temperatureUnit,
        language,
        1,
      );
    }
    if (effectiveMetric === "traffic-index" || effectiveMetric === "aqi") {
      return formatNumber(Math.round(value), language);
    }
    return `${formatNumber(value, language, { maximumFractionDigits: 1 })} µg/m³`;
  }

  function formatAxisLabel(label: string): string {
    if (effectiveMetric === "traffic-index") return label;
    const date = new Date(label);
    if (Number.isNaN(date.getTime())) return label;
    return effectiveRange === "24h" ? formatTime(date, language) : formatDateShort(date, language);
  }

  function formatMetricValue(value: number): string {
    if (effectiveMetric === "temperature") {
      return formatTemperature(
        temperatureUnit === "f" ? ((value - 32) * 5) / 9 : value,
        temperatureUnit,
        language,
        1,
      );
    }
    if (effectiveMetric === "aqi" || effectiveMetric === "traffic-index") {
      return `${formatNumber(Math.round(value), language)} ${unit}`;
    }
    return `${formatNumber(value, language, { maximumFractionDigits: 1 })} ${unit}`;
  }

  return (
    <>
      <PageHeader
        kicker={<><TrendingUp aria-hidden="true" className="size-4" />{t("nav.analytics")}</>}
        title={t("page.analytics.title")}
        description={t("page.analytics.description")}
        meta={
          <>
            <DataStatusBadge status={dataMode === "demo" ? "simulated" : "live"} />
            <Pill>{dataMode === "demo" ? t("status.demoData") : t("status.liveData")}</Pill>
            <Pill>{metricLabel}</Pill>
            <Pill>{areaLabel}</Pill>
          </>
        }
        actions={
          <Button variant="outline" size="md" onClick={() => void handleShare()} icon={<Share2 aria-hidden="true" className="size-4" />}>
            {t("an.share")}
          </Button>
        }
      />

      <div className="space-y-4">
        <Panel bodyClassName="p-4 sm:p-5" ariaLabel={t("an.controlsTitle")}>
          <div className="grid items-end gap-3 md:grid-cols-2 xl:grid-cols-[1.1fr_1.1fr_minmax(0,1fr)_auto]">
            <Field label={t("an.metricLabel")} htmlFor="analytics-metric">
              <Select
                id="analytics-metric"
                value={effectiveMetric}
                onChange={(event) => commit({ metric: event.target.value as AnalyticsMetric })}
              >
                {(Object.keys(METRIC_META) as AnalyticsMetric[]).map((item) => (
                  <option key={item} value={item} disabled={dataMode === "live" && METRIC_META[item].demoOnly}>
                    {t(METRIC_META[item].labelKey)}
                    {dataMode === "live" && METRIC_META[item].demoOnly ? ` (${t("an.demoOnly")})` : ""}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label={t("an.areaLabel")} htmlFor="analytics-area">
              <Select
                id="analytics-area"
                value={effectiveArea}
                onChange={(event) => commit({ area: event.target.value })}
              >
                {areaOptions.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.label}
                  </option>
                ))}
              </Select>
            </Field>
            <div>
              <p className="mb-1.5 text-[13px] font-medium text-ink">{t("an.rangeLabel")}</p>
              <SegmentedControl<AnalyticsRange>
                name="analytics-range"
                ariaLabel={t("an.rangeLabel")}
                value={effectiveRange}
                onChange={(value) => commit({ range: value })}
                options={supportedRanges.map((item) => ({
                  value: item,
                  label:
                    item === "24h"
                      ? effectiveMetric === "traffic-index"
                        ? t("an.rangeHourlyShort")
                        : effectiveMetric === "temperature"
                          ? t("an.rangeNext24Short")
                          : t("an.rangeLast24Short")
                      : effectiveMetric === "traffic-index"
                        ? t("an.rangeTraffic7Short")
                        : t("an.rangeLast7Short"),
                }))}
              />
            </div>
            <div>
              <p className="mb-1.5 text-[13px] font-medium text-ink">{t("an.chartTypeLabel")}</p>
              <SegmentedControl<AnalyticsChartKind>
                name="analytics-chart-kind"
                ariaLabel={t("an.chartTypeLabel")}
                value={chartKind}
                onChange={(value) => commit({ chart: value })}
                options={[
                  { value: "area", label: t("an.chartArea"), icon: <BarChart3 aria-hidden="true" className="size-3.5" /> },
                  { value: "line", label: t("an.chartLine"), icon: <LineChart aria-hidden="true" className="size-3.5" /> },
                  { value: "bar", label: t("an.chartBar") },
                ]}
              />
            </div>
          </div>
          <p className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 border-t border-line pt-3 text-[11px] text-muted">
            <FlaskConical aria-hidden="true" className="size-3.5 text-accent" />
            {t("an.filtersNote")}
          </p>
        </Panel>

        {loading ? (
          <div className="grid gap-4 lg:grid-cols-12">
            <div className="panel p-6 lg:col-span-8">
              <LoadingBlock rows={4} />
            </div>
            <div className="panel p-6 lg:col-span-4">
              <LoadingBlock rows={3} />
            </div>
          </div>
        ) : errored ? (
          <Panel>
            <ErrorState
              title={t("an.errorTitle")}
              description={
                relevantQuery.error instanceof Error
                  ? relevantQuery.error.message
                  : t("an.errorBody")
              }
              onRetry={() => void relevantQuery.refetch()}
            />
          </Panel>
        ) : rows.length === 0 ? (
          <Panel>
            <EmptyState
              title={t("an.noDataTitle")}
              description={t("an.noDataBody")}
              action={
                <Link href="/analytics?metric=aqi&range=7d" className="text-sm font-medium text-accent hover:underline">
                  {t("an.tryAqi")}
                </Link>
              }
            />
          </Panel>
        ) : (
          <>
            {dataMode === "demo" || effectiveMetric === "traffic-index" ? (
              <InlineNotice
                tone={dataMode === "live" ? "warn" : "neutral"}
                icon={<FlaskConical aria-hidden="true" className="size-4" />}
              >
                {dataMode === "live" && effectiveMetric === "traffic-index"
                  ? t("an.liveTrafficUnavailable")
                  : t("an.demoViewNote")}
              </InlineNotice>
            ) : null}

            <div className="grid items-start gap-4 lg:grid-cols-12">
              <Panel
                className="lg:col-span-8"
                title={t("an.chartTitle", { metric: metricLabel, area: areaLabel })}
                description={t("an.chartDesc", { range: rangeLabel })}
                action={
                  <SegmentedControl<"chart" | "table">
                    name="analytics-view"
                    ariaLabel={t("an.viewLabel")}
                    value={tableView}
                    onChange={setTableView}
                    size="sm"
                    options={[
                      { value: "chart", label: t("an.viewChart"), icon: <TrendingUp aria-hidden="true" className="size-3.5" /> },
                      { value: "table", label: t("an.viewTable"), icon: <Table2 aria-hidden="true" className="size-3.5" /> },
                    ]}
                  />
                }
              >
                {tableView === "chart" ? (
                  <>
                    <LazyTimeSeriesChart
                      data={chartData}
                      series={[{ key: "value", label: metricLabel, color, unit }]}
                      kind={chartKind}
                      height={320}
                      yDomain={[0, "auto"]}
                      showLegend
                      allowDecimals={effectiveMetric === "temperature" || effectiveMetric === "pm25"}
                      ariaLabel={t("an.chartAria", { metric: metricLabel, area: areaLabel, range: rangeLabel })}
                      formatXLabel={formatAxisLabel}
                      formatTooltipLabel={formatRowTime}
                      formatValue={(value) => formatMetricValue(value)}
                    />
                    <p className="mt-3 text-[11px] leading-relaxed text-faint" id="analytics-chart-description">
                      {t("an.chartSummary", {
                        metric: metricLabel,
                        area: areaLabel,
                        average: formatMetricValue(summary.average ?? 0),
                        peak: formatMetricValue(summary.maximum ?? 0),
                      })}
                    </p>
                  </>
                ) : (
                  <div className="max-h-[380px] overflow-auto rounded-xl border border-line">
                    <table className="w-full border-collapse text-left text-[13px]">
                      <caption className="sr-only">{t("an.tableCaption")}</caption>
                      <thead className="sticky top-0 z-10 bg-surface-2">
                        <tr className="border-b border-line">
                          <th scope="col" className="px-3.5 py-2.5 text-xs font-medium text-muted">
                            {t("an.tableTime")}
                          </th>
                          <th scope="col" className="px-3.5 py-2.5 text-right text-xs font-medium text-muted">
                            {t("an.tableValue")}
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {rows.map((row, index) => (
                          <tr key={`${row.label}-${index}`} className="border-b border-line/60 last:border-b-0">
                            <td className="px-3.5 py-2 text-muted">{formatRowTime(row.label)}</td>
                            <td className="px-3.5 py-2 text-right font-medium text-ink tabular">
                              {formatMetricValue(row.value)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </Panel>

              <div className="space-y-4 lg:col-span-4">
                <Panel title={t("an.summaryTitle")} description={t("an.summaryDesc")}>
                  <dl className="grid grid-cols-2 gap-2.5">
                    {[
                      {
                        label: effectiveMetric === "traffic-index" ? t("an.endOfProfile") : t("an.latest"),
                        value: summary.latest !== null ? formatSummaryValue(summary.latest) : "—",
                      },
                      { label: t("an.average"), value: summary.average !== null ? formatSummaryValue(summary.average) : "—" },
                      { label: t("an.minimum"), value: summary.minimum !== null ? formatSummaryValue(summary.minimum) : "—" },
                      { label: t("an.maximum"), value: summary.maximum !== null ? formatSummaryValue(summary.maximum) : "—" },
                    ].map((item) => (
                      <div key={item.label} className="rounded-2xl border border-line bg-surface-2/50 px-3.5 py-3">
                        <dt className="text-[11px] text-muted">{item.label}</dt>
                        <dd className="mt-1 font-display text-xl leading-tight font-semibold text-ink tabular">
                          {item.value}
                        </dd>
                      </div>
                    ))}
                  </dl>
                  <p className="mt-3 text-[11px] text-faint">
                    {t("an.pointsCount", { count: summary.count })} · {rangeLabel}
                  </p>
                </Panel>

                <Panel title={t("an.exportTitle")} description={t("an.exportDesc")}>
                  <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => runExport("csv")}
                      icon={<FileSpreadsheet aria-hidden="true" className="size-4" />}
                      className="justify-start"
                    >
                      {t("an.exportCsv")}
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => runExport("json")}
                      icon={<FileJson aria-hidden="true" className="size-4" />}
                      className="justify-start"
                    >
                      {t("an.exportJson")}
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => runExport("md")}
                      icon={<FileText aria-hidden="true" className="size-4" />}
                      className="justify-start sm:col-span-2 lg:col-span-1 xl:col-span-2"
                    >
                      {t("an.exportSummary")}
                    </Button>
                  </div>
                  <p className="mt-3 flex items-start gap-2 text-[11px] leading-relaxed text-faint">
                    <Download aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
                    {t("an.exportNote", { count: rows.length })}
                  </p>
                </Panel>

                <Panel title={t("an.provenanceTitle")} description={t("an.provenanceDesc")}>
                  <dl className="text-[13px]">
                    {[
                      [t("an.provider"), sourceMeta.provider],
                      [t("an.dataset"), datasetLabel],
                      [t("an.sourceStatus"), t(`status.${sourceMeta.status}`)],
                      [t("an.units"), unit],
                      [
                        t("an.observed"),
                        dataMode === "demo"
                          ? t("an.relativeDemoTime")
                          : sourceMeta.observedAt
                            ? formatDateTime(sourceMeta.observedAt, language)
                            : "—",
                      ],
                      [t("an.licence"), sourceMeta.license],
                      [t("an.attribution"), sourceMeta.attribution],
                    ].map(([label, value]) => (
                      <div key={label} className="flex items-start justify-between gap-4 border-b border-line py-2.5 last:border-b-0">
                        <dt className="shrink-0 text-xs text-muted">{label}</dt>
                        <dd className="text-right font-medium text-ink">{value}</dd>
                      </div>
                    ))}
                  </dl>
                  <ul className="mt-3 list-disc space-y-1.5 pl-4 text-[11px] leading-relaxed text-faint">
                    {notes.map((note) => (
                      <li key={note}>{note}</li>
                    ))}
                  </ul>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Link href="/sources" className="inline-flex items-center gap-1.5 text-xs font-medium text-accent hover:underline">
                      <Database aria-hidden="true" className="size-3.5" />
                      {t("nav.sources")}
                    </Link>
                  </div>
                </Panel>
              </div>
            </div>
          </>
        )}
      </div>
    </>
  );
}
