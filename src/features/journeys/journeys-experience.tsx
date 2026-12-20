"use client";

import { useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeftRight,
  ArrowRight,
  Bike,
  BookmarkPlus,
  Bus,
  Car,
  Clock3,
  Coins,
  FlaskConical,
  Footprints,
  Info,
  Leaf,
  MapPin,
  Route as RouteIcon,
  Share2,
  ShieldCheck,
  TrainFront,
  TramFront,
  TriangleAlert,
} from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { DataStatusBadge, Pill } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/inputs";
import { Panel } from "@/components/ui/panel";
import { EmptyState, InlineNotice } from "@/components/ui/states";
import { useToast } from "@/components/ui/toast";
import { GAZETTEER, GAZETTEER_BY_ID } from "@/data/gazetteer";
import { saveJourney } from "@/hooks/use-local-data";
import { useTranslation } from "@/i18n/useTranslation";
import {
  formatCurrencyBdt,
  formatDistance,
  formatNumber,
} from "@/lib/format";
import {
  ALL_TRAVEL_MODES,
  JOURNEY_PREFERENCES,
  MODE_COLORS,
  ROUTING_ASSUMPTIONS,
  planJourneys,
} from "@/lib/routing";
import { createLocalId } from "@/lib/db";
import { useAppStore } from "@/store/app-store";
import { cn } from "@/lib/utils";
import type {
  JourneyLegMode,
  JourneyOption,
  JourneyPreference,
  TravelMode,
} from "@/types/domain";

export interface InitialJourneyPlan {
  originId: string;
  destinationId: string;
  departureTime: string;
  preference: JourneyPreference;
  modes: TravelMode[];
}

const MODE_ICONS: Record<JourneyLegMode, typeof Footprints> = {
  walk: Footprints,
  cycle: Bike,
  bus: Bus,
  metro: TrainFront,
  train: TramFront,
  car: Car,
};

const SORTED_PLACES = [...GAZETTEER].sort((a, b) => a.name.localeCompare(b.name));

function formatDuration(minutes: number, language: "en" | "bn"): string {
  const rounded = Math.max(1, Math.round(minutes));
  const hours = Math.floor(rounded / 60);
  const remainder = rounded % 60;
  if (hours === 0) return `${formatNumber(remainder, language)} ${language === "bn" ? "মিনিট" : "min"}`;
  return `${formatNumber(hours, language)} ${language === "bn" ? "ঘণ্টা" : "h"} ${formatNumber(remainder, language)} ${language === "bn" ? "মিনিট" : "min"}`;
}

function ModeChip({ mode, label, color = true }: { mode: JourneyLegMode; label: string; color?: boolean }) {
  const Icon = MODE_ICONS[mode];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2 py-1 text-[11px] font-medium leading-none",
        color ? "border-line bg-surface-2 text-ink" : "border-line text-muted",
      )}
    >
      <Icon
        aria-hidden="true"
        className="size-3.5"
        style={color ? { color: MODE_COLORS[mode] } : undefined}
      />
      {label}
    </span>
  );
}

function MetricBlock({ label, value, icon }: { label: string; value: ReactNode; icon?: ReactNode }) {
  return (
    <div>
      <dt className="flex items-center gap-1 text-[11px] text-faint">
        {icon}
        {label}
      </dt>
      <dd className="mt-0.5 text-[13px] font-semibold text-ink tabular">{value}</dd>
    </div>
  );
}

export function JourneysExperience({ initialPlan }: { initialPlan: InitialJourneyPlan }) {
  const { t, language } = useTranslation();
  const router = useRouter();
  const { toast } = useToast();
  const dataMode = useAppStore((state) => state.dataMode);
  const recentSearches = useAppStore((state) => state.recentSearches);
  const addRecentSearch = useAppStore((state) => state.addRecentSearch);
  const addRecentLocation = useAppStore((state) => state.addRecentLocation);
  const metricStyle = useAppStore((state) => state.distanceUnit);

  const [originId, setOriginId] = useState(initialPlan.originId);
  const [destinationId, setDestinationId] = useState(initialPlan.destinationId);
  const [departureTime, setDepartureTime] = useState(initialPlan.departureTime);
  const [preference, setPreference] = useState<JourneyPreference>(initialPlan.preference);
  const [modes, setModes] = useState<TravelMode[]>(initialPlan.modes);
  const [planned, setPlanned] = useState<InitialJourneyPlan>(initialPlan);
  const [errors, setErrors] = useState<{ route?: string; time?: string; modes?: string }>({});
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const results = useMemo(
    () =>
      planJourneys({
        originId: planned.originId,
        destinationId: planned.destinationId,
        departureTime: planned.departureTime,
        preference: planned.preference,
        modes: planned.modes,
      }),
    [planned],
  );

  const selectedOption = results.find((option) => option.id === selectedOptionId) ?? results[0] ?? null;
  const origin = GAZETTEER_BY_ID[planned.originId];
  const destination = GAZETTEER_BY_ID[planned.destinationId];
  const recentPlannerSearches = recentSearches.filter((item) => item.href.startsWith("/journeys?"));

  function toggleMode(mode: TravelMode) {
    setModes((current) =>
      current.includes(mode) ? current.filter((item) => item !== mode) : [...current, mode],
    );
  }

  function swapPlaces() {
    setOriginId(destinationId);
    setDestinationId(originId);
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors: { route?: string; time?: string; modes?: string } = {};
    if (!GAZETTEER_BY_ID[originId] || !GAZETTEER_BY_ID[destinationId]) {
      nextErrors.route = t("journeys.validationRoute");
    } else if (originId === destinationId) {
      nextErrors.route = t("journeys.validationSame");
    }
    if (!/^\d{2}:\d{2}$/.test(departureTime)) nextErrors.time = t("journeys.validationTime");
    if (modes.length === 0) nextErrors.modes = t("journeys.validationModes");
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const nextPlan: InitialJourneyPlan = {
      originId,
      destinationId,
      departureTime,
      preference,
      modes: ALL_TRAVEL_MODES.filter((mode) => modes.includes(mode)),
    };
    setPlanned(nextPlan);
    setSelectedOptionId(null);

    const params = new URLSearchParams({
      from: nextPlan.originId,
      to: nextPlan.destinationId,
      time: nextPlan.departureTime,
      pref: nextPlan.preference,
      modes: nextPlan.modes.join(","),
    });
    const href = `/journeys?${params.toString()}`;
    const fromPlace = GAZETTEER_BY_ID[nextPlan.originId];
    const toPlace = GAZETTEER_BY_ID[nextPlan.destinationId];
    addRecentSearch({
      id: `journey-${nextPlan.originId}-${nextPlan.destinationId}`,
      label: `${fromPlace?.name ?? nextPlan.originId} → ${toPlace?.name ?? nextPlan.destinationId}`,
      subtitle: `${t(`pref.${nextPlan.preference}`)} · ${nextPlan.departureTime}`,
      href,
    });
    if (fromPlace) {
      addRecentLocation({ id: fromPlace.id, name: fromPlace.name, area: fromPlace.area, coordinates: fromPlace.coordinates });
    }
    if (toPlace) {
      addRecentLocation({ id: toPlace.id, name: toPlace.name, area: toPlace.area, coordinates: toPlace.coordinates });
    }
    router.replace(href, { scroll: false });
  }

  async function handleSave() {
    if (!selectedOption || !origin || !destination) return;
    setSaving(true);
    try {
      await saveJourney({
        id: createLocalId("journey"),
        originId: origin.id,
        originName: origin.name,
        destinationId: destination.id,
        destinationName: destination.name,
        preference: planned.preference,
        modes: planned.modes,
        option: selectedOption,
        note: "",
        savedAt: new Date().toISOString(),
      });
      toast(t("journeys.savedToast"), "success");
    } catch {
      toast(t("journeys.saveFailed"), "error");
    } finally {
      setSaving(false);
    }
  }

  async function handleShare() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast(t("journeys.linkCopied"), "success");
    } catch {
      toast(t("journeys.linkCopyFailed"), "error");
    }
  }

  const comparisonRows: Array<{ key: string; label: string; render: (option: JourneyOption) => string }> = [
    { key: "travelTime", label: t("journeys.metric.travelTime"), render: (option) => formatDuration(option.durationMinutes, language) },
    {
      key: "arrival",
      label: t("journeys.metric.arrival"),
      render: (option) =>
        `${option.arrivalTime}${option.arrivalDayOffset > 0 ? ` (${t("journeys.nextDay")})` : ""}`,
    },
    {
      key: "cost",
      label: t("journeys.metric.cost"),
      render: (option) =>
        option.modes.includes("car")
          ? `${formatCurrencyBdt(option.fareBdt, language)} (${t("journeys.runningCost")})`
          : formatCurrencyBdt(option.fareBdt, language),
    },
    {
      key: "walking",
      label: t("journeys.metric.walking"),
      render: (option) => formatDistance(option.walkingKm, metricStyle, language),
    },
    {
      key: "transfers",
      label: t("journeys.metric.transfers"),
      render: (option) => formatNumber(option.transfers, language),
    },
    {
      key: "stops",
      label: t("journeys.metric.stops"),
      render: (option) => formatNumber(option.stops, language),
    },
    {
      key: "distance",
      label: t("journeys.metric.distance"),
      render: (option) => formatDistance(option.distanceKm, metricStyle, language),
    },
    {
      key: "emissions",
      label: t("journeys.metric.emissions"),
      render: (option) => `${formatNumber(option.emissionsGrams, language)} g CO₂e`,
    },
  ];

  return (
    <>
      <PageHeader
        kicker={<><RouteIcon aria-hidden="true" className="size-4" />{t("nav.journeys")}</>}
        title={t("page.journeys.title")}
        description={t("page.journeys.description")}
        meta={
          <>
            <DataStatusBadge status={dataMode === "demo" ? "simulated" : "unavailable"} />
            <Pill>{t("journeys.estimatesPill")}</Pill>
          </>
        }
      />

      <div className="space-y-4">
        {dataMode === "live" ? (
          <InlineNotice tone="warn" icon={<FlaskConical aria-hidden="true" className="size-4" />} title={t("journeys.liveNoticeTitle")}>
            {t("journeys.liveNoticeBody")}
          </InlineNotice>
        ) : (
          <InlineNotice tone="warn" icon={<FlaskConical aria-hidden="true" className="size-4" />} title={t("journeys.demoNoticeTitle")}>
            {t("journeys.demoNoticeBody")}
          </InlineNotice>
        )}

        <div className="grid gap-4 lg:grid-cols-12">
          <Panel className="h-fit lg:sticky lg:top-24 lg:col-span-4" title={t("journeys.formTitle")} description={t("journeys.formDesc")}>
            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              <Field label={t("journeys.fromLabel")} htmlFor="journey-from" error={errors.route}>
                <Select
                  id="journey-from"
                  value={originId}
                  onChange={(event) => setOriginId(event.target.value)}
                  aria-invalid={errors.route ? true : undefined}
                >
                  {SORTED_PLACES.map((place) => (
                    <option key={place.id} value={place.id}>
                      {place.name} — {place.area}
                    </option>
                  ))}
                </Select>
              </Field>

              <div className="flex justify-center">
                <Button
                  variant="secondary"
                  size="icon-sm"
                  onClick={swapPlaces}
                  aria-label={t("journeys.swap")}
                  title={t("journeys.swap")}
                >
                  <ArrowLeftRight aria-hidden="true" className="size-4" />
                </Button>
              </div>

              <Field label={t("journeys.toLabel")} htmlFor="journey-to" error={errors.route}>
                <Select
                  id="journey-to"
                  value={destinationId}
                  onChange={(event) => setDestinationId(event.target.value)}
                  aria-invalid={errors.route ? true : undefined}
                >
                  {SORTED_PLACES.map((place) => (
                    <option key={place.id} value={place.id}>
                      {place.name} — {place.area}
                    </option>
                  ))}
                </Select>
              </Field>

              <Field label={t("journeys.timeLabel")} htmlFor="journey-time" error={errors.time} hint={t("journeys.timeHint")}>
                <Input
                  id="journey-time"
                  type="time"
                  step={300}
                  value={departureTime}
                  onChange={(event) => setDepartureTime(event.target.value)}
                  aria-invalid={errors.time ? true : undefined}
                  className="tabular"
                />
              </Field>

              <fieldset>
                <legend className="mb-1.5 text-[13px] font-medium text-ink">{t("journeys.modesLabel")}</legend>
                <div className="flex flex-wrap gap-2">
                  {ALL_TRAVEL_MODES.map((mode) => {
                    const active = modes.includes(mode);
                    const Icon = MODE_ICONS[mode];
                    return (
                      <button
                        key={mode}
                        type="button"
                        aria-pressed={active}
                        onClick={() => toggleMode(mode)}
                        className={cn(
                          "inline-flex h-9 items-center gap-1.5 rounded-xl border px-3 text-[12px] font-medium transition-colors",
                          active
                            ? "border-accent/50 bg-accent-soft text-ink"
                            : "border-line bg-surface-2 text-muted hover:text-ink",
                        )}
                      >
                        <Icon aria-hidden="true" className="size-3.5" style={{ color: active ? MODE_COLORS[mode] : undefined }} />
                        {t(`modeName.${mode}`)}
                      </button>
                    );
                  })}
                </div>
                {errors.modes ? (
                  <p role="alert" className="mt-1.5 text-xs text-danger">{errors.modes}</p>
                ) : null}
              </fieldset>

              <Field label={t("journeys.prefLabel")} htmlFor="journey-pref" hint={t(`prefDesc.${preference}`)}>
                <Select
                  id="journey-pref"
                  value={preference}
                  onChange={(event) => setPreference(event.target.value as JourneyPreference)}
                >
                  {JOURNEY_PREFERENCES.map((item) => (
                    <option key={item} value={item}>
                      {t(`pref.${item}`)}
                    </option>
                  ))}
                </Select>
              </Field>

              <Button type="submit" size="lg" className="w-full" icon={<RouteIcon aria-hidden="true" className="size-4" />}>
                {t("journeys.planButton")}
              </Button>
            </form>

            {recentPlannerSearches.length > 0 ? (
              <div className="mt-5 border-t border-line pt-4">
                <p className="text-xs font-medium text-muted">{t("journeys.recentTitle")}</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {recentPlannerSearches.slice(0, 4).map((item) => (
                    <Link
                      key={`${item.id}-${item.at}`}
                      href={item.href}
                      className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-line bg-surface-2 px-3 py-1.5 text-[11px] font-medium text-muted transition-colors hover:text-ink"
                    >
                      <Clock3 aria-hidden="true" className="size-3 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </Link>
                  ))}
                </div>
              </div>
            ) : null}

            <p className="mt-4 text-[11px] leading-relaxed text-faint">
              {t("journeys.arriveByNote")}
            </p>
          </Panel>

          <div className="space-y-4 lg:col-span-8">
            <Panel
              title={t("journeys.resultsTitle")}
              description={
                origin && destination
                  ? `${origin.name} → ${destination.name} · ${t("journeys.departAfter", { time: planned.departureTime })}`
                  : undefined
              }
              action={<Pill>{t("journeys.optionCount", { count: results.length })}</Pill>}
            >
              {results.length === 0 ? (
                <EmptyState
                  title={t("journeys.noResultsTitle")}
                  description={t("journeys.noResultsBody")}
                  action={
                    <Link href="/journeys?from=shahbagh&to=farmgate&time=09:00&pref=fastest&modes=walk,bus,metro,car" className="text-sm font-medium text-accent hover:underline">
                      {t("journeys.tryExample")}
                    </Link>
                  }
                />
              ) : (
                <div className="space-y-2.5">
                  {results.map((option) => {
                    const selected = option.id === selectedOption?.id;
                    return (
                      <button
                        key={option.id}
                        type="button"
                        onClick={() => setSelectedOptionId(option.id)}
                        aria-pressed={selected}
                        className={cn(
                          "w-full rounded-2xl border p-4 text-left transition-colors",
                          selected
                            ? "border-accent/55 bg-accent-soft/60"
                            : "border-line bg-surface-2/40 hover:border-line-strong",
                        )}
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-display text-lg leading-none font-semibold text-ink">
                                {option.label}
                              </span>
                              {selected ? <Pill tone="accent">{t("journeys.selected")}</Pill> : null}
                              {option.warnings.some((warning) => warning.includes("step-free")) ? (
                                <Pill tone="teal">
                                  <ShieldCheck aria-hidden="true" className="size-3" />
                                  {t("journeys.stepFreePill")}
                                </Pill>
                              ) : null}
                            </div>
                            <div className="mt-2 flex flex-wrap gap-1.5">
                              {option.modes.map((mode) => (
                                <ModeChip key={mode} mode={mode} label={t(`modeName.${mode}`)} />
                              ))}
                            </div>
                          </div>
                          <div className="text-right">
                            <p className="font-display text-2xl leading-none font-semibold text-ink tabular">
                              {formatDuration(option.durationMinutes, language)}
                            </p>
                            <p className="mt-1 text-[11px] text-muted tabular">
                              {t("journeys.arriveAt", {
                                time: option.arrivalTime,
                                nextDay: option.arrivalDayOffset > 0 ? ` (${t("journeys.nextDay")})` : "",
                              })}
                            </p>
                          </div>
                        </div>
                        <dl className="mt-3.5 grid grid-cols-2 gap-x-4 gap-y-2 border-t border-line/70 pt-3 sm:grid-cols-4">
                          <MetricBlock
                            label={t("journeys.cost")}
                            value={
                              option.modes.includes("car")
                                ? `${formatCurrencyBdt(option.fareBdt, language)} · ${t("journeys.runningCost")}`
                                : option.fareBdt === 0
                                  ? t("journeys.free")
                                  : formatCurrencyBdt(option.fareBdt, language)
                            }
                            icon={<Coins aria-hidden="true" className="size-3" />}
                          />
                          <MetricBlock
                            label={t("journeys.walking")}
                            value={option.walkingKm > 0 ? formatDistance(option.walkingKm, metricStyle, language) : "0 km"}
                            icon={<Footprints aria-hidden="true" className="size-3" />}
                          />
                          <MetricBlock
                            label={t("journeys.transfers")}
                            value={
                              option.transfers === 0
                                ? option.modes.every(
                                    (mode) => mode === "walk" || mode === "cycle" || mode === "car",
                                  )
                                  ? "—"
                                  : t("journeys.direct")
                                : formatNumber(option.transfers, language)
                            }
                            icon={<ArrowLeftRight aria-hidden="true" className="size-3" />}
                          />
                          <MetricBlock
                            label={t("journeys.emissions")}
                            value={`${formatNumber(option.emissionsGrams, language)} g`}
                            icon={<Leaf aria-hidden="true" className="size-3" />}
                          />
                        </dl>
                      </button>
                    );
                  })}
                </div>
              )}
            </Panel>

            {selectedOption ? (
              <Panel
                title={t("journeys.detailTitle", { label: selectedOption.label })}
                description={selectedOption.summary}
                action={
                  <div className="flex flex-wrap gap-2">
                    <Button
                      variant="primary"
                      size="sm"
                      isLoading={saving}
                      onClick={() => void handleSave()}
                      icon={<BookmarkPlus aria-hidden="true" className="size-4" />}
                    >
                      {t("journeys.saveJourney")}
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => void handleShare()}
                      icon={<Share2 aria-hidden="true" className="size-3.5" />}
                    >
                      {t("journeys.shareJourney")}
                    </Button>
                  </div>
                }
              >
                <ol className="relative space-y-0">
                  {selectedOption.legs.map((leg, index) => {
                    const Icon = MODE_ICONS[leg.mode];
                    const last = index === selectedOption.legs.length - 1;
                    return (
                      <li key={`${leg.mode}-${leg.fromName}-${index}`} className="relative flex gap-3 pb-4 last:pb-0">
                        {!last ? (
                          <span
                            aria-hidden="true"
                            className="absolute top-9 left-[17px] h-[calc(100%-28px)] w-[2px] rounded-full bg-line-strong"
                          />
                        ) : null}
                        <span
                          className="relative z-10 flex size-9 shrink-0 items-center justify-center rounded-xl border border-line bg-surface-2"
                          style={{ color: MODE_COLORS[leg.mode] }}
                        >
                          <Icon aria-hidden="true" className="size-4" />
                        </span>
                        <div className="min-w-0 flex-1 rounded-2xl border border-line bg-surface-2/45 px-3.5 py-3">
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="text-[13px] font-semibold text-ink">
                                {leg.fromName} → {leg.toName}
                              </p>
                              <p className="mt-0.5 text-[12px] leading-relaxed text-muted">{leg.instruction}</p>
                            </div>
                            <div className="shrink-0 text-right">
                              <p className="text-[13px] font-semibold text-ink tabular">
                                {formatDuration(leg.durationMinutes, language)}
                              </p>
                              <p className="text-[11px] text-muted tabular">
                                {formatDistance(leg.distanceKm, metricStyle, language)}
                              </p>
                            </div>
                          </div>
                          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted">
                            <span>{t(`modeName.${leg.mode}`)}</span>
                            {leg.stops ? <span>{t("journeys.stopCount", { count: leg.stops })}</span> : null}
                            {leg.fareBdt ? (
                              <span>
                                {formatCurrencyBdt(leg.fareBdt, language)}
                                {leg.mode === "car" ? ` · ${t("journeys.runningCost")}` : ""}
                              </span>
                            ) : null}
                            {leg.headwayMinutes ? (
                              <span>{t("journeys.headwayNote", { minutes: leg.headwayMinutes })}</span>
                            ) : null}
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ol>

                {selectedOption.warnings.length > 0 ? (
                  <div className="mt-4 space-y-2">
                    {selectedOption.warnings.map((warning) => (
                      <div
                        key={warning}
                        className="flex items-start gap-2.5 rounded-xl border border-warn/30 bg-warn-soft/60 px-3.5 py-2.5 text-[12px] leading-relaxed text-ink"
                      >
                        <TriangleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-warn" />
                        <span>{warning}</span>
                      </div>
                    ))}
                  </div>
                ) : null}

                <details className="group mt-4 rounded-2xl border border-line bg-surface-2/40 px-4 py-3">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-[13px] font-medium text-ink">
                    <span className="flex items-center gap-2">
                      <Info aria-hidden="true" className="size-4 text-muted" />
                      {t("journeys.assumptionsTitle")}
                    </span>
                    <span className="text-[11px] text-muted group-open:hidden">{t("common.showMore")}</span>
                    <span className="hidden text-[11px] text-muted group-open:inline">{t("common.showLess")}</span>
                  </summary>
                  <ul className="mt-3 list-disc space-y-1.5 pl-5 text-[12px] leading-relaxed text-muted">
                    {ROUTING_ASSUMPTIONS.map((assumption) => (
                      <li key={assumption}>{assumption}</li>
                    ))}
                  </ul>
                </details>

                <p className="mt-3 flex items-start gap-2 text-[11px] leading-relaxed text-faint">
                  <FlaskConical aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
                  {t("journeys.sourceNote")}
                </p>
              </Panel>
            ) : null}
          </div>

          {results.length > 0 ? (
            <Panel
              className="lg:col-span-12"
              title={t("journeys.compareTitle")}
              description={t("journeys.compareDesc")}
            >
              <div className="-mx-1 overflow-x-auto px-1">
                <table className="w-full min-w-[640px] border-collapse text-left text-[13px]">
                  <caption className="sr-only">{t("journeys.compareCaption")}</caption>
                  <thead>
                    <tr className="border-b border-line">
                      <th scope="col" className="w-44 py-2.5 pr-4 text-xs font-medium text-muted">
                        {t("journeys.metric")}
                      </th>
                      {results.map((option) => (
                        <th
                          key={option.id}
                          scope="col"
                          className={cn(
                            "px-3 py-2.5 align-bottom font-display text-sm font-semibold",
                            option.id === selectedOption?.id ? "text-accent" : "text-ink",
                          )}
                        >
                          {option.label}
                          <span className="block text-[10px] font-normal text-muted">
                            {option.arrivalTime}
                            {option.arrivalDayOffset > 0 ? ` (+1)` : ""}
                          </span>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {comparisonRows.map((row) => (
                      <tr key={row.key} className="border-b border-line/70 last:border-b-0">
                        <th scope="row" className="py-2.5 pr-4 text-xs font-normal text-muted">
                          {row.label}
                        </th>
                        {results.map((option) => (
                          <td
                            key={option.id}
                            className={cn(
                              "px-3 py-2.5 tabular",
                              option.id === selectedOption?.id ? "font-semibold text-ink" : "text-muted",
                            )}
                          >
                            {row.render(option)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Panel>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-line bg-surface-2/40 px-4 py-3 text-[12px] text-muted">
          <span className="inline-flex items-center gap-2">
            <MapPin aria-hidden="true" className="size-3.5 text-accent" />
            {t("journeys.footerNote")}
          </span>
          <span className="inline-flex items-center gap-1.5 text-faint">
            <ArrowRight aria-hidden="true" className="size-3.5" />
            <Link href="/transit" className="hover:text-ink hover:underline">{t("nav.transit")}</Link>
            <span aria-hidden="true">·</span>
            <Link href="/sources#demo-routing" className="hover:text-ink hover:underline">{t("nav.sources")}</Link>
          </span>
        </div>
      </div>
    </>
  );
}
