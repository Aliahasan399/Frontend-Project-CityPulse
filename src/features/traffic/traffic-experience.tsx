"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowUpRight,
  Bookmark,
  BookmarkCheck,
  Clock3,
  FlaskConical,
  Gauge,
  TrendingUp,
} from "lucide-react";
import { LazyTimeSeriesChart } from "@/components/charts/lazy-chart";
import { MapPanel } from "@/components/map/map-panel";
import type { MapLine, MapPoint } from "@/components/map/map-types";
import { PageHeader } from "@/components/shared/page-header";
import { DataStatusBadge, Pill, SeverityBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Panel } from "@/components/ui/panel";
import { EmptyState, UnavailablePanel } from "@/components/ui/states";
import { useToast } from "@/components/ui/toast";
import { getDemoAlerts } from "@/data/demo/alerts";
import { getDemoTrafficCorridors, currentDhakaHour } from "@/data/demo/traffic";
import { toggleFavorite, useFavorites } from "@/hooks/use-local-data";
import { useTranslation } from "@/i18n/useTranslation";
import {
  averageIndex,
  citywideHourlyProfile,
  extraMinutes,
  formatHourLabel,
  peakWindow,
  readingFromCorridor,
} from "@/lib/traffic";
import {
  ALERT_SEVERITY_COLORS,
  SEVERITY_COLORS,
  SEVERITY_LABELS,
} from "@/features/explore/build-explore-data";
import { useAppStore } from "@/store/app-store";
import { cn } from "@/lib/utils";
import { formatTime, formatWeekday } from "@/lib/format";

const WEEKDAY_FACTORS = [
  { day: 5, factor: 0.78 }, // Friday
  { day: 6, factor: 0.84 }, // Saturday
  { day: 0, factor: 0.92 }, // Sunday
  { day: 1, factor: 1.0 }, // Monday
  { day: 2, factor: 0.98 }, // Tuesday
  { day: 3, factor: 0.97 }, // Wednesday
  { day: 4, factor: 1.03 }, // Thursday
];

function dhakaWeekdayIndex(now: Date): number {
  const short = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Dhaka",
    weekday: "short",
  }).format(now);
  return ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(short);
}

const CORRIDOR_PLAN_TARGET: Record<string, string> = {
  "mirpur-road": "shahbagh",
  "kazi-nazrul-avenue": "uttara-north",
  "gulshan-avenue": "gulshan-2",
  "mayor-hanif-flyover": "jatrabari",
  "dhanmondi-asad-gate": "dhanmondi-27",
};

export function TrafficExperience({ initialCorridorId }: { initialCorridorId?: string }) {
  const { t, language } = useTranslation();
  const router = useRouter();
  const dataMode = useAppStore((state) => state.dataMode);
  const setDataMode = useAppStore((state) => state.setDataMode);
  const mapStyle = useAppStore((state) => state.mapStyle);
  const { toast } = useToast();
  const favoriteCorridors = useFavorites("corridor");
  const [now] = useState(() => new Date());
  const corridors = useMemo(() => getDemoTrafficCorridors(now), [now]);
  const currentHour = currentDhakaHour(now);

  const [corridorId, setCorridorId] = useState<string>(() => {
    if (initialCorridorId && corridors.some((item) => item.id === initialCorridorId)) {
      return initialCorridorId;
    }
    return corridors[0]?.id ?? "";
  });
  const [hourFilter, setHourFilter] = useState<"now" | number>("now");
  const [scope, setScope] = useState<"corridor" | "city">("corridor");
  const [savedOnly, setSavedOnly] = useState(false);
  const displayHour = hourFilter === "now" ? currentHour : hourFilter;

  const readings = useMemo(
    () => corridors.map((corridor) => readingFromCorridor(corridor, displayHour, now)),
    [corridors, displayHour, now],
  );
  const selectedCorridor = corridors.find((item) => item.id === corridorId) ?? corridors[0];
  const selectedReading = readings.find((item) => item.corridorId === selectedCorridor?.id) ?? readings[0];

  const sortedByIndex = [...readings].sort((a, b) => b.index - a.index);
  const slowest = sortedByIndex[0];
  const slowestCorridor = corridors.find((item) => item.id === slowest?.corridorId);
  const cityIndex = averageIndex(readings);
  const heavyCount = readings.filter((item) => item.severity === "heavy" || item.severity === "severe").length;

  const favoriteSet = useMemo(
    () => new Set(favoriteCorridors.map((item) => item.entityId)),
    [favoriteCorridors],
  );

  const mapLines = useMemo<MapLine[]>(
    () =>
      corridors.map((corridor) => {
        const reading = readings.find((item) => item.corridorId === corridor.id);
        const severity = reading?.severity ?? "low";
        return {
          id: `corridor-${corridor.id}`,
          layer: "traffic",
          coordinates: corridor.coordinates,
          color: SEVERITY_COLORS[severity],
          width: corridor.id === selectedCorridor?.id ? 6.5 : 4,
          title: corridor.name,
          subtitle: `${SEVERITY_LABELS[severity]} · index ${reading?.index ?? "—"}/100 · Demo`,
        };
      }),
    [corridors, readings, selectedCorridor?.id],
  );

  const incidentPoints = useMemo<MapPoint[]>(() => {
    return getDemoAlerts(now)
      .filter(
        (alert) =>
          alert.coordinates &&
          (alert.category === "accident" || alert.category === "obstruction" || alert.category === "construction" || alert.category === "closure"),
      )
      .map((alert) => ({
        id: `alert-${alert.id}`,
        layer: "incidents" as const,
        coordinates: alert.coordinates as [number, number],
        title: alert.title,
        subtitle: `${alert.area} · Road incident · Demo alert`,
        color: ALERT_SEVERITY_COLORS[alert.severity] ?? "#F5B544",
        radius: 8,
      }));
  }, [now]);

  const hourlySeries = useMemo(() => {
    if (!selectedCorridor) return [];
    return scope === "city" ? citywideHourlyProfile(corridors) : selectedCorridor.hourlyIndex;
  }, [corridors, scope, selectedCorridor]);

  const hourlyChartData = hourlySeries.map((value, hour) => ({
    label: formatHourLabel(hour),
    index: value,
  }));
  const hourlyPeak = peakWindow(hourlySeries);

  const weeklyData = useMemo(() => {
    if (!selectedCorridor) return [];
    const currentDay = dhakaWeekdayIndex(now);
    const peak = Math.max(...selectedCorridor.hourlyIndex);
    return WEEKDAY_FACTORS.map(({ day, factor }) => {
      const diff = (day - currentDay + 7) % 7;
      const date = new Date(now.getTime() + diff * 86_400_000);
      return {
        label: formatWeekday(date, language, "short"),
        average: Math.round(peak * factor * 0.74),
        isToday: diff === 0,
      };
    });
  }, [language, now, selectedCorridor]);

  const corridorWeekdayBars = weeklyData;

  function handleSelectCorridor(id: string) {
    const next = id.replace("corridor-", "");
    if (!corridors.some((item) => item.id === next)) return;
    setCorridorId(next);
    router.replace(`/traffic?corridor=${encodeURIComponent(next)}`, { scroll: false });
  }

  async function handleToggleFavorite(id: string) {
    const added = await toggleFavorite("corridor", id);
    toast(added ? t("traffic.savedToast") : t("traffic.removedToast"), "success");
  }

  if (dataMode === "live") {
    return (
      <>
        <PageHeader
          kicker={<><Gauge aria-hidden="true" className="size-4" />{t("nav.traffic")}</>}
          title={t("page.traffic.title")}
          description={t("page.traffic.description")}
          meta={<DataStatusBadge status="unavailable" />}
        />
        <Panel>
          <UnavailablePanel
            title={t("traffic.unavailableTitle")}
            description={t("traffic.unavailableBody")}
            action={
              <Button onClick={() => setDataMode("demo")}>{t("mode.useDemo")}</Button>
            }
          />
        </Panel>
      </>
    );
  }

  if (!selectedCorridor || !selectedReading) return null;

  const visibleCorridors = corridors.filter(
    (corridor) => !savedOnly || favoriteSet.has(corridor.id),
  );
  const peakReading = readingFromCorridor(selectedCorridor, hourlyPeak.peakHour, now);
  const morningAvg = Math.round(
    selectedCorridor.hourlyIndex.slice(8, 11).reduce((sum, value) => sum + value, 0) / 3,
  );
  const eveningAvg = Math.round(
    selectedCorridor.hourlyIndex.slice(17, 21).reduce((sum, value) => sum + value, 0) / 4,
  );
  const offPeakAvg = Math.round(
    selectedCorridor.hourlyIndex.slice(1, 6).reduce((sum, value) => sum + value, 0) / 5,
  );

  return (
    <>
      <PageHeader
        kicker={<><Gauge aria-hidden="true" className="size-4" />{t("nav.traffic")}</>}
        title={t("page.traffic.title")}
        description={t("page.traffic.description")}
        meta={
          <>
            <DataStatusBadge status="simulated" />
            <Pill>{t("traffic.referenceHour")} {formatHourLabel(displayHour)}</Pill>
            <Pill>
              {t("traffic.updated", { time: formatTime(now, language) })}
            </Pill>
          </>
        }
        actions={
          <label className="flex items-center gap-2 text-xs text-muted">
            <Clock3 aria-hidden="true" className="size-3.5" />
            <span className="sr-only sm:not-sr-only">{t("traffic.hourFilter")}</span>
            <select
              aria-label={t("traffic.hourFilter")}
              value={hourFilter === "now" ? "now" : String(hourFilter)}
              onChange={(event) => {
                const value = event.target.value;
                setHourFilter(value === "now" ? "now" : Number(value));
              }}
              className="h-10 rounded-xl border border-line bg-surface-2 px-3 text-[13px] font-medium text-ink focus:border-accent focus:outline-none"
            >
              <option value="now">{t("traffic.nowDemoHour", { hour: formatHourLabel(currentHour) })}</option>
              {Array.from({ length: 24 }, (_, hour) => (
                <option key={hour} value={hour}>
                  {formatHourLabel(hour)}
                </option>
              ))}
            </select>
          </label>
        }
      />

      <div className="space-y-4">
        <Panel bodyClassName="p-0 sm:p-0" className="overflow-hidden">
          <div className="grid grid-cols-2 divide-line lg:grid-cols-4 lg:divide-x">
            <div className="border-b border-line px-5 py-4 lg:border-b-0">
              <p className="text-[11px] font-medium text-muted">{t("traffic.cityIndex")}</p>
              <p className="mt-1.5 flex items-baseline gap-2">
                <span className="font-display text-3xl font-semibold text-ink tabular">{cityIndex}</span>
                <span className="text-xs text-muted">/ 100</span>
              </p>
              <p className="mt-1 text-[11px] text-muted">{t("traffic.cityIndexNote")}</p>
            </div>
            <div className="border-b border-line px-5 py-4 lg:border-b-0">
              <p className="text-[11px] font-medium text-muted">{t("traffic.slowestCorridor")}</p>
              <p className="mt-1.5 truncate text-[15px] font-semibold text-ink">
                {language === "bn" && slowestCorridor?.nameBn ? slowestCorridor.nameBn : slowestCorridor?.name}
              </p>
              <p className="mt-1 text-[11px] text-muted">
                {SEVERITY_LABELS[slowest?.severity ?? "low"]} · {slowest?.travelMinutes ?? "—"} min · {slowest?.avgSpeedKph ?? "—"} km/h
              </p>
            </div>
            <div className="px-5 py-4">
              <p className="text-[11px] font-medium text-muted">{t("traffic.heavyCorridors")}</p>
              <p className="mt-1.5 flex items-baseline gap-2">
                <span className="font-display text-3xl font-semibold text-ink tabular">{heavyCount}</span>
                <span className="text-xs text-muted">of {corridors.length}</span>
              </p>
              <p className="mt-1 text-[11px] text-muted">{t("traffic.heavyNote")}</p>
            </div>
            <div className="px-5 py-4">
              <p className="text-[11px] font-medium text-muted">{t("traffic.peakPenalty")}</p>
              <p className="mt-1.5 flex items-baseline gap-2">
                <span className="font-display text-3xl font-semibold text-ink tabular">
                  +{extraMinutes(peakReading)} min
                </span>
              </p>
              <p className="mt-1 text-[11px] text-muted">
                {selectedCorridor.name} · {t("traffic.peakAt", { hour: formatHourLabel(hourlyPeak.peakHour) })}
              </p>
            </div>
          </div>
        </Panel>

        <div className="grid gap-4 lg:grid-cols-12">
          <Panel className="overflow-hidden p-0 lg:col-span-7" ariaLabel={t("traffic.mapTitle")}>
            <div className="flex flex-wrap items-start justify-between gap-2 px-5 pt-5 sm:px-6">
              <div>
                <h2 className="font-display text-lg font-semibold text-ink">{t("traffic.mapTitle")}</h2>
                <p className="mt-1 text-[13px] text-muted">{t("traffic.mapDesc")}</p>
              </div>
              <Pill tone="accent">
                <FlaskConical aria-hidden="true" className="size-3" />
                {t("status.simulated")}
              </Pill>
            </div>
            <div className="mt-3 h-[390px] px-2 sm:px-3">
              <MapPanel
                points={incidentPoints}
                lines={mapLines}
                activeLayers={["traffic", "incidents"]}
                selectedId={`corridor-${selectedCorridor.id}`}
                onSelect={(id) => handleSelectCorridor(id)}
                mapStyle={mapStyle}
                zoom={11.7}
                center={[90.3956, 23.7465]}
                ariaLabel={t("traffic.mapTitle")}
                fitOnDataChange
                focusSelected
                className="rounded-2xl"
              />
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-4 text-[11px] text-muted sm:px-6">
              <span className="font-medium text-ink">{t("traffic.legend")}</span>
              {(["low", "moderate", "heavy", "severe"] as const).map((severity) => (
                <span key={severity} className="flex items-center gap-1.5">
                  <span
                    aria-hidden="true"
                    className="h-1 w-5 rounded-full"
                    style={{ backgroundColor: SEVERITY_COLORS[severity] }}
                  />
                  {SEVERITY_LABELS[severity]}
                </span>
              ))}
              <span className="flex items-center gap-1.5">
                <span aria-hidden="true" className="size-2.5 rounded-full bg-danger" />
                {t("traffic.incidentMarker")}
              </span>
            </div>
          </Panel>

          <Panel
            className="lg:col-span-5"
            title={t("traffic.corridorsTitle")}
            description={t("traffic.corridorsDesc")}
            action={
              <Button
                variant={savedOnly ? "secondary" : "ghost"}
                size="sm"
                onClick={() => setSavedOnly((value) => !value)}
                aria-pressed={savedOnly}
                icon={<Bookmark aria-hidden="true" className="size-3.5" />}
              >
                {t("traffic.savedOnly", { count: favoriteSet.size })}
              </Button>
            }
          >
            {visibleCorridors.length === 0 ? (
              <EmptyState
                title={t("traffic.noSavedTitle")}
                description={t("traffic.noSavedBody")}
                action={
                  <Button variant="outline" size="sm" onClick={() => setSavedOnly(false)}>
                    {t("traffic.showAll")}
                  </Button>
                }
              />
            ) : (
              <ul className="max-h-none space-y-2 lg:max-h-[420px] lg:overflow-y-auto lg:pr-1.5">
                {visibleCorridors.map((corridor) => {
                  const reading = readings.find((item) => item.corridorId === corridor.id);
                  if (!reading) return null;
                  const selected = corridor.id === selectedCorridor.id;
                  const favorite = favoriteSet.has(corridor.id);
                  return (
                    <li key={corridor.id}>
                      <div
                        className={cn(
                          "rounded-2xl border transition-colors",
                          selected ? "border-accent/45 bg-accent-soft/60" : "border-line bg-surface-2/40",
                        )}
                      >
                        <button
                          type="button"
                          onClick={() => handleSelectCorridor(corridor.id)}
                          aria-pressed={selected}
                          className="w-full px-3.5 pt-3 pb-2 text-left"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <p className="truncate text-[13px] font-semibold text-ink">
                                {language === "bn" && corridor.nameBn ? corridor.nameBn : corridor.name}
                              </p>
                              <p className="mt-0.5 truncate text-[11px] text-muted">
                                {corridor.from} → {corridor.to} · {corridor.lengthKm} km
                              </p>
                            </div>
                            <SeverityBadge severity={reading.severity} kind="traffic" />
                          </div>
                          <div className="mt-2.5 flex items-center gap-3">
                            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-3" aria-hidden="true">
                              <span
                                className="block h-full rounded-full"
                                style={{
                                  width: `${Math.max(5, reading.index)}%`,
                                  backgroundColor: SEVERITY_COLORS[reading.severity],
                                }}
                              />
                            </div>
                            <span className="shrink-0 text-[11px] font-semibold text-ink tabular">
                              {reading.index}/100
                            </span>
                          </div>
                          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-muted">
                            <span>
                              {t("traffic.nowLabel")} <strong className="font-semibold text-ink">{reading.travelMinutes} min</strong>
                            </span>
                            <span>
                              {t("traffic.freeFlow")} {reading.freeFlowMinutes} min
                            </span>
                            <span>{reading.avgSpeedKph} km/h</span>
                          </div>
                        </button>
                        <div className="flex items-center justify-between border-t border-line/70 px-3.5 py-1.5">
                          <Link
                            href={`/journeys?to=${CORRIDOR_PLAN_TARGET[corridor.id] ?? "shahbagh"}`}
                            className="inline-flex items-center gap-1 text-[11px] font-medium text-accent hover:underline"
                          >
                            {t("explore.planJourney")}
                            <ArrowUpRight aria-hidden="true" className="size-3.5" />
                          </Link>
                          <button
                            type="button"
                            onClick={() => void handleToggleFavorite(corridor.id)}
                            aria-label={
                              favorite
                                ? t("traffic.unsaveCorridor", { name: corridor.name })
                                : t("traffic.saveCorridor", { name: corridor.name })
                            }
                            aria-pressed={favorite}
                            className="flex items-center gap-1.5 rounded-lg px-2 py-1 text-[11px] font-medium text-muted transition-colors hover:bg-surface-3 hover:text-ink"
                          >
                            {favorite ? (
                              <BookmarkCheck aria-hidden="true" className="size-3.5 text-accent" />
                            ) : (
                              <Bookmark aria-hidden="true" className="size-3.5" />
                            )}
                            {favorite ? t("common.saved") : t("common.save")}
                          </button>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </Panel>

          <Panel
            className="lg:col-span-8"
            title={t("traffic.hourlyTitle", {
              target: scope === "city" ? t("traffic.citywide") : selectedCorridor.name,
            })}
            description={t("traffic.hourlyDesc")}
            action={
              <div className="inline-flex rounded-xl border border-line bg-surface-2 p-1">
                {(
                  [
                    { value: "corridor", label: t("traffic.scopeCorridor") },
                    { value: "city", label: t("traffic.scopeCity") },
                  ] as const
                ).map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    aria-pressed={scope === option.value}
                    onClick={() => setScope(option.value)}
                    className={cn(
                      "h-8 rounded-lg px-3 text-xs font-medium transition-colors",
                      scope === option.value
                        ? "bg-surface text-ink shadow-[0_1px_2px_rgba(0,0,0,0.12)]"
                        : "text-muted hover:text-ink",
                    )}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            }
          >
            <LazyTimeSeriesChart
              data={hourlyChartData}
              series={[
                {
                  key: "index",
                  label: "Congestion index",
                  color: "#F5B544",
                  unit: "/100",
                },
              ]}
              kind="bar"
              height={270}
              yDomain={[0, 100]}
              ariaLabel={t("traffic.chartAria", {
                target: scope === "city" ? t("traffic.citywide") : selectedCorridor.name,
              })}
              formatTooltipLabel={(label) => `${label} · ${t("traffic.referenceHour")}`}
              formatValue={(value) => `${Math.round(value)} / 100`}
            />
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3 text-[11px] text-muted">
              <span>
                {t("traffic.peakWindow", {
                  start: formatHourLabel(hourlyPeak.start),
                  end: formatHourLabel(hourlyPeak.end),
                  peak: formatHourLabel(hourlyPeak.peakHour),
                })}
              </span>
              <span>{t("traffic.hourlyFootnote")}</span>
            </div>
          </Panel>

          <Panel
            className="lg:col-span-4"
            title={t("traffic.rhythmTitle")}
            description={t("traffic.rhythmDesc")}
          >
            <div className="grid grid-cols-3 gap-2">
              {[
                { label: t("traffic.morningPeak"), value: morningAvg, range: "08:00–10:59" },
                { label: t("traffic.eveningPeak"), value: eveningAvg, range: "17:00–20:59" },
                { label: t("traffic.offPeak"), value: offPeakAvg, range: "01:00–05:59" },
              ].map((item) => (
                <div key={item.label} className="rounded-xl border border-line bg-surface-2/50 px-2.5 py-2.5">
                  <p className="text-[10px] leading-snug text-muted">{item.label}</p>
                  <p className="mt-1 font-display text-xl font-semibold text-ink tabular">{item.value}</p>
                  <p className="text-[9px] text-faint tabular">{item.range}</p>
                </div>
              ))}
            </div>

            <h3 className="mt-5 flex items-center gap-1.5 text-xs font-semibold text-ink">
              <TrendingUp aria-hidden="true" className="size-3.5 text-accent" />
              {t("traffic.weeklyTitle")}
            </h3>
            <ul className="mt-2.5 space-y-1.5">
              {corridorWeekdayBars.map((item) => (
                <li key={item.label} className="grid grid-cols-[42px_minmax(0,1fr)_28px] items-center gap-2">
                  <span className={cn("text-[11px]", item.isToday ? "font-semibold text-ink" : "text-muted")}>
                    {item.label}
                  </span>
                  <span className="h-1.5 overflow-hidden rounded-full bg-surface-3" aria-hidden="true">
                    <span
                      className={cn("block h-full rounded-full", item.isToday ? "bg-accent" : "bg-muted/60")}
                      style={{ width: `${item.average}%` }}
                    />
                  </span>
                  <span className="text-right text-[11px] text-muted tabular">{item.average}</span>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-[11px] leading-relaxed text-faint">{t("traffic.weeklyNote")}</p>
          </Panel>
        </div>
      </div>
    </>
  );
}
