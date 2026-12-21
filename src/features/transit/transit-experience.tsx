"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Bookmark,
  BookmarkCheck,
  Bus,
  Clock3,
  FlaskConical,
  MapPin,
  Search,
  TrainFront,
  TramFront,
} from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { DataStatusBadge, Pill } from "@/components/ui/badge";
import { Button, buttonClasses } from "@/components/ui/button";
import { Panel } from "@/components/ui/panel";
import { SegmentedControl } from "@/components/ui/segmented";
import { EmptyState, InlineNotice, UnavailablePanel } from "@/components/ui/states";
import { useToast } from "@/components/ui/toast";
import {
  DEMO_STOPS,
  TRANSIT_MODE_LABELS,
  getDemoTransitRoutes,
  getStopsForRoute,
} from "@/data/demo/transit";
import { toggleFavorite, useFavorites } from "@/hooks/use-local-data";
import { useTranslation } from "@/i18n/useTranslation";
import { formatCurrencyBdt } from "@/lib/format";
import { useAppStore } from "@/store/app-store";
import { cn } from "@/lib/utils";
import type { TransitMode, TransitRoute } from "@/types/domain";

type ModeFilter = "all" | TransitMode;

function ModeIcon({ mode, className }: { mode: TransitMode; className?: string }) {
  if (mode === "metro") return <TrainFront aria-hidden="true" className={className} />;
  if (mode === "train") return <TramFront aria-hidden="true" className={className} />;
  return <Bus aria-hidden="true" className={className} />;
}

function routeEndpoints(route: TransitRoute): { from: string; to: string } {
  const stops = getStopsForRoute(route);
  return {
    from: stops[0]?.name ?? "—",
    to: stops[stops.length - 1]?.name ?? "—",
  };
}

export function TransitExperience() {
  const { t, language } = useTranslation();
  const dataMode = useAppStore((state) => state.dataMode);
  const setDataMode = useAppStore((state) => state.setDataMode);
  const { toast } = useToast();
  const favorites = useFavorites("route");
  const [now] = useState(() => new Date());
  const [modeFilter, setModeFilter] = useState<ModeFilter>("all");
  const [query, setQuery] = useState("");
  const routes = useMemo(() => getDemoTransitRoutes(now), [now]);
  const favoriteSet = useMemo(() => new Set(favorites.map((item) => item.entityId)), [favorites]);

  const filteredRoutes = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return routes.filter((route) => {
      if (modeFilter !== "all" && route.mode !== modeFilter) return false;
      if (!needle) return true;
      const stops = getStopsForRoute(route);
      const haystack = [
        route.code,
        route.name,
        route.nameBn ?? "",
        route.operator,
        ...stops.map((stop) => `${stop.name} ${stop.area}`),
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(needle);
    });
  }, [modeFilter, query, routes]);

  async function handleToggleFavorite(id: string) {
    const added = await toggleFavorite("route", id);
    toast(added ? t("transit.savedToast") : t("transit.removedToast"), "success");
  }

  if (dataMode === "live") {
    return (
      <>
        <PageHeader
          kicker={<><TrainFront aria-hidden="true" className="size-4" />{t("nav.transit")}</>}
          title={t("page.transit.title")}
          description={t("page.transit.description")}
          meta={<DataStatusBadge status="unavailable" />}
        />
        <Panel>
          <UnavailablePanel
            title={t("transit.unavailableTitle")}
            description={t("transit.unavailableBody")}
            action={<Button onClick={() => setDataMode("demo")}>{t("mode.useDemo")}</Button>}
          />
        </Panel>
      </>
    );
  }

  const counts = {
    routes: routes.length,
    metroStations: DEMO_STOPS.filter((stop) => stop.modes.includes("metro")).length,
    busRoutes: routes.filter((route) => route.mode === "bus").length,
    railRoutes: routes.filter((route) => route.mode === "train").length,
  };

  return (
    <>
      <PageHeader
        kicker={<><TrainFront aria-hidden="true" className="size-4" />{t("nav.transit")}</>}
        title={t("page.transit.title")}
        description={t("page.transit.description")}
        meta={
          <>
            <DataStatusBadge status="simulated" />
            <Pill>{t("status.demoData")}</Pill>
            <Pill>{t("transit.routesCount", { count: counts.routes })}</Pill>
          </>
        }
      />

      <div className="space-y-4">
        <InlineNotice
          tone="warn"
          icon={<FlaskConical aria-hidden="true" className="size-4" />}
          title={t("transit.demoNotice")}
        >
          {t("transit.trackingNote")}
        </InlineNotice>

        <Panel bodyClassName="p-0 sm:p-0" className="overflow-hidden">
          <dl className="grid grid-cols-2 divide-line md:grid-cols-4 md:divide-x">
            {[
              { label: t("transit.statRoutes"), value: counts.routes },
              { label: t("transit.statMetro"), value: counts.metroStations },
              { label: t("transit.statBus"), value: counts.busRoutes },
              { label: t("transit.statRail"), value: counts.railRoutes },
            ].map((item) => (
              <div key={item.label} className="px-5 py-4">
                <dt className="text-[11px] font-medium text-muted">{item.label}</dt>
                <dd className="mt-1 font-display text-3xl font-semibold text-ink tabular">{item.value}</dd>
              </div>
            ))}
          </dl>
        </Panel>

        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <SegmentedControl<ModeFilter>
            name="transit-mode"
            ariaLabel={t("transit.filterLabel")}
            value={modeFilter}
            onChange={setModeFilter}
            options={[
              { value: "all", label: t("common.all") },
              { value: "metro", label: t("transit.mode.metro") },
              { value: "bus", label: t("transit.mode.bus") },
              { value: "train", label: t("transit.mode.train") },
            ]}
          />
          <div className="relative w-full lg:w-80">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted"
            />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t("transit.searchPlaceholder")}
              aria-label={t("transit.searchLabel")}
              className="h-10 w-full rounded-xl border border-line bg-surface-2 pr-3 pl-9 text-[13px] text-ink placeholder:text-faint focus:border-accent focus:outline-none"
            />
          </div>
        </div>

        {filteredRoutes.length === 0 ? (
          <Panel>
            <EmptyState
              title={t("transit.noResultsTitle")}
              description={t("transit.noResultsBody")}
              action={
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setQuery("");
                    setModeFilter("all");
                  }}
                >
                  {t("transit.clearFilters")}
                </Button>
              }
            />
          </Panel>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filteredRoutes.map((route) => {
              const stops = getStopsForRoute(route);
              const endpoints = routeEndpoints(route);
              const favorite = favoriteSet.has(route.id);
              return (
                <article key={route.id} className="panel flex flex-col p-0">
                  <div className="flex-1 p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <span
                          className="flex h-11 min-w-11 shrink-0 items-center justify-center rounded-2xl px-2 font-display text-sm font-bold text-[#071213]"
                          style={{ backgroundColor: route.color }}
                        >
                          {route.code}
                        </span>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-muted">
                              <ModeIcon mode={route.mode} className="size-3.5" />
                              {TRANSIT_MODE_LABELS[route.mode][language]}
                            </span>
                            <Pill tone="accent">{t("status.simulated")}</Pill>
                          </div>
                          <h2 className="mt-1 font-display text-[17px] leading-tight font-semibold text-ink">
                            {language === "bn" && route.nameBn ? route.nameBn : route.name}
                          </h2>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleToggleFavorite(route.id)}
                        aria-pressed={favorite}
                        aria-label={favorite ? t("transit.unsaveRoute", { name: route.name }) : t("transit.saveRoute", { name: route.name })}
                        className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-line text-muted transition-colors hover:border-line-strong hover:text-ink"
                      >
                        {favorite ? (
                          <BookmarkCheck aria-hidden="true" className="size-4 text-accent" />
                        ) : (
                          <Bookmark aria-hidden="true" className="size-4" />
                        )}
                      </button>
                    </div>

                    <p className="mt-3 line-clamp-2 text-[13px] leading-relaxed text-muted">{route.summary}</p>

                    <p className="mt-4 flex items-center gap-2 text-[13px] font-medium text-ink">
                      <span className="truncate">{endpoints.from}</span>
                      <ArrowRight aria-hidden="true" className="size-3.5 shrink-0 text-faint" />
                      <span className="truncate">{endpoints.to}</span>
                    </p>

                    <dl className="mt-4 grid grid-cols-3 gap-2 border-t border-line pt-4">
                      <div>
                        <dt className="text-[10px] text-faint">{t("transit.stopsLabel")}</dt>
                        <dd className="mt-0.5 text-[13px] font-semibold text-ink tabular">{stops.length}</dd>
                      </div>
                      <div>
                        <dt className="text-[10px] text-faint">{t("transit.headwayLabel")}</dt>
                        <dd className="mt-0.5 text-[13px] font-semibold text-ink tabular">
                          {route.headwayMinutes} min
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[10px] text-faint">{t("transit.fareLabel")}</dt>
                        <dd className="mt-0.5 text-[13px] font-semibold text-ink tabular">
                          {formatCurrencyBdt(route.fareMin, language)}–{formatCurrencyBdt(route.fareMax, language)}
                        </dd>
                      </div>
                    </dl>
                  </div>
                  <div className="flex items-center justify-between gap-2 border-t border-line px-5 py-3">
                    <span className="inline-flex items-center gap-1.5 text-[11px] text-muted">
                      <Clock3 aria-hidden="true" className="size-3.5" />
                      {route.firstService}–{route.lastService} · {t("status.demoData")}
                    </span>
                    <Link href={`/transit/${route.id}`} className={buttonClasses("outline", "sm")}>
                      {t("transit.viewRoute")}
                      <ArrowUpRight aria-hidden="true" className="size-3.5" />
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        <Panel bodyClassName="p-4 sm:p-5">
          <div className="flex flex-col gap-2 text-[12px] leading-relaxed text-muted sm:flex-row sm:items-center sm:justify-between">
            <p className="max-w-[90ch]">{t("transit.operatorNote")}</p>
            <Link href="/sources#demo-transit" className={cn(buttonClasses("ghost", "sm"), "shrink-0")}>
              <MapPin aria-hidden="true" className="size-3.5" />
              {t("nav.sources")}
            </Link>
          </div>
        </Panel>
      </div>
    </>
  );
}
