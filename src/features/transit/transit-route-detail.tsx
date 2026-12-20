"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  Bus,
  Database,
  ExternalLink,
  FlaskConical,
  MapPin,
  Route as RouteIcon,
  TrainFront,
  TramFront,
} from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { DataStatusBadge, Pill } from "@/components/ui/badge";
import { Button, buttonClasses } from "@/components/ui/button";
import { Panel } from "@/components/ui/panel";
import { EmptyState, InlineNotice, UnavailablePanel } from "@/components/ui/states";
import { useToast } from "@/components/ui/toast";
import { GAZETTEER_BY_ID } from "@/data/gazetteer";
import {
  DEMO_STOPS_BY_ID,
  TRANSIT_MODE_LABELS,
  getDemoTransitRoute,
  getDemoTransitRoutes,
  getStopsForRoute,
} from "@/data/demo/transit";
import { toggleFavorite, useFavorites } from "@/hooks/use-local-data";
import { useTranslation } from "@/i18n/useTranslation";
import { formatCoordinates, formatCurrencyBdt } from "@/lib/format";
import { useAppStore } from "@/store/app-store";
import { cn, safeExternalUrl } from "@/lib/utils";
import type { TransitMode } from "@/types/domain";

function ModeIcon({ mode, className }: { mode: TransitMode; className?: string }) {
  if (mode === "metro") return <TrainFront aria-hidden="true" className={className} />;
  if (mode === "train") return <TramFront aria-hidden="true" className={className} />;
  return <Bus aria-hidden="true" className={className} />;
}

export function TransitRouteDetail({ routeId }: { routeId: string }) {
  const { t, language } = useTranslation();
  const dataMode = useAppStore((state) => state.dataMode);
  const setDataMode = useAppStore((state) => state.setDataMode);
  const { toast } = useToast();
  const favorites = useFavorites("route");
  const [now] = useState(() => new Date());
  const [selectedStopId, setSelectedStopId] = useState<string | null>(null);

  const route = useMemo(() => getDemoTransitRoute(routeId, now), [now, routeId]);
  const allRoutes = useMemo(() => getDemoTransitRoutes(now), [now]);
  const stops = useMemo(() => (route ? getStopsForRoute(route) : []), [route]);
  const favorite = favorites.some((item) => item.entityId === routeId);

  if (dataMode === "live") {
    return (
      <>
        <PageHeader
          kicker={t("nav.transit")}
          title={t("transit.unavailableTitle")}
          description={t("transit.unavailableBody")}
        />
        <Panel>
          <UnavailablePanel
            title={t("transit.unavailableTitle")}
            description={t("transit.unavailableBody")}
            action={
              <div className="flex flex-wrap justify-center gap-2">
                <Button onClick={() => setDataMode("demo")}>{t("mode.useDemo")}</Button>
                <Link href="/transit" className={buttonClasses("outline", "md")}>
                  {t("transit.backToTransit")}
                </Link>
              </div>
            }
          />
        </Panel>
      </>
    );
  }

  if (!route) {
    return (
      <>
        <PageHeader
          kicker={t("nav.transit")}
          title={t("transit.routeNotFoundTitle")}
          description={t("transit.routeNotFoundBody")}
        />
        <Panel>
          <EmptyState
            title={t("transit.routeNotFoundTitle")}
            description={t("transit.routeNotFoundBody")}
            action={
              <Link href="/transit" className={buttonClasses("primary", "md")}>
                <ArrowLeft aria-hidden="true" className="size-4" />
                {t("transit.backToTransit")}
              </Link>
            }
          />
        </Panel>
      </>
    );
  }

  const first = stops[0];
  const last = stops[stops.length - 1];
  const selectedStop = selectedStopId
    ? (DEMO_STOPS_BY_ID[selectedStopId] ?? null)
    : null;
  const selectedStopRoutes = selectedStop
    ? allRoutes.filter((item) => item.stopIds.includes(selectedStop.id))
    : [];
  const selectedGazetteer = selectedStop ? GAZETTEER_BY_ID[selectedStop.id] : undefined;
  const planHref =
    first && last && GAZETTEER_BY_ID[first.id] && GAZETTEER_BY_ID[last.id]
      ? `/journeys?from=${first.id}&to=${last.id}`
      : "/journeys";
  const sourceUrl = safeExternalUrl(route.meta.sourceUrl);

  async function handleToggleFavorite() {
    const added = await toggleFavorite("route", routeId);
    toast(added ? t("transit.savedToast") : t("transit.removedToast"), "success");
  }

  return (
    <>
      <div className="mb-4">
        <Link
          href="/transit"
          className="inline-flex items-center gap-1.5 rounded-lg px-1 py-1 text-[13px] font-medium text-muted transition-colors hover:text-ink"
        >
          <ArrowLeft aria-hidden="true" className="size-4" />
          {t("transit.backToTransit")}
        </Link>
      </div>

      <PageHeader
        kicker={
          <>
            <ModeIcon mode={route.mode} className="size-4" />
            {t("nav.transit")} · {TRANSIT_MODE_LABELS[route.mode][language]}
          </>
        }
        title={language === "bn" && route.nameBn ? route.nameBn : route.name}
        description={route.summary}
        meta={
          <>
            <DataStatusBadge status="simulated" />
            <Pill tone="accent">{route.code}</Pill>
            <Pill>{route.operator}</Pill>
          </>
        }
        actions={
          <>
            <Button
              variant={favorite ? "secondary" : "primary"}
              size="md"
              onClick={() => void handleToggleFavorite()}
              icon={
                favorite ? (
                  <BookmarkCheck aria-hidden="true" className="size-4" />
                ) : (
                  <Bookmark aria-hidden="true" className="size-4" />
                )
              }
            >
              {favorite ? t("transit.savedRoute") : t("transit.saveRouteShort")}
            </Button>
            <Link href={planHref} className={buttonClasses("outline", "md")}>
              <RouteIcon aria-hidden="true" className="size-4" />
              {t("explore.planJourney")}
            </Link>
          </>
        }
      />

      <div className="space-y-4">
        <InlineNotice tone="warn" icon={<FlaskConical aria-hidden="true" className="size-4" />}>
          {t("transit.detailDemoNotice")}
        </InlineNotice>

        <div className="grid gap-4 lg:grid-cols-12">
          <Panel
            className="lg:col-span-7"
            title={t("transit.schematicTitle")}
            description={t("transit.schematicDesc")}
          >
            <ol className="relative ml-1">
              <span
                aria-hidden="true"
                className="absolute top-4 bottom-4 left-[17px] w-[3px] rounded-full opacity-80"
                style={{ backgroundColor: route.color }}
              />
              {stops.map((stop, index) => {
                const selected = stop.id === selectedStop?.id;
                const isFirst = index === 0;
                const isLast = index === stops.length - 1;
                return (
                  <li key={stop.id} className="relative">
                    <button
                      type="button"
                      onClick={() => setSelectedStopId(stop.id)}
                      aria-pressed={selected}
                      className={cn(
                        "flex w-full items-start gap-3 rounded-2xl py-2.5 pr-2 pl-0 text-left transition-colors",
                        selected ? "bg-accent-soft" : "hover:bg-surface-2/70",
                      )}
                    >
                      <span className="relative z-10 flex h-9 w-9 shrink-0 items-center justify-center">
                        <span
                          className={cn(
                            "flex size-4 items-center justify-center rounded-full border-[3px] border-surface",
                            selected && "ring-2 ring-accent ring-offset-2 ring-offset-[var(--surface)]",
                          )}
                          style={{ backgroundColor: route.color }}
                        />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                          <span className="text-sm font-semibold text-ink">
                            {language === "bn" && stop.nameBn ? stop.nameBn : stop.name}
                          </span>
                          {isFirst || isLast ? (
                            <span className="rounded-full bg-surface-3 px-2 py-0.5 text-[10px] font-medium text-muted">
                              {isFirst ? t("transit.origin") : t("transit.destination")}
                            </span>
                          ) : null}
                          {stop.isInterchange ? <Pill tone="accent">{t("transit.interchange")}</Pill> : null}
                        </span>
                        <span className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[12px] text-muted">
                          <span>{stop.area}</span>
                          <span aria-hidden="true">·</span>
                          <span>{stop.modes.map((mode) => TRANSIT_MODE_LABELS[mode][language]).join(", ")}</span>
                          {stop.stepFree ? (
                            <>
                              <span aria-hidden="true">·</span>
                              <span>{t("transit.stepFree")}</span>
                            </>
                          ) : null}
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </Panel>

          <div className="space-y-4 lg:col-span-5">
            <Panel
              title={selectedStop ? t("transit.stopDetail") : t("transit.routeFacts")}
              description={selectedStop ? undefined : t("transit.routeFactsDesc")}
              action={
                selectedStop ? (
                  <Button variant="ghost" size="sm" onClick={() => setSelectedStopId(null)}>
                    {t("transit.backToFacts")}
                  </Button>
                ) : undefined
              }
            >
              {selectedStop ? (
                <div>
                  <h3 className="font-display text-2xl leading-tight font-semibold text-ink">
                    {language === "bn" && selectedStop.nameBn ? selectedStop.nameBn : selectedStop.name}
                  </h3>
                  <p className="mt-1 flex items-center gap-1.5 text-[13px] text-muted">
                    <MapPin aria-hidden="true" className="size-3.5" />
                    {selectedStop.area} · {formatCoordinates(selectedStop.coordinates)}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {selectedStop.modes.map((mode) => (
                      <Pill key={mode} tone="teal">
                        <ModeIcon mode={mode} className="size-3" />
                        {TRANSIT_MODE_LABELS[mode][language]}
                      </Pill>
                    ))}
                    {selectedStop.isInterchange ? <Pill tone="accent">{t("transit.interchange")}</Pill> : null}
                    {selectedStop.stepFree ? <Pill>{t("transit.stepFree")}</Pill> : null}
                  </div>
                  <div className="mt-4">
                    <p className="text-xs font-medium text-muted">{t("transit.routesHere")}</p>
                    <ul className="mt-2 space-y-1.5">
                      {selectedStopRoutes.map((item) => (
                        <li key={item.id}>
                          <Link
                            href={`/transit/${item.id}`}
                            className="flex items-center justify-between gap-2 rounded-xl border border-line bg-surface-2 px-3 py-2 text-[13px] font-medium text-ink transition-colors hover:border-line-strong"
                          >
                            <span className="flex min-w-0 items-center gap-2">
                              <span
                                aria-hidden="true"
                                className="size-2.5 shrink-0 rounded-full"
                                style={{ backgroundColor: item.color }}
                              />
                              <span className="truncate">{item.name}</span>
                            </span>
                            <ArrowRight aria-hidden="true" className="size-3.5 shrink-0 text-muted" />
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <p className="mt-4 text-[11px] leading-relaxed text-faint">
                    {t("transit.stepFreeNote")}
                  </p>
                  {selectedGazetteer ? (
                    <div className="mt-4">
                      <Link href={`/journeys?to=${selectedGazetteer.id}`} className={buttonClasses("outline", "sm")}>
                        <RouteIcon aria-hidden="true" className="size-4" />
                        {t("transit.useInPlanner")}
                      </Link>
                    </div>
                  ) : null}
                </div>
              ) : (
                <>
                  <dl>
                    {[
                      [t("transit.operatorLabel"), route.operator],
                      [t("transit.modeLabel"), TRANSIT_MODE_LABELS[route.mode][language]],
                      [t("transit.directionLabel"), `${first?.name ?? "—"} → ${last?.name ?? "—"}`],
                      [t("transit.stopsLabel"), String(stops.length)],
                      [t("transit.headwayLabel"), `${route.headwayMinutes} min (${t("status.demoData")})`],
                      [t("transit.hoursLabel"), `${route.firstService}–${route.lastService} (${t("status.demoData")})`],
                      [
                        t("transit.fareLabel"),
                        `${formatCurrencyBdt(route.fareMin, language)}–${formatCurrencyBdt(route.fareMax, language)} (${t("status.demoData")})`,
                      ],
                    ].map(([label, value]) => (
                      <div
                        key={label}
                        className="flex items-start justify-between gap-4 border-b border-line py-2.5 last:border-b-0"
                      >
                        <dt className="shrink-0 text-xs text-muted">{label}</dt>
                        <dd className="text-right text-[13px] font-medium text-ink">{value}</dd>
                      </div>
                    ))}
                  </dl>
                  <p className="mt-3 text-[11px] leading-relaxed text-faint">
                    {t("transit.reverseDirection")}
                  </p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <Link href={planHref} className={buttonClasses("primary", "sm")}>
                      <RouteIcon aria-hidden="true" className="size-4" />
                      {t("transit.planEndToEnd")}
                    </Link>
                  </div>
                </>
              )}
            </Panel>

            <Panel
              title={t("transit.sourcePanelTitle")}
              description={t("transit.sourcePanelDesc")}
            >
              <dl className="space-y-0 text-[13px]">
                {[
                  [t("transit.sourceProvider"), route.meta.provider],
                  [t("transit.sourceDataset"), route.meta.dataset],
                  [t("transit.sourceStatus"), t("status.simulated")],
                  [t("transit.sourceCoverage"), route.meta.geographicCoverage],
                  [t("transit.sourceLicence"), route.meta.license],
                  [t("transit.sourceAttribution"), route.meta.attribution],
                ].map(([label, value]) => (
                  <div
                    key={label}
                    className="flex items-start justify-between gap-4 border-b border-line py-2.5 last:border-b-0"
                  >
                    <dt className="shrink-0 text-xs text-muted">{label}</dt>
                    <dd className="text-right font-medium text-ink">{value}</dd>
                  </div>
                ))}
              </dl>
              <p className="mt-3 text-[11px] leading-relaxed text-faint">{route.meta.notes}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                {sourceUrl ? (
                  <a
                    href={sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={buttonClasses("outline", "sm")}
                  >
                    <ExternalLink aria-hidden="true" className="size-3.5" />
                    {t("transit.sourceRepository")}
                  </a>
                ) : null}
                <Link href="/sources#demo-transit" className={buttonClasses("ghost", "sm")}>
                  <Database aria-hidden="true" className="size-3.5" />
                  {t("nav.sources")}
                </Link>
              </div>
            </Panel>
          </div>
        </div>
      </div>
    </>
  );
}
