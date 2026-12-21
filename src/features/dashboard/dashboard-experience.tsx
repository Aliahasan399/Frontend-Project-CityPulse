"use client";

import { useMemo, useState, type ComponentType } from "react";
import Link from "next/link";
import {
  CalendarDays,
  ChevronDown,
  ChevronUp,
  FlaskConical,
  RotateCcw,
  Route as RouteIcon,
  SlidersHorizontal,
} from "lucide-react";
import { BrandMark } from "@/components/shared/brand-mark";
import { DataStatusBadge, Pill } from "@/components/ui/badge";
import { Button, buttonClasses } from "@/components/ui/button";
import { Modal } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { useTranslation } from "@/i18n/useTranslation";
import { formatDateLong } from "@/lib/format";
import { useAppStore } from "@/store/app-store";
import { cn } from "@/lib/utils";
import type { DashboardWidgetId } from "@/types/domain";
import { PulseStrip } from "@/features/dashboard/pulse-strip";
import { MapWidget } from "@/features/dashboard/map-widget";
import { AlertsWidget } from "@/features/dashboard/alerts-widget";
import { AirWidget } from "@/features/dashboard/air-widget";
import { WeatherWidget } from "@/features/dashboard/weather-widget";
import { TravelWidget } from "@/features/dashboard/travel-widget";
import { TransitWidget } from "@/features/dashboard/transit-widget";
import { CommuteWidget } from "@/features/dashboard/commute-widget";
import { NearbyWidget } from "@/features/dashboard/nearby-widget";

const WIDGETS: Record<DashboardWidgetId, ComponentType<{ compact: boolean }>> = {
  map: MapWidget,
  alerts: AlertsWidget,
  air: AirWidget,
  weather: WeatherWidget,
  travel: TravelWidget,
  transit: TransitWidget,
  commute: CommuteWidget,
  nearby: NearbyWidget,
};

const WIDGET_SPANS: Record<DashboardWidgetId, string> = {
  map: "md:col-span-2 lg:col-span-8",
  alerts: "md:col-span-2 lg:col-span-4",
  air: "md:col-span-1 lg:col-span-4",
  weather: "md:col-span-1 lg:col-span-4",
  travel: "md:col-span-2 lg:col-span-4",
  transit: "md:col-span-1 lg:col-span-5",
  commute: "md:col-span-1 lg:col-span-4",
  nearby: "md:col-span-2 lg:col-span-3",
};

function dhakaHour(date: Date): number {
  const formatted = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Dhaka",
    hour: "2-digit",
    hour12: false,
  }).format(date);
  const parsed = Number.parseInt(formatted, 10);
  return Number.isFinite(parsed) ? parsed % 24 : 12;
}

export function DashboardExperience() {
  const { t, language } = useTranslation();
  const dataMode = useAppStore((state) => state.dataMode);
  const dashboardWidgets = useAppStore((state) => state.dashboardWidgets);
  const dashboardCompact = useAppStore((state) => state.dashboardCompact);
  const toggleWidgetVisibility = useAppStore((state) => state.toggleWidgetVisibility);
  const moveWidget = useAppStore((state) => state.moveWidget);
  const setDashboardCompact = useAppStore((state) => state.setDashboardCompact);
  const resetDashboard = useAppStore((state) => state.resetDashboard);
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [now] = useState(() => new Date());

  const hour = dhakaHour(now);
  const greetingKey =
    hour < 12 ? "dash.greetMorning" : hour < 17 ? "dash.greetAfternoon" : "dash.greetEvening";
  const visibleWidgets = useMemo(
    () => dashboardWidgets.filter((widget) => widget.visible),
    [dashboardWidgets],
  );

  return (
    <>
      <section className="hero-desk relative overflow-hidden rounded-[26px] border border-line px-5 py-7 shadow-[var(--shadow-1)] sm:px-8 sm:py-9">
        <svg
          aria-hidden="true"
          viewBox="0 0 700 140"
          preserveAspectRatio="none"
          className="pointer-events-none absolute right-0 bottom-0 h-36 w-[68%] opacity-25"
        >
          <path
            d="M0 92 H130 L158 46 L192 124 L228 68 L258 92 H390 L414 48 L444 118 L474 76 L506 92 H700"
            fill="none"
            stroke="var(--accent)"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        <div className="relative z-10">
          <p
            suppressHydrationWarning
            className="flex flex-wrap items-center gap-2 text-[12px] font-medium text-accent"
          >
            <CalendarDays aria-hidden="true" className="size-3.5" />
            {formatDateLong(now, language)}
            <span className="text-faint" aria-hidden="true">
              ·
            </span>
            <span className="text-muted">{t("shell.sidebarTagline")}</span>
          </p>
          <h1
            suppressHydrationWarning
            className="mt-3 max-w-3xl font-display text-[clamp(2.1rem,4.6vw,3.6rem)] leading-[1.01] font-semibold tracking-[-0.045em] text-balance text-ink"
          >
            {t(greetingKey)}
          </h1>
          <p className="mt-3 max-w-[62ch] text-[15px] leading-relaxed text-muted">
            {dataMode === "demo" ? t("dash.introDemo") : t("dash.introLive")}
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-2">
            <Link href="/journeys" className={buttonClasses("primary", "md")}>
              <RouteIcon aria-hidden="true" className="size-4" />
              {t("dash.heroPlan")}
            </Link>
            <Button
              variant="secondary"
              onClick={() => setCustomizeOpen(true)}
              icon={<SlidersHorizontal aria-hidden="true" className="size-4" />}
            >
              {t("dash.customize")}
            </Button>
            <span className="ml-1 flex flex-wrap items-center gap-2">
              <DataStatusBadge status={dataMode === "demo" ? "simulated" : "live"} />
              <Pill>
                {visibleWidgets.length} / {dashboardWidgets.length} {t("dash.widgetsShown")}
              </Pill>
            </span>
          </div>
        </div>
      </section>

      <div className="mt-4">
        <PulseStrip />
      </div>

      {visibleWidgets.length === 0 ? (
        <div className="panel mt-4 flex flex-col items-center justify-center px-5 py-12 text-center">
          <BrandMark size={40} />
          <h2 className="mt-4 font-display text-xl font-semibold text-ink">{t("dash.noWidgetsTitle")}</h2>
          <p className="mt-1 max-w-md text-sm text-muted">{t("dash.noWidgetsBody")}</p>
          <Button className="mt-4" variant="outline" onClick={resetDashboard} icon={<RotateCcw aria-hidden="true" className="size-4" />}>
            {t("dash.resetLayout")}
          </Button>
        </div>
      ) : (
        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-12">
          {visibleWidgets.map((widget) => {
            const Widget = WIDGETS[widget.id];
            return (
              <div key={widget.id} className={cn("min-w-0", WIDGET_SPANS[widget.id])}>
                <Widget compact={dashboardCompact} />
              </div>
            );
          })}
        </div>
      )}

      <Modal
        open={customizeOpen}
        onOpenChange={setCustomizeOpen}
        title={t("dash.customizeTitle")}
        description={t("dash.customizeDesc")}
        className="max-w-xl"
      >
        <div className="space-y-4">
          <Switch
            checked={dashboardCompact}
            onCheckedChange={setDashboardCompact}
            label={t("dash.compactLabel")}
            description={t("dash.compactDesc")}
          />

          <div>
            <p className="mb-2 text-[13px] font-medium text-ink">{t("dash.widgetsLabel")}</p>
            <ul className="space-y-1.5">
              {dashboardWidgets.map((widget, index) => {
                const name = t(`dash.widget.${widget.id}.name` as "dash.widget.map.name");
                return (
                  <li
                    key={widget.id}
                    className={cn(
                      "flex items-center gap-2.5 rounded-xl border border-line bg-surface-2/50 px-2.5 py-2",
                      !widget.visible && "opacity-65",
                    )}
                  >
                    <div className="flex shrink-0 flex-col gap-0.5">
                      <button
                        type="button"
                        onClick={() => moveWidget(widget.id, -1)}
                        disabled={index === 0}
                        aria-label={t("dash.moveUp", { name })}
                        className="flex size-7 items-center justify-center rounded-md text-muted hover:bg-surface-3 hover:text-ink disabled:opacity-30"
                      >
                        <ChevronUp aria-hidden="true" className="size-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveWidget(widget.id, 1)}
                        disabled={index === dashboardWidgets.length - 1}
                        aria-label={t("dash.moveDown", { name })}
                        className="flex size-7 items-center justify-center rounded-md text-muted hover:bg-surface-3 hover:text-ink disabled:opacity-30"
                      >
                        <ChevronDown aria-hidden="true" className="size-3.5" />
                      </button>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-[13px] font-medium text-ink">{name}</p>
                      <p className="truncate text-[11px] text-muted">
                        {t(`dash.widget.${widget.id}.desc` as "dash.widget.map.desc")}
                      </p>
                    </div>
                    <Switch
                      checked={widget.visible}
                      onCheckedChange={() => toggleWidgetVisibility(widget.id)}
                      ariaLabel={t("dash.toggleWidget", { name })}
                    />
                  </li>
                );
              })}
            </ul>
            <p className="mt-2 flex items-start gap-1.5 text-[11px] leading-relaxed text-faint">
              <FlaskConical aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
              {t("dash.layoutNote")}
            </p>
          </div>

          <div className="flex items-center justify-between gap-2 border-t border-line pt-4">
            <Button
              variant="ghost"
              size="sm"
              onClick={resetDashboard}
              icon={<RotateCcw aria-hidden="true" className="size-3.5" />}
            >
              {t("common.reset")}
            </Button>
            <Button size="sm" onClick={() => setCustomizeOpen(false)}>
              {t("common.done")}
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}
